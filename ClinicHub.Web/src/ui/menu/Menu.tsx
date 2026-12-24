import {Menu as Base} from "@base-ui/react/menu";
import {Ellipsis} from "lucide-react";
import {useTranslation} from "react-i18next";
import {WorkingMark} from "../button/WorkingMark.tsx";
import {cx} from "../cx.ts";
import {Words} from "../text/Words.tsx";
import {ActItem} from "./ActItem.tsx";
import {OpenMenu} from "./OpenMenu.tsx";
import type {MenuProps} from "./types.ts";

const TRIGGER = cx(
    "focus-ring inline-flex items-center justify-center gap-2 rounded-control font-label text-main-ink",
    "transition duration-press ease-in-place hover:bg-main-soft active:scale-98 active:bg-main-soft-strong data-popup-open:bg-main-soft",
);

export const Menu = ({items, label, of}: MenuProps) => {
    const {t} = useTranslation();
    const ordered = [...items.filter(item => !item.danger), ...items.filter(item => item.danger)];
    const name = of === undefined ? undefined : t("ui.moreOptionsOf", {name: of});

    const trigger = (isWorking: boolean) => {
        const mark = isWorking ? <WorkingMark sizeClassName="size-icon"/> : <Ellipsis className="size-icon" aria-hidden/>;
        return name === undefined
            ? <button type="button" aria-busy={isWorking || undefined} className={cx(TRIGGER, "min-h-control min-w-target px-3 py-1")}>
                {mark}
                <span className="min-w-0 wrap-break-word"><Words>{label ?? t("ui.moreOptions")}</Words></span>
            </button>
            : <button type="button" aria-label={name} aria-busy={isWorking || undefined} className={cx(TRIGGER, "min-h-control-line min-w-control-line")}>
                {mark}
            </button>;
    };

    return (
        <OpenMenu trigger={trigger} tooltip={name}>
            {(choose, isRunning) => ordered.map((item, index) => item.danger && index > 0
                ? [<Base.Separator key="line" className="mx-3 my-1 h-edge-width bg-line"/>, <ActItem key={item.id} item={item} choose={choose} isRunning={isRunning(item.id)}/>]
                : <ActItem key={item.id} item={item} choose={choose} isRunning={isRunning(item.id)}/>)}
        </OpenMenu>
    );
};
