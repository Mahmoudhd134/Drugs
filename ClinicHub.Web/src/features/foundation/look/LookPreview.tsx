import {useMemo, useState} from "react";
import {I18nextProvider, useTranslation} from "react-i18next";
import {useLanguage} from "../../../hooks/useLanguage.ts";
import {createLanguage} from "../../../i18n/index.ts";
import {LANGUAGES, type LanguageCode} from "../../../i18n/languages.ts";
import {Button} from "../../../ui/button/Button.tsx";
import {CalledLine} from "../../../ui/call/CalledLine.tsx";
import {cx} from "../../../ui/cx.ts";
import {ChoiceField} from "../../../ui/field/ChoiceField.tsx";
import {MarkAndName} from "../../../ui/logo/MarkAndName.tsx";
import type {Logo} from "../../../ui/logo/types.ts";
import {StateMark} from "../../../ui/mark/StateMark.tsx";
import type {MarkTone} from "../../../ui/mark/types.ts";
import {UiRoot} from "../../../ui/root/UiRoot.tsx";
import {Words} from "../../../ui/text/Words.tsx";
import {type Held, shadesOf} from "../../../ui/theme/look.ts";
import type {ChosenLook} from "../contract/chosenLook.ts";
import {choiceOf} from "./choice.ts";
import {clinicLetter} from "./letter.ts";

type LookPreviewProps = {
    look: Pick<ChosenLook, "theme" | "color">;
    clinic: { name: string; logo?: Logo };
};

/**
 * A look before it is chosen: a day list of invented people under the clinic's name and logo in their real size, and the
 * sentence that says what became of the colour. It turns between day and night, two screens and two languages by itself; the
 * page round it stays as it is, and nothing in the picture can be pressed.
 */
export const LookPreview = ({look, clinic}: LookPreviewProps) => {
    const {t} = useTranslation();
    const {language: pageLanguage} = useLanguage();
    const [mode, setMode] = useState<Held["mode"]>("light");
    const [size, setSize] = useState<Held["size"]>("computer");
    const [chosenLanguage, setLanguage] = useState<LanguageCode>();
    const language = chosenLanguage ?? pageLanguage;
    const inside = useMemo(() => createLanguage(language), [language]);
    const choice = choiceOf(look);

    return (
        <section aria-label={t("clinicLook.preview.name")} className="flex min-w-0 flex-col gap-4">
            <p aria-live="polite" className="max-w-measure text-ink-soft">{shadesOf(choice).result[pageLanguage]}</p>
            <div className="flex flex-wrap gap-6">
                <ChoiceField
                    label={t("clinicLook.preview.time")} value={mode} onChange={setMode}
                    options={[{value: "light", label: t("clinicLook.preview.day")}, {value: "dark", label: t("clinicLook.preview.night")}]}
                />
                <ChoiceField
                    label={t("clinicLook.preview.screen")} value={size} onChange={setSize}
                    options={[{value: "computer", label: t("clinicLook.preview.computer")}, {value: "phone", label: t("clinicLook.preview.phone")}]}
                />
                <ChoiceField
                    label={t("clinicLook.preview.language")} value={language} onChange={setLanguage}
                    options={LANGUAGES.map(({code, label}) => ({value: code, label}))}
                />
            </div>
            <div inert className={cx("w-full overflow-hidden rounded-inner shadow-raised", size === "phone" && "max-w-panel")}>
                <I18nextProvider i18n={inside}>
                    <UiRoot look={choice} held={{mode, size}}><DayList clinic={clinic} isPhone={size === "phone"}/></UiRoot>
                </I18nextProvider>
            </div>
        </section>
    );
};

const LINES: readonly { person: "alert" | "called" | "paid" | "owed"; tone?: MarkTone }[] = [
    {person: "alert", tone: "danger"}, {person: "called"}, {person: "paid", tone: "paid"}, {person: "owed", tone: "owed"},
];

const DayList = ({clinic: {name, logo}, isPhone}: Pick<LookPreviewProps, "clinic"> & { isPhone: boolean }) => {
    const {t} = useTranslation();
    return (
        <>
            <div className="flex min-h-bar-height items-center bg-bar px-4 text-on-bar">
                <MarkAndName name={name} letter={clinicLetter(name)} logo={logo}/>
            </div>
            <div className="flex flex-col gap-4 p-4">
                <p className="text-title leading-tight font-strong">{t("parts.dayList")}</p>
                <ul className="line-between rounded-surface bg-surface px-4 shadow-raised">
                    {LINES.map(({person, tone}, index) => (
                        <li key={person}>
                            <CalledLine called={person === "called"}>
                                <div className="flex min-h-row-list items-center gap-3 px-2 py-2">
                                    <span className="tabular min-w-tile text-center font-number">{index + 1}</span>
                                    <div className={cx("flex min-w-0 flex-1 gap-x-3 gap-y-1", isPhone ? "flex-col" : "flex-wrap items-center justify-between")}>
                                        <span className="min-w-0 text-strong font-strong wrap-break-word"><Words>{t(`clinicLook.preview.${person}.name`)}</Words></span>
                                        {tone ? <StateMark tone={tone}>{t(`clinicLook.preview.${person}.state`)}</StateMark> : (
                                            <span className="outlined w-fit rounded-mark border-call-edge bg-call px-2 text-support font-label text-on-call">{t("ui.calledNow")}</span>
                                        )}
                                    </div>
                                </div>
                            </CalledLine>
                        </li>
                    ))}
                </ul>
                <div className="flex flex-wrap gap-3">
                    <Button kind="main" onPress={nothing}>{t("clinicLook.preview.mainButton")}</Button>
                    <Button kind="danger" onPress={nothing}>{t("clinicLook.preview.dangerButton")}</Button>
                </div>
            </div>
        </>
    );
};
const nothing = () => undefined;
