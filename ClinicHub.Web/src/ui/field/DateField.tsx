import {useEffect, useState} from "react";
import {useTranslation} from "react-i18next";
import {useLanguage} from "../../hooks/useLanguage.ts";
import {Button} from "../button/Button.tsx";
import {Choices} from "./Choices.tsx";
import {dayAfter, dayInWords, dayOf} from "./days.ts";
import {DayPickerPlace} from "./DayPickerPlace.tsx";
import {FieldFrame, ReadOnlyField} from "./FieldFrame.tsx";
import {useFieldIds} from "./fieldIds.ts";
import {useGiven} from "./useGiven.ts";
import type {Outcome} from "../types.ts";
import type {DateFieldProps, Day} from "./types.ts";

type Picker = typeof import("./DayPicker.tsx").DayPicker;
// The typed date and the month are the one big library of the parts: they are fetched by the first date field
let fetched: Picker | undefined;
const fetchPicker = async () => (fetched ??= (await import("./DayPicker.tsx")).DayPicker);

/** What the page gave, if it is a day. At run time it may be anything: nothing is shown for it then, and it is reported. */
const useDays = ({value, near = [], min, max, today}: Pick<DateFieldProps, "value" | "near" | "min" | "max" | "today">) => {
    const wrong = Object.entries({value, min, max, today, near})
        .filter(([, days]) => [days].flat().some(day => day !== null && day !== undefined && dayOf(day) === null)).map(([name]) => name).join(", ");
    useEffect(() => {
        if (wrong) reportError(new Error(`DateField: not a day in ${wrong}`));
    }, [wrong]);
    const known = (day: Day | null | undefined) => day ? dayOf(day) : null;
    return {value: known(value), near: near.filter(known), min: known(min) ?? undefined, max: known(max) ?? undefined, today: known(today)};
};

const OTHER = "other";

export const DateField = ({value: givenValue, onChange, near: givenNear, min: givenMin, max: givenMax, today: givenToday, readOnly, onLeave, ...texts}: DateFieldProps) => {
    const {value, near, min, max, today} = useDays({value: givenValue, near: givenNear, min: givenMin, max: givenMax, today: givenToday});
    const {t} = useTranslation();
    const {language} = useLanguage();
    const ids = useFieldIds(texts);
    const [Picker, setPicker] = useState<Picker | undefined>(() => fetched);
    const [failures, setFailures] = useState(0);
    const isFar = (day: Day | null) => day !== null && !near.includes(day);
    const [other, setOther] = useState(() => isFar(value));
    const give = useGiven(value, onChange, day => setOther(isFar(day)));

    const load = () => fetchPicker().then((picker): Outcome => setPicker(() => picker), (): Outcome => {
        setFailures(count => count + 1);
        return "notDone";
    });
    useEffect(() => {
        if (!readOnly && !fetched) void load();
    }, [readOnly]);

    if (readOnly) return <ReadOnlyField {...texts}>{value && dayInWords(value, today, language)}</ReadOnlyField>;

    const nameOf = (day: Day) => day === today ? t("ui.today") : today && day === dayAfter(today) ? t("ui.tomorrow") : dayInWords(day, today, language);
    return (
        <FieldFrame ids={ids} group {...texts} onLeave={onLeave}>
            {near.length > 0 && (
                <Choices ids={ids} invalid={Boolean(texts.error)}
                         options={[...near.map(day => ({value: day, label: nameOf(day)})), {value: OTHER, label: t("ui.anotherDay")}]}
                         value={other ? OTHER : value}
                         onChange={choice => {
                             setOther(choice === OTHER);
                             // The day chosen before isn't the other day: it would be booked unnoticed
                             give(choice === OTHER ? null : choice);
                         }}/>
            )}
            {(other || near.length === 0) && (
                Picker ? <Picker ids={ids} named={near.length === 0} invalid={Boolean(texts.error)} value={value} onChange={give} min={min} max={max} today={today}/>
                    : failures === 0 ? <DayPickerPlace hasMonth={value === null}/> : (
                        <div className="flex flex-col items-start gap-2">
                            {/* Written anew at each failure, so that it is read out again */}
                            <p role="alert"><span key={failures}>{t("ui.noCalendar")}</span></p>
                            <Button onPress={load}>{t("ui.tryAgain")}</Button>
                        </div>
                    )
            )}
        </FieldFrame>
    );
};
