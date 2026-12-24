import {useEffect, useRef, useState} from "react";
import {useTranslation} from "react-i18next";
import {focusFirstWrong} from "../../../ui/field/focusFirstWrong.ts";
import {phoneInGroups} from "../../../ui/field/digits.ts";
import {TextField} from "../../../ui/field/TextField.tsx";
import {MainButton} from "../../../ui/frame/MainButton.tsx";
import type {Result} from "../../../ui/result/types.ts";
import {Words} from "../../../ui/text/Words.tsx";
import type {Done, Outcome} from "../../../ui/types.ts";
import {Window} from "../../../ui/window/Window.tsx";
import {ConfirmChange} from "../contract/ConfirmChange.tsx";
import type {Attempt} from "../contract/useSaveOnce.ts";
import type {ClinicProfile, ProfileChanges, ProfileField} from "./api.ts";
import {changesOf, countOf, hasAny, PROFILE_FIELDS, problemOf, type Problems, problemsIn, problemsOf, type Typed, typedAfter, valueOf} from "./details.ts";
import {useAskBeforeLeaving} from "./useAskBeforeLeaving.ts";
import type {useClinicProfile} from "./useClinicProfile.ts";

type Props = {
    profile: ClinicProfile;
    saving: ReturnType<typeof useClinicProfile>["saving"];
    onResult: (result: Result | null) => void;
};

/** For whoever may change the details: the three fields and one "Save" that asks first. */
export const ClinicProfileForm = ({profile, onResult, saving}: Props) => {
    const {t} = useTranslation();
    const {save, isSaving, isUnanswered, attemptOf, findOut, forget, latest} = saving;
    const form = useRef<HTMLDivElement>(null);
    const [typed, setTyped] = useState<Typed>({});
    /** The same, for an act that waited while the person went on typing. */
    const typedNow = useRef(typed);
    const [problems, setProblems] = useState<Problems>({});
    /** "Save" was pressed with errors: from then on they are counted at the button. */
    const [isCounted, setIsCounted] = useState(false);
    /** What the window asks about, and the values it says they were. */
    const [asking, setAsking] = useState<Attempt<ProfileChanges> & { before: ClinicProfile } | null>(null);
    /** What is kept by now, for an act that waited: `profile` is what was drawn. */
    const profileNow = () => latest() ?? profile;
    const hasUnsaved = hasAny(changesOf(profile, typed));
    const leaving = useAskBeforeLeaving(hasUnsaved);
    const {isAsking: isLeaving, stay} = leaving;

    // Going back with the window open closes the window alone
    useEffect(() => {
        if (!isLeaving || !asking) return;
        stay();
        if (!isSaving) setAsking(null);
    }, [isLeaving, stay, asking, isSaving]);

    const say = (kind: Result["kind"], text: string, act?: Result["act"]) => onResult({id: crypto.randomUUID(), kind, text, act});
    const keepTyped = (next: Typed) => {
        typedNow.current = next;
        setTyped(next);
    };

    const type = (field: ProfileField, value: string) => {
        keepTyped({...typedNow.current, [field]: value});
        // Told already: it goes as soon as it is right
        if (problems[field]) setProblems(was => ({...was, [field]: problemOf(field, value)}));
    };
    const checkField = (field: ProfileField) => setProblems(was => ({...was, [field]: problemOf(field, valueOf(field, profile, typed))}));
    const showProblems = (found: Problems): Outcome => {
        setProblems(found);
        setIsCounted(true);
        focusFirstWrong(form.current);
        return "notDone";
    };
    const saySaved = (changes: ProfileChanges) => {
        keepTyped(typedAfter(typedNow.current, changes));
        say("done", t("clinicProfile.saved"));
    };

    const openWindow = (): Outcome => {
        const before = profileNow();
        const found = problemsOf(before, typedNow.current);
        if (hasAny(found)) return showProblems(found);
        const changes = changesOf(before, typedNow.current);
        setIsCounted(false);
        if (hasAny(changes)) setAsking({...attemptOf(changes), before});
        return "opened";
    };
    /** The save before this one got no answer: what the window would call the value now may be older than that save. */
    const findOutFirst = async (): Promise<Outcome> => {
        const last = await findOut();
        if (last?.answer === "unknown") {
            sayUnknown();
            // Nothing was sent by this press: it can be pressed again at once
            return "notDone";
        }
        if (last?.answer === "saved") saySaved(last.changes);
        if (last?.answer === "notSaved") {
            if (hasAny(changesOf(profileNow(), typedNow.current))) onResult(null);
            else {
                forget();
                say("failed", t("confirmChange.notDone"));
            }
        }
        return openWindow();
    };
    const ask = (): Outcome | Promise<Outcome> => {
        const found = problemsOf(profile, typed);
        if (hasAny(found)) return showProblems(found);
        return isUnanswered ? findOutFirst() : openWindow();
    };
    /** For a result that stays while the person goes on typing. */
    const latestAsk = useRef(ask);
    useEffect(() => {
        latestAsk.current = ask;
    });

    const checkNow = async (): Promise<Done> => {
        const last = await findOut();
        if (last?.answer === "unknown") return sayUnknown();
        if (last?.answer === "notSaved") say("failed", t("confirmChange.notDone"), {onPress: () => latestAsk.current()});
        if (last?.answer === "saved") saySaved(last.changes);
    };
    const sayUnknown = (): Done => {
        say("unknown", t("confirmChange.unknown"), {onPress: checkNow});
        return "unknown";
    };

    const change = async (attempt: Attempt<ProfileChanges>): Promise<Done> => {
        // What the last one said is no longer about this one
        onResult(null);
        const answer = await save(attempt);
        if (answer === "unknown") {
            setAsking(null);
            return sayUnknown();
        }
        if (answer === "saved") {
            saySaved(attempt.changes);
            return;
        }
        const refused = problemsIn(answer.errors);
        const isRefusedBy = (code: string) => answer.errors.some(error => error.code === code);
        const reason = isRefusedBy("changedByOther") ? t("errors.changedByOther") : isRefusedBy("forbidden") ? t("clinicProfile.notAllowed") : undefined;
        if (hasAny(refused)) {
            setAsking(null);
            showProblems(refused);
        } else if (reason) {
            // Pressing again there would only fail again
            setAsking(null);
            say("failed", reason);
        }
        return "notDone";
    };

    const written = (field: ProfileField, value: string | null) => !value ? t("clinicProfile.noValue") : field === "phone" ? phoneInGroups(value) : value;
    return (
        <div ref={form} className="flex flex-col gap-6 rounded-surface bg-surface p-4 shadow-raised tablet:p-6">
            <TextField label={t("clinicProfile.fullName")} readOnly value={profile.name} onChange={() => undefined}/>
            {PROFILE_FIELDS.map(field => {
                const problem = problems[field];
                return (
                    <TextField
                        key={field}
                        label={t(`clinicProfile.${field}`)}
                        help={field === "shortName" ? t("clinicProfile.shortNameHelp") : undefined}
                        kind={field === "phone" ? "phone" : "text"}
                        keepsLetters
                        error={problem && t(`errors.${problem}`)}
                        value={valueOf(field, profile, typed)}
                        onChange={value => type(field, value)}
                        onLeave={() => checkField(field)}
                    />
                );
            })}
            <p className="text-support text-ink-soft"><Words>{t("clinicProfile.whereShown")}</Words></p>
            <MainButton
                width="form"
                // An unanswered save is still to be found out, also once its values were typed back
                disabledReason={hasUnsaved || isUnanswered ? undefined : t("ui.nothingChanged")}
                problems={isCounted ? countOf(problems) : 0}
                onPress={ask}
            >
                {t("clinicProfile.save")}
            </MainButton>
            <ConfirmChange
                open={asking !== null}
                onClose={() => setAsking(null)}
                title={t("clinicProfile.confirm.title")}
                changes={asking ? PROFILE_FIELDS.flatMap(field => {
                    const next = asking.changes[field];
                    return next ? [{name: t(`clinicProfile.${field}`), from: written(field, asking.before[field]), to: written(field, next.value)}] : [];
                }) : []}
                act={{label: t("clinicProfile.confirm.act"), onPress: () => asking ? change(asking) : "notDone"}}
            >
                {t("clinicProfile.confirm.effect")}
            </ConfirmChange>
            <Window
                open={isLeaving && !asking}
                onClose={stay}
                title={t("clinicProfile.leave.title")}
                act={{label: t("clinicProfile.leave.act"), danger: true, onPress: () => {
                    leaving.leave();
                    return "opened";
                }}}
            >
                {t("clinicProfile.leave.text")}
            </Window>
        </div>
    );
};
