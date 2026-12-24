import {InPlace} from "../frame/InPlace.tsx";
import {Strips} from "./Strips.tsx";
import type {StripsProps} from "./types.ts";

export const ReturnStrip = (props: StripsProps) => props.items.length > 0 && <InPlace name="strip"><Strips {...props}/></InPlace>;
