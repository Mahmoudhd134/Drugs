import {notBuilt} from "../notBuilt.tsx";
import type {SelectFieldProps} from "./types.ts";

export const SelectField = <T extends string | number,>(props: SelectFieldProps<T>) => notBuilt("SelectField", props);
