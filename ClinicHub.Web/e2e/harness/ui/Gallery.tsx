import {useState} from "react";
import {UiRoot} from "../../../src/ui/root/UiRoot.tsx";
import type {ThemeName} from "../../../src/ui/theme/look.ts";
import type {Outcome} from "../../../src/ui/types.ts";
import type {Example} from "./Example.ts";

/*
 * Every part in every state, for Playwright and for a person's eyes (docs/design/ui-parts.md § The gallery). Nothing here is
 * part of the app.
 */

const params = new URLSearchParams(window.location.search);
const looks: readonly ThemeName[] = ["nasim", "nabd"];
const theme = looks.find(name => name === params.get("look")) ?? "nasim";
/** Six digits, without the sign. */
const colour = /^[0-9a-f]{6}$/i.exec(params.get("colour") ?? "")?.[0];
const look = {theme, colour: colour ? `#${colour}` : null};
const wait = Number(params.get("wait") ?? 600);

const files = import.meta.glob<Example[]>("./examples/*.tsx", {import: "examples", eager: true});
const examplesOf = Object.fromEntries(Object.entries(files).map(([path, examples]) => [path.replace(/^.*\/|\.tsx$/g, ""), examples]));

/** The promise the address asks for. */
const answer = () => new Promise<Outcome>((done, fail) => {
    const asked = params.get("answer");
    if (asked === "never") return;
    window.setTimeout(() => {
        if (asked === "error") fail(new Error("the gallery's unexpected error"));
        else done(asked === "fail" ? "notDone" : asked === "unknown" ? "unknown" : undefined);
    }, wait);
});

/** What asking again finds out: it was done, unless the address says `check=not`. */
const check = () => new Promise<boolean>(done => window.setTimeout(() => done(params.get("check") !== "not"), wait));

const addressOf = (changes: Record<string, string>) => {
    const next = new URLSearchParams(params);
    for (const [name, value] of Object.entries(changes)) next.set(name, value);
    return `?${next.toString()}`;
};

const Index = () => (
    <nav aria-label="Parts" className="p-6">
        <ul className="flex flex-col gap-2">
            {Object.keys(examplesOf).map(part => (
                <li key={part}><a className="text-main-ink focus-ring" href={addressOf({part})}>{part}</a></li>
            ))}
        </ul>
    </nav>
);

const Examples = ({examples, alone}: { examples: readonly Example[]; alone: boolean }) => {
    const [log, setLog] = useState<string[]>([]);
    const tools = {answer, check, log: (line: string) => setLog(lines => [...lines, line])};
    return (
        <>
            {alone ? examples.map(({title, show}) => <div key={title}>{show(tools)}</div>) : (
                <main className="flex flex-col gap-8 p-4">
                    {examples.map(({title, show}) => (
                        <section key={title} aria-label={title} className="flex flex-col gap-3">
                            <h2 dir="ltr" className="text-support text-ink-soft">{title}</h2>
                            {show(tools)}
                        </section>
                    ))}
                </main>
            )}
            <output data-testid="log" dir="ltr" className="block whitespace-pre-line p-4 text-small text-ink-soft">{log.join("\n")}</output>
        </>
    );
};

export const Gallery = () => {
    const part = params.get("part") ?? "";
    const title = params.get("example");
    const examples = (examplesOf[part] ?? []).filter(example => title === null || example.title === title);
    return (
        <UiRoot look={look}>
            {examples.length > 0 ? <Examples examples={examples} alone={title !== null}/> : <Index/>}
        </UiRoot>
    );
};
