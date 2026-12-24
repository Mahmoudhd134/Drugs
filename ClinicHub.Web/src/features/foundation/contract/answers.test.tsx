import {type ReactNode, useState} from "react";
import {afterEach, describe, expect, test, vi} from "vitest";
import {act, screen, waitFor, within} from "@testing-library/react";
import {holdTimers, installLayout, renderWithProviders} from "../../../test";
import {read, reads, renderFoundation, SETUP_TEXTS} from "../../../test/pages/foundation.tsx";
import type {Outcome} from "../../../ui/types.ts";
import {ConfirmChange} from "./ConfirmChange.tsx";
import {LeftOpen} from "./LeftOpen.tsx";
import {ReadyMessage} from "./ReadyMessage.tsx";
import {SavedMark} from "./SavedMark.tsx";
import {StartFrom} from "./StartFrom.tsx";
import {useSaveItself} from "./useSaveItself.ts";

// The temporary answers a module's screen uses: docs/features/foundation/tech.md "Mechanisms and their temporary answers", the
// table of the SPA; what an act answers: docs/design/ui-parts.md "For all parts".

/** An answer that comes when the test says so. */
const anAnswer = () => {
    let settle!: (outcome: Outcome) => void;
    const promise = new Promise<Outcome>(resolve => {
        settle = resolve;
    });
    return {promise, come: (outcome?: Outcome) => act(async () => settle(outcome))};
};

const TEXTS = {
    ar: {
        now: "الآن", after: "بعد التغيير", startsNow: "يبدأ الآن.", notNow: "ليس الآن", notDone: "لم يُحفظ. حاول مرة أخرى.",
        unknown: "لا نعرف هل حُفظ. تأكد قبل أن تكرر.",
        saved: "محفوظ", failed: "لم يُحفظ بعد", unknownSave: "لا نعرف هل حُفظ", tryAgain: "حاول مرة أخرى",
        startEmpty: "ابدأ فارغًا", copy: "انسخ النص", copied: "نُسخ النص", notCopied: "لم يُنسخ النص. حدّده وانسخه بنفسك.",
        oneOther: "واحد آخر ينتظر", twoOthers: "اثنان آخران ينتظران", allLeft: "كل ما بقي مفتوحًا",
    },
    en: {
        now: "Now", after: "After the change", startsNow: "It starts now.", notNow: "Not now", notDone: "Not saved. Try again.",
        unknown: "We don't know if it was saved. Check before you repeat.",
        saved: "Saved", failed: "Not saved yet", unknownSave: "We don't know if it was saved", tryAgain: "Try again",
        startEmpty: "Start empty", copy: "Copy the text", copied: "The text is copied", notCopied: "The text wasn't copied. Select it and copy it yourself.",
        oneOther: "1 other waiting", twoOthers: "2 others waiting", allLeft: "Everything left open",
    },
};

const onAScreen = (lang: "ar" | "en", element: ReactNode) =>
    renderFoundation({lang, route: "/example", pages: [{part: "clinicToday", path: "/example", element}]});

// A window closed by its act leaves its place deaf for a moment, and without a layout every place is the same one: the mouse leaves it
afterEach(() => void window.dispatchEvent(new PointerEvent("pointermove", {pointerType: "mouse", clientX: 5_000, clientY: 5_000})));

describe.each(["ar", "en"] as const)("confirming a change (%s) @area:access", lang => {
    const t = TEXTS[lang];

    /** A price of 300 whose change to 350 answers with `change`. */
    const openPrice = async (change: () => Outcome | Promise<Outcome>, problem?: string) => {
        const Price = () => {
            const [price, setPrice] = useState("300");
            const [isAsking, setIsAsking] = useState(false);
            return (
                <>
                    <p data-testid="price">{price}</p>
                    <button type="button" onClick={() => setIsAsking(true)}>edit</button>
                    <ConfirmChange
                        open={isAsking} onClose={() => setIsAsking(false)} title="Visit price?" from="300" to="350" problem={problem}
                        act={{label: "Change it", onPress: async () => {
                            const outcome = await change();
                            if (!outcome) setPrice("350");
                            return outcome;
                        }}}
                    />
                </>
            );
        };
        const rendered = await onAScreen(lang, <Price/>);
        await rendered.user.click(screen.getByRole("button", {name: "edit"}));
        const dialog = await screen.findByRole("dialog", {name: "Visit price?"});
        return {...rendered, dialog, press: () => rendered.user.click(within(dialog).getByRole("button", {name: "Change it"}))};
    };
    const price = () => screen.getByTestId("price").textContent;

    test("the window shows the value now and the one after, and that it starts now @ANS-010", async () => {
        const {dialog} = await openPrice(() => undefined);
        expect(within(dialog).getAllByRole("term").map(term => read(term.textContent))).toEqual([t.now, t.after]);
        expect(within(dialog).getAllByRole("definition").map(value => read(value.textContent))).toEqual(["300", "350"]);
        expect(within(dialog).getByText(t.startsNow)).toBeInTheDocument();
    });

    test.each(["the button", "Escape"])("giving up with %s changes nothing @ANS-010", async way => {
        const change = vi.fn(() => undefined);
        const {user, dialog} = await openPrice(change);
        if (way === "Escape") await user.keyboard("{Escape}");
        else await user.click(within(dialog).getByRole("button", {name: t.notNow}));
        await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
        expect(change).not.toHaveBeenCalled();
        expect(price()).toBe("300");
    });

    test("pressed twice it changes once; the window closes when it is done, not before @ANS-010", async () => {
        const answer = anAnswer();
        const change = vi.fn(() => answer.promise);
        const {press} = await openPrice(change);
        await press();
        await press();
        expect(change).toHaveBeenCalledTimes(1);
        expect(screen.getByRole("dialog")).toBeInTheDocument();
        expect(price()).toBe("300");
        await answer.come();
        await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
        expect(price()).toBe("350");
    });

    test.each([
        ["it wasn't done", "notDone", undefined, t.notDone],
        ["it wasn't done and the page knows why", "notDone", "Someone else changed it.", "Someone else changed it."],
        ["nobody knows", "unknown", undefined, t.unknown],
    ] as const)("%s: the window stays and says so, the value as it was @ANS-010", async (_when, outcome, problem, sentence) => {
        const {press} = await openPrice(async () => outcome, problem);
        await press();
        await waitFor(() => expect(within(screen.getByRole("dialog")).getByRole("alert")).toHaveTextContent(sentence));
        expect(price()).toBe("300");
    });
});

describe.each(["ar", "en"] as const)("a screen that saves itself (%s) @area:access", lang => {
    const t = TEXTS[lang];
    const STOPPED = 800;

    /** A note whose saves wait for the test's answers, in order. */
    const openNote = async () => {
        installLayout();
        const answers = [anAnswer(), anAnswer(), anAnswer()];
        let next = 0;
        const save = vi.fn<(text: string) => Promise<Outcome>>(() => answers[next++].promise);
        const Note = () => {
            const {state, change, tryAgain} = useSaveItself(save);
            return <><input aria-label="note" onChange={event => change(event.target.value)}/><SavedMark state={state} tryAgain={tryAgain}/></>;
        };
        const rendered = await renderWithProviders(<Note/>, {lang});
        const timers = holdTimers();
        const type = (text: string) => rendered.user.type(screen.getByRole("textbox"), text);
        const texts = () => save.mock.calls.map(([text]) => text);
        return {...rendered, answers, timers, type, texts};
    };
    const isSaid = (text: string) => screen.queryByText(text) !== null;

    test("nothing is said before typing; it saves once typing stops, and says «saved» only after it was @ANS-020", async () => {
        const {answers, timers, type, texts} = await openNote();
        expect(isSaid(t.saved)).toBe(false);
        await type("a");
        await timers.advance(STOPPED - 1);
        await type("b");
        await timers.advance(STOPPED - 1);
        expect(texts(), "still typing").toEqual([]);
        await timers.advance(1);
        expect(texts()).toEqual(["ab"]);
        expect(isSaid(t.saved)).toBe(false);
        await answers[0].come();
        expect(screen.getByRole("status")).toHaveTextContent(t.saved);

        await type("c");
        expect(isSaid(t.saved), "what is on the screen isn't saved any more").toBe(false);
    });

    test.each([["failed", "notDone"], ["unknownSave", "unknown"]] as const)(
        "a save that ended as %s never says «saved», and «try again» saves the same text @ANS-020", async (sentence, outcome) => {
            const {user, answers, timers, type, texts} = await openNote();
            await type("ab");
            await timers.advance(STOPPED);
            await answers[0].come(outcome);
            expect(screen.getByRole("status")).toHaveTextContent(t[sentence]);
            expect(isSaid(t.saved)).toBe(false);

            await user.click(screen.getByRole("button", {name: t.tryAgain}));
            expect(texts()).toEqual(["ab", "ab"]);
            expect(isSaid(t.saved)).toBe(false);
            await answers[1].come();
            expect(screen.getByRole("status")).toHaveTextContent(t.saved);
            expect(screen.queryByRole("button", {name: t.tryAgain})).not.toBeInTheDocument();
        });

    test("typed while a save runs: one save at a time, the newest text last, and only then «saved» @ANS-020", async () => {
        const {answers, timers, type, texts} = await openNote();
        await type("a");
        await timers.advance(STOPPED);
        await type("b");
        await timers.advance(STOPPED);
        expect(texts(), "the first still runs").toEqual(["a"]);
        await answers[0].come();
        expect(texts()).toEqual(["a", "ab"]);
        expect(isSaid(t.saved)).toBe(false);
        await answers[1].come();
        expect(isSaid(t.saved)).toBe(true);
    });

    test("leaving the screen, or the tab, saves at once @ANS-020", async () => {
        const {answers, type, texts, unmount} = await openNote();
        await type("a");
        const hidden = vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
        act(() => void document.dispatchEvent(new Event("visibilitychange")));
        expect(texts()).toEqual(["a"]);
        await answers[0].come();
        hidden.mockRestore();
        await type("b");
        expect(texts()).toEqual(["a"]);
        unmount();
        expect(texts()).toEqual(["a", "ab"]);
    });
});

describe.each(["ar", "en"] as const)("start from, a ready message and what was left open (%s) @area:access", lang => {
    const t = TEXTS[lang];

    test("something new starts from nothing, and that is the only choice @ANS-021", async () => {
        const start = vi.fn();
        const {user} = await onAScreen(lang, <StartFrom onStartEmpty={start}/>);
        const [only, ...others] = within(screen.getByRole("main")).getAllByRole("button");
        expect(others).toEqual([]);
        expect(only).toHaveAccessibleName(t.startEmpty);
        await user.click(only);
        expect(start).toHaveBeenCalledTimes(1);
    });

    const MESSAGE = "موعدك غدًا 6:30 م.\n  El Nour Clinic, 0100 000 0184 \n";

    test("a ready message is shown, and «copy the text» copies it letter for letter @ANS-021", async () => {
        vi.stubGlobal("isSecureContext", true);
        const {user} = await onAScreen(lang, <ReadyMessage text={MESSAGE}/>);
        const [only, ...others] = within(screen.getByRole("main")).getAllByRole("button");
        expect(others).toEqual([]);
        expect(only).toHaveAccessibleName(t.copy);
        expect(read(screen.getByRole("main").textContent)).toContain(read(MESSAGE));
        await user.click(only);
        expect(await screen.findByText(t.copied)).toBeInTheDocument();
        expect(await navigator.clipboard.readText()).toBe(MESSAGE);
    });

    test("a copy the browser refuses is never called copied @ANS-021", async () => {
        installLayout();
        const {user} = await renderWithProviders(<ReadyMessage text={MESSAGE}/>, {lang, clipboard: {fails: true, execCommand: false}});
        await user.click(screen.getByRole("button", {name: t.copy}));
        expect(await screen.findByText(t.notCopied)).toBeInTheDocument();
        expect(screen.queryByText(t.copied)).not.toBeInTheDocument();
    });

    test("another text in its place isn't called copied, until it is @ANS-021", async () => {
        vi.stubGlobal("isSecureContext", true);
        const OTHER = "موعدك بعد غد 7:00 م.";
        const Messages = () => {
            const [text, setText] = useState(MESSAGE);
            return <><ReadyMessage text={text}/><button type="button" onClick={() => setText(OTHER)}>other</button></>;
        };
        const {user} = await onAScreen(lang, <Messages/>);
        const copy = () => user.click(screen.getByRole("button", {name: t.copy}));
        await copy();
        expect(await screen.findByText(t.copied)).toBeInTheDocument();
        await user.click(screen.getByRole("button", {name: "other"}));
        expect(read(screen.getByRole("main").textContent)).toContain(OTHER);
        expect(screen.queryByText(t.copied)).not.toBeInTheDocument();
        expect(await navigator.clipboard.readText()).toBe(MESSAGE);
        await copy();
        expect(await screen.findByText(t.copied)).toBeInTheDocument();
        expect(await navigator.clipboard.readText()).toBe(OTHER);
    });

    test("the others, asked for by keyboard: the focus is on the list that opens @ANS-055", async () => {
        const items = [1, 2, 3, 4, 5].map(number => ({id: String(number), text: `Form ${number}`, act: {label: `Continue ${number}`, onPress: () => undefined}}));
        const {user} = await onAScreen(lang, <LeftOpen items={items}/>);
        const others = await screen.findByRole("button", {name: reads(t.twoOthers)});
        act(() => others.focus());
        await user.keyboard("{Enter}");
        expect(screen.getByRole("list", {name: t.allLeft})).toHaveFocus();
    });

    test("one more than fits is counted in the singular @ANS-023", async () => {
        const items = [1, 2, 3, 4].map(number => ({id: String(number), text: `Form ${number}`}));
        await onAScreen(lang, <LeftOpen items={items}/>);
        expect(await screen.findByRole("button", {name: reads(t.oneOther)})).toBeInTheDocument();
    });

    test("what was left open stands on the module's screen, all of it when asked, and on no other @ANS-023", async () => {
        const open = vi.fn();
        const items = [1, 2, 3, 4, 5].map(number => ({id: String(number), text: `Form ${number}`, act: {label: `Continue ${number}`, onPress: () => open(number)}}));
        const {user, router} = await onAScreen(lang, <LeftOpen items={items}/>);
        await user.click(await screen.findByRole("button", {name: "Continue 1"}));
        expect(open.mock.calls).toEqual([[1]]);

        await user.click(screen.getByRole("button", {name: reads(t.twoOthers)}));
        const list = screen.getByRole("list", {name: t.allLeft});
        expect(within(list).getAllByRole("listitem").map(item => read(item.textContent)))
            .toEqual([1, 2, 3, 4, 5].map(number => `Form ${number}Continue ${number}`));

        await act(async () => router!.navigate("/setup"));
        expect(await screen.findByRole("heading", {level: 1, name: SETUP_TEXTS[lang].setup})).toBeInTheDocument();
        expect(screen.queryByText(/Form \d/)).not.toBeInTheDocument();
    });
});
