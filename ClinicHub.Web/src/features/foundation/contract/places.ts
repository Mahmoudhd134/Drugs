import type {SetupLine} from "./parts.ts";

/** What a module says on a shared screen: a key in its own texts and what fills its places (`Sentence` of the API). */
export type Sentence = { key: string; values?: Record<string, unknown> | null };

/** One module's answer at a place, at its own line (`Announced<T>` of the API). `failed`: it couldn't answer. */
export type Announced<T> = { line: SetupLine; answers: readonly T[]; failed: boolean };

/** Reads a place: everyone who announces there, or one line again. */
export type ReadPlace<T> = (only?: SetupLine) => Promise<readonly Announced<T>[]>;

/** What a module says on its line of the setup page (`SetupLineState` of the API). */
export type SetupLineState = { state: Sentence; missing?: Sentence | null };
