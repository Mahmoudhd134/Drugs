import type en from "../en/staffing.ts";

const staffing: typeof en = {
    staffing: {
        confirm: {
            title: "تؤكد هذا؟",
            act: "أكّد",
        },
        request: {
            done: "تم",
            notDone: "لم يتم",
        },
        line: {
            staff_zero: "لا موظفين",
            staff_one: "موظف واحد",
            staff_two: "موظفان",
            staff_few: "{{count, count}} موظفين",
            staff_many: "{{count, count}} موظفًا",
            staff_other: "{{count, count}} موظف",
            nobodySeesPatients: "لا أحد يستقبل مرضى",
            neverEntered: "لا دخول بعد: \u2068{{names}}\u2069",
        },
    },
};

export default staffing;
