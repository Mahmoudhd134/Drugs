import {useEffect, useState} from "react";
import {useTranslation} from "react-i18next";
import {useLanguage} from "../../hooks/useLanguage.ts";
import {Button} from "../button/Button.tsx";
import {Choices} from "./Choices.tsx";
import {dayAfter, dayInWords} from "./days.ts";
import {DayPickerPlace} from "./DayPickerPlace.tsx";
import {FieldFrame, ReadOnlyField} from "./FieldFrame.tsx";
import {useFieldIds} from "./fieldIds.ts";
import {useGiven} from "./useGiven.ts";
import type {DateFieldProps, Day} from "./types.ts";

type Picker = typeof import("./DayPicker.tsx").DayPicker;
// The typed date and the month are the one big library of the parts: they are fetched by the first date field
let fetched: Picker | undefined;
const fetchPicker = async () => (fetched ??= (await import("./DayPicker.tsx")).DayPicker);

const OTHER = "other";

export const DateField = ({value, onChange, near = [], min, max, today, readOnly, onLeave, ...texts}: DateFieldProps) => {
    const {t} = useTranslation();
    const {language} = useLanguage();
    const ids = useFieldIds(texts);
    const [Picker, setPicker] = useState<Picker | "failed" | undefined>(() => fetched);
    const isFar = (day: Day | null) => day !== null && !near.includes(day);
    const [other, setOther] = useState(() => isFar(value));
    const give = useGiven(value, onChange, day => setOther(isFar(day)));

    const load = () => fetchPicker().then(picker => setPicker(() => picker), () => setPicker("failed"));
    useEffect(() => {
        if (!readOnly && !fetched) void load();
    }, [readOnly]);

    if (readOnly) return <ReadOnlyField {...texts}>{value && dayInWords(value, today, language)}</ReadOnlyField>;

    const nameOf = (day: Day) => day === today ? t("ui.today") : day === dayAfter(today) ? t("ui.tomorrow") : dayInWords(day, today, language);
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
                Picker === "failed" ? <div><Button onPress={load}>{t("ui.tryAgain")}</Button></div>
                    : Picker ? <Picker ids={ids} named={near.length === 0} invalid={Boolean(texts.error)} value={value} onChange={give} min={min} max={max} today={today}/>
                        : <DayPickerPlace/>
            )}
        </FieldFrame>
    );
};
