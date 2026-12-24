/**
 * What the gallery's specs measure inside the page (`window.gallery`). Playwright sends the function as text
 * (`addInitScript`), so it uses nothing from outside itself.
 */
export const galleryPage = () => {
    type Box = { left: number; right: number; top: number; bottom: number };
    const CONTROLS = "button,a[href],input,select,textarea,[role=button],[role=radio],[role=checkbox],[role=switch],[role=menuitem]," +
        "[role=option],[role=combobox],[role=spinbutton],[role=gridcell][tabindex],[tabindex='0']";
    const REGIONS = "section[aria-label],header,[role=banner],nav,main,aside,[role=complementary],[role=dialog]";
    const nextFrame = window.requestAnimationFrame.bind(window);
    const root = () => document.querySelector<HTMLElement>("[data-clinic-ui]")!;
    const all = <T extends Element = HTMLElement>(selector: string) => [...root().querySelectorAll<T>(selector)];
    const plain = ({left, right, top, bottom}: Box): Box => ({left, right, top, bottom});
    /** The gallery's own words: the examples' headings and the log. */
    const ofGallery = (e: Element) => e.closest("[data-testid=log],section[aria-label] > h2[dir=ltr]") !== null;

    /** Hidden from the eyes only: a box of a pixel, or clipped to nothing. */
    const unseen = (e: Element) => {
        for (let p: Element | null = e; p && p !== root(); p = p.parentElement) {
            const style = getComputedStyle(p);
            const box = p.getBoundingClientRect();
            if (style.overflow !== "visible" && (box.width <= 1 || box.height <= 1)) return true;
            if (style.clipPath === "inset(50%)" || style.clip.startsWith("rect(0px, 0px") || style.clip.startsWith("rect(1px, 1px")) return true;
        }
        return false;
    };
    const visible = (e: Element) => {
        const box = e.getBoundingClientRect();
        return box.width > 1 && box.height > 1 && e.checkVisibility({opacityProperty: true, visibilityProperty: true}) && !unseen(e);
    };
    const nameOf = (e: Element) => {
        const example = e.closest("section[aria-label]")?.getAttribute("aria-label");
        const words = (e.getAttribute("aria-label") || (e as HTMLInputElement).labels?.[0]?.innerText || (e as HTMLElement).innerText || e.id || e.outerHTML).trim().replace(/\s+/g, " ").slice(0, 50);
        return `${example ? `[${example}] ` : ""}${e.getAttribute("role") ?? e.tagName.toLowerCase()} «${words}»`;
    };
    const controls = () => all(CONTROLS).filter(e => visible(e) && !ofGallery(e) && !e.closest("[aria-hidden=true],[inert]"));
    /** The size of what a press may land on: the control or its label, and the area `press-area` adds, if a press there really counts. */
    const pressed = (e: Element) => {
        const {width, height} = (e.closest("label") ?? e).getBoundingClientRect();
        const more = getComputedStyle(e, "::after");
        if (more.content === "none" || more.position !== "absolute") return {width, height};
        e.scrollIntoView({block: "center"});
        // It fills something larger that the control stands in, as a line of a list: what counts lies in one piece around the control
        if (getComputedStyle(e).position === "static") {
            const own = e.getClientRects()[0];
            const from = [(own.left + own.right) / 2, (own.top + own.bottom) / 2];
            const reach = (byX: number, byY: number) => {
                let far = 0;
                while (far < 100 && e.contains(document.elementFromPoint(from[0] + byX * (far + 1), from[1] + byY * (far + 1)))) far++;
                return far;
            };
            return {width: reach(-1, 0) + reach(1, 0) + 1, height: reach(0, -1) + reach(0, 1) + 1};
        }
        const box = e.getBoundingClientRect();
        const [x, y, across, down] = [(box.left + box.right) / 2, (box.top + box.bottom) / 2, Math.max(width, parseFloat(more.width) || 0), Math.max(height, parseFloat(more.height) || 0)];
        const lands = (toX: number, toY: number) => {
            const hit = document.elementFromPoint(x + toX, y + toY);
            return !hit || e.contains(hit);
        };
        return {
            width: [-1, 1].every(side => lands(side * (across / 2 - 1.5), 0)) ? across : width,
            height: [-1, 1].every(side => lands(0, side * (down / 2 - 1.5))) ? down : height,
        };
    };
    const texts = (from: Element = root()) => {
        const walker = document.createTreeWalker(from, NodeFilter.SHOW_TEXT);
        const found: Text[] = [];
        for (let node = walker.nextNode(); node; node = walker.nextNode())
            if ((node as Text).data.trim() && !ofGallery(node.parentElement!) && !node.parentElement!.closest("svg,option,textarea,script,style") && visible(node.parentElement!)) found.push(node as Text);
        return found;
    };
    const rangeOf = (node: Text, start = 0, end = node.length) => {
        const range = document.createRange();
        range.setStart(node, start);
        range.setEnd(node, end);
        return range;
    };
    const linesOf = (node: Text) => new Set([...rangeOf(node).getClientRects()].filter(r => r.width > 0).map(r => Math.round(r.top))).size;

    /** Why a text isn't whole, or null. The clinic's name may end in «…», and a button's words after two lines. */
    const cut = (node: Text) => {
        const e = node.parentElement!;
        const text = rangeOf(node).getBoundingClientRect();
        const control = e.closest(CONTROLS);
        let scrolls = false;
        for (let p: Element | null = e; p && p !== root(); p = p.parentElement) {
            const style = getComputedStyle(p);
            const box = p.getBoundingClientRect();
            const clips = (overflow: string) => overflow === "hidden" || overflow === "clip";
            if (style.webkitLineClamp !== "none" && Number(style.webkitLineClamp) >= 2 && e.closest("button")) return null;
            if (style.textOverflow === "ellipsis" && !control && e.closest("header,[role=banner]")) return null;
            if (clips(style.overflowX) && (text.left < box.left - 1 || text.right > box.right + 1)) return "cut at its side";
            if (clips(style.overflowY) && (text.top < box.top - 1.5 || text.bottom > box.bottom + 1.5)) return "cut at its top or bottom";
            scrolls = /auto|scroll/.test(style.overflowY);
            if (scrolls) break;
        }
        // Inside something that scrolls, only its width counts. A badge lies over the corner of its button
        if (control && !scrolls && !e.closest("[aria-hidden=true]")) {
            const box = (control.closest("label") ?? control).getBoundingClientRect();
            if (text.left < box.left - 1 || text.right > box.right + 1 || text.top < box.top - 2 || text.bottom > box.bottom + 2) return "sticks out of its control";
        }
        return text.left < -1 || text.right > innerWidth + 1 ? "off the screen" : null;
    };

    /** Everything wrong with the page's layout as it is now. */
    const layoutFaults = () => {
        const page = document.scrollingElement!;
        const faults = page.scrollWidth > page.clientWidth + 1 ? [`the page scrolls sideways: ${page.scrollWidth} px in ${page.clientWidth}`] : [];
        for (const e of all("*")) {
            const style = getComputedStyle(e);
            if (/auto|scroll/.test(style.overflowX) && !e.matches("input,textarea") && e.scrollWidth > e.clientWidth + 1 && visible(e))
                faults.push(`${nameOf(e)} scrolls sideways: ${e.scrollWidth} px in ${e.clientWidth}`);
        }
        for (const node of texts()) {
            const why = cut(node);
            if (why) faults.push(`${nameOf(node.parentElement!)}: its text is ${why}`);
        }
        for (const e of controls()) {
            const box = e.getBoundingClientRect();
            // The link that skips the bar shows only while it has the focus
            if (e.matches("a[href^='#']") && box.bottom <= 0) continue;
            if (box.left < -1 || box.right > innerWidth + 1) faults.push(`${nameOf(e)} is off the screen: ${Math.round(box.left)} to ${Math.round(box.right)} of ${innerWidth}`);
            for (let p: Element | null = e; p && p !== root(); p = p.parentElement) {
                const style = getComputedStyle(p);
                if (/auto|scroll/.test(style.overflowY)) break;
                if (style.position !== "fixed") continue;
                if (box.top < -1 || box.bottom > innerHeight + 1) faults.push(`${nameOf(e)} is fixed and off the screen: ${Math.round(box.top)} to ${Math.round(box.bottom)} of ${innerHeight}`);
                break;
            }
        }
        return [...new Set(faults)];
    };
    const smallTargets = (least: number) => controls().flatMap(e => {
        const {width, height} = pressed(e);
        // A week is 7 days wide: at 320 px a day may be 41 px, not less
        const across = innerWidth <= 320 && e.closest("[role=grid]") ? Math.min(least, 41) : least;
        return width < across - .5 || height < least - .5 ? [`${nameOf(e)} is ${Math.round(width)}x${Math.round(height)}, not ${least}`] : [];
    });
    const controlNames = () => controls().map(nameOf);

    /** Long enough for what floats beside its button to find its place again. */
    const frames = async () => {
        for (let frame = 0; frame < 3; frame++) await new Promise(nextFrame);
    };
    /** Writes every word twice, but numbers, single letters and the examples that are long already. */
    const doubleTexts = async () => {
        for (const node of texts())
            if (/\p{L}{2}/u.test(node.data) && !/long/i.test(node.parentElement!.closest("section[aria-label]")?.getAttribute("aria-label") ?? "")) node.data = `${node.data} ${node.data}`;
        await frames();
    };
    /** Arabic on two lines or more needs room between them. */
    const tightArabic = () => texts().filter(node => /[\u0621-\u064A]/.test(node.data) && linesOf(node) > 1).flatMap(node => {
        const style = getComputedStyle(node.parentElement!);
        const ratio = parseFloat(style.lineHeight) / parseFloat(style.fontSize);
        return ratio < 1.4 ? [`${nameOf(node.parentElement!)}: ${linesOf(node)} lines, ${ratio.toFixed(2)} apart`] : [];
    });

    /** The children of every element that stand side by side, from the start side; the same path in both languages. */
    const rows = () => {
        const rtl = getComputedStyle(root()).direction === "rtl";
        const found: Record<string, { name: string; kids: { start: number; end: number; top: number; bottom: number }[] }> = {};
        const walk = (e: Element, path: string) => {
            if (ofGallery(e) || (e !== root() && e.matches("svg,bdi,[dir=ltr]"))) return;
            const kids = [...e.childNodes].flatMap(node => {
                if (node instanceof Element) return visible(node) ? [node.getBoundingClientRect()] : [];
                return node instanceof Text && node.data.trim() && visible(e) ? [rangeOf(node).getBoundingClientRect()] : [];
            });
            // Money keeps its own order in each language: «300 ج», "EGP 300"
            const isMoney = [...e.children].some(child => /^(ج|EGP)\s*(جنيه|Egyptian pounds)?$/.test(child.textContent!.trim()));
            if (kids.length > 1 && !isMoney) found[path] = {name: nameOf(e), kids: kids.map(r => ({
                start: rtl ? innerWidth - r.right : r.left, end: rtl ? innerWidth - r.left : r.right, top: r.top, bottom: r.bottom,
            }))};
            [...e.children].forEach((child, index) => walk(child, `${path}/${index}`));
        };
        walk(root(), "");
        return found;
    };
    /** Points along an icon's lines, as they are on the screen, from the middle of its box, in its width. */
    const iconShape = (icon: Element) => {
        const box = icon.getBoundingClientRect();
        return [...icon.querySelectorAll<SVGGeometryElement>("path,line,polyline,circle,rect")].flatMap(shape => {
            const matrix = shape.getScreenCTM()!;
            const length = shape.getTotalLength();
            return Array.from({length: 24}, (_, index) => shape.getPointAtLength(length * index / 23).matrixTransform(matrix))
                .map(point => ({x: (point.x - box.left - box.width / 2) / box.width, y: (point.y - box.top) / box.height, weight: length}));
        });
    };

    /** The middle of each character of `text` where it stands in `place`, whatever elements it is split into. */
    const charactersOf = (place: Element, text: string) => {
        const letters = texts(place).flatMap(node => [...node.data].map((letter, index) => ({letter, node, index})))
            .filter(({letter}) => !/[\u2066-\u2069\u200e\u200f]/.test(letter));
        const whole = letters.map(({letter}) => letter).join("");
        const found: { letter: string; x: number }[][] = [];
        for (let at = whole.indexOf(text); at >= 0; at = whole.indexOf(text, at + text.length))
            found.push(letters.slice(at, at + text.length).filter(({letter}) => letter !== " ").map(({letter, node, index}) => {
                const box = rangeOf(node, index, index + 1).getBoundingClientRect();
                return {letter, x: (box.left + box.right) / 2};
            }));
        return found;
    };

    /** The value of a theme's name in the root, as the browser writes colours. */
    const color = (name: string, inside: Element = root()) => {
        const probe = document.createElement("span");
        probe.style.setProperty("color", `var(--${name})`);
        probe.style.setProperty("transition", "none");
        inside.append(probe);
        const value = getComputedStyle(probe).color;
        probe.remove();
        return value;
    };
    /** The ring of the focused control: on itself, its label or the box around it. */
    const ring = () => {
        const focused = document.activeElement!;
        const near = [focused, focused.closest("label"), focused.nextElementSibling, focused.previousElementSibling, focused.parentElement, focused.parentElement?.parentElement];
        for (const e of near) {
            if (!e || e === root()) continue;
            const style = getComputedStyle(e);
            if (style.outlineStyle !== "none" && parseFloat(style.outlineWidth) >= 3) return style.outlineColor;
        }
        return null;
    };
    /** What lies over an element, or why it isn't on the screen; null when it is whole. */
    const covered = (e: Element) => {
        const own = e.getBoundingClientRect();
        const label = e.closest("label");
        // A control drawn by its label has no size of its own
        const box = own.width < 8 && label ? label.getBoundingClientRect() : own;
        if (box.left < -1 || box.right > innerWidth + 1 || box.top < -1 || box.bottom > innerHeight + 1)
            return `off the screen (${[box.left, box.top, box.right, box.bottom].map(Math.round).join(", ")} of ${innerWidth}x${innerHeight})`;
        for (const [x, y] of [[.5, .5], [.5, 0], [.5, 1], [0, .5], [1, .5]]) {
            const inset = Math.min(4, box.width / 4, box.height / 4);
            const hit = document.elementFromPoint(box.left + inset + (box.width - 2 * inset) * x, box.top + inset + (box.height - 2 * inset) * y);
            if (!hit) return "off the screen";
            if (e.contains(hit) || label?.contains(hit) || hit.contains(e)) continue;
            // The icon or the unit inside a field's box
            const layer = [hit, hit.parentElement].some(one => one && /fixed|sticky/.test(getComputedStyle(one).position));
            if (!layer && e.parentElement!.contains(hit) && e.parentElement !== root()) continue;
            return `under ${nameOf(hit)}`;
        }
        return null;
    };

    /** Places are compared only between controls that scroll together. */
    const groupOf = (e: Element) => {
        let p: Element | null = e.parentElement;
        while (p && p !== root() && !p.matches(REGIONS)) {
            const style = getComputedStyle(p);
            if (/fixed|sticky/.test(style.position) || (/auto|scroll/.test(style.overflowY) && p.scrollHeight > p.clientHeight)) break;
            p = p.parentElement;
        }
        return p;
    };
    /** The biggest box round a control that the other isn't in: things are read block by block. */
    const blockOf = (e: Element, other: Element) => {
        let block = e;
        while (block.parentElement && !block.parentElement.contains(other)) block = block.parentElement;
        const box = block.getBoundingClientRect();
        return box.width > 0 && box.height > 0 ? box : e.getBoundingClientRect();
    };
    const standsBefore = (now: Box, before: Box) => {
        const sameRow = Math.min(now.bottom, before.bottom) - Math.max(now.top, before.top) > Math.min(now.bottom - now.top, before.bottom - before.top) / 2;
        const onStartSide = getComputedStyle(root()).direction === "rtl" ? now.left >= before.right - 1 : now.right <= before.left + 1;
        return now.bottom <= before.top + 1 || (sameRow && onStartSide);
    };
    let places = new Set<Element>();
    let met = new Set<Element>();
    let last: Element | null = null;
    /** Notes every control, before Tab goes through them. */
    const startFocus = () => {
        // Tab goes on from the place of the last focus: before everything
        const top = document.createElement("span");
        top.tabIndex = -1;
        // A window keeps the focus: there it starts at the window's top
        (all("[role=dialog]").find(visible) ?? document.body).prepend(top);
        top.focus();
        top.remove();
        scrollTo(0, 0);
        places = new Set(controls());
        met = new Set();
        last = null;
    };
    /** What is wrong with the control that has the focus now; null after the last one. */
    const focusFaults = () => {
        const e = document.activeElement;
        if (!e || e === document.body || met.has(e)) return null;
        met.add(e);
        const faults: string[] = [];
        if (e.matches("[aria-hidden=true],[data-base-ui-focus-guard]")) return [`the focus rests on a stop that is hidden from a screen reader: ${e.outerHTML.slice(0, 80)}`];
        if (!ring()) faults.push(`${nameOf(e)} shows no ring`);
        const over = covered(e);
        if (over) faults.push(`${nameOf(e)} has the focus and is ${over}`);
        if (last?.isConnected && places.has(e) && places.has(last) && groupOf(last) === groupOf(e)) {
            // The two themselves, and the blocks they stand in: a tall block beside a low one isn't a step back
            const boxes = [[e.getBoundingClientRect(), last.getBoundingClientRect()], [blockOf(e, last), blockOf(last, e)]];
            if (boxes.every(([now, before]) => standsBefore(now, before))) faults.push(`${nameOf(e)} comes after ${nameOf(last)}, which stands after it`);
        }
        last = e;
        return faults;
    };
    /** Visible controls that Tab should stop at and never did. */
    const neverFocused = () => [...places].filter(e => !met.has(e) && e.isConnected && (e as HTMLElement).tabIndex >= 0
        && !(e instanceof HTMLInputElement && e.type === "radio")).map(nameOf);

    let still: { e: Element; name: string; box: Box; worst: number }[] = [];
    let watching = false;
    const measure = () => {
        for (const one of still) {
            if (!one.e.isConnected) {
                one.worst = Infinity;
                continue;
            }
            const now = one.e.getBoundingClientRect();
            one.worst = Math.max(one.worst, ...(["left", "right", "top", "bottom"] as const).map(side => Math.abs(now[side] - one.box[side])));
        }
    };
    /** Watches, on every frame, the words, the icons and the controls on the screen outside the bar and the call. Returns how many. */
    const watchStill = (selector = "main *, aside *, [role=complementary] *, nav *") => {
        const inBar = (e: Element) => e.closest("header,[role=banner]")?.closest("main,aside,[role=complementary]") === null;
        still = all(selector).filter(e => !inBar(e) && !e.parentElement!.closest("svg") && visible(e)
            && (e.matches(`${CONTROLS},svg`) || [...e.childNodes].some(node => node instanceof Text && node.data.trim()))).flatMap(e => {
            const box = plain(e.getBoundingClientRect());
            return box.bottom > 0 && box.top < innerHeight ? [{e, name: nameOf(e), box, worst: 0}] : [];
        });
        const step = () => {
            if (!watching) return;
            measure();
            nextFrame(step);
        };
        if (!watching) {
            watching = true;
            nextFrame(step);
        }
        return still.length;
    };
    const movedSince = () => {
        measure();
        watching = false;
        return still.filter(one => one.worst > .5).map(one => `${one.name} moved ${one.worst.toFixed(1)} px`);
    };

    let movements = new Set<string>();
    /** Notes every movement that runs from now on; a change of colour isn't one. */
    const watchMovement = () => {
        movements = new Set();
        const step = () => {
            for (const animation of document.getAnimations()) {
                const what = animation instanceof CSSTransition ? animation.transitionProperty : animation instanceof CSSAnimation ? animation.animationName : "script";
                if (/color|fill|stroke/.test(what) || animation.playState !== "running") continue;
                movements.add(`${what} on ${nameOf((animation.effect as KeyframeEffect).target!)}`);
            }
            nextFrame(step);
        };
        nextFrame(step);
    };

    return {
        all, visible, nameOf, texts, layoutFaults, smallTargets, frames, controlNames, doubleTexts, tightArabic, rows, iconShape, charactersOf, color, ring, covered,
        startFocus, focusFaults, neverFocused, watchStill, movedSince, watchMovement, movements: () => [...movements], linesOf, rangeOf, plain,
    };
};

export type GalleryPage = ReturnType<typeof galleryPage>;

declare global {
    interface Window {
        gallery: GalleryPage;
    }
}
