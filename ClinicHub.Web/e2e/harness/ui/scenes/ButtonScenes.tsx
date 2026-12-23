import {CalendarPlus, Check, Clock, Phone, Search, Trash2} from "lucide-react";
import {Button} from "../../../../src/ui/button/Button.tsx";
import {BackButton} from "../../../../src/ui/frame/BackButton.tsx";
import type {ExampleTools} from "../Example.ts";

export const EveryKind = ({answer}: ExampleTools) => (
    <div className="flex flex-wrap gap-3 p-4">
        <Button kind="main" onPress={answer}>أدخل علي حسن</Button>
        <Button kind="money" onPress={answer}>سجّل 300 ج</Button>
        <Button kind="normal" onPress={answer}>حجز جديد</Button>
        <Button kind="quiet" onPress={answer}>اعرض الكل</Button>
        <Button kind="danger" icon={Trash2} onPress={answer}>ألغِ الحجز</Button>
        <Button kind="danger" filled icon={Trash2} onPress={answer}>ألغِ حجز منى</Button>
        <Button kind="normal" icon={CalendarPlus} onPress={answer}>احجز لمنى</Button>
    </div>
);

export const LongWords = ({log}: ExampleTools) => (
    <div className="flex flex-col items-start gap-3 p-4">
        <Button kind="main" onPress={() => log("two")}>أنهِ زيارة مريم عبد الرحمن وأدخل علي حسن للدكتورة</Button>
        <Button onPress={() => log("many")}>
            أنهِ زيارة مريم عبد الرحمن وأدخل علي حسن للدكتورة ثم احجز المتابعة بعد أسبوعين وأبلغ بقية المرضى أن الدور تأخر قليلًا اليوم
        </Button>
    </div>
);

export const Icons = ({log}: ExampleTools) => (
    <div className="flex flex-col items-start gap-3 p-4">
        <BackButton href="?back" onNavigate={() => log("back")}>الموظفون</BackButton>
        {([["clock", Clock], ["check", Check], ["phone", Phone], ["search", Search]] as const).map(([name, icon]) => (
            <div key={name} data-icon={name}><Button icon={icon} onPress={() => log(name)}>علي حسن</Button></div>
        ))}
    </div>
);
