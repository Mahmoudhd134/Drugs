import type {ReactNode} from "react";

/** What an example can use: a line in the log of presses, and the answer the address asks for (ok, fail or never). */
export type ExampleTools = { log: (line: string) => void; answer: () => Promise<void> };
/** One state of a part. The title is its name in English, the same in both languages. */
export type Example = { title: string; show: (tools: ExampleTools) => ReactNode };
