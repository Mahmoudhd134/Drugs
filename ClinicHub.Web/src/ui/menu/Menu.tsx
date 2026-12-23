import {Ellipsis} from "lucide-react";
import {useTranslation} from "react-i18next";
import {cx} from "../cx.ts";
import {Words} from "../text/Words.tsx";
import {MenuItems} from "./MenuItems.tsx";
import {OpenMenu} from "./OpenMenu.tsx";
import type {MenuProps} from "./types.ts";

const TRIGGER = cx(
    "focus-ring inline-flex items-center justify-center gap-2 rounded-control font-label text-main-ink",
    "transition duration-press ease-in-place hover:bg-main-soft active:scale-98 active:bg-main-soft-strong data-popup-open:bg-main-soft",
);

export const Menu = ({items, label, of}: MenuProps) => {
    const {t} = useTranslation();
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
            {choose => <MenuItems items={items} choose={choose}/>}
        </OpenMenu>
    );
};
