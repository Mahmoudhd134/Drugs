import {PERMISSION_GROUPS, PERMISSION_NEEDS, PERMISSION_WORDS, type PermissionGroup, SOLD_GROUPS} from "../access/contract/permissionWords.ts";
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

/** The words by group, in order: the six, the sold features, then those without a group. */
export const groupWords = (words: readonly ClinicWord[]) =>
    [...PERMISSION_GROUPS, ...SOLD_GROUPS, null].map(group => ({group, words: words.filter(word => word.group === group)})).filter(({words: own}) => own.length > 0);

/** What stays held without the word: the rest, with what it needs. */
const without = (definitions: readonly Definition[], held: ReadonlySet<string>, word: ClinicWord) =>
    new Set(withRequirements(definitions, [...held].filter(key => !word.keys.includes(key))));

export type WordState = "ticked" | "part" | "empty";

/** How a word looks comes from the held keys alone. `part`: some of its keys are held that no other permission needs. */
export const stateOfWord = (definitions: readonly Definition[], held: ReadonlySet<string>, word: ClinicWord): WordState => {
    if (word.keys.every(key => held.has(key))) return "ticked";
    const left = without(definitions, held, word);
    return word.keys.some(key => held.has(key) && !left.has(key)) ? "part" : "empty";
};

/**
 * The words that need every key held of this one; none when a key of it is held for itself, or none is held. A ticked word that
 * others need so is locked: unticking it could take nothing away.
 */
export const wordNeededBy = (definitions: readonly Definition[], held: ReadonlySet<string>, word: ClinicWord, words: readonly ClinicWord[]) => {
    const left = without(definitions, held, word);
    if (word.keys.some(key => held.has(key) && !left.has(key))) return [];
    return words.filter(other => other !== word && definitions.some(({key, requires}) =>
        other.keys.includes(key) && held.has(key) && requires.some(needed => word.keys.includes(needed))));
};

/*
 * What was chosen, beside what only came along: the role holds the chosen keys and all they need. It decides what goes when a
 * word is unticked, never how a word looks.
 */

/** The chosen keys of a role as it is opened: those of each word held whole, and those no other held key needs. */
export const chosenOfRole = (definitions: readonly Definition[], held: ReadonlySet<string>, words: readonly ClinicWord[]): string[] => {
    const whole = new Set(words.filter(({keys}) => keys.every(key => held.has(key))).flatMap(({keys}) => keys));
    const needed = new Set(definitions.filter(({key}) => held.has(key)).flatMap(({requires}) => requires));
    return [...held].filter(key => whole.has(key) || !needed.has(key));
};

/** The chosen keys after a press: with all of the word's, or without them when it was ticked. */
export const toggleWord = (definitions: readonly Definition[], chosen: ReadonlySet<string>, word: ClinicWord): string[] => {
    const held = new Set(withRequirements(definitions, chosen));
    return stateOfWord(definitions, held, word) === "ticked"
        ? [...chosen].filter(key => !word.keys.includes(key))
        : [...new Set([...chosen, ...word.keys])];
};
