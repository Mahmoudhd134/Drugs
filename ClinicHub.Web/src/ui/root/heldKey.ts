import type {KeyboardEvent} from "react";

/**
 * A key held down is one press. Its repeats are stopped here: they would press what the first one opened, or what took the
 * place of what it did.
 */
export const ignoreHeld = (event: KeyboardEvent) => {
    if (!event.repeat || (event.key !== "Enter" && event.key !== " ")) return;
    event.preventDefault();
    event.stopPropagation();
};
