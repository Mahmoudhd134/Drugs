import {notBuilt} from "../notBuilt.tsx";
import type {ChoiceFieldProps} from "./types.ts";

export const ChoiceField = <T extends string | number,>(props: ChoiceFieldProps<T>) => notBuilt("ChoiceField", props);
