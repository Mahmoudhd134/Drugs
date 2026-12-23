import ViewQuiltOutlinedIcon from "@mui/icons-material/ViewQuiltOutlined";
import {defineElement} from "../types.ts";
import {BoxConfigEditor} from "./BoxConfigEditor.tsx";
import {BoxView} from "./BoxView.tsx";

export type BoxConfig = {
    title: string;
    layout: "stack" | "row" | "grid";
    /** Grid only, 1 to 24 */
    columns: number;
    gap: number;
    justify: "start" | "center" | "end" | "space-between";
    align: "stretch" | "start" | "center" | "end";
    /** Row only */
    wrap: boolean;
    /** Below 560 px of its own width: a row stacks, a grid uses each child's `spanMobile` (default the full width) */
    collapseOnNarrow: boolean;
};

/** The universal container: the worked example of an element with a slot. */
export const boxElement = defineElement<BoxConfig>({
    type: "box",
    labelKey: "forms.elements.box",
    icon: ViewQuiltOutlinedIcon,
    category: "layout",
    defaultConfig: () => ({title: "", layout: "grid", columns: 12, gap: 12, justify: "start", align: "stretch", wrap: false, collapseOnNarrow: true}),
    ConfigEditor: BoxConfigEditor,
    View: BoxView,
    slotCount: () => 1,
});
