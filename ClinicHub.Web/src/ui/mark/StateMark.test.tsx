import {Ban} from "lucide-react";
import {describe, expect, test} from "vitest";
import {expectIcon, show} from "../../test/testUi.tsx";
import {StateMark} from "./StateMark.tsx";
import type {MarkTone} from "./types.ts";

describe("StateMark @area:ux", () => {
    test.each<MarkTone>(["plain", "quiet", "paid", "owed", "danger", "caller"])("%s: its word is read, its icon isn't @PART-070", async tone => {
        const {container} = await show(<p data-testid="line"><StateMark tone={tone} icon={Ban}>متوقف</StateMark></p>);
        const line = container.querySelector<HTMLElement>("p")!;
        expect(line).toHaveTextContent(/^متوقف$/);
        expectIcon(line);
        expect(line.querySelector("[aria-label], [title], title")).toBeNull();
    });
});
