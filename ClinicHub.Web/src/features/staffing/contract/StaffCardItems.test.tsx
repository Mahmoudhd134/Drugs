import {describe, expect, test, vi} from "vitest";
import {screen, waitFor, within} from "@testing-library/react";
import i18n from "../../../i18n";
import {renderWithProviders} from "../../../test";
import {alerts, nextPress, plain, said} from "../../../test/testUi.tsx";
import {UiRoot} from "../../../ui/root/UiRoot.tsx";
import {type StaffCardEntry, StaffCardItems, type StaffCardItemsProps} from "./StaffCardItems.tsx";

// What a module adds to a staff member's card (docs/features/access/tech.md): the server gives a reader only what they may see.

const TEXTS = {
    ar: {history: "ماذا فتح؟", hours: "أوقات عمله", none: "لا أوقات بعد", failed: "لم نستطع عرض هذا الجزء.", tryAgain: "حاول مرة أخرى"},
    en: {history: "What did they open?", hours: "Their hours", none: "No hours yet", failed: "We couldn't show this part.", tryAgain: "Try again"},
};

const HISTORY: StaffCardEntry = {module: "exampleHistory", failed: false, answers: [{name: {key: "exampleCard.history"}, opens: "example-history/7"}]};
const HOURS: StaffCardEntry = {module: "exampleHours", failed: false, answers: [{name: {key: "exampleCard.hours"}, opens: "example-hours/7", state: {key: "exampleCard.none"}}]};

describe.each(["ar", "en"] as const)("the modules' buttons on a staff member's card (%s) @area:access", lang => {
    const t = TEXTS[lang];

    /** The card of staff member 7, for a reader whom the server gives `entries`, or whose first question fails. */
    const openCard = async (...entries: StaffCardEntry[] | [Error]) => {
        for (const code of ["ar", "en"] as const) i18n.addResourceBundle(code, "translation", {exampleCard: TEXTS[code]}, true, true);
        const read = vi.fn<StaffCardItemsProps["read"]>(async () => {
            const [first] = entries;
            if (first instanceof Error) throw first;
            return entries as StaffCardEntry[];
        });
        const rendered = await renderWithProviders(<UiRoot><section data-testid="card"><StaffCardItems staffId={7} read={read}/></section></UiRoot>, {lang, route: "/example-staff/7"});
        await waitFor(() => expect(read).toHaveBeenCalled());
        return {...rendered, read, card: screen.getByTestId("card")};
    };
    /** A page is opened by a link, or by a button that goes there. */
    const pressable = (name: string) => [...screen.queryAllByRole("link", {name: said(name)}), ...screen.queryAllByRole("button", {name: said(name)})];

    test("who has its permission sees the button, and it opens the module's page @STF-008", async () => {
        const {user, read, location} = await openCard(HISTORY);
        await waitFor(() => expect(pressable(t.history)).toHaveLength(1));
        expect(read).toHaveBeenCalledWith(7);
        await user.click(pressable(t.history)[0]);
        expect(location().pathname).toBe("/example-history/7");
    });

    test("two modules' buttons stand in the server's order, each with what it says now @STF-008", async () => {
        const {card} = await openCard(HISTORY, HOURS);
        await waitFor(() => expect(pressable(t.hours)).toHaveLength(1));
        const text = plain(card.textContent);
        expect(text).toContain(t.none);
        expect(text.indexOf(t.history)).toBeGreaterThanOrEqual(0);
        expect(text.indexOf(t.history)).toBeLessThan(text.indexOf(t.hours));
    });

    test("who hasn't sees nothing of it, not a gap @STF-008", async () => {
        const {read, card} = await openCard();
        await read.mock.results[0].value;
        await waitFor(() => expect(card).toBeEmptyDOMElement());
    });

    const FAILED: StaffCardEntry = {module: "exampleHistory", failed: true, answers: []};
    const again = () => screen.getByRole("button", {name: t.tryAgain});

    test("a module that couldn't say says so in its place, the other stays; «try again» asks it alone, also when it fails again @STF-026", async () => {
        const {user, read, card} = await openCard(FAILED, HOURS);
        await waitFor(() => expect(alerts()).toEqual([t.failed]));
        const [failed, hours] = within(card).getAllByRole("listitem");
        expect(failed).toContainElement(again());
        const saysHours = plain(hours.textContent);
        expect(saysHours).toBe(t.hours + t.none);

        read.mockResolvedValueOnce([FAILED]);
        await user.click(again());
        await waitFor(() => expect(again()).not.toHaveAttribute("aria-busy", "true"));
        expect(read.mock.calls).toEqual([[7], [7, "exampleHistory"]]);
        expect(alerts()).toEqual([t.failed]);
        expect(again()).toHaveFocus();

        read.mockResolvedValueOnce([HISTORY]);
        nextPress();
        await user.click(again());
        await waitFor(() => expect(pressable(t.history)).toHaveLength(1));
        expect(read.mock.calls.slice(2)).toEqual([[7, "exampleHistory"]]);
        expect(alerts()).toEqual([]);
        const lines = within(card).getAllByRole("listitem");
        expect(lines.map(line => plain(line.textContent))).toEqual([t.history, saysHours]);
        expect(lines[1], "the same line, not drawn again").toBe(hours);
    });

    test("the card couldn't be read at all: said once, and «try again» asks for all of it @STF-026", async () => {
        const {user, read} = await openCard(new Error("example fault"));
        await waitFor(() => expect(alerts()).toEqual([t.failed]));
        read.mockRejectedValueOnce(new Error("example fault"));
        await user.click(again());
        await waitFor(() => expect(again()).not.toHaveAttribute("aria-busy", "true"));
        expect(alerts()).toEqual([t.failed]);
        expect(again()).toHaveFocus();

        read.mockResolvedValueOnce([HISTORY, HOURS]);
        nextPress();
        await user.click(again());
        await waitFor(() => expect(pressable(t.history)).toHaveLength(1));
        expect(pressable(t.hours)).toHaveLength(1);
        expect(read.mock.calls).toEqual([[7], [7], [7]]);
        expect(alerts()).toEqual([]);
    });
});
