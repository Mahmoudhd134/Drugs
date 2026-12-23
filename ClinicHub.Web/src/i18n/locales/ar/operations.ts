import type en from "../en/operations.ts";

const operations: typeof en = {
    trialCopy: "نسخة تجربة. لا تكتب فيها بيانات مريض حقيقي.",
    sendStates: {
        waiting: "تنتظر الإرسال",
        sent: "أُرسلت",
        delivered: "وصلت",
        notDelivered: "لم تصل",
        tooLate: "فات وقتها",
        unknown: "لا نعرف",
    },
    timedStates: {
        waitingForItsTime: "تنتظر موعدها",
        working: "تعمل",
        done: "تمت",
        noLongerNeeded: "لم تعد لازمة",
        missed: "فات موعدها",
        failed: "فشلت",
    },
};

export default operations;
