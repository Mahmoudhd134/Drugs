import {Menu as Base} from "@base-ui/react/menu";
import {Ellipsis} from "lucide-react";
import {useTranslation} from "react-i18next";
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

    const trigger = name === undefined
        ? <button type="button" className={cx(TRIGGER, "min-h-control min-w-target px-3 py-1")}>
            <Ellipsis className="size-icon" aria-hidden/>
            <span className="min-w-0 wrap-break-word"><Words>{label ?? t("ui.moreOptions")}</Words></span>
        </button>
        : <button type="button" aria-label={name} className={cx(TRIGGER, "min-h-control-line min-w-control-line")}>
            <Ellipsis className="size-icon" aria-hidden/>
        </button>;

    return (
        <OpenMenu trigger={trigger} tooltip={name}>
            {choose => ordered.map((item, index) => item.danger && index > 0
                ? [<Base.Separator key="line" className="mx-3 my-1 h-edge-width bg-line"/>, <ActItem key={item.id} item={item} choose={choose}/>]
                : <ActItem key={item.id} item={item} choose={choose}/>)}
        </OpenMenu>
    );
};
