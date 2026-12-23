import {Fragment} from "react";
import {Menu as Base} from "@base-ui/react/menu";
import {cx} from "../cx.ts";
import {Words} from "../text/Words.tsx";
import {MENU_ITEM} from "./look.ts";
import type {MenuItem} from "./types.ts";

/** The items of a menu, for Menu and for the person's in the frame. The dangerous one is last, after a separator. */
export const MenuItems = ({items, choose}: { items: readonly MenuItem[]; choose: (act: MenuItem["onPress"]) => void }) => {
    const ordered = [...items.filter(item => !item.danger), ...items.filter(item => item.danger)];
    return ordered.map(({id, label, icon: Icon, opensWindow, danger, onPress}, index) => (
        <Fragment key={id}>
            {danger && index > 0 && <Base.Separator className="mx-3 my-1 h-edge-width bg-line"/>}
            <Base.Item
                closeOnClick={false}
                onClick={() => choose(onPress)}
                className={cx(MENU_ITEM, danger && "text-danger-ink data-highlighted:bg-danger-soft active:bg-danger-soft")}
            >
                {Icon && <Icon className={cx("size-icon", !danger && "text-main-ink")} aria-hidden/>}
                <span className="min-w-0 wrap-break-word"><Words>{opensWindow ? `${label}…` : label}</Words></span>
            </Base.Item>
        </Fragment>
    ));
};
