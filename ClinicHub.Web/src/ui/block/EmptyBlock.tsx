import {Button} from "../button/Button.tsx";
import {cx} from "../cx.ts";
import {Words} from "../text/Words.tsx";
import type {EmptyBlockProps} from "./types.ts";

export const EmptyBlock = ({kind, text, act}: EmptyBlockProps) => (
    // The focus comes here when the last line of a list goes
    <div data-block tabIndex={-1} className="flex flex-col items-start gap-3 py-8 outline-none">
        <p className={cx("max-w-measure wrap-anywhere", kind === "allDone" && "text-ink-soft")}><Words>{text}</Words></p>
        {act && kind !== "allDone" && <Button onPress={act.onPress} name={act.name} records={act.records}>{act.label}</Button>}
    </div>
);
