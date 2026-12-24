import {type KeyboardEvent, useContext, useEffect, useLayoutEffect, useRef, useState} from "react";
import {useTranslation} from "react-i18next";
import {type CalendarDate, parseDate} from "@internationalized/date";
import {Button} from "react-aria-components/Button";
import {Calendar, CalendarCell, CalendarGrid, CalendarGridBody, CalendarGridHeader, CalendarHeaderCell, CalendarHeading} from "react-aria-components/Calendar";
import {DateField, DateFieldStateContext, DateInput, DateSegment} from "react-aria-components/DateField";
import {I18nProvider} from "react-aria-components/I18nProvider";
import {ChevronLeft, ChevronRight} from "lucide-react";
import {useLanguage} from "../../hooks/useLanguage.ts";
import {cx} from "../cx.ts";
import {whenReleased} from "../root/whenReleased.ts";
import {Button as OwnButton} from "../button/Button.tsx";
import {dayInFull, dayInWords, dayOf, isWithin, weekEdge} from "./days.ts";
import {latinDigits} from "./digits.ts";
import {FieldError} from "./FieldFrame.tsx";
import type {FieldIds} from "./fieldIds.ts";
import {useGiven} from "./useGiven.ts";
import type {DateFieldProps, Day} from "./types.ts";

const arrow = cx("focus-ring grid size-control place-items-center rounded-control text-main-ink transition-colors duration-press hover:bg-main-soft disabled:invisible");

/** What the three stops hold: a day, less than one, one with a year of two digits, or one that doesn't exist (31 November). */
type Typed = "whole" | "partial" | "shortYear" | "unreal";
const FIRST_YEAR = 1000;

/**
 * Tells when it changes: the library says nothing of a date that isn't one, and keeps the last whole one. When the field is
 * left it would make 31 November into 30 November; it isn't let, so what was typed stays as it was typed.
 */
const TypedDate = ({onTyped}: { onTyped: (typed: Typed) => void }) => {
    const state = useContext(DateFieldStateContext);
    const stops = state?.segments.filter(segment => segment.isEditable) ?? [];
    const digits = (type: string, length: number) => String(stops.find(stop => stop.type === type)?.value ?? "").padStart(length, "0");
    const typed: Typed = stops.some(stop => stop.isPlaceholder) ? "partial"
        : Number(digits("year", 1)) < FIRST_YEAR ? "shortYear"
        : stops.length > 0 && dayOf(`${digits("year", 4)}-${digits("month", 2)}-${digits("day", 2)}`) === null ? "unreal" : "whole";
    const last = useRef(typed);
    useLayoutEffect(() => {
        if (state) Object.assign(state, {confirmPlaceholder: () => undefined});
    }, [state]);
    useEffect(() => {
        if (last.current === typed) return;
        last.current = typed;
        onTyped(typed);
    });
    return null;
};

/** The library refuses Arabic digits where it shows 0 to 9: they reach it as 0 to 9. */
const useLatinDigits = () => {
    const place = useRef<HTMLDivElement>(null);
    useEffect(() => {
        const element = place.current;
        const translate = (event: InputEvent) => {
            const data = event.data && latinDigits(event.data);
            if (!data || data === event.data || !event.cancelable) return;
            event.preventDefault();
            event.stopPropagation();
            event.target?.dispatchEvent(new InputEvent("beforeinput", {inputType: event.inputType, data, bubbles: true, cancelable: true}));
        };
        element?.addEventListener("beforeinput", translate, true);
        return () => element?.removeEventListener("beforeinput", translate, true);
    }, []);
    return place;
};

/** The typed date over the month. Apart from DateField, so that the library comes only when a date is asked for. */
export const DayPicker = ({ids, named, invalid, value, onChange, min, max, today}:
    Pick<DateFieldProps, "value" | "onChange" | "min" | "max"> & {
    /** `null`: the page gave none that is a day. */
    today: Day | null;
    ids: FieldIds;
    /** The field's label is this group's name; else the near days have it. */
    named: boolean;
    invalid: boolean;
}) => {
    const {t} = useTranslation();
    const {language, dir} = useLanguage();
    const [date, setDate] = useState<CalendarDate | null>(() => value === null ? null : parseDate(value));
    const typedDate = useLatinDigits();
    const [typing, setTyping] = useState(false);
    // A day that is already there is read far more often than it is changed, and the month is high
    const [isMonthOpen, setIsMonthOpen] = useState(value === null);
    const [typed, setTyped] = useState<Typed>("whole");
    const start = today ?? min ?? max ?? "2000-01-01";
    const [shown, setShown] = useState<CalendarDate>(() => parseDate(value ?? (min && min > start ? min : max && max < start ? max : start)));
    const show = (next: CalendarDate | null) => {
        setDate(next);
        if (next && next.year >= FIRST_YEAR) setShown(next);
    };
    const give = useGiven(value, onChange, day => show(day === null ? null : parseDate(day)));

    const whole = typed === "whole" && date && date.year >= FIRST_YEAR ? dayOf(date.toString()) : null;
    const isOut = whole !== null && !isWithin(whole, min, max);
    /** The day to give the page: none while it is half typed or out of the limits. */
    const allowed = (next: CalendarDate | null): Day | null => {
        const day = next && next.year >= FIRST_YEAR ? dayOf(next.toString()) : null;
        return day && isWithin(day, min, max) ? day : null;
    };

    // The library goes to the ends of the month
    const goInWeek = (event: KeyboardEvent) => {
        if (event.key !== "Home" && event.key !== "End") return;
        event.preventDefault();
        event.stopPropagation();
        const from = dayOf(shown.toString());
        if (!from) return;
        const day = weekEdge(from, event.key === "Home" ? "first" : "last");
        setShown(parseDate(min && day < min ? min : max && day > max ? max : day));
    };

    const words = (day: Day) => dayInWords(day, today, language);
    const limits = min && max ? t("ui.dayBetween", {first: words(min), last: words(max)})
        : min ? t("ui.dayFrom", {first: words(min)}) : max ? t("ui.dayUntil", {last: words(max)}) : null;
    /** The library's own name says «today» by the device's clock. */
    const nameInMonth = (text: string) => {
        const day = dayOf(text);
        return day ? [day === today && t("ui.today"), dayInFull(day, language)].filter(Boolean).join(language === "ar" ? "، " : ", ") : undefined;
    };
    const name = named ? {"aria-labelledby": ids.label} : {"aria-label": t("ui.chooseDay")};
    const wrong = (isOut || typed === "unreal" || typed === "shortYear") && !typing;
    const why = typed === "unreal" ? t("ui.noSuchDay") : typed === "shortYear" ? t("ui.wholeYear") : limits;
    const limitsId = `${ids.control}-limits`;
    const [Previous, Next] = dir === "rtl" ? [ChevronRight, ChevronLeft] : [ChevronLeft, ChevronRight];

    return (
        <I18nProvider locale={language === "ar" ? "ar-EG-u-nu-latn-ca-gregory" : "en-GB"}>
            <div ref={typedDate} className="flex max-w-panel flex-col gap-2">
                <DateField {...name} value={date} placeholderValue={parseDate(start)} isInvalid={invalid || wrong}
                           aria-describedby={[wrong && limitsId, ids.describedBy].filter(Boolean).join(" ") || undefined}
                           onChange={next => {
                               const day = next && parseDate(next.toString());
                               setTyping(true);
                               show(day);
                               give(allowed(day));
                           }}
                           onBlur={() => whenReleased(() => setTyping(false))}>
                    <DateInput className={cx("outlined flex min-h-control w-full items-center rounded-field bg-surface px-2 tabular", invalid || wrong ? "border-danger" : "border-edge")}>
                        {segment => (
                            <DateSegment segment={segment}
                                         className={cx("focus-ring rounded-mark text-center data-focused:bg-main-soft-strong data-placeholder:text-ink-soft",
                                             segment.type === "literal" ? "text-ink-soft" : "flex min-h-target min-w-target items-center justify-center px-1")}/>
                        )}
                    </DateInput>
                    <TypedDate onTyped={next => {
                        if (next === "unreal" || next === "shortYear") setTyping(true);
                        setTyped(next);
                        give(next === "whole" ? allowed(date) : null);
                    }}/>
                </DateField>
                {wrong && <FieldError id={limitsId}>{why}</FieldError>}
                {!isMonthOpen && <div><OwnButton kind="quiet" onPress={() => setIsMonthOpen(true)}>{t("ui.showMonth")}</OwnButton></div>}
                {isMonthOpen && <Calendar {...name} value={typed !== "whole" || allowed(date) === null ? null : date} focusedValue={shown} onFocusChange={next => setShown(parseDate(next.toString()))}
                          minValue={min ? parseDate(min) : undefined} maxValue={max ? parseDate(max) : undefined} firstDayOfWeek="sat"
                          onChange={next => {
                              const chosen = parseDate(next.toString());
                              show(chosen);
                              give(allowed(chosen));
                          }}>
                    <div className="flex items-center justify-between gap-2">
                        <Button slot="previous" aria-label={t("ui.previousMonth")} className={arrow}><Previous aria-hidden className="size-icon"/></Button>
                        <CalendarHeading className="font-strong"/>
                        <Button slot="next" aria-label={t("ui.nextMonth")} className={arrow}><Next aria-hidden className="size-icon"/></Button>
                    </div>
                    <div onKeyDownCapture={goInWeek}>
                        <CalendarGrid weekdayStyle={language === "ar" ? "narrow" : "short"} className="w-full table-fixed border-collapse">
                            <CalendarGridHeader>
                                {day => <CalendarHeaderCell className="py-1 text-center text-small font-label text-ink-soft">{day}</CalendarHeaderCell>}
                            </CalendarGridHeader>
                            <CalendarGridBody>
                                {day => (
                                    <CalendarCell date={day} render={props => <div {...props} aria-label={nameInMonth(day.toString())}/>}
                                                  className={cx("focus-ring outlined grid min-h-tile cursor-pointer place-items-center rounded-mark border-surface tabular data-hovered:bg-main-soft data-outside-month:invisible data-disabled:cursor-default data-disabled:text-ink-soft data-disabled:line-through data-selected:border-main data-selected:bg-main-soft-strong data-selected:font-number",
                                                      day.toString() === today && "font-number text-main-ink underline")}/>
                                )}
                            </CalendarGridBody>
                        </CalendarGrid>
                    </div>
                </Calendar>}
            </div>
        </I18nProvider>
    );
};
