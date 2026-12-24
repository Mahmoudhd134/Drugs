import {Children, type ReactNode} from "react";
import {useLanguage} from "../../hooks/useLanguage.ts";
import type {Direction} from "../../i18n/languages.ts";
import {cx} from "../cx.ts";
import {cutAtNumbers, cutInRuns, directionOf, hasArabic} from "./direction.ts";

const inOrder = (text: string, page: Direction) => {
    const dir = directionOf(text, page);
    // Without Arabic letters nothing in it can turn around
    const runs = hasArabic(text) ? cutInRuns(text, dir) : cutAtNumbers(text);
    const words = runs.map((run, index) => run.dir || run.isWhole ? <bdi key={index} dir={run.dir} className={cx(run.isWhole && "whitespace-nowrap") || undefined}>{run.text}</bdi> : run.text);
    // Read the other way it has letters of one kind, or none: `bdi` finds its direction
    return dir === page ? words : <bdi>{words}</bdi>;
};

/**
 * A text the page gives, as it is read: a Latin name, a phone number, a time or a price keeps its own order inside an Arabic
 * sentence, and the other way round. It is inline, so it stands at the start side of its line whatever word it begins with.
 * It may be several pieces: in a row (`flex`) it needs an element of its own round it. What isn't text passes as it is.
 */
export const Words = ({children}: { children: ReactNode }) => {
    const {dir} = useLanguage();
    if (typeof children === "string") return inOrder(children, dir);
    return Children.map(children, child => typeof child === "string" ? inOrder(child, dir) : child);
};
