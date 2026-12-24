import {fireEvent, screen, waitFor} from "@testing-library/react";
import {describe, expect, test, vi} from "vitest";
import {Button} from "../button/Button.tsx";
import {Held} from "../testHeld.tsx";
import {listen, liveRegions, markedOption, plain, show} from "../../test/testUi.tsx";
import {SearchField} from "./SearchField.tsx";
import type {SearchFieldProps} from "./types.ts";

type Person = { id: number; name: string; age: number };
const ALI: Person = {id: 1, name: "علي حسن", age: 34};
const MONA: Person = {id: 2, name: "منى سعيد", age: 51};
const ADEL: Person = {id: 3, name: "عادل علي", age: 8};
const field = () => screen.getByRole("combobox", {name: "ابحث عن مريض"});
const options = () => screen.queryAllByRole("option").map(option => plain(option.textContent));
const expectMarked = (text: string) => waitFor(() => expect(markedOption()).toBe(text));

const showField = async ({results = [ALI, MONA, ADEL], ...props}: Partial<SearchFieldProps<Person>> = {}) => {
    const onChoose = vi.fn();
    const onTextChange = vi.fn();
    const onSubmit = vi.fn((event: { preventDefault: () => void }) => event.preventDefault());
    const drawn = (found: readonly Person[] | undefined) => (
        <form onSubmit={onSubmit}>
            <Held start="">{(text, set) => (
                <SearchField label="ابحث عن مريض" text={text} results={found} keyOf={person => person.id} nameOf={person => person.name}
                             show={person => `${person.name}، ${person.age} سنة`} onChoose={onChoose} {...props} onTextChange={next => {
                    onTextChange(next);
                    set(next);
                }}/>
            )}</Held>
        </form>
    );
    const shown = await show(drawn(results));
    return {...shown, onChoose, onTextChange, onSubmit, find: (found: readonly Person[] | undefined) => shown.again(drawn(found))};
};

describe("SearchField @area:ux", () => {
    test("typing opens the results; arrows mark, and Enter takes the marked one @PART-053", async () => {
        const {user, onChoose, onSubmit} = await showField();
        await user.click(field());
        expect(options()).toEqual([]);
        await user.keyboard("عل");
        await screen.findAllByRole("option");
        expect(field()).toHaveAttribute("aria-expanded", "true");
        expect(field()).toHaveFocus();
        expect(markedOption()).toBeNull();
        await user.keyboard("{Enter}");
        expect(onChoose).not.toHaveBeenCalled();
        await user.keyboard("{ArrowDown}");
        await expectMarked("علي حسن، 34 سنة");
        await user.keyboard("{ArrowDown}");
        await expectMarked("منى سعيد، 51 سنة");
        await user.keyboard("{Enter}");
        expect(onChoose.mock.calls).toEqual([[MONA]]);
        expect(onSubmit).not.toHaveBeenCalled();
    });

    test("a press on a result takes it @PART-053", async () => {
        const {user, onChoose} = await showField();
        await user.type(field(), "عل");
        await user.click(await screen.findByRole("option", {name: "عادل علي، 8 سنة"}));
        expect(onChoose.mock.calls).toEqual([[ADEL]]);
    });

    test("Esc closes the list and keeps the text @PART-053", async () => {
        const {user, onChoose, onTextChange} = await showField();
        await user.type(field(), "عل");
        await screen.findAllByRole("option");
        await user.keyboard("{Escape}");
        await waitFor(() => expect(options()).toEqual([]));
        expect(field()).toHaveValue("عل");
        expect(field()).toHaveFocus();
        expect(onTextChange).toHaveBeenLastCalledWith("عل");
        expect(onChoose).not.toHaveBeenCalled();
    });

    test("the number of results is read out @PART-053", async () => {
        const {user} = await showField();
        const heard = listen();
        await user.type(field(), "عل");
        await waitFor(() => expect(heard[heard.length - 1]).toBe("3 نتائج"));
    });

    test("when the results change the mark stays on its person, and goes with them: Enter never takes another @PART-053", async () => {
        const {user, onChoose, find} = await showField();
        await user.type(field(), "عل");
        await screen.findAllByRole("option");
        await user.keyboard("{ArrowDown}");
        await expectMarked("علي حسن، 34 سنة");
        find([MONA, ALI]);
        await waitFor(() => expect(options()).toHaveLength(2));
        await expectMarked("علي حسن، 34 سنة");
        find([MONA, ADEL]);
        await waitFor(() => expect(options()).toContain("عادل علي، 8 سنة"));
        await waitFor(() => expect(markedOption()).toBeNull());
        await user.keyboard("{Enter}");
        expect(onChoose).not.toHaveBeenCalled();
    });

    test("exactly the page's results, in the page's order, whatever is typed @PART-054", async () => {
        const {user, find} = await showField({results: [MONA, ALI]});
        await user.type(field(), "0100");
        await screen.findAllByRole("option");
        expect(options()).toEqual(["منى سعيد، 51 سنة", "علي حسن، 34 سنة"]);
        find([ADEL, MONA, ALI]);
        await waitFor(() => expect(options()).toEqual(["عادل علي، 8 سنة", "منى سعيد، 51 سنة", "علي حسن، 34 سنة"]));
    });

    test("still looking and nothing found: each in its own words, and the text stays @PART-055", async () => {
        const {user, find} = await showField();
        find(undefined);
        await user.type(field(), "علي");
        expect((await screen.findAllByText("جارٍ التحميل")).length).toBeGreaterThan(0);
        expect(screen.queryByText("لا نتائج")).not.toBeInTheDocument();
        find([]);
        expect((await screen.findAllByText("لا نتائج")).length).toBeGreaterThan(0);
        expect(screen.queryByText("جارٍ التحميل")).not.toBeInTheDocument();
        expect(options()).toEqual([]);
        expect(field()).toHaveValue("علي");
    });

    test("nothing found, in the page's own words @PART-055", async () => {
        const {user} = await showField({results: [], nothingFound: "لا مريض باسم «علي»"});
        await user.type(field(), "علي");
        expect((await screen.findAllByText("لا مريض باسم «علي»")).length).toBeGreaterThan(0);
        // It may still be what is read out
        expect(screen.queryAllByText("لا نتائج").filter(element => !liveRegions().some(region => region.contains(element)))).toEqual([]);
    });

    test.each(["{Tab}", "{ArrowDown}"])("nothing found: %s goes to the next step written there @PART-055", async key => {
        const onAdd = vi.fn();
        const {user} = await showField({results: [], nothingFound: <Button onPress={onAdd}>أضف مريضًا جديدًا</Button>});
        await user.type(field(), "علي");
        const add = await screen.findByRole("button", {name: "أضف مريضًا جديدًا"});
        await user.keyboard(key);
        await waitFor(() => expect(add).toHaveFocus());
        await user.keyboard("{Enter}");
        expect(onAdd).toHaveBeenCalledTimes(1);
    });

    const FAILED = {ar: ["لم ينجح البحث.", "حاول مرة أخرى"], en: ["The search didn't work.", "Try again"]} as const;
    test.each([["ar", undefined], ["ar", []], ["ar", [ALI]], ["en", undefined]] as const)("%s, a search that failed (results: %j): it says so, not that there is nothing, and offers to try again @PART-203", async (lang, results) => {
        const onSearchAgain = vi.fn();
        const drawn = (failed: boolean, found: readonly Person[] | undefined) => (
            <Held start="">{(text, set) => (
                <SearchField label="ابحث عن مريض" text={text} onTextChange={set} results={found} keyOf={person => person.id} nameOf={person => person.name}
                             show={person => person.name} onChoose={vi.fn()} onSearchAgain={failed ? onSearchAgain : undefined}/>
            )}</Held>
        );
        const {user, again} = await show(drawn(true, results), {lang});
        const heard = listen();
        const [sentence, words] = FAILED[lang];
        await user.type(field(), "علي");
        const button = await screen.findByRole("button", {name: words});
        expect(screen.getAllByText(sentence).length).toBeGreaterThan(0);
        await waitFor(() => expect(heard[heard.length - 1]).toBe(sentence));
        for (const other of ["لا نتائج", "Nothing found", "جارٍ التحميل", "Loading"]) expect(screen.queryByText(other), other).not.toBeInTheDocument();
        expect(options()).toEqual([]);
        await user.click(button);
        expect(onSearchAgain).toHaveBeenCalledTimes(1);
        expect(field()).toHaveValue("علي");

        // The page searches again, and finds someone
        again(drawn(false, undefined));
        await waitFor(() => expect(screen.queryByText(sentence)).not.toBeInTheDocument());
        again(drawn(false, [ALI]));
        await waitFor(() => expect(options()).toEqual(["علي حسن"]));
    });

    test.each(["{Tab}", "{ArrowDown}"])("a search that failed: %s goes to «حاول مرة أخرى» @PART-203", async key => {
        const onSearchAgain = vi.fn();
        const {user} = await showField({onSearchAgain});
        await user.type(field(), "علي");
        const button = await screen.findByRole("button", {name: "حاول مرة أخرى"});
        await user.keyboard(key);
        await waitFor(() => expect(button).toHaveFocus());
        await user.keyboard("{Enter}");
        expect(onSearchAgain).toHaveBeenCalledTimes(1);
        await waitFor(() => expect(document.activeElement).not.toBe(document.body));
    });

    test("Enter that ends a word being composed chooses and sends nothing @PART-056", async () => {
        const {user, onChoose, onSubmit} = await showField();
        await user.type(field(), "عل");
        await screen.findAllByRole("option");
        await user.keyboard("{ArrowDown}");
        await expectMarked("علي حسن، 34 سنة");
        fireEvent.compositionStart(field());
        fireEvent.keyDown(field(), {key: "Enter", code: "Enter", keyCode: 229, isComposing: true});
        fireEvent.compositionEnd(field());
        expect(onChoose).not.toHaveBeenCalled();
        expect(onSubmit).not.toHaveBeenCalled();
        expect(field()).toHaveValue("عل");
        await user.keyboard("{Enter}");
        expect(onChoose.mock.calls).toEqual([[ALI]]);
    });

    test("drawn again with an error: the text and the cursor stay @PART-067", async () => {
        const drawn = (error?: string) => (
            <Held start="">{(text, set) => (
                <SearchField label="ابحث عن مريض" error={error} text={text} onTextChange={set} results={[ALI]} keyOf={person => person.id}
                             nameOf={person => person.name} show={person => person.name} onChoose={vi.fn()}/>
            )}</Held>
        );
        const {user, again} = await show(drawn());
        await user.type(field(), "علي");
        const input = field() as HTMLInputElement;
        input.setSelectionRange(1, 1);
        again(drawn("اختر المريض من النتائج."));
        expect(field()).toBe(input);
        expect(input).toHaveFocus();
        expect(input).toHaveValue("علي");
        expect(input.selectionStart).toBe(1);
    });
});
