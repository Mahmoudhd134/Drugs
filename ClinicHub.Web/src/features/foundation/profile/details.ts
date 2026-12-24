import type {ApiErrorItem} from "../../../api/errors.ts";
import type {ClinicProfile, ProfileChanges, ProfileField} from "./api.ts";

/** In the order of the page. */
export const PROFILE_FIELDS = ["shortName", "phone", "address"] as const satisfies readonly ProfileField[];

/** What was typed and isn't saved; a field that isn't here shows its saved value. */
export type Typed = Partial<Record<ProfileField, string>>;
/** The codes of `errors.*`, which the server answers too. */
export type Problem = "invalidText" | "shortNameTooLong" | "clinicPhoneInvalid" | "addressTooLong";
export type Problems = Partial<Record<ProfileField, Problem>>;

/** `FieldLimits` of the API. Spaces around a value don't count. */
const SHORT_NAME_MOST = 30;
const ADDRESS_MOST = 120;
const PHONE_DIGITS = {least: 5, most: 15};
/** Line breaks, control characters and the marks that turn a text round, which nobody sees in what they pasted: `HasInvalidNameCharacter` of the API. */
const UNSEEN = /[\p{Cc}\p{Zl}\p{Zp}\u202A-\u202E\u2066-\u2069]/u;

const isPhone = (value: string) => {
    if (!/^\+?\d+$/.test(value)) return false;
    const digits = value.replace("+", "").length;
    return digits >= PHONE_DIGITS.least && digits <= PHONE_DIGITS.most;
};
type Rule = { problem: Problem; isRight: (value: string) => boolean };
const IS_CLEAN: Rule = {problem: "invalidText", isRight: value => !UNSEEN.test(value)};
/** The first that is broken is told. */
const RULES: Record<ProfileField, readonly Rule[]> = {
    shortName: [IS_CLEAN, {problem: "shortNameTooLong", isRight: value => value.length <= SHORT_NAME_MOST}],
    phone: [{problem: "clinicPhoneInvalid", isRight: value => value === "" || isPhone(value)}],
    address: [IS_CLEAN, {problem: "addressTooLong", isRight: value => value.length <= ADDRESS_MOST}],
};

export const valueOf = (field: ProfileField, profile: ClinicProfile, typed: Typed) => typed[field] ?? profile[field] ?? "";

export const problemOf = (field: ProfileField, value: string): Problem | undefined =>
    RULES[field].find(({isRight}) => !isRight(value.trim()))?.problem;

/** What is wrong with what stands in the fields. */
export const problemsOf = (profile: ClinicProfile, typed: Typed): Problems =>
    Object.fromEntries(PROFILE_FIELDS.map(field => [field, problemOf(field, valueOf(field, profile, typed))]).filter(([, problem]) => problem));

/** The server's refusal, at the fields it is about. */
export const problemsIn = (errors: readonly Pick<ApiErrorItem, "code" | "field">[]): Problems =>
    Object.fromEntries(PROFILE_FIELDS.flatMap(field => {
        const rule = RULES[field].find(({problem}) => errors.some(error => error.code === problem && (error.field ?? field) === field));
        return rule ? [[field, rule.problem]] : [];
    }));
export const countOf = (problems: Problems) => PROFILE_FIELDS.filter(field => problems[field]).length;

/** The fields whose value isn't the saved one, each with the number it was read with. Emptied is a change too. */
export const changesOf = (profile: ClinicProfile, typed: Typed): ProfileChanges =>
    Object.fromEntries(PROFILE_FIELDS
        .map(field => [field, valueOf(field, profile, typed).trim()] as const)
        .filter(([field, value]) => value !== (profile[field] ?? ""))
        .map(([field, value]) => [field, {value, seen: profile.numbers[field]}]));

export const hasAny = (some: object) => Object.keys(some).length > 0;

/** What is still typed after `saved` was saved. */
export const typedAfter = (typed: Typed, saved: ProfileChanges): Typed =>
    Object.fromEntries(Object.entries(typed).filter(([field, value]) => saved[field as ProfileField]?.value !== value.trim()));
