import {type ReactElement, type ReactNode, useRef, useState} from "react";
import {flushSync} from "react-dom";
import {Menu as Base} from "@base-ui/react/menu";
import {cx} from "../cx.ts";
import {usePortalPlace} from "../root/portalPlace.ts";
import {useTakenPlace} from "../root/useTakenPlace.ts";
import {Tooltip} from "../tooltip/Tooltip.tsx";
import type {Press} from "../types.ts";

type OpenMenuProps = {
    trigger: ReactElement<Record<string, unknown>>;
    /** Closes the menu, gives the focus back to its button, then does the act: what the act opens returns to that button. */
    children: (choose: (act: Press) => void) => ReactNode;
    side?: "top" | "bottom";
    /** The name of a button that is an icon alone. */
    tooltip?: string;
};

/** The opening and the surface of a menu, for Menu and for the frame's «المزيد». */
export const OpenMenu = ({trigger, children, side = "bottom", tooltip}: OpenMenuProps) => {
    const place = usePortalPlace();
    const [isOpen, setIsOpen] = useState(false);
    /** Closed by a press outside: while the menu leaves, that press may still be on its way to the page. */
    const [isPressedAway, setIsPressedAway] = useState(false);
    const button = useRef<HTMLButtonElement>(null);
    const isChosen = useRef(false);
    /** Opened by mouse the menu itself has the focus first, and again each time the mouse leaves an item. */
    const isFresh = useRef(false);
    useTakenPlace(button);

    const choose = (act: Press) => {
        isChosen.current = true;
        setIsPressedAway(false);
        flushSync(() => setIsOpen(false));
        button.current?.focus({preventScroll: true});
        // What went wrong is the page's to say
        void act()?.catch(() => undefined);
    };

    const opener = <Base.Trigger ref={button} render={trigger}/>;
    return (
        <Base.Root
            open={isOpen}
            onOpenChange={(next, {reason}) => {
                isChosen.current = false;
                isFresh.current = next;
                setIsPressedAway(reason === "outside-press");
                setIsOpen(next);
            }}
            modal={false}
        >
            {tooltip ? <Tooltip text={tooltip}>{opener}</Tooltip> : opener}
            <Base.Portal container={place}>
                {/* A press outside only closes the menu: it never reaches what lies there */}
                <Base.Backdrop className={cx("fixed inset-0 z-dialog", !isOpen && !isPressedAway && "pointer-events-none")}/>
                <Base.Positioner side={side} align="end" sideOffset={4} collisionPadding={8} className="z-dialog outline-none">
                    <Base.Popup
                        finalFocus={() => !isChosen.current}
                        onFocus={({target, currentTarget}) => {
                            if (isFresh.current && target === currentTarget) currentTarget.querySelector<HTMLElement>("[role=menuitem]")?.focus({preventScroll: true});
                            isFresh.current = false;
                        }}
                        className="enter-fade max-h-[var(--available-height)] max-w-[var(--available-width)] min-w-field-short overflow-y-auto rounded-inner bg-surface p-1 text-ink shadow-panel outline-none data-starting-style:-translate-y-2 data-ending-style:-translate-y-2 data-[side=top]:data-starting-style:translate-y-2 data-[side=top]:data-ending-style:translate-y-2"
                    >
                        {children(choose)}
                    </Base.Popup>
                </Base.Positioner>
            </Base.Portal>
        </Base.Root>
    );
};
