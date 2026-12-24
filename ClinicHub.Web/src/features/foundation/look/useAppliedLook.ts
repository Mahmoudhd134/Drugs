import {useEffect, useState} from "react";
import {useLocation, useNavigationType} from "react-router-dom";
import type {MarkProps} from "../../../ui/logo/types.ts";
import type {LookChoice} from "../../../ui/theme/look.ts";
import type {ChosenLook} from "../contract/chosenLook.ts";
import {choiceOf, isSameChoice, OURS} from "./choice.ts";
import {firstPaint} from "./firstPaint.ts";
import {keepLook, readLook} from "./kept.ts";
import {clinicLetter} from "./letter.ts";
import {lookKey, seenKey} from "./storage.ts";
import {useClinicLogo} from "./useClinicLogo.ts";

/** An answer that carries the context the person is in, whichever it is; none yet. */
type Answer = { type?: string; look?: ChosenLook | null } | null | undefined;

export type LookSource = {
    clinicId: number;
    clinicName: string;
    /** Who the sentence is for; unknown for a moment after the first answer. */
    personId: number | undefined;
    /** Everything that says what the look is now: the session's context and `/me`'s. */
    answers: readonly Answer[];
};

type WithLogo = LookChoice & { logoId: string | null };
const withLogo = (look: ChosenLook | null | undefined): WithLogo => ({...choiceOf(look), logoId: look?.logoId ?? null});
const isSame = (a: WithLogo, b: WithLogo) => isSameChoice(a, b) && a.logoId === b.logoId;

/** The answers come at their own times: the one that changed last is right. */
const useNewest = (answers: readonly Answer[]): WithLogo => {
    const [known, setKnown] = useState(() => {
        const looks = answers.map(answer => answer ? withLogo(answer.look) : undefined);
        return {looks, newest: looks.find(Boolean) ?? withLogo(null)};
    });
    const looks = answers.map((answer, index) => answer ? withLogo(answer.look) : known.looks[index]);
    const changed = looks.find((look, index) => look && !(known.looks[index] && isSame(look, known.looks[index])));
    if (!changed) return known.newest;
    setKnown({looks, newest: changed});
    return changed;
};

/**
 * What the first screen starts with: what was drawn before the application stays, whatever came meanwhile. `isStandIn`: it isn't
 * the look the clinic has now, so whoever sees it here for the first time hasn't seen the clinic's look.
 */
const startOf = (clinicId: number, newest: WithLogo): { look: WithLogo; isStandIn: boolean } => {
    const painted = firstPaint();
    const first = painted?.state === "ours" ? OURS
        : painted?.state === "kept" && painted.clinicId === String(clinicId) ? choiceOf(painted) : newest;
    return {look: {...first, logoId: newest.logoId}, isStandIn: !isSameChoice(first, newest)};
};

export type AppliedLook = {
    choice: LookChoice;
    mark: MarkProps;
    /** The look changed since this person last saw it here: to say so, once. A new number is a new change. */
    changed: number | null;
};

/**
 * The look on this screen. One that comes meanwhile is kept at once and applied with the next address, together with its logo;
 * an address that only replaces another (a redirect) is still the same screen. For one clinic: another one mounts it anew.
 */
export const useAppliedLook = ({clinicId, clinicName, personId, answers}: LookSource): AppliedLook => {
    const {pathname} = useLocation();
    const isRedirect = useNavigationType() === "REPLACE";
    const newest = useNewest(answers);
    const [screen, setScreen] = useState(() => ({number: 1, pathname, ...startOf(clinicId, newest)}));
    if (screen.pathname !== pathname) {
        // While drawing, so the new screen is never seen in the former look
        setScreen(isRedirect ? {...screen, pathname} : {number: screen.number + 1, pathname, look: newest, isStandIn: false});
    }

    useEffect(() => keepLook(lookKey(clinicId), {theme: newest.theme, colour: newest.colour}), [clinicId, newest.theme, newest.colour]);

    const [changed, setChanged] = useState<number | null>(null);
    const {number, isStandIn, look: {theme, colour, logoId}} = screen;
    useEffect(() => {
        if (personId === undefined || isStandIn) return;
        const key = seenKey(clinicId, personId);
        const seen = readLook(key);
        const shown = {theme, colour};
        if (seen && isSameChoice(seen, shown)) return;
        keepLook(key, shown);
        if (seen) setChanged(number);
    }, [clinicId, personId, isStandIn, theme, colour, number]);

    return {
        choice: {theme, colour},
        mark: {name: clinicName, letter: clinicLetter(clinicName), logo: useClinicLogo(logoId)},
        changed: changed === number ? changed : null,
    };
};
