import type {Icon, Press} from "../types.ts";

export type MenuItem = {
    id: string;
    label: string;
    /** The language of `label` when it isn't the page's: a language's own name. A screen reader says it in that one. */
    lang?: string;
    icon?: Icon;
    onPress: Press;
    /** It records something: with no internet it looks disabled, and a press says why. */
    records?: boolean;
    /** It only opens a window: the label ends in «…», and an act that answers nothing counts as `"opened"`. */
    opensWindow?: boolean;
    /** Drawn last, after a separator, in the colour of danger with its icon. At most one. */
    danger?: boolean;
};
export type MenuProps = {
    items: readonly MenuItem[];
    /** The words on the button; «خيارات أكثر» unless said. */
    label?: string;
    /** Whose menu it is, on a line of a list: the button is then «⋯» alone, named «خيارات أكثر: علي حسن». */
    of?: string;
};
