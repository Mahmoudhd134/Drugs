import {type KeyboardEvent, useRef, useState} from "react";
import {useTranslation} from "react-i18next";
import {Combobox} from "@base-ui/react/combobox";
import {Search} from "lucide-react";
import {Button} from "../button/Button.tsx";
import {useLanguage} from "../../hooks/useLanguage.ts";
import {usePortalPlace} from "../root/portalPlace.ts";
import {useSeenPage} from "../root/useSeenPage.ts";
import {type FieldIds, partOfField} from "./fieldIds.ts";
import {box, list, listLine} from "./look.ts";
import {cx} from "../cx.ts";
import {directionOf} from "../text/direction.ts";
import {Words} from "../text/Words.tsx";
import type {FieldProps, SearchFieldProps} from "./types.ts";

/** The input of a SearchField and its list, without the label: the bar's search has its own. */
export const SearchBox = <T, >({ids, invalid, text, onTextChange, results, keyOf, nameOf, show, onChoose, onSearchAgain, nothingFound, placeholder}:
    Omit<SearchFieldProps<T>, keyof FieldProps> & { ids: FieldIds; invalid?: boolean; placeholder?: string }) => {
    const {t} = useTranslation();
    const {dir: page} = useLanguage();
    // A Latin name is written from left to right, and still stands at the start side, after the icon
    const own = directionOf(text, page);
    const isTurned = own !== page;
    const place = usePortalPlace();
    const [wanted, setWanted] = useState(false);
    const open = wanted && text.trim() !== "";
    // The result the arrows are on. When it isn't among new results no other may take its mark, or Enter would choose a
    // person nobody looked at: one drawing without results takes the mark off
    const [marked, setMarked] = useState<T | undefined>();
    const markedIsGone = open && marked !== undefined && !results?.some(item => keyOf(item) === keyOf(marked));
    const hasFailed = onSearchAgain !== undefined;
    const isLoading = !hasFailed && results === undefined;
    const items = hasFailed || results === undefined || markedIsGone ? [] : results;
    const input = useRef<HTMLInputElement>(null);
    const nothing = useRef<HTMLDivElement>(null);
    useSeenPage(open, input);
    /** Tab or ArrowDown with nothing found, or with a search that failed: to the button that was offered instead, which stands elsewhere in the page. */
    const goToNextStep = ({key, shiftKey}: KeyboardEvent) => {
        if (!open || (!hasFailed && results?.length !== 0) || shiftKey || (key !== "Tab" && key !== "ArrowDown")) return false;
        const step = nothing.current?.querySelector<HTMLElement>("button, a[href]");
        step?.focus();
        return Boolean(step);
    };
    /** From that button Tab goes on from the field, Shift+Tab goes back to it, and Esc closes the list alone. */
    const leaveNextStep = (event: KeyboardEvent) => {
        if (event.key !== "Tab" && event.key !== "Escape") return;
        event.stopPropagation();
        input.current?.focus();
        if (event.key === "Escape" || event.shiftKey) event.preventDefault();
        if (event.key === "Escape" || !event.shiftKey) setOpen(false);
    };
    const setOpen = (next: boolean) => {
        setWanted(next);
        if (!next) setMarked(undefined);
    };

    return (
        <Combobox.Root<T> items={items} filter={null} value={null} inputValue={text} open={open}
                          openOnInputClick={false} highlightItemOnHover={false}
                          itemToStringLabel={nameOf} isItemEqualToValue={(item, other) => keyOf(item) === keyOf(other)}
                          onItemHighlighted={setMarked}
                          onInputValueChange={(next, {reason}) => {
                              // Choosing and Esc leave the text to the page
                              if (reason === "input-change") onTextChange(next);
                          }}
                          onOpenChange={setOpen}
                          onValueChange={item => {
                              if (item !== null) onChoose(item);
                          }}>
            <div className="relative">
                <Search aria-hidden className="pointer-events-none absolute inset-y-0 start-3 my-auto size-icon text-ink-soft"/>
                <Combobox.Input ref={input} id={ids.control} placeholder={placeholder} dir={isTurned ? own : undefined} aria-describedby={ids.describedBy} aria-invalid={invalid || undefined}
                                autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="search"
                                onKeyDown={event => {
                                    const enterForNobody = event.key === "Enter" && marked === undefined;
                                    if (!enterForNobody && !goToNextStep(event)) return;
                                    event.preventDefault();
                                    event.preventBaseUIHandler();
                                }}
                                className={cx(box, "placeholder:text-ink-soft placeholder:opacity-100", isTurned ? "pe-10 text-end" : "ps-10")}/>
            </div>
            {/* Here from the first load, or a screen reader misses the first count. `aria-live` in writing: the open list hides from it all that has none, but in our root (useSeenPage) */}
            <p role="status" aria-live="polite" className="absolute size-edge-width overflow-hidden opacity-0">
                {open && (hasFailed ? t("ui.searchFailed") : results === undefined ? t("ui.loading") : t("ui.results", {count: results.length}))}
            </p>
            <Combobox.Portal container={place}>
                <Combobox.Positioner sideOffset={8} collisionPadding={8} className="z-dialog outline-none">
                    <Combobox.Popup className={list} {...partOfField(ids)}>
                        {isLoading && <p aria-hidden className="px-3 py-2 text-ink-soft">{t("ui.loading")}</p>}
                        {hasFailed && (
                            <div ref={nothing} onKeyDown={leaveNextStep} className="flex flex-col items-start gap-2 px-3 py-2">
                                <p>{t("ui.searchFailed")}</p>
                                <Button size="line" onPress={() => {
                                    // Its button goes with the answer; the field is where the search goes on
                                    input.current?.focus();
                                    return onSearchAgain();
                                }}>{t("ui.tryAgain")}</Button>
                            </div>
                        )}
                        {!hasFailed && results?.length === 0 && <div ref={nothing} onKeyDown={leaveNextStep} className="px-3 py-2"><Words>{nothingFound ?? t("ui.nothingFound")}</Words></div>}
                        <Combobox.List>
                            {items.map(item => (
                                <Combobox.Item key={keyOf(item)} value={item} className={listLine}>
                                    <div className="min-w-0 flex-1 wrap-anywhere"><Words>{show(item)}</Words></div>
                                </Combobox.Item>
                            ))}
                        </Combobox.List>
                    </Combobox.Popup>
                </Combobox.Positioner>
            </Combobox.Portal>
        </Combobox.Root>
    );
};
