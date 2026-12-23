import {NumberBox} from "./NumberBox.tsx";
import type {NumberFieldProps} from "./types.ts";

export const NumberField = ({unit, ...props}: NumberFieldProps) => <NumberBox {...props} unit={unit ? {shown: unit, read: unit} : undefined}/>;
