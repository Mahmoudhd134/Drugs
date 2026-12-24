import {describe, expect, test} from "vitest";
import i18n from "../../i18n";

// "Staff and permissions", a feature that is sold (docs/features/access/tech.md): its three permissions in the clinic's words, and
// what it says of itself. Written out, never read from `locales`.
const TEXTS = {
    ar: {
        feature: "الموظفون والصلاحيات",
        words: {"staff.add": "يضيف موظفًا", "staff.changeJob": "يغيّر وظيفة موظف", "staff.editJobs": "ينشئ وظيفة ويعدّل صلاحياتها"},
        // All three start something new, so all three stop
        stops: "تتوقف إضافة موظف وتغيير وظيفته وإنشاء وظيفة وتعديل صلاحياتها",
        without: "توقف وتستبدل بنفسك، ونضيف الموظف الزائد بطلب",
        closing: "الموظفون النشطون: 5. الوظائف: 6. تبقى كما هي، ولا يضيف أحد في العيادة موظفًا أو وظيفة.",
    },
    en: {
        feature: "Staff and permissions",
        words: {"staff.add": "Add a staff member", "staff.changeJob": "Change a staff member's job", "staff.editJobs": "Make a job and edit its permissions"},
        stops: "Adding staff, changing their jobs, making jobs and editing their permissions stop",
        without: "You stop and replace staff yourself, and we add an extra staff member when you ask",
        closing: "Active staff: 5. Jobs: 6. They stay as they are, and nobody in the clinic adds staff or jobs.",
    },
};

describe.each(["ar", "en"] as const)("the words of staff and permissions (%s) @area:access", lang => {
    test("each of the three permissions has its text, closing the feature stops all three, and its closing sentence has the clinic's numbers @ACT-074", () => {
        const t = i18n.getFixedT(lang);
        const {feature, words, stops, without, closing} = TEXTS[lang];
        expect(t("permissionModules.staff")).toBe(feature);
        for (const [key, word] of Object.entries(words)) expect(t(`permissions.${key}`), key).toBe(word);
        expect(t("access.soldFeatures.staffAndPermissions.stops")).toBe(stops);
        expect(t("access.soldFeatures.staffAndPermissions.without")).toBe(without);
        expect(t("access.soldFeatures.staffAndPermissions.closing", {staff: 5, jobs: 6})).toBe(closing);
    });
});
