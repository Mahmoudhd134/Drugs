import {block, media, NIGHT} from "../../../ui/theme/css.ts";
import {FIXED, type LookChoice, shadesOf} from "../../../ui/theme/look.ts";
import {OURS} from "./choice.ts";
import {FIRST_PAINT_ID, type FirstPaint} from "./firstPaint.ts";
import {readLook} from "./kept.ts";
import {LAST, lookKey, readItem} from "./storage.ts";

/*
 * Runs in index.html before the application (tools/firstPaint.ts puts it there): the frame's two bars and its ground, in the
 * last look this device has of the clinic, so that no other colour is ever seen first. It lies behind the page and draws no
 * name, letter or logo.
 */

/** Never the clinic's look: sign-in, the choice of a clinic, the platform. */
const NOT_A_CLINIC = /^\/(?:login|select-clinic|admin|platform)(?:\/|$)/;
/** An address only a trial clinic has. */
const TRIAL_CLINIC = /^\/setup(?:\/|$)/;
const LONGEST_WAIT = 2000;
/** With no hue at all the bars and the ground are plain greys. */
const NO_COLOUR: LookChoice = {...OURS, colour: "#808080"};

const css = (look: LookChoice) => {
    const {light, dark} = shadesOf(look);
    const values = ({ground, bar}: typeof light) => ({ground, bar});
    const root = `#${FIRST_PAINT_ID}`;
    return block(root, {...values(light), "bar-height": FIXED.both["bar-height"], "bottom-bar": FIXED.both["bottom-bar"]}) +
        media(NIGHT, block(root, values(dark))) +
        media(`max-width: ${FIXED.phoneBelow - 1}px`, block(root, {"bar-height": FIXED.phone["bar-height"]})) +
        `${root} { position: fixed; inset: 0; z-index: -1; background: var(--ground); }
${root} > div { position: absolute; inset-inline: 0; background: var(--bar); }
${root} > div:first-of-type { top: 0; height: var(--bar-height); }
${root} > div:last-of-type { bottom: 0; height: var(--bottom-bar); }
` + media(`min-width: ${FIXED.tabletBelow}px`, `${root} > div:last-of-type { display: none; }\n`) +
        `@media print { ${root} { display: none; } }\n`;
};

const paint = () => {
    const {pathname} = window.location;
    if (NOT_A_CLINIC.test(pathname)) return;
    const clinicId = readItem(LAST);
    if (clinicId === null && !TRIAL_CLINIC.test(pathname)) return;
    const kept = clinicId === null ? null : readLook(lookKey(clinicId));

    const frame = document.createElement("div");
    frame.id = FIRST_PAINT_ID;
    frame.setAttribute("aria-hidden", "true");
    const style = document.createElement("style");
    frame.append(style, document.createElement("div"), document.createElement("div"));
    const show = (painted: FirstPaint, look: LookChoice) => {
        Object.assign(frame.dataset, painted);
        style.textContent = css(look);
    };
    if (kept) show({state: "kept", clinicId: clinicId!, theme: kept.theme, ...kept.colour && {color: kept.colour}}, kept);
    else {
        show({state: "waiting"}, NO_COLOUR);
        window.setTimeout(() => frame.dataset.state === "waiting" && show({state: "ours"}, OURS), LONGEST_WAIT);
    }
    document.body.prepend(frame);
};

try {
    paint();
} catch {
    // The application draws the page without it
}
