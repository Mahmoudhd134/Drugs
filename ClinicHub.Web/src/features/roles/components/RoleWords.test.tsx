import {describe, expect, test} from "vitest";
import {screen, waitFor, within} from "@testing-library/react";
import {http, HttpResponse} from "msw";
import fixtureText from "../../../../../tests/fixtures/permissions.json?raw";
import {ALL_PERMISSIONS, anOwnerRole, api, aRole, fillIn, recordRequests, server} from "../../../test";
import {defaultRoles, openRolesTab, roleRow} from "../../../test/pages/rolesTab.ts";
import ar from "../../../i18n/locales/ar/index.ts";
import en from "../../../i18n/locales/en/index.ts";
import type {Role} from "../types.ts";

// A role in the clinic's words, and an ordinary clinic's editor beside it: docs/features/foundation/tech.md "The role editor of a
// trial clinic", business.md «القواعد التشغيلية». The words, their groups, keys and ready roles: tests/fixtures/permissions.json.

type Word = { group: string; keys: string[]; suggestedFor: string[] };
const {keys: KEYS, words: WORDS} = JSON.parse(fixtureText) as { keys: string[]; words: Word[] };
const LOCALES = {ar, en};
type Lang = keyof typeof LOCALES;

const OLDER_WORDS: Record<string, string> = {
    "drugs.list": "managesDrugs", "protocols.list": "managesProtocols", "prescriptions.create": "writesPrescriptions",
};
const textAt = (lang: Lang, key: string) => {
    const text = key.split(".").reduce<unknown>((at, name) => (at as Record<string, unknown> | undefined)?.[name], LOCALES[lang]);
    if (typeof text !== "string") throw new Error(`No ${lang} text ${key}`);
    return text;
};
const wordText = (lang: Lang, {keys: [first]}: Word) => textAt(lang, first in OLDER_WORDS ? `permissionWords.${OLDER_WORDS[first]}` : `permissions.${first}`);
/** The word of a key, as it is read. */
const say = (lang: Lang, key: string) => wordText(lang, WORDS.find(({keys}) => keys.includes(key))!);
const keysOf = (role: string) => WORDS.filter(({suggestedFor}) => suggestedFor.includes(role)).flatMap(({keys}) => keys);

/** After the 35 of the base: a sold feature's words, under its name. */
const SOLD = {
    ar: {feature: "الموظفون والصلاحيات", words: ["يضيف موظفًا", "يغيّر وظيفة موظف", "ينشئ وظيفة ويعدّل صلاحياتها"]},
    en: {feature: "Staff and permissions", words: ["Add a staff member", "Change a staff member's job", "Make a job and edit its permissions"]},
};
const ALL_WORDS = 38;

const PICKED = {ar: (n: number, of: number) => `المختار: ${n} من ${of}.`, en: (n: number, of: number) => `Selected: ${n} of ${of}.`};
const PART = {ar: "للدور جزء من هذه الصلاحية. اخترها لتعطيه كلها.", en: "The role has a part of this. Tick it to give all of it."};
const SAVE = {ar: "حفظ", en: "Save"};
const DRUG_KEYS = ["drugs.list", "drugs.details", "drugs.create", "drugs.update", "drugs.delete"];

/** The roles tab of a trial clinic: its Owner holds every registered key. */
const openTrial = (roles: Role[], lang: Lang, ownerKeys = KEYS) => openRolesTab([anOwnerRole({permissions: [...ownerKeys]}), ...roles], {lang});

/** The editor of the role named `name`, or of a new one. */
const openEditor = async (user: Awaited<ReturnType<typeof openRolesTab>>["user"], lang: Lang, name?: string) => {
    await user.click(name === undefined ? screen.getByRole("button", {name: lang === "ar" ? "دور جديد" : "New role"})
        : within(roleRow(name)).getByRole("button", {name: lang === "ar" ? /^تعديل/ : /^Edit/}));
    const dialog = await screen.findByRole("dialog");
    const boxes = await within(dialog).findAllByRole("checkbox");
    const box = (text: string) => within(dialog).getByRole("checkbox", {name: text});
    return {dialog, boxes, box, save: () => user.click(within(dialog).getByRole("button", {name: SAVE[lang]}))};
};

/** Records the keys a save sends; the answer is the role as sent. */
const recordSaves = () => {
    const answer = async ({request}: { request: Request }) => {
        const body = await request.json() as { name: string; permissions: string[] };
        return HttpResponse.json(aRole(body));
    };
    server.use(http.post(api("/admin/clinics/:id/roles"), answer), http.put(api("/admin/clinics/:id/roles/:role"), answer));
    const recorded = recordRequests();
    return async () => {
        await waitFor(() => expect(recorded.writes()).toHaveLength(1));
        return [...(recorded.writes()[0].body as { permissions: string[] }).permissions].sort();
    };
};

describe.each(["ar", "en"] as const)("a role in the words of a trial clinic (%s) @area:access", lang => {
    test("the ready Doctor: the 35 words by group, in their order, 23 of them ticked @ACT-024", async () => {
        const {user} = await openTrial([aRole({name: "Doctor", permissions: keysOf("Doctor")})], lang);
        const {dialog, boxes} = await openEditor(user, lang, "Doctor");
        const groups = [...new Set(WORDS.map(({group}) => group))];
        expect(groups).toHaveLength(6);
        const regions = within(dialog).getAllByRole("region").slice(0, 6);
        expect(regions.map(region => within(region).getByRole("heading").textContent)).toEqual(groups.map(group => textAt(lang, `permissionGroups.${group}`)));
        regions.forEach((region, at) => {
            const own = WORDS.filter(({group}) => group === groups[at]);
            const shown = within(region).getAllByRole("checkbox");
            expect(shown).toHaveLength(own.length);
            shown.forEach((box, index) => expect(box).toHaveAccessibleName(wordText(lang, own[index])));
        });
        expect(boxes).toHaveLength(ALL_WORDS);
        expect(boxes.slice(0, 35).map(box => (box as HTMLInputElement).checked)).toEqual(WORDS.map(({suggestedFor}) => suggestedFor.includes("Doctor")));
        expect(dialog).toHaveTextContent(PICKED[lang](23, ALL_WORDS));
    });

    test("the list says how many words a role has and names their groups @ACT-024", async () => {
        await openTrial([aRole({name: "Assistant", permissions: keysOf("Assistant")}), aRole({name: "Everything", permissions: [...KEYS]})], lang);
        await waitFor(() => expect(roleRow("Assistant")).toHaveTextContent(lang === "ar"
            ? "5 صلاحيات: الزيارة، الملفات، الروشتة والمطبوعات، الحجز والدور"
            : "5 permissions: Visit, Files, Prescription and printouts, Booking and queue"));
        expect(roleRow("Everything")).toHaveTextContent(lang === "ar" ? "كل الصلاحيات" : "All permissions");
    });

    test.each([
        ["one word", ["drugs.list", "drugs.details"], ["prescriptionsAndPrintouts"]],
        ["two words of one group", ["drugs.list", "drugs.details", "protocols.list", "protocols.details"], ["prescriptionsAndPrintouts"]],
    ])("in the list a role with only a part of %s says so and names the group once @ACT-072", async (_what, permissions, groups) => {
        await openTrial([aRole({name: "Viewer", permissions})], lang);
        const names = groups.map(group => textAt(lang, `permissionGroups.${group}`)).join(lang === "ar" ? "، " : ", ");
        await waitFor(() => expect(within(roleRow("Viewer")).getByText(
            lang === "ar" ? `جزء من صلاحية فقط: ${names}` : `Only part of a permission: ${names}`)).toBeInTheDocument());
    });

    test("in the list a role with whole words and parts of others counts and names the whole ones only @ACT-072", async () => {
        await openTrial([
            aRole({name: "One whole", permissions: ["patients.list", "drugs.list", "drugs.details"]}),
            aRole({name: "Two whole", permissions: ["patients.list", "files.upload", "protocols.list", "protocols.details"]}),
            aRole({name: "A needed key", permissions: ["drugs.list", "prescriptions.create"]}),
        ], lang);
        const line = async (role: string, words: string) =>
            waitFor(() => expect(within(roleRow(role)).getByText(words), role).toBeInTheDocument());
        await line("One whole", lang === "ar" ? "صلاحية واحدة: المرضى" : "1 permission: Patients");
        await line("Two whole", lang === "ar" ? "صلاحيتان: المرضى، الملفات" : "2 permissions: Patients, Files");
        await line("A needed key", lang === "ar" ? "صلاحية واحدة: الروشتة والمطبوعات" : "1 permission: Prescription and printouts");
    });

    test("ticking a word ticks what it needs, which is locked and says by whom @ACT-024", async () => {
        const {user} = await openTrial([], lang);
        const {dialog, box} = await openEditor(user, lang);
        const [books, list] = [say(lang, "bookings.edit"), say(lang, "bookings.dayList")];
        await user.click(box(books));
        expect(box(books)).toBeChecked();
        expect(box(list)).toBeChecked();
        expect(box(list)).toHaveAccessibleDescription(`${lang === "ar" ? "مطلوبة لـ: " : "Needed by: "}${books}`);
        expect(dialog).toHaveTextContent(PICKED[lang](2, ALL_WORDS));

        await user.click(box(list));
        expect(box(list), "locked").toBeChecked();
        await user.click(box(books));
        expect(box(list), "it came with the other alone").not.toBeChecked();
        expect(dialog).toHaveTextContent(PICKED[lang](0, ALL_WORDS));
    });

    test("a word ticked by hand, or that another ticked word needs, stays when the one beside it goes @ACT-066", async () => {
        const {user} = await openTrial([], lang);
        const {box} = await openEditor(user, lang);
        const [books, moves, list] = [say(lang, "bookings.edit"), say(lang, "bookings.queue"), say(lang, "bookings.dayList")];
        await user.click(box(list));
        await user.click(box(books));
        await user.click(box(books));
        expect(box(list), "ticked by hand").toBeChecked();

        await user.click(box(list));
        expect(box(list)).not.toBeChecked();
        await user.click(box(books));
        await user.click(box(moves));
        await user.click(box(books));
        expect(box(list), "still needed").toBeChecked();
        await user.click(box(moves));
        expect(box(list), "needed by nobody").not.toBeChecked();
    });

    test("ticked and unticked again, a word leaves nothing behind, and no word half ticked @ACT-066", async () => {
        const saved = recordSaves();
        const {user} = await openTrial([aRole({name: "Viewer", permissions: ["patients.list"]})], lang);
        const {dialog, boxes, box, save} = await openEditor(user, lang, "Viewer");
        const writes = say(lang, "prescriptions.create");
        await user.click(box(writes));
        expect(box(writes)).toBeChecked();
        await user.click(box(writes));
        for (const one of boxes) expect(one).not.toBePartiallyChecked();
        expect(dialog).toHaveTextContent(PICKED[lang](1, ALL_WORDS));
        await save();
        expect(await saved()).toEqual(["patients.list"]);
    });

    test("a word whose keys were ticked for themselves keeps them all when the word that needs one goes @ACT-066", async () => {
        const saved = recordSaves();
        const {user} = await openTrial([aRole({name: "Viewer", permissions: ["patients.list"]})], lang);
        const {box, save} = await openEditor(user, lang, "Viewer");
        const [writes, drugs] = [say(lang, "prescriptions.create"), say(lang, "drugs.list")];
        await user.click(box(writes));
        await user.click(box(drugs));
        await user.click(box(writes));
        expect(box(drugs)).toBeChecked();
        await save();
        expect(await saved()).toEqual([...DRUG_KEYS, "patients.list"].sort());
    });

    test("unticked while another word needs one of its keys, a word keeps that key alone, stands empty and names the other; a press gives it whole @ACT-067", async () => {
        const saved = recordSaves();
        const {user} = await openTrial([aRole({name: "Writer", permissions: [...DRUG_KEYS, "prescriptions.create"]})], lang);
        const {box, save} = await openEditor(user, lang, "Writer");
        const [writes, drugs] = [say(lang, "prescriptions.create"), say(lang, "drugs.list")];
        expect(box(drugs)).toBeChecked();
        const shouldBeEmpty = () => {
            expect(box(drugs)).not.toBeChecked();
            expect(box(drugs)).not.toBePartiallyChecked();
            expect(box(drugs)).toHaveAccessibleDescription(expect.stringContaining(writes));
        };
        await user.click(box(drugs));
        shouldBeEmpty();
        expect(box(writes)).toBeChecked();
        await user.click(box(drugs));
        expect(box(drugs), "a press gives it whole").toBeChecked();
        await user.click(box(drugs));
        shouldBeEmpty();
        await save();
        expect(await saved()).toEqual(["drugs.list", "prescriptions.create"]);
    });

    test("in a role saved earlier the same keys look the same, and a press gives the whole word @ACT-067", async () => {
        const saved = recordSaves();
        const {user} = await openTrial([aRole({name: "Writer", permissions: ["drugs.list", "prescriptions.create"]})], lang);
        const {box, save} = await openEditor(user, lang, "Writer");
        const [writes, drugs] = [say(lang, "prescriptions.create"), say(lang, "drugs.list")];
        expect(box(drugs)).not.toBeChecked();
        expect(box(drugs)).not.toBePartiallyChecked();
        expect(box(drugs)).toHaveAccessibleDescription(expect.stringContaining(writes));
        await user.click(box(drugs));
        expect(box(drugs)).toBeChecked();
        await save();
        expect(await saved()).toEqual([...DRUG_KEYS, "prescriptions.create"].sort());
    });

    test("a word is half ticked for a key nobody else needs, beside one that is needed @ACT-067", async () => {
        const {user} = await openTrial([aRole({name: "Writer", permissions: ["drugs.list", "drugs.details", "prescriptions.create"]})], lang);
        const {box} = await openEditor(user, lang, "Writer");
        const drugs = say(lang, "drugs.list");
        expect(box(drugs)).toBePartiallyChecked();
        await user.click(box(drugs));
        expect(box(drugs)).toBeChecked();
    });

    test("in a role saved earlier a word held whole was chosen: locked while another needs it all, and it stays when that one goes @ACT-067", async () => {
        const saved = recordSaves();
        const {user} = await openTrial([aRole({name: "Desk", permissions: ["bookings.dayList", "bookings.edit"]})], lang);
        const {box, save} = await openEditor(user, lang, "Desk");
        const [books, list] = [say(lang, "bookings.edit"), say(lang, "bookings.dayList")];
        await user.click(box(list));
        expect(box(list), "locked").toBeChecked();
        expect(box(list)).toHaveAccessibleDescription(expect.stringContaining(books));
        await user.click(box(books));
        expect(box(list), "chosen").toBeChecked();
        await save();
        expect(await saved()).toEqual(["bookings.dayList"]);
    });

    test("a word that stands for five keys gives all of them @ACT-024", async () => {
        const saved = recordSaves();
        const {user} = await openTrial([], lang);
        const {dialog, box, save} = await openEditor(user, lang);
        await fillIn(user, within(dialog).getByRole("textbox"), "Stock");
        await user.click(box(say(lang, "drugs.list")));
        expect(dialog).toHaveTextContent(PICKED[lang](1, ALL_WORDS));
        await save();
        expect(await saved()).toEqual([...DRUG_KEYS].sort());
    });

    test("a word the role has a part of is half ticked and says so; a press gives the whole word, another takes it @ACT-024", async () => {
        const saved = recordSaves();
        const held = ["drugs.list", "drugs.details", "patients.list"];
        const {user} = await openTrial([aRole({name: "Viewer", permissions: held})], lang);
        const {dialog, box, save} = await openEditor(user, lang, "Viewer");
        const drugs = say(lang, "drugs.list");
        expect(box(drugs)).toBePartiallyChecked();
        expect(box(drugs)).toHaveAccessibleDescription(PART[lang]);
        expect(within(dialog).getAllByText(PART[lang]), "at this word alone").toHaveLength(1);
        expect(dialog, "only what is ticked counts").toHaveTextContent(PICKED[lang](1, ALL_WORDS));

        await user.click(box(drugs));
        expect(box(drugs)).toBeChecked();
        expect(box(drugs)).not.toHaveAccessibleDescription();
        expect(dialog).toHaveTextContent(PICKED[lang](2, ALL_WORDS));
        await user.click(box(drugs));
        expect(box(drugs)).not.toBeChecked();
        expect(box(drugs)).not.toBePartiallyChecked();
        await save();
        expect(await saved()).toEqual(["patients.list"]);
    });

    test("saved without a press on it, a half-ticked word stays as it was @ACT-024", async () => {
        const saved = recordSaves();
        const {user} = await openTrial([aRole({name: "Viewer", permissions: ["drugs.list", "drugs.details", "patients.list"]})], lang);
        const {box, save} = await openEditor(user, lang, "Viewer");
        await user.click(box(say(lang, "files.upload")));
        expect(box(say(lang, "drugs.list"))).toBePartiallyChecked();
        await save();
        expect(await saved()).toEqual(["drugs.details", "drugs.list", "files.upload", "patients.list"]);
    });

    test.each([
        ["without a press", undefined, []],
        ["after a press on a word", "files.upload", ["files.upload"]],
    ] as const)("a key the clinic's list doesn't know is kept when the role is saved %s @ADM-192", async (_when, pressed, added) => {
        const saved = recordSaves();
        const {user} = await openTrial([aRole({name: "Viewer", permissions: ["patients.list", "rooms.open"]})], lang);
        const {box, save} = await openEditor(user, lang, "Viewer");
        if (pressed) await user.click(box(say(lang, pressed)));
        await save();
        expect(await saved()).toEqual([...added, "patients.list", "rooms.open"]);
    });

    test("a key held only because another word needs it doesn't half tick its own word @ACT-024", async () => {
        const {user} = await openTrial([aRole({name: "Writer", permissions: ["drugs.list", "prescriptions.create"]})], lang);
        const {dialog, box} = await openEditor(user, lang, "Writer");
        const drugs = say(lang, "drugs.list");
        expect(box(say(lang, "prescriptions.create"))).toBeChecked();
        expect(box(drugs)).not.toBeChecked();
        expect(box(drugs)).not.toBePartiallyChecked();
        expect(within(dialog).queryByText(PART[lang])).not.toBeInTheDocument();
        expect(dialog).toHaveTextContent(PICKED[lang](1, ALL_WORDS));
    });

    test("a key no word stands for comes last, under «other permissions» @ACT-024", async () => {
        const {user} = await openTrial([], lang, [...KEYS, "rooms.open"]);
        const {dialog} = await openEditor(user, lang);
        const regions = within(dialog).getAllByRole("region");
        expect(regions).toHaveLength(8);
        expect(within(regions[7]).getByRole("heading")).toHaveTextContent(lang === "ar" ? "صلاحيات أخرى" : "Other permissions");
        expect(within(regions[7]).getAllByRole("checkbox")).toHaveLength(1);
    });

    test("a sold feature's words stand after the six groups, under its name, and nothing after them @ACT-075", async () => {
        const {user} = await openTrial([], lang);
        const {dialog} = await openEditor(user, lang);
        const regions = within(dialog).getAllByRole("region");
        expect(regions).toHaveLength(7);
        expect(within(regions[6]).getByRole("heading")).toHaveTextContent(SOLD[lang].feature);
        const boxes = within(regions[6]).getAllByRole("checkbox");
        expect(boxes).toHaveLength(3);
        boxes.forEach((box, at) => expect(box).toHaveAccessibleName(SOLD[lang].words[at]));
    });

    test("a sold feature's words count like the others, in the editor and in the list, and are saved @ACT-075", async () => {
        const saved = recordSaves();
        const {user} = await openTrial([aRole({name: "Front desk", permissions: ["patients.list", "staff.add"]})], lang);
        await waitFor(() => expect(roleRow("Front desk")).toHaveTextContent(lang === "ar"
            ? "صلاحيتان: المرضى، الموظفون والصلاحيات" : "2 permissions: Patients, Staff and permissions"));
        const {dialog, box, save} = await openEditor(user, lang, "Front desk");
        expect(box(SOLD[lang].words[0])).toBeChecked();
        expect(dialog).toHaveTextContent(PICKED[lang](2, ALL_WORDS));
        await user.click(box(SOLD[lang].words[2]));
        expect(dialog).toHaveTextContent(PICKED[lang](3, ALL_WORDS));
        await save();
        expect(await saved()).toEqual(["patients.list", "staff.add", "staff.editJobs"]);
    });
});

describe.each(["ar", "en"] as const)("the role editor of an ordinary clinic (%s) @area:access", lang => {
    test("11 boxes under the two sections of before, counted out of 11, and none of the new words @ACT-016", async () => {
        const {user} = await openRolesTab(defaultRoles(), {lang});
        const {dialog, boxes} = await openEditor(user, lang);
        expect(boxes).toHaveLength(11);
        boxes.forEach((box, at) => expect(box).toHaveAccessibleName(textAt(lang, `permissions.${ALL_PERMISSIONS[at]}`)));
        expect(within(dialog).getAllByRole("region").map(region => region.getAttribute("aria-label") ?? within(region).getAllByRole("heading")[0].textContent))
            .toEqual(lang === "ar" ? ["الأدوية والبروتوكولات", "الروشتة"] : ["Drugs and protocols", "Prescription"]);
        expect(dialog).toHaveTextContent(PICKED[lang](0, 11));
        for (const word of ["drugs.list", "patients.list", "visits.read", "bookings.dayList", "clinic.details"]) {
            expect(within(dialog).queryByText(say(lang, word)), word).not.toBeInTheDocument();
        }
    });

    test("nothing of a sold feature is in it @ACT-075", async () => {
        const {user} = await openRolesTab(defaultRoles(), {lang});
        const {dialog, boxes} = await openEditor(user, lang);
        expect(boxes).toHaveLength(11);
        for (const text of [SOLD[lang].feature, ...SOLD[lang].words]) expect(within(dialog).queryByText(text), text).not.toBeInTheDocument();
    });

    test("a role with some of the drug keys is ticked key by key, with no half-ticked box @ACT-016", async () => {
        const {user} = await openRolesTab([...defaultRoles(), aRole({name: "Viewer", permissions: ["drugs.list", "drugs.details"]})], {lang});
        const {dialog, boxes} = await openEditor(user, lang, "Viewer");
        expect(boxes.map(box => (box as HTMLInputElement).checked)).toEqual(ALL_PERMISSIONS.map(key => ["drugs.list", "drugs.details"].includes(key)));
        for (const box of boxes) expect(box).not.toBePartiallyChecked();
        expect(dialog).toHaveTextContent(PICKED[lang](2, 11));
    });

    test("in the list a role with the 11 reads «all permissions», and one with 9 names today's resources @ACT-016", async () => {
        const nine = ALL_PERMISSIONS.filter(key => !key.endsWith(".delete"));
        await openRolesTab([anOwnerRole(), aRole({name: "Doctor", permissions: [...ALL_PERMISSIONS]}), aRole({name: "Assistant", permissions: nine})], {lang});
        await waitFor(() => expect(roleRow("Doctor")).toHaveTextContent(lang === "ar" ? "كل الصلاحيات" : "All permissions"));
        expect(roleRow("Assistant")).toHaveTextContent(lang === "ar"
            ? "9 صلاحيات: الأدوية، البروتوكولات، الروشتة" : "9 permissions: Drugs, Protocols, Prescription");
    });
});
