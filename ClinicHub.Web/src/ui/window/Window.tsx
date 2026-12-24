import {type KeyboardEvent, type Ref, useLayoutEffect, useRef, useState} from "react";
import {Dialog} from "@base-ui/react/dialog";
import {CircleAlert, X} from "lucide-react";
import {useTranslation} from "react-i18next";
import {Button} from "../button/Button.tsx";
import {GuardContext} from "../button/guard.ts";
import {IconButton} from "../button/IconButton.tsx";
import {useClosingGuard} from "../button/useClosingGuard.ts";
import {cx} from "../cx.ts";
import {returnFocus} from "../root/focus.ts";
import {usePortalPlace} from "../root/portalPlace.ts";
import {runPress} from "../root/runPress.ts";
import {SCREEN_TOP} from "../root/screenTop.ts";
import {useKept} from "../root/useKept.ts";
import {useKeyboard} from "../root/useKeyboard.ts";
import {Words} from "../text/Words.tsx";
import type {Outcome, Press} from "../types.ts";
import type {WindowProps} from "./types.ts";
import {useScrolls} from "./useScrolls.ts";

export const Window = (props: WindowProps) => {
    const {open, onClose, typed} = props;
    const place = usePortalPlace();
    const {covered, pushed} = useKeyboard();
    const opener = useRef<Element | null>(null);
    const title = useRef<HTMLHeadingElement>(null);
    const leave = useRef<HTMLButtonElement>(null);
    const popup = useRef<HTMLDivElement>(null);
    /** The act's promise. While it is there nothing closes the window. */
    const work = useRef<Promise<Outcome> | null>(null);
    const guard = useClosingGuard(open);
    const shown = useKept(props, open);

    useLayoutEffect(() => {
        if (!open) return;
        work.current = null;
        if (!popup.current?.contains(document.activeElement)) opener.current = document.activeElement;
    }, [open]);

    const close = (): Outcome => {
        // Nothing was done: the same button closes it as soon as the act has ended
        if (work.current) return "opened";
        guard.leave();
        onClose();
        return undefined;
    };
    const act = () => {
        const answer = runPress(props.act.onPress);
        if (!(answer instanceof Promise)) return answer;
        const own = answer.finally(() => {
            if (work.current === own) work.current = null;
        });
        work.current = own;
        return own;
    };

    return (
        <Dialog.Root
            open={open}
            onOpenChange={(next, {reason}) => {
                if (!next && !(typed && reason === "outside-press")) close();
            }}
        >
            <Dialog.Portal container={place}>
                <Dialog.Backdrop className="enter-fade fixed inset-0 z-dialog bg-scrim"/>
                {/* The part of the screen that is seen: the on-screen keyboard may lie over the rest */}
                <Dialog.Viewport
                    className="fixed inset-0 z-dialog flex items-end justify-center pt-6 tablet:items-center tablet:p-6"
                    style={{insetBlockStart: `max(${pushed}px, ${SCREEN_TOP})`, insetBlockEnd: covered}}
                >
                    <Dialog.Popup
                        ref={popup}
                        initialFocus={shown.forGood ? leave : title}
                        finalFocus={() => {
                            returnFocus(popup.current, opener.current);
                            return false;
                        }}
                        className="flex max-h-full w-full flex-col overflow-y-auto rounded-ss-sheet rounded-se-sheet bg-surface shadow-dialog outline-none transition duration-move ease-in-place data-ending-style:translate-y-full data-ending-style:duration-small data-ending-style:ease-leave data-starting-style:translate-y-full tablet:max-w-dialog tablet:rounded-sheet tablet:duration-small tablet:data-ending-style:translate-y-0 tablet:data-ending-style:scale-95 tablet:data-ending-style:opacity-0 tablet:data-starting-style:translate-y-0 tablet:data-starting-style:scale-95 tablet:data-starting-style:opacity-0"
                    >
                        <Inside {...shown} titleRef={title} leaveRef={leave} begin={guard.begin} onLeave={close} onAct={act}/>
                    </Dialog.Popup>
                </Dialog.Viewport>
            </Dialog.Portal>
        </Dialog.Root>
    );
};

type InsideProps = WindowProps & {
    titleRef: Ref<HTMLHeadingElement>;
    leaveRef: Ref<HTMLButtonElement>;
    /** The guard of the act's place. */
    begin: (button: Element) => (isWell: boolean) => void;
    onLeave: Press;
    onAct: Press;
};

const Inside = ({title, children, act, error, leave, forGood, titleRef, leaveRef, begin, onLeave, onAct}: InsideProps) => {
    const {t} = useTranslation();
    const [body, setBody] = useState<HTMLDivElement | null>(null);
    const isScrolling = useScrolls(body);
    const actButton = useRef<HTMLButtonElement>(null);
    /** The PIN is the last thing asked: Enter in it presses the act. In any other field Enter does nothing. */
    const onKeyDown = (event: KeyboardEvent) => {
        if (event.key !== "Enter" || event.repeat || event.nativeEvent.isComposing) return;
        if (!(event.target instanceof HTMLInputElement && event.target.type === "password")) return;
        event.preventDefault();
        actButton.current?.click();
    };
    return (
        <>
            <div className="flex shrink-0 items-start gap-3 ps-6 pe-4 pt-4">
                <Dialog.Title ref={titleRef} tabIndex={-1} className="min-w-0 flex-1 py-1 text-section font-strong wrap-break-word outline-none">
                    <Words>{title}</Words>
                </Dialog.Title>
                <IconButton icon={X} name={t("ui.close")} onPress={onLeave}/>
            </div>
            {/* With nothing in it to press, a tall text is still reached and scrolled by keyboard */}
            <div
                ref={setBody}
                tabIndex={isScrolling ? 0 : undefined}
                onKeyDown={onKeyDown}
                className="focus-ring-inside min-h-control-big shrink overflow-y-auto px-6 py-2"
            >
                <Dialog.Description render={<div/>}><Words>{children}</Words></Dialog.Description>
            </div>
            <div className="flex shrink-0 flex-col gap-4 px-6 pt-4 pb-6">
                {/* Here from the first: the page's own result lies under the shade */}
                <div role="alert" className={cx(!error && "contents")}>
                    {error && <p className="flex items-start gap-2 text-danger-ink"><CircleAlert className="size-icon" aria-hidden/><span className="min-w-0 wrap-break-word"><Words>{error}</Words></span></p>}
                </div>
                {forGood && <p className="font-label">{t("ui.cannotUndo")}</p>}
                <div className="flex flex-wrap items-center gap-3">
                    <GuardContext value={begin}>
                        <Button ref={actButton} kind={act.danger ? "danger" : "main"} filled={act.danger} size="big" name={act.name} disabledReason={act.disabledReason} records={act.records} onPress={onAct}>
                            {act.label}
                        </Button>
                    </GuardContext>
                    <Button ref={leaveRef} kind="quiet" size="big" onPress={onLeave}>{leave ?? t("ui.notNow")}</Button>
                </div>
            </div>
        </>
    );
};
