import {Button} from "../button/Button.tsx";
import {Words} from "../text/Words.tsx";
import type {EmptyBlockProps} from "./types.ts";

export const EmptyBlock = ({text, act}: EmptyBlockProps) => (
    <div className="flex flex-col items-start gap-3">
        <p><Words>{text}</Words></p>
        {act && <Button onPress={act.onPress} name={act.name} records={act.records}>{act.label}</Button>}
    </div>
);
