import {ChevronDown} from "lucide-react";
import {cx} from "../cx.ts";
import {MenuItems} from "../menu/MenuItems.tsx";
import {OpenMenu} from "../menu/OpenMenu.tsx";
import type {MenuItem} from "../menu/types.ts";
import {Words} from "../text/Words.tsx";
import {IN_BAR} from "./look.ts";

/** The person's name in the bar, and what it opens. The bottom bar has the same items under «المزيد». */
export const PersonMenu = ({person, items}: { person: string; items: readonly MenuItem[] }) => (
    <OpenMenu
        trigger={isWorking => (
            <button type="button" aria-busy={isWorking || undefined} className={cx(IN_BAR, "inline-flex min-h-control min-w-target gap-1 px-3 py-1")}>
                <span className="min-w-0 wrap-break-word"><Words>{person}</Words></span>
                <ChevronDown className="size-icon" aria-hidden/>
            </button>
        )}
    >
        {(choose, isRunning) => <MenuItems items={items} choose={choose} isRunning={isRunning}/>}
    </OpenMenu>
);
