import {type FocusEvent, type KeyboardEvent, useRef, useState} from "react";
import {flushSync} from "react-dom";
import {Search, X} from "lucide-react";
import {useTranslation} from "react-i18next";
import {cx} from "../cx.ts";
import {useFieldIds} from "../field/fieldIds.ts";
import {SearchBox} from "../field/SearchBox.tsx";
import {usePortalPlace} from "../root/portalPlace.ts";
import {BarIconButton} from "./BarButton.tsx";
import {useFramePlace} from "./place.ts";
import type {BarSearchProps} from "./types.ts";

/** A field where the bar has room for it; else an icon that opens the field over the bar. */
export const BarSearch = <T, >({label, onLeave, onChoose, ...search}: BarSearchProps<T>) => {
    const {t} = useTranslation();
    const {isSearchTight, setIsSearchOpen} = useFramePlace();
    const ids = useFieldIds({});
    const popups = usePortalPlace();
    const [isOpen, setIsOpen] = useState(false);
    const box = useRef<HTMLDivElement>(null);
    const button = useRef<HTMLButtonElement>(null);

    const change = (next: boolean) => {
        // At once: a phone brings its keyboard only for a focus that comes with the press itself
        flushSync(() => {
            setIsOpen(next);
            setIsSearchOpen(next);
        });
    };
    const open = () => {
        change(true);
        box.current?.querySelector("input")?.focus();
    };
    const close = () => {
        change(false);
        button.current?.focus({preventScroll: true});
    };
    const onKeyDown = (event: KeyboardEvent) => {
        // The first Esc closes the list
        const isListOpen = box.current?.querySelector("[aria-expanded=true]");
        if (!isOpen || event.key !== "Escape" || isListOpen) return;
        event.preventDefault();
        event.stopPropagation();
        close();
    };
    const onBlur = ({relatedTarget}: FocusEvent) => {
        if (box.current?.contains(relatedTarget) || popups?.contains(relatedTarget)) return;
        // Leaving for another program is not leaving the field
        setTimeout(() => {
            if (box.current?.contains(document.activeElement)) return;
            onLeave?.();
            if (isOpen) change(false);
        });
    };

    return (
        <>
            <div className={cx(isOpen ? "invisible" : !isSearchTight && "computer:hidden")}>
                <BarIconButton ref={button} icon={Search} name={t("ui.search")} onPress={open}/>
            </div>
            <div
                ref={box}
                onKeyDownCapture={onKeyDown}
                onBlur={onBlur}
                className={cx(
                    isOpen
                        ? "absolute inset-0 z-sticky flex items-center gap-2 bg-bar px-4 computer:inset-y-0 computer:start-auto computer:end-0 computer:w-search computer:px-0"
                        : isSearchTight ? "hidden" : "hidden computer:block",
                )}
            >
                <div className="min-w-0 flex-1">
                    <label htmlFor={ids.control} className="unseen">{label}</label>
                    <SearchBox
                        {...search}
                        ids={ids}
                        placeholder={label}
                        onChoose={item => {
                            if (isOpen) close();
                            onChoose(item);
                        }}
                    />
                </div>
                {isOpen && <BarIconButton icon={X} name={t("ui.close")} onPress={close}/>}
            </div>
        </>
    );
};
