import {type ReactNode} from "react";
import {GuardContext} from "../button/guard.ts";
import {usePress} from "../button/usePress.ts";
import {WorkingMark} from "../button/WorkingMark.tsx";
import {cx} from "../cx.ts";
import {isPlainPress} from "../frame/pressed.ts";
import {Words} from "../text/Words.tsx";
import type {Outcome, Press} from "../types.ts";
import type {LineProps} from "./types.ts";

type Open = NonNullable<LineProps["open"]>;

/** Its pressed area is the whole line; the line's own buttons lie over it. */
const NAME = cx("focus-ring min-w-0 cursor-pointer rounded-mark text-start font-label wrap-anywhere text-main-ink after:absolute after:inset-0");

/** A second press right after the first opens nothing again, whatever the page answers. */
const once = (onPress: Press) => (): Outcome | Promise<Outcome> => {
    const end = (outcome: Outcome) => outcome === "opened" ? undefined : outcome;
    const answer = onPress();
    return answer instanceof Promise ? answer.then(end) : end(answer);
};

/** The name of a line that opens something: a button, or a link when it leads to a page. */
export const LineName = ({children, open, isOpen}: { children: ReactNode; open: Open; isOpen?: boolean }) => (
    // It only opens: the lines beside it can be pressed at once
    <GuardContext value={null}>
        {"href" in open ? <NameLink {...open} isOpen={isOpen}>{children}</NameLink> : <NameButton {...open} isOpen={isOpen}>{children}</NameButton>}
    </GuardContext>
);

const NameButton = ({children, onPress, isOpen}: { children: ReactNode; onPress: Press; isOpen?: boolean }) => {
    const {isWorking, handlers} = usePress(once(onPress));
    return (
        <span className="inline-flex min-w-0 items-center gap-2">
            <button type="button" data-stop aria-current={isOpen || undefined} aria-busy={isWorking || undefined} className={NAME} {...handlers}><Words>{children}</Words></button>
            {isWorking && <WorkingMark sizeClassName="size-4"/>}
        </span>
    );
};

const NameLink = ({children, href, onNavigate, isOpen}: Extract<Open, { href: string }> & { children: ReactNode; isOpen?: boolean }) => {
    const {handlers} = usePress(once(() => onNavigate?.(href)));
    return (
        <a
            href={href}
            data-stop
            aria-current={isOpen || undefined}
            onClick={event => {
                // Any other press, and a page that says nothing of it, is the browser's
                if (!onNavigate || !isPlainPress(event)) return;
                event.preventDefault();
                void handlers.onClick(event);
            }}
            className={NAME}
        >
            <Words>{children}</Words>
        </a>
    );
};
