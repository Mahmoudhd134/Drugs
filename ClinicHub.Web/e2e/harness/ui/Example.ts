import type {ReactNode} from "react";
import type {Outcome} from "../../../src/ui/types.ts";

/** What an example can use: a line in the log of presses, the answer the address asks for (ok, fail, unknown, error or never), and what «تأكد الآن» finds out: whether it was done. */
export type ExampleTools = { log: (line: string) => void; answer: () => Promise<Outcome>; check: () => Promise<boolean> };
/** One state of a part. The title is its name in English, the same in both languages. */
export type Example = { title: string; show: (tools: ExampleTools) => ReactNode };
