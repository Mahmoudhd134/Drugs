import {useId} from "react";
import {Menu as Base} from "@base-ui/react/menu";
import {cx} from "../cx.ts";
import {NotRecorded} from "../root/NotRecorded.tsx";
import {useCannotRecord} from "../root/offline.ts";
import {Words} from "../text/Words.tsx";
import type {Press} from "../types.ts";
import {MENU_ITEM} from "./look.ts";
import type {MenuItem} from "./types.ts";

/** One act of a menu. The menu stays open when the act can't be done, and the reason stands under its words. */
export const ActItem = ({item: {label, icon: Icon, opensWindow, danger, records, onPress}, choose}: { item: MenuItem; choose: (act: Press) => void }) => {
    const id = useId();
    const {cannotRecord, told, tell} = useCannotRecord(records);
    return (
        <Base.Item
            closeOnClick={false}
            onClick={() => cannotRecord ? tell() : choose(onPress)}
            aria-disabled={cannotRecord || undefined}
            aria-labelledby={`${id}-label`}
            aria-describedby={told > 0 ? `${id}-reason` : undefined}
            className={cx(MENU_ITEM, cannotRecord ? "text-ink-soft" : danger && "text-danger-ink data-highlighted:bg-danger-soft active:bg-danger-soft")}
        >
            {Icon && <Icon className={cx("size-icon", !danger && !cannotRecord && "text-main-ink")} aria-hidden/>}
            <span className="min-w-0 wrap-break-word">
                <span id={`${id}-label`} className="block"><Words>{opensWindow ? `${label}…` : label}</Words></span>
                {cannotRecord && <NotRecorded id={`${id}-reason`} told={told}/>}
            </span>
        </Base.Item>
    );
};
