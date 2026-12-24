import type {Lang} from "./texts.ts";

/**
 * The expected texts of a trial clinic's frame, setup page and role editor, written out for both languages (never imported from
 * the locale files). Source: docs/features/foundation/business.md; what it doesn't quote, as `locales/ar` and `locales/en` have it.
 */
const ar = {
    menu: ["قائمة اليوم", "المرضى", "الخزنة", "العيادة اليوم", "إعداد العيادة"],
    lines: [
        "الموظفون ووظائفهم", "أوقات عمل الأطباء", "الخدمات والأسعار", "النماذج", "طرق العمل وعنوان العيادة", "المطبوعات",
        "الأدوية والبروتوكولات والتشخيصات",
    ],
    moreLines: [
        "قواعد التحصيل", "الرسائل وصفحة الحجز", "الفروع والنسب", "شكل العيادة", "استيراد المرضى", "تنزيل البيانات وسجل الاطلاع",
        "سجل التغييرات", "ميزات أخرى",
    ],
    setup: "إعداد العيادة",
    moreOptions: "خيارات أكثر",
    currentPages: "الصفحات الحالية",
    skip: "اذهب إلى المحتوى",
    /** The bottom bar's last button, on phones and tablets */
    more: "المزيد",
    failed: "لم نستطع عرض هذا الجزء",
    tryAgain: "حاول مرة أخرى",
    /** The example modules' page (e2e/harness/foundation) */
    person: "منى سعيد",
    // The role editor
    groups: ["المرضى", "الزيارة", "الملفات", "الروشتة والمطبوعات", "الحجز والدور", "العيادة"],
    picked: (selected: number) => `المختار: ${selected} من 35.`,
    partOfIt: "للدور جزء من هذه الصلاحية. اخترها لتعطيه كلها.",
    seesPatients: "يرى قائمة المرضى وبياناتهم الأساسية",
    managesDrugs: "يدير أدوية العيادة وعلامتي «يُكتب في الدفتر الرسمي» و«له حد صرف»",
    /** The page of the clinic's details, on the setup line of its name */
    profile: {
        shortName: "الاسم المختصر",
        phone: "هاتف العيادة",
        address: "العنوان",
        save: "احفظ",
        confirm: "تغيير بيانات العيادة؟",
        effect: "تظهر في كل رسالة تُفتح بعد الآن. ما أُرسل لا يتغير.",
        change: "غيّر بيانات العيادة",
        saved: "حُفظت بيانات العيادة.",
        /** Beside the name on the setup page, as long as nothing is written */
        lineOfNothing: "الاسم المختصر والهاتف والعنوان · الاسم المختصر ناقص. بدونه لا تُرسل رسائل للمرضى. رقم العيادة ناقص",
        /** How the sentences begin. */
        unknown: "لا نعرف هل حُفظ",
        notSaved: "لم يُحفظ",
    },
};

export type FoundationTexts = typeof ar;

const en: FoundationTexts = {
    menu: ["Today's list", "Patients", "Cash", "The clinic today", "Clinic setup"],
    lines: [
        "Staff and their jobs", "Doctors' hours", "Services and prices", "Forms", "How we work and clinic address", "Printouts",
        "Drugs, protocols and diagnoses",
    ],
    moreLines: [
        "Payment rules", "Messages and booking page", "Branches and doctors' shares", "Clinic look", "Patient import",
        "Data download and access history", "Change history", "More features",
    ],
    setup: "Clinic setup",
    moreOptions: "More options",
    currentPages: "Current pages",
    skip: "Go to the content",
    more: "More",
    failed: "We couldn't show this part",
    tryAgain: "Try again",
    person: "Mona Said",
    groups: ["Patients", "Visit", "Files", "Prescription and printouts", "Booking and queue", "Clinic"],
    picked: selected => `Selected: ${selected} of 35.`,
    partOfIt: "The role has a part of this. Tick it to give all of it.",
    seesPatients: "See the patients list and their basic details",
    managesDrugs: "Manage the clinic's drugs, and the “Official register only” and “Dispensing limit” marks",
    profile: {
        shortName: "Short name",
        phone: "Clinic phone",
        address: "Address",
        save: "Save",
        confirm: "Change the clinic's details?",
        effect: "Appears in every message opened from now on. Sent messages don't change.",
        change: "Change the clinic's details",
        saved: "The clinic's details are saved.",
        lineOfNothing: "Short name, phone and address · The short name is missing. Without it, no messages go to patients. The clinic's phone number is missing",
        unknown: "We don't know if it was saved",
        notSaved: "Not saved",
    },
};

export const FOUNDATION_TEXTS: Record<Lang, FoundationTexts> = {ar, en};
