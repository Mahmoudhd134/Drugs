import {screen, waitFor} from "@testing-library/react";
import {Pencil} from "lucide-react";
import {describe, expect, test, vi} from "vitest";
import {IconButton} from "../button/IconButton.tsx";
import {show, tooltip} from "../../test/testUi.tsx";
import {Window} from "../window/Window.tsx";
import {Tooltip} from "./Tooltip.tsx";

const NAME = "غيّر السعر";
const expectShownUnread = async () => {
    await waitFor(() => expect(tooltip(NAME)).toBeDefined());
    expect(tooltip(NAME)!.closest(`[aria-hidden="true"]`)).not.toBeNull();
    expect(screen.getByRole("button", {name: NAME})).not.toHaveAccessibleDescription();
};

describe("Tooltip @area:ux", () => {
    test.each([
        ["an icon button", <IconButton key="part" icon={Pencil} name={NAME} onPress={vi.fn()}/>],
        ["any button", <Tooltip key="part" text={NAME}><button type="button" aria-label={NAME}/></Tooltip>],
    ])("%s: hovered or focused by keyboard it shows its name, unread, and Esc hides it @PART-074", async (_what, part) => {
        const {user} = await show(part);
        await user.hover(screen.getByRole("button", {name: NAME}));
        expect(tooltip(NAME)).toBeUndefined();
        await expectShownUnread();
        await user.unhover(screen.getByRole("button", {name: NAME}));
        await waitFor(() => expect(tooltip(NAME)).toBeUndefined());
        await user.tab();
        expect(screen.getByRole("button", {name: NAME})).toHaveFocus();
        await expectShownUnread();
        await user.keyboard("{Escape}");
        await waitFor(() => expect(tooltip(NAME)).toBeUndefined());
    });

    test("in a window the first Esc hides the tooltip, the second closes the window @PART-074", async () => {
        const onClose = vi.fn();
        const {user} = await show(
            <Window open onClose={onClose} title="تغيير السعر" act={{label: "احفظ السعر", onPress: vi.fn()}}>
                <IconButton icon={Pencil} name={NAME} onPress={vi.fn()}/>
            </Window>);
        const button = await screen.findByRole("button", {name: NAME});
        for (let i = 0; i < 6 && document.activeElement !== button; i++) await user.tab();
        expect(button).toHaveFocus();
        await expectShownUnread();
        await user.keyboard("{Escape}");
        await waitFor(() => expect(tooltip(NAME)).toBeUndefined());
        expect(onClose).not.toHaveBeenCalled();
        await user.keyboard("{Escape}");
        await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    });
});
