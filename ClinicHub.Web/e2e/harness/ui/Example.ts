import type {ReactNode} from "react";
import type {Outcome} from "../../../src/ui/types.ts";

/** What an example can use: a line in the log of presses, and the answer the address asks for (ok, fail, unknown, error or never). */
export type ExampleTools = { log: (line: string) => void; answer: () => Promise<Outcome> };
/** One state of a part. The title is its name in English, the same in both languages. */
export type Example = { title: string; show: (tools: ExampleTools) => ReactNode };
