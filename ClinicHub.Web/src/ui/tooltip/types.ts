import type {ReactElement} from "react";

export type TooltipProps = {
    /** The name of the icon button, and nothing that isn't written elsewhere. */
    text: string;
    disabled?: boolean;
    children: ReactElement<Record<string, unknown>>;
};
