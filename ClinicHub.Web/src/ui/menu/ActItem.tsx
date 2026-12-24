import {useId} from "react";
import {Menu as Base} from "@base-ui/react/menu";
import {WorkingMark} from "../button/WorkingMark.tsx";
import {cx} from "../cx.ts";
import {NotRecorded} from "../root/NotRecorded.tsx";
import {useCannotRecord} from "../root/offline.ts";
import {Words} from "../text/Words.tsx";
import {ITEM, ITEM_TINT} from "./look.ts";
import type {Choose} from "./OpenMenu.tsx";
import type {Outcome, Press} from "../types.ts";
import type {MenuItem} from "./types.ts";

/** An act that opens a window has only opened it, unless it says something else. */
const opening = (onPress: Press): Press => () => {
    const said = (outcome: Outcome): Outcome => outcome ?? "opened";
    const answer = onPress();
    return answer instanceof Promise ? answer.then(said) : said(answer);
};

/** One act of a menu. The menu stays open when the act can't be done, and the reason stands under its words. */
export const ActItem = ({item: {id: key, label, lang, icon: Icon, opensWindow, danger, records, onPress}, choose, isRunning}: { item: MenuItem; choose: Choose; isRunning: boolean }) => {
    const id = useId();
    const {cannotRecord, told, tell} = useCannotRecord(records);
    // Its icon gives its place to the mark; without one the words move a little inside the menu
    const isOff = cannotRecord || isRunning;
    return (
        <Base.Item
            closeOnClick={false}
            onClick={() => {
                if (isRunning) return;
                if (cannotRecord) tell();
                else choose(key, opensWindow ? opening(onPress) : onPress);
            }}
            aria-disabled={isOff || undefined}
            aria-busy={isRunning || undefined}
            aria-labelledby={`${id}-label`}
            aria-describedby={told > 0 ? `${id}-reason` : undefined}
            className={cx(ITEM, isOff ? "text-ink-soft data-highlighted:bg-sunk" : danger ? "text-danger-ink data-highlighted:bg-danger-soft active:scale-98" : ITEM_TINT)}
        >
            {isRunning ? <WorkingMark sizeClassName="size-icon"/> : Icon && <Icon className={cx("size-icon", !danger && !isOff && "text-main-ink")} aria-hidden/>}
            <span className="min-w-0 wrap-break-word">
                <span id={`${id}-label`} lang={lang} className="block"><Words>{opensWindow ? `${label}…` : label}</Words></span>
                {cannotRecord && <NotRecorded id={`${id}-reason`} told={told}/>}
            </span>
        </Base.Item>
    );
};
