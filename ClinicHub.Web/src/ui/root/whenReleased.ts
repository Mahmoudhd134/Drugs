const DOWN = ["pointerdown", "mousedown"] as const;
const UP = ["pointerup", "mouseup", "pointercancel", "dragend", "blur"] as const;

let isDown = false;
let waiting: (() => void)[] = [];

const press = () => {
    isDown = true;
};
const release = () => {
    isDown = false;
    // After the click, which comes with the release
    setTimeout(() => {
        if (isDown) return;
        const acts = waiting;
        waiting = [];
        for (const act of acts) act();
    });
};

/** Follows the mouse and the finger, for {@link whenReleased}. The UiRoot starts it. */
export const followPresses = () => {
    for (const type of DOWN) window.addEventListener(type, press, true);
    for (const type of UP) window.addEventListener(type, release, true);
    return () => {
        for (const type of DOWN) window.removeEventListener(type, press, true);
        for (const type of UP) window.removeEventListener(type, release, true);
    };
};

/**
 * Does it now, or when the press that is under way has ended. A press on a button leaves the field before it: an error that
 * came or went at that moment would move the button from under the finger, and the press would be lost.
 */
export const whenReleased = (act: () => void) => {
    if (isDown) waiting.push(act);
    else act();
};
