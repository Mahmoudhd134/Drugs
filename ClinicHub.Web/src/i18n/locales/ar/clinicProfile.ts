import type en from "../en/clinicProfile.ts";

const clinicProfile: typeof en = {
    clinicProfile: {
        fullName: "اسم العيادة",
        shortName: "الاسم المختصر",
        shortNameHelp: "يظهر على موبايل المريض. لا تكتب التخصص.",
        phone: "هاتف العيادة",
        address: "العنوان",
        whereShown: "تظهر في الرسائل. الورق المطبوع يعدّله فريق المنصة.",
        save: "احفظ",
        saved: "حُفظت بيانات العيادة.",
        changed: "تغيّرت بيانات العيادة",
        noValue: "لا شيء",
        confirm: {
            title: "تغيير بيانات العيادة؟",
            effect: "تظهر في كل رسالة تُفتح بعد الآن. ما أُرسل لا يتغير.",
            act: "غيّر بيانات العيادة",
        },
        notAllowed: "لم يُحفظ شيء: لم تعد لديك صلاحية تعديل بيانات العيادة. ما كتبته ما زال هنا.",
        leave: {
            title: "تخرج بلا حفظ؟",
            text: "ما كتبته لم يُحفظ.",
            act: "اخرج بلا حفظ",
        },
        line: {
            state: "الاسم المختصر والهاتف والعنوان",
            shortNameMissing: "الاسم المختصر ناقص. بدونه لا تُرسل رسائل للمرضى.",
            phoneMissing: "رقم العيادة ناقص",
            bothMissing: "الاسم المختصر ناقص. بدونه لا تُرسل رسائل للمرضى. رقم العيادة ناقص",
            add: "اكتبه",
        },
    },
};

export default clinicProfile;
