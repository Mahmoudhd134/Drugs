import {Words} from "../text/Words.tsx";
import type {LineProps} from "./types.ts";

export const Line = ({id, name}: LineProps) => (
    <li data-line={id} className="flex min-h-row-setting items-center gap-x-4 py-2"><Words>{name}</Words></li>
);
