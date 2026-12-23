import ShortTextIcon from "@mui/icons-material/ShortText";
import {compact, defineControl} from "../types.ts";
import {TextBuilder} from "./TextBuilder.tsx";
import {TextConfigEditor} from "./TextConfigEditor.tsx";
import {TextWidget} from "./TextWidget.tsx";

export type TextConfig = {
    placeholder: string;
    minLength?: number;
    maxLength?: number;
};

/** Short text: the worked example of a control. Value: a string, `undefined` when empty. */
export const shortTextControl = defineControl<TextConfig>({
    type: "text",
    labelKey: "forms.controls.text",
    icon: ShortTextIcon,
    category: "basics",
    defaultConfig: () => ({placeholder: ""}),
    ConfigEditor: TextConfigEditor,
    Builder: TextBuilder,
    Widget: TextWidget,
    toSchema: ({label, config}) => compact({type: "string", title: label, minLength: config.minLength, maxLength: config.maxLength}),
});
