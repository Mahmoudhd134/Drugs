import {Tooltip as Base} from "@base-ui/react/tooltip";
import {usePortalPlace} from "../root/portalPlace.ts";
import {Words} from "../text/Words.tsx";
import type {TooltipProps} from "./types.ts";

export const Tooltip = ({text, disabled, children}: TooltipProps) => {
    const place = usePortalPlace();
    return (
        <Base.Root disabled={disabled} disableHoverablePopup>
            <Base.Trigger render={children}/>
            <Base.Portal container={place}>
                <Base.Positioner sideOffset={8} className="pointer-events-none z-message">
                    {/* The button has this name already */}
                    <Base.Popup aria-hidden className="enter-fade max-w-field-short rounded-mark bg-ink px-2 py-1 text-support text-surface shadow-panel">
                        <Words>{text}</Words>
                    </Base.Popup>
                </Base.Positioner>
            </Base.Portal>
        </Base.Root>
    );
};
