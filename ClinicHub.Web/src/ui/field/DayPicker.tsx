import {type KeyboardEvent, useContext, useEffect, useRef, useState} from "react";
import {useTranslation} from "react-i18next";
import {type CalendarDate, parseDate} from "@internationalized/date";
import {Button} from "react-aria-components/Button";
import {Calendar, CalendarCell, CalendarGrid, CalendarGridBody, CalendarGridHeader, CalendarHeaderCell, CalendarHeading} from "react-aria-components/Calendar";
import {DateField, DateFieldStateContext, DateInput, DateSegment} from "react-aria-components/DateField";
import {I18nProvider} from "react-aria-components/I18nProvider";
import {ChevronLeft, ChevronRight} from "lucide-react";
import {useLanguage} from "../../hooks/useLanguage.ts";
import {cx} from "../cx.ts";
import {dayInWords, isWithin, weekEdge} from "./days.ts";
import {latinDigits} from "./digits.ts";
import {FieldError} from "./FieldFrame.tsx";
import type {FieldIds} from "./fieldIds.ts";
import {useGiven} from "./useGiven.ts";
import type {DateFieldProps, Day} from "./types.ts";

const arrow = cx("focus-ring grid size-control place-items-center rounded-control text-main-ink transition-colors duration-press hover:bg-main-soft disabled:invisible");

/** Tells when one of the three stops becomes empty or full: the library says nothing then, and keeps the last whole date. */
const Holes = ({onHole}: { onHole: (hole: boolean) => void }) => {
    const state = useContext(DateFieldStateContext);
    const hole = state?.segments.some(segment => segment.isEditable && segment.isPlaceholder) ?? false;
    const last = useRef(hole);
    useEffect(() => {
        if (last.current === hole) return;
        last.current = hole;
        onHole(hole);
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
    Pick<DateFieldProps, "value" | "onChange" | "min" | "max" | "today"> & {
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
    const [shown, setShown] = useState<CalendarDate>(() => parseDate(value ?? (min && min > today ? min : max && max < today ? max : today)));
    const show = (next: CalendarDate | null) => {
        setDate(next);
        if (next && next.year > 999) setShown(next);
    };
    const give = useGiven(value, onChange, day => show(day === null ? null : parseDate(day)));

    // Below the year 1000 the year is still being typed
    const whole = date && date.year > 999 ? date.toString() : null;
    const isOut = whole !== null && !isWithin(whole, min, max);
    /** The day to give the page: none while it is half typed or out of the limits. */
    const dayOf = (next: CalendarDate | null): Day | null => next && next.year > 999 && isWithin(next.toString(), min, max) ? next.toString() : null;

    // The library goes to the ends of the month
    const goInWeek = (event: KeyboardEvent) => {
        if (event.key !== "Home" && event.key !== "End") return;
        event.preventDefault();
        event.stopPropagation();
        const day = weekEdge(shown.toString(), event.key === "Home" ? "first" : "last", language === "ar" ? 6 : 0);
        setShown(parseDate(min && day < min ? min : max && day > max ? max : day));
    };

    const words = (day: Day) => dayInWords(day, today, language);
    const limits = min && max ? t("ui.dayBetween", {from: words(min), until: words(max)})
        : min ? t("ui.dayFrom", {from: words(min)}) : max ? t("ui.dayUntil", {until: words(max)}) : null;
    const name = named ? {"aria-labelledby": ids.label} : {"aria-label": t("ui.chooseDay")};
    const wrong = isOut && !typing;
    const limitsId = `${ids.control}-limits`;
    const [Previous, Next] = dir === "rtl" ? [ChevronRight, ChevronLeft] : [ChevronLeft, ChevronRight];

    return (
        <I18nProvider locale={language === "ar" ? "ar-EG-u-nu-latn-ca-gregory" : "en-GB"}>
            <div ref={typedDate} className="flex max-w-panel flex-col gap-2">
                <DateField {...name} value={date} placeholderValue={parseDate(today)} isInvalid={invalid || wrong}
                           aria-describedby={[wrong && limitsId, ids.describedBy].filter(Boolean).join(" ") || undefined}
                           onChange={next => {
                               const typed = next && parseDate(next.toString());
                               setTyping(true);
                               show(typed);
                               give(dayOf(typed));
                           }}
                           onBlur={() => setTyping(false)}>
                    <DateInput className={cx("outlined flex min-h-control w-full items-center rounded-field bg-surface px-2 tabular", invalid || wrong ? "border-danger" : "border-edge")}>
                        {segment => (
                            <DateSegment segment={segment}
                                         className={cx("focus-ring rounded-mark text-center data-focused:bg-main-soft-strong data-placeholder:text-ink-soft",
                                             segment.type === "literal" ? "text-ink-soft" : "flex min-h-target min-w-target items-center justify-center px-1")}/>
                        )}
                    </DateInput>
                    <Holes onHole={hole => give(hole ? null : dayOf(date))}/>
                </DateField>
                {wrong && <FieldError id={limitsId}>{limits}</FieldError>}
                <Calendar {...name} value={dayOf(date) === null ? null : date} focusedValue={shown} onFocusChange={next => setShown(parseDate(next.toString()))}
                          minValue={min ? parseDate(min) : undefined} maxValue={max ? parseDate(max) : undefined} firstDayOfWeek={language === "ar" ? "sat" : "sun"}
                          onChange={next => {
                              const chosen = parseDate(next.toString());
                              show(chosen);
                              give(dayOf(chosen));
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
                                    <CalendarCell date={day}
                                                  className={cx("focus-ring outlined grid min-h-tile cursor-pointer place-items-center rounded-mark border-surface tabular data-hovered:bg-main-soft data-outside-month:invisible data-disabled:cursor-default data-disabled:text-ink-soft data-disabled:line-through data-selected:border-main data-selected:bg-main-soft-strong data-selected:font-number",
                                                      day.toString() === today && "font-number text-main-ink underline")}/>
                                )}
                            </CalendarGridBody>
                        </CalendarGrid>
                    </div>
                </Calendar>
            </div>
        </I18nProvider>
    );
};
