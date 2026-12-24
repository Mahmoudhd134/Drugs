import {canTake, firstFieldIn} from "../root/focus.ts";

const FORMS = "[role=dialog], [role=alertdialog], [data-panel=open], main";

/** The window, the panel or the page that is worked in: round what has the focus, else what lies on top. */
const formInUse = () => document.activeElement?.closest(FORMS)
    ?? ["[role=dialog], [role=alertdialog]", "[data-panel=open]", "main"].map(form => document.querySelector(`[data-clinic-ui] :is(${form})`)).find(form => form !== null);

const goTo = (form: Element) => {
    for (const wrong of form.querySelectorAll("[aria-invalid=true]")) {
        const field = canTake(wrong) && wrong.tabIndex >= 0 ? wrong : firstFieldIn(wrong);
        if (!field) continue;
        field.focus({preventScroll: true});
        // With its label and its error, clear of what lies over the page
        (field.closest("[data-field-part]") ?? field).scrollIntoView({block: "nearest", behavior: "instant"});
        return;
    }
};

/**
 * Moves the focus to the first field that shows an error, in the window, the panel or the page of the pressed button, and
 * brings it into sight. The page calls it from the act that found something wrong, right after it set the errors: they are
 * drawn first. `form`: another part of the page to look in. With nothing wrong nothing happens.
 */
export const focusFirstWrong = (form: Element | null | undefined = formInUse()) => {
    if (form) requestAnimationFrame(() => setTimeout(() => goTo(form)));
};
