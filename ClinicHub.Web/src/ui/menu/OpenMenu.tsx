import {type ReactElement, type ReactNode, useContext, useRef, useState} from "react";
import {flushSync} from "react-dom";
import {Menu as Base} from "@base-ui/react/menu";
import {createGuard, GuardContext} from "../button/guard.ts";
import {usePortalPlace} from "../root/portalPlace.ts";
import {usePressOutside} from "../root/usePressOutside.ts";
import {runPress} from "../root/runPress.ts";
import {useTakenPlace} from "../root/useTakenPlace.ts";
import {Tooltip} from "../tooltip/Tooltip.tsx";
import {isActed, type Outcome, type Press} from "../types.ts";

/** The act of the item `id`. While it runs the same item does nothing. */
export type Choose = (id: string, act: Press) => void;

/** Where the menu stood a second press reaches nothing; a menu opened there again is meant. */
const WHERE_IT_STOOD = {spares: "[role=menu]"};

type OpenMenuProps = {
    /** `isWorking`: an act chosen in it still runs. */
    trigger: (isWorking: boolean) => ReactElement<Record<string, unknown>>;
    /** `choose` closes the menu, gives the focus back to its button, then does the act: what the act opens returns to that button. */
    children: (choose: Choose, isRunning: (id: string) => boolean) => ReactNode;
    side?: "top" | "bottom";
    /** The name of a button that is an icon alone. */
    tooltip?: string;
};

/** The opening and the surface of a menu, for Menu and for the frame's «المزيد». */
export const OpenMenu = ({trigger, children, side = "bottom", tooltip}: OpenMenuProps) => {
    const place = usePortalPlace();
    const [isOpen, setIsOpen] = useState(false);
    const {layerClassName, tell} = usePressOutside();
    const button = useRef<HTMLButtonElement>(null);
    const isChosen = useRef(false);
    /** Opened by mouse the menu itself has the focus first, and again each time the mouse leaves an item. */
    const isFresh = useRef(false);
    const popup = useRef<HTMLDivElement>(null);
    useTakenPlace(button, popup);
    const begin = useContext(GuardContext);
    const [underMenu] = useState(() => createGuard(WHERE_IT_STOOD));
    /** The choice was made by mouse or by a finger, not by a key. */
    const isPointed = useRef(false);
    const running = useRef(new Set<string>());
    const [shownRunning, setShownRunning] = useState<ReadonlySet<string>>(new Set());

    const choose: Choose = async (id, act) => {
        // The menu is still seen for a moment after a choice
        if (isChosen.current || running.current.has(id)) return;
        isChosen.current = true;
        const uncover = isPointed.current && popup.current ? underMenu.cover(popup.current, button.current) : undefined;
        tell(false);
        flushSync(() => setIsOpen(false));
        button.current?.focus({preventScroll: true});
        // Its line, or what it stands in, is guarded like for a button there
        const endLine = button.current ? begin?.(button.current) : undefined;
        const end = (outcome: Outcome) => {
            // Not done, the page says so and may move the lines: trying again goes through the menu and its button, which are spared
            uncover?.(outcome !== "opened");
            endLine?.(isActed(outcome));
        };
        const answer = runPress(act);
        if (!(answer instanceof Promise)) return end(answer);
        running.current.add(id);
        setShownRunning(new Set(running.current));
        const outcome = await answer;
        running.current.delete(id);
        setShownRunning(new Set(running.current));
        end(outcome);
    };

    const opener = <Base.Trigger ref={button} render={trigger(shownRunning.size > 0)}/>;
    return (
        <Base.Root
            open={isOpen}
            onOpenChange={(next, {reason}) => {
                isChosen.current = false;
                isFresh.current = next;
                tell(next, reason);
                setIsOpen(next);
            }}
            modal={false}
        >
            {tooltip ? <Tooltip text={tooltip}>{opener}</Tooltip> : opener}
            <Base.Portal container={place}>
                <Base.Backdrop className={layerClassName}/>
                <Base.Positioner side={side} align="end" sideOffset={4} collisionPadding={8} className="z-dialog outline-none">
                    <Base.Popup
                        ref={popup}
                        onClickCapture={({detail}) => {
                            // A click made by a key has no count
                            isPointed.current = detail > 0;
                        }}
                        finalFocus={() => !isChosen.current}
                        onFocus={({target, currentTarget}) => {
                            if (isFresh.current && target === currentTarget) currentTarget.querySelector<HTMLElement>("[role=menuitem]")?.focus({preventScroll: true});
                            isFresh.current = false;
                        }}
                        className="enter-fade max-h-[var(--available-height)] max-w-[var(--available-width)] min-w-field-short overflow-y-auto rounded-inner bg-surface p-1 text-ink shadow-panel outline-none data-starting-style:-translate-y-2 data-ending-style:-translate-y-2 data-[side=top]:data-starting-style:translate-y-2 data-[side=top]:data-ending-style:translate-y-2"
                    >
                        {children(choose, id => shownRunning.has(id))}
                    </Base.Popup>
                </Base.Positioner>
            </Base.Portal>
        </Base.Root>
    );
};
