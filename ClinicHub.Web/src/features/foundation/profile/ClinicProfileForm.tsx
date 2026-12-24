import {useEffect, useRef, useState} from "react";
import {useTranslation} from "react-i18next";
import {Button} from "../../../ui/button/Button.tsx";
import {focusFirstWrong} from "../../../ui/field/focusFirstWrong.ts";
import {TextField} from "../../../ui/field/TextField.tsx";
import type {Result} from "../../../ui/result/types.ts";
import {Words} from "../../../ui/text/Words.tsx";
import type {Done, Outcome} from "../../../ui/types.ts";
import {Window} from "../../../ui/window/Window.tsx";
import {ConfirmChange} from "../contract/ConfirmChange.tsx";
import type {ClinicProfile, ProfileField} from "./api.ts";
import {changesOf, hasAny, isSame, PROFILE_FIELDS, problemOf, type Problems, problemsIn, problemsOf, type Typed, typedAfter, valueOf} from "./details.ts";
import {useAskBeforeLeaving} from "./useAskBeforeLeaving.ts";
import type {Attempt, useClinicProfile} from "./useClinicProfile.ts";

type Props = Pick<ReturnType<typeof useClinicProfile>, "save" | "isSaving" | "check"> & {
    profile: ClinicProfile;
    onResult: (result: Result | null) => void;
};

export const ClinicProfileForm = ({profile, onResult, save, isSaving, check}: Props) => {
    const {t} = useTranslation();
    const form = useRef<HTMLDivElement>(null);
    const [typed, setTyped] = useState<Typed>({});
    const [problems, setProblems] = useState<Problems>({});
    /** What the window asks about. */
    const [asking, setAsking] = useState<Attempt | null>(null);
    /** It got no answer, so it may be done: the same again goes under the same id, and never saves twice. */
    const unanswered = useRef<Attempt | null>(null);
    const changes = changesOf(profile, typed);
    const hasUnsaved = hasAny(changes);
    const leaving = useAskBeforeLeaving(hasUnsaved);
    const isLeaving = leaving.state === "blocked";

    // Going back with the window open closes the window alone
    useEffect(() => {
        if (leaving.state !== "blocked" || !asking) return;
        leaving.reset();
        if (!isSaving) setAsking(null);
    }, [leaving, asking, isSaving]);

    const say = (kind: Result["kind"], text: string, act?: Result["act"]) => onResult({id: crypto.randomUUID(), kind, text, act});

    const type = (field: ProfileField, value: string) => {
        setTyped(was => ({...was, [field]: value}));
        // Told already: it goes as soon as it is right
        if (problems[field]) setProblems(was => ({...was, [field]: problemOf(field, value)}));
    };
    const checkField = (field: ProfileField) => setProblems(was => ({...was, [field]: problemOf(field, valueOf(field, profile, typed))}));
    const showProblems = (found: Problems) => {
        setProblems(found);
        focusFirstWrong(form.current);
    };

    const ask = (): Outcome => {
        if (!hasUnsaved) return "opened";
        const found = problemsOf(profile, typed);
        if (hasAny(found)) {
            showProblems(found);
            return "notDone";
        }
        const last = unanswered.current;
        setAsking({operation: last && isSame(last.changes, changes) ? last.operation : crypto.randomUUID(), changes, before: profile});
        return "opened";
    };
    /** For a result that stays while the person goes on typing. */
    const latestAsk = useRef(ask);
    useEffect(() => {
        latestAsk.current = ask;
    });

    const checkNow = async (attempt: Attempt): Promise<Done> => {
        const found = await check(attempt);
        if (found === "unknown") return sayUnknown(attempt);
        if (found === "notSaved") {
            say("failed", t("confirmChange.notDone"), {onPress: () => latestAsk.current()});
            return;
        }
        unanswered.current = null;
        setTyped(was => typedAfter(was, attempt.changes));
        say("done", t("clinicProfile.saved"));
    };
    const sayUnknown = (attempt: Attempt): Done => {
        say("unknown", t("confirmChange.unknown"), {onPress: () => checkNow(attempt)});
        return "unknown";
    };

    const change = async (attempt: Attempt): Promise<Done> => {
        // What the last one said is no longer about this one
        onResult(null);
        const answer = await save(attempt);
        if (answer === "unknown") {
            unanswered.current = attempt;
            setAsking(null);
            return sayUnknown(attempt);
        }
        if (answer === "saved") {
            unanswered.current = null;
            setTyped(was => typedAfter(was, attempt.changes));
            say("done", t("clinicProfile.saved"));
            return;
        }
        unanswered.current = null;
        const refused = problemsIn(answer.codes);
        const reason = answer.codes.includes("changedByOther") ? t("errors.changedByOther")
            : answer.codes.includes("forbidden") ? t("clinicProfile.notAllowed") : undefined;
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

    const written = (value: string | null | undefined) => value || t("clinicProfile.noValue");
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
                        error={problem && t(`errors.${problem}`)}
                        value={valueOf(field, profile, typed)}
                        onChange={value => type(field, value)}
                        onLeave={() => checkField(field)}
                    />
                );
            })}
            <p className="text-support text-ink-soft"><Words>{t("clinicProfile.whereShown")}</Words></p>
            <Button kind="main" size="big" disabledReason={hasUnsaved ? undefined : t("ui.nothingChanged")} onPress={ask}>{t("clinicProfile.save")}</Button>
            <ConfirmChange
                open={asking !== null}
                onClose={() => setAsking(null)}
                title={t("clinicProfile.confirm.title")}
                changes={asking ? PROFILE_FIELDS.flatMap(field => {
                    const next = asking.changes[field];
                    return next ? [{name: t(`clinicProfile.${field}`), from: written(asking.before[field]), to: written(next.value)}] : [];
                }) : []}
                act={{label: t("clinicProfile.confirm.act"), onPress: () => asking ? change(asking) : "notDone"}}
            >
                {t("clinicProfile.confirm.effect")}
            </ConfirmChange>
            <Window
                open={isLeaving && !asking}
                onClose={() => leaving.reset?.()}
                title={t("clinicProfile.leave.title")}
                act={{label: t("clinicProfile.leave.act"), danger: true, onPress: () => {
                    leaving.proceed?.();
                    return "opened";
                }}}
            >
                {t("clinicProfile.leave.text")}
            </Window>
        </div>
    );
};
