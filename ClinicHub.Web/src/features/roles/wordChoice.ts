import {PERMISSION_GROUPS, PERMISSION_NEEDS, PERMISSION_WORDS, type PermissionGroup} from "../access/contract/permissionWords.ts";
import {withRequirements} from "./permissionChoice.ts";

/**
 * The role editor's rules where a clinic reads its permissions in words (a trial clinic). The role still holds keys; a word is
 * ticked when all of its keys are held.
 */

/** A permission as the rules of permissionChoice.ts take it. */
export type Definition = Parameters<typeof withRequirements>[0][number];
/** A word of this clinic. `group` is null for a key no word stands for: it is still shown, by its own label. */
export type ClinicWord = { name: string; group: PermissionGroup | null; keys: readonly string[] };

/**
 * The clinic's words, in their order, from the permissions its Owner holds; null in an ordinary clinic, whose Owner holds
 * the permissions of the catalog and nothing else.
 */
export const wordsOfClinic = (catalog: readonly Definition[], ownerKeys: readonly string[]): ClinicWord[] | null => {
    if (ownerKeys.every(key => catalog.some(definition => definition.key === key))) return null;
    const words = PERMISSION_WORDS.filter(({keys}) => keys.some(key => ownerKeys.includes(key)));
    const inWords = new Set<string>(words.flatMap(({keys}) => keys));
    return [...words, ...ownerKeys.filter(key => !inWords.has(key)).map(key => ({name: key, group: null, keys: [key]}))];
};

/** The clinic's permissions with what each needs, in the Owner's order. */
export const definitionsOfClinic = (catalog: readonly Definition[], ownerKeys: readonly string[]): Definition[] => {
    const needs: Partial<Record<string, readonly string[]>> = PERMISSION_NEEDS;
    return ownerKeys.map(key => catalog.find(definition => definition.key === key)
        ?? {key, module: "", resource: key.split(".")[0], action: key.split(".")[1] ?? "", requires: [...needs[key] ?? []]});
};

/** The words by group, in order; those without a group last. */
export const groupWords = (words: readonly ClinicWord[]) =>
    [...PERMISSION_GROUPS, null].map(group => ({group, words: words.filter(word => word.group === group)})).filter(({words: own}) => own.length > 0);

/** `held` without the word, but with what the rest of it needs. */
const without = (definitions: readonly Definition[], held: ReadonlySet<string>, word: ClinicWord) =>
    withRequirements(definitions, [...held].filter(key => !word.keys.includes(key)));

export type WordState = "ticked" | "part" | "empty";

/** `part`: the role was given some of the word's keys, more than its other permissions need by themselves. */
export const stateOfWord = (definitions: readonly Definition[], held: ReadonlySet<string>, word: ClinicWord): WordState => {
    if (word.keys.every(key => held.has(key))) return "ticked";
    const needed = new Set(without(definitions, held, word));
    return word.keys.some(key => held.has(key) && !needed.has(key)) ? "part" : "empty";
};

/** The words that need this one: while there are any it stays ticked. */
export const wordNeededBy = (definitions: readonly Definition[], held: ReadonlySet<string>, word: ClinicWord, words: readonly ClinicWord[]) => {
    const left = new Set(without(definitions, held, word));
    if (!word.keys.every(key => held.has(key) && left.has(key))) return [];
    return words.filter(other => other !== word && definitions.some(({key, requires}) =>
        other.keys.includes(key) && held.has(key) && requires.some(needed => word.keys.includes(needed))));
};

/** Ticks the whole word with what it needs, or takes it away; what another one needs stays. */
export const toggleWord = (definitions: readonly Definition[], held: ReadonlySet<string>, word: ClinicWord): string[] =>
    stateOfWord(definitions, held, word) === "ticked"
        ? without(definitions, held, word)
        : withRequirements(definitions, [...held, ...word.keys]);
