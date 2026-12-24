/**
 * From a clinic's choices to the values a page uses, for day and night. No dependencies: runs in a browser and in Node.
 * Colours are worked out in OKLCH, contrast is WCAG 2, colour-blind vision is Machado 2009 at full strength.
 */

export type Mode = "light" | "dark";
export type Meaning = "danger" | "caller" | "paid" | "call" | "owed";
export type Eye = "normal" | "protan" | "deutan";
export type Corners = "slight" | "medium" | "very";
export type Font = "readex-pro" | "rubik";
/** The result's four sentences: a colour without a hue, one close to a meaning, one changed to be readable, one used as it is. */
export type ResultKind = "neutral" | "close" | "adjusted" | "as-given";
/** A colour as `#rrggbb`. */
type Hex = string;
type Triple = readonly [number, number, number];

/** The choices the calculation reads (the whole shape: theme.schema.json). */
export type ThemeChoices = { colour: Hex; topBar: "light" | "dark"; corners: Corners; font: Font };
/** The part of fixed.json the calculation reads. */
export type FixedValues = Record<Mode | "both", Record<string, string>>;

const NEUTRAL_NAMES = [
    "ground", "ground-top", "surface", "surface-quiet", "sunk", "line", "edge", "ink", "ink-soft",
] as const;
type NeutralName = typeof NEUTRAL_NAMES[number];
type MainName = "main" | "main-hover" | "main-press" | "on-main";
type TintName = "main-ink" | "main-soft" | "main-soft-strong" | "main-edge" | "focus" | "brand" | "on-brand";
type BarName = "bar" | "on-bar" | "on-bar-soft" | "bar-lift" | "on-bar-lift" | "bar-count" | "on-bar-count" | "bar-focus";
export type ThemeColours = Record<NeutralName | MainName | TintName | BarName, Hex>;

export type DerivedTheme = {
    light: ThemeColours;
    dark: ThemeColours;
    /** The font and the corners: the same day and night. */
    both: Record<string, string>;
    result: { kind: ResultKind; near: Meaning | null; ar: string; en: string };
};

// ---- colour spaces

const toLinear = (c: number) => (c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4);
const toGamma = (c: number) => (c <= .0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - .055);
const clamp = (x: number) => Math.min(1, Math.max(0, x));

const linearOf = (hex: Hex): Triple => [
    toLinear(parseInt(hex.slice(1, 3), 16) / 255),
    toLinear(parseInt(hex.slice(3, 5), 16) / 255),
    toLinear(parseInt(hex.slice(5, 7), 16) / 255),
];
const hexOf = (linear: Triple): Hex =>
    "#" + linear.map(c => Math.round(clamp(toGamma(clamp(c))) * 255).toString(16).padStart(2, "0")).join("");

const labOf = ([r, g, b]: Triple): Triple => {
    const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b);
    const m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b);
    const s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
    return [
        .2104542553 * l + .793617785 * m - .0040720468 * s,
        1.9779984951 * l - 2.428592205 * m + .4505937099 * s,
        .0259040371 * l + .7827717662 * m - .808675766 * s,
    ];
};
const linearFromLab = ([L, a, b]: Triple): Triple => {
    const l = (L + .3963377774 * a + .2158037573 * b) ** 3;
    const m = (L - .1055613458 * a - .0638541728 * b) ** 3;
    const s = (L - .0894841775 * a - 1.291485548 * b) ** 3;
    return [
        4.0767416621 * l - 3.3077115913 * m + .2309699292 * s,
        -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s,
        -.0041960863 * l - .7034186147 * m + 1.707614701 * s,
    ];
};

/** Lightness (0 to 1), strength and hue (degrees) of a colour. */
export const lch = (hex: Hex): Triple => {
    const [L, a, b] = labOf(linearOf(hex));
    return [L, Math.hypot(a, b), (Math.atan2(b, a) * 180 / Math.PI + 360) % 360];
};

/** The colour with this lightness, strength and hue; the strength is lowered until a screen can show it. */
const make = (L: number, C: number, H: number): Hex => {
    const angle = H * Math.PI / 180;
    for (let c = C; ; c -= .004) {
        const strength = Math.max(0, c);
        const linear = linearFromLab([L, strength * Math.cos(angle), strength * Math.sin(angle)]);
        if (strength === 0 || linear.every(x => x >= -.0005 && x <= 1.0005)) return hexOf(linear);
    }
};

const luminance = (hex: Hex) => {
    const [r, g, b] = linearOf(hex);
    return .2126 * r + .7152 * g + .0722 * b;
};
export const contrast = (a: Hex, b: Hex) => {
    const [x, y] = [luminance(a), luminance(b)];
    return (Math.max(x, y) + .05) / (Math.min(x, y) + .05);
};

const EYES: Record<Eye, readonly [Triple, Triple, Triple] | null> = {
    normal: null,
    protan: [[.152286, 1.052583, -.204868], [.114503, .786281, .099216], [-.003882, -.048116, 1.051998]],
    deutan: [[.367322, .860646, -.227968], [.280085, .672501, .047413], [-.01182, .04294, .968881]],
};
const seenBy = (hex: Hex, eye: Eye): Triple => {
    const matrix = EYES[eye];
    const c = linearOf(hex);
    if (!matrix) return labOf(c);
    const mix = (row: Triple) => clamp(row[0] * c[0] + row[1] * c[1] + row[2] * c[2]);
    return labOf([mix(matrix[0]), mix(matrix[1]), mix(matrix[2])]);
};
/** How far apart two colours look: a straight line in OKLab, times 100. */
export const distance = (a: Hex, b: Hex, eye: Eye = "normal") => {
    const [x, y] = [seenBy(a, eye), seenBy(b, eye)];
    return 100 * Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]);
};

// ---- our limits

/** Colour strength (OKLCH chroma) under which a colour counts as grey. */
export const GREY_BELOW = .02;
/** A move smaller than this is not seen. */
const SAME = 2;

const MEANINGS: Record<Meaning, { ar: string; en: string }> = {
    danger: {ar: "الحساسية والخطر", en: "Allergy and danger"},
    caller: {ar: "المتصل والحجز", en: "Caller and booking"},
    paid: {ar: "المدفوع", en: "Paid"},
    call: {ar: "نداء الدكتور", en: "Doctor’s call"},
    owed: {ar: "عليه باقٍ", en: "Owes"},
};

export type ApartName = "main" | "main-ink" | "main-soft" | "main-soft-strong";
/** Smallest distance to a meaning: for normal vision, and for red- or green-blind vision (0: there the word carries the meaning). */
type Limits = Partial<Record<Meaning, readonly [normal: number, colourBlind: number]>>;
const APART_BY_DAY: Record<ApartName, Limits> = {
    main: {danger: [14, 5], call: [14, 8], paid: [8, 4], caller: [8, 4]},
    "main-ink": {danger: [10, 0], paid: [6, 0], caller: [6, 0], owed: [6, 0]},
    "main-soft": {danger: [4.4, 0], paid: [2.5, 0], caller: [2.5, 0], owed: [4, 0]},
    "main-soft-strong": {danger: [9, 0], paid: [4, 0], caller: [4, 0], owed: [6, 0]},
};
export const APART: Record<Mode, Record<ApartName, Limits>> = {
    light: APART_BY_DAY,
    dark: {
        ...APART_BY_DAY,
        "main-soft": {danger: [7, 0], paid: [4, 0], caller: [4, 0], owed: [5, 0]},
        "main-soft-strong": {danger: [9, 0], paid: [5, 0], caller: [5, 0], owed: [6, 0]},
    },
};

/** Lightness and strength of the neutral colours; their hue turns toward the clinic's colour. */
const NEUTRAL: Record<Mode, Record<NeutralName, Hex>> = {
    light: {
        ground: "#eef3f4", "ground-top": "#d9e3e6", surface: "#ffffff", "surface-quiet": "#f6f9f9", sunk: "#e6edef",
        line: "#e0e8ea", edge: "#768e97", ink: "#06232c", "ink-soft": "#435d66",
    },
    dark: {
        ground: "#071a21", "ground-top": "#0a2029", surface: "#112f39", "surface-quiet": "#0d272f", sunk: "#0a2029",
        line: "#1e414c", edge: "#76999f", ink: "#e9f3f5", "ink-soft": "#a8c0c7",
    },
};

const CORNERS: Record<Corners, Record<string, number>> = {
    slight: {mark: 4, control: 6, field: 6, inner: 8, surface: 10, sheet: 14},
    medium: {mark: 8, control: 12, field: 12, inner: 16, surface: 22, sheet: 30},
    very: {mark: 10, control: 16, field: 16, inner: 20, surface: 28, sheet: 36},
};
const FONTS: Record<Font, string> = {
    "readex-pro": '"Readex Pro", system-ui, sans-serif',
    rubik: "Rubik, system-ui, sans-serif",
};

// ---- distance from the meaning colours

/** The meaning's own colour that a name must stay away from. */
const partnerOf = (name: ApartName, meaning: string, values: Record<string, string>): Hex => {
    if (name === "main") return values[meaning];
    return values[meaning + (name === "main-ink" ? "-ink" : "-soft")];
};
const limitsOf = (limits: Limits) => Object.entries(limits) as [Meaning, readonly [number, number]][];

export type Room = { margin: number; what?: Meaning; eye?: Eye };
/** The meaning a colour is closest to, and how much room is left (below 0: too close). */
export const room = (name: ApartName, hex: Hex, mode: Mode, fixed: FixedValues): Room => {
    const values = {...fixed.both, ...fixed[mode]};
    let worst: Room = {margin: 99};
    for (const [what, [normal, colourBlind]] of limitsOf(APART[mode][name])) {
        const eyes: Eye[] = colourBlind ? ["normal", "protan", "deutan"] : ["normal"];
        for (const eye of eyes) {
            const margin = distance(hex, partnerOf(name, what, values), eye) - (eye === "normal" ? normal : colourBlind);
            if (margin < worst.margin) worst = {what, eye, margin};
        }
    }
    return worst;
};

// ---- the shades of one mode

type Clinic = { given: Hex; grey: boolean; L: number; C: number; H: number; onBrand: Hex };

/** Moves the lightness, step by step, until the colour passes. */
const until = (L: number, passes: (hex: Hex) => boolean, colourAt: (L: number) => Hex, step: number) => {
    let hex = colourAt(L);
    for (let i = 0; i < 80 && !passes(hex); i++) {
        L += step;
        hex = colourAt(clamp(L));
    }
    return hex;
};

/** Every pair of the two lists, the first list's order first. */
const pairs = (first: readonly number[], second: readonly number[]) => first.flatMap(a => second.map(b => [a, b] as const));

const neutralsOf = (mode: Mode, {C, H}: Clinic, fixed: Record<string, string>) => {
    const day = mode === "light";
    const neutrals = {...NEUTRAL[mode]};
    for (const name of NEUTRAL_NAMES) {
        const [lightness, strength] = lch(NEUTRAL[mode][name]);
        // The surface stays white by day
        if (!(day && name === "surface")) neutrals[name] = make(lightness, Math.min(strength * .8, C * .25), H);
    }
    for (const strength of day ? [.04, .03, .022, .015, .009] : [.05, .036, .024]) {
        neutrals["ground-top"] = make(day ? .905 : .25, Math.min(C * .4, strength), H);
        if (distance(neutrals["ground-top"], fixed["danger-soft"]) >= 5 && distance(neutrals["ground-top"], fixed["owed-soft"]) >= 5) break;
    }
    return neutrals;
};

const coloursOf = (mode: Mode, topBar: ThemeChoices["topBar"], clinic: Clinic, fixed: FixedValues): ThemeColours => {
    const {given, grey, C, H} = clinic;
    const day = mode === "light";
    const awayFromPaper = day ? -.01 : .01;
    const hasRoom = (name: ApartName, hex: Hex) => room(name, hex, mode, fixed).margin >= 0;
    /** The first colour of the list with room around it, else the last one. */
    const firstWithRoom = (name: ApartName, list: readonly (readonly [number, number])[], colourOf: (a: number, b: number) => Hex) => {
        let hex: Hex = "";
        for (const [a, b] of list) {
            hex = colourOf(a, b);
            if (hasRoom(name, hex)) return hex;
        }
        return hex;
    };

    const neutrals = neutralsOf(mode, clinic, fixed[mode]);

    // The main button, its hover and its press
    const mainOf = (lightness: number, strength: number, hue: number): Record<MainName, Hex> => {
        const onMain = day ? "#ffffff" : make(.22, Math.min(strength, .045), hue);
        const shade = (l: number) => make(l, strength, hue);
        const hover = until(day ? lightness + .055 : Math.min(.97, lightness + .04), hex =>
            contrast(onMain, hex) >= 4.55 && contrast(hex, neutrals.surface) >= 3.1 && contrast(hex, neutrals.ground) >= 3.1, shade, awayFromPaper);
        const hoverLightness = lch(hover)[0];
        return {
            main: shade(hoverLightness - (day ? .055 : .04)),
            "main-hover": hover,
            "main-press": until(hoverLightness - (day ? .105 : .085), hex => contrast(onMain, hex) >= 4.55, shade, awayFromPaper),
            "on-main": onMain,
        };
    };
    const chooseMain = () => {
        if (grey) return mainOf(day ? .30 : .95, .008, 215);
        const wish = mainOf(day ? Math.min(.5, Math.max(.33, clinic.L)) : .80, day ? Math.min(C, .19) : Math.min(C, .11), H);
        // Too close to a meaning: the nearest shade that isn't
        if (!hasRoom("main", wish.main)) {
            const found: [far: number, shades: Record<MainName, Hex>][] = [];
            const strengths = [...(day ? [.17, .13, .10, .075, .055, .035] : [.12, .09, .07, .05, .035]), Math.min(C, .05), .028];
            for (const lightness of day ? [.44, .40, .36, .32, .28, .25] : [.74, .78, .82, .86, .90, .93])
                for (const strength of strengths)
                    for (const turn of [0, -7, 7, -14, 14]) {
                        if (strength > C + .01) continue;
                        const shades = mainOf(lightness, strength, (H + turn + 360) % 360);
                        if (hasRoom("main", shades.main) && lch(shades.main)[1] >= Math.min(C * .8, .028))
                            found.push([distance(wish.main, shades.main) + Math.abs(turn) * .15, shades]);
                    }
            found.sort((a, b) => a[0] - b[0]);
            if (found.length === 0) throw new Error(`No safe shade for ${given} (${mode})`);
            return found[0][1];
        }
        return day && distance(wish.main, given) < SAME ? {...wish, main: given} : wish;
    };
    const main = chooseMain();

    // Near the hue of danger the tints move away from it: a pink line must not look like an alert. On the purple side they
    // turn to mauve, on the orange side they lose their colour, since orange is the call's
    const dangerHue = lch(fixed.light.danger)[2];
    const turnFromDanger = ((H - dangerHue + 540) % 360) - 180;
    const nearDanger = !grey && Math.abs(turnFromDanger) < 40;
    const mauve = nearDanger && turnFromDanger <= 8;
    const calm = nearDanger && !mauve;
    const tintHue = mauve ? (dangerHue - 62 + 360) % 360 : H;

    // Tinted and chosen places, coloured text, edges, focus
    const soft = firstWithRoom("main-soft", pairs([.03, .022, .016, .011, .007], day ? [.925, .905, .885] : [.36, .39]),
        (strength, l) => make(l, calm ? .006 : Math.min(C, day ? strength : strength * 1.4), tintHue));
    const strong = firstWithRoom("main-soft-strong",
        pairs([.05, .036, .026, .018, .01].filter(strength => strength <= lch(soft)[1] * 1.9 + .002), day ? [.865, .845, .83] : [.42, .45]),
        (strength, l) => make(l, calm ? .008 : Math.min(C, day ? strength : strength * 1.2), tintHue));
    const under = [neutrals.surface, neutrals.ground, neutrals["ground-top"], neutrals.sunk, neutrals["surface-quiet"], soft, strong];
    const readable = (hex: Hex) => under.every(place => contrast(hex, place) >= 4.55);
    const visibleOn = (places: Hex[]) => (hex: Hex) => places.every(place => contrast(hex, place) >= 3.05);
    const ink = firstWithRoom("main-ink",
        pairs(day ? [.15, .1, .07, .045, .02] : [.075, .05, .03, .015, .004], day ? [.4, .34, .29] : [.87, .91, .945]),
        (strength, l) => until(l, readable, x => make(x, Math.min(C, strength), H), awayFromPaper));
    const mainEdge = until(day ? .62 : .65, visibleOn([neutrals.surface, neutrals.ground, neutrals["surface-quiet"], soft, strong]),
        l => make(l, Math.min(C, .085), H), awayFromPaper);
    const [edgeLightness, edgeStrength] = lch(neutrals.edge);
    neutrals.edge = until(edgeLightness, visibleOn([neutrals.surface, neutrals.ground, neutrals["ground-top"], neutrals["surface-quiet"]]),
        l => make(l, edgeStrength, H), awayFromPaper);
    const [softInkLightness, softInkStrength] = lch(neutrals["ink-soft"]);
    neutrals["ink-soft"] = until(softInkLightness, readable, l => make(l, softInkStrength, H), awayFromPaper);

    return {
        ...neutrals, ...main,
        "main-ink": ink, "main-soft": soft, "main-soft-strong": strong, "main-edge": mainEdge, focus: ink,
        brand: given, "on-brand": clinic.onBrand,
        ...(topBar === "dark" ? darkBar(day, C, H) : {
            bar: neutrals["ground-top"], "on-bar": neutrals.ink, "on-bar-soft": neutrals["ink-soft"],
            "bar-lift": neutrals.surface, "on-bar-lift": ink, "bar-count": main.main, "on-bar-count": main["on-main"], "bar-focus": ink,
        }),
    };
};

/** A deep shade of the clinic's colour; the light bar is the page's own air. */
const darkBar = (day: boolean, C: number, H: number): Record<BarName, Hex> => {
    const bar = make(day ? .29 : .24, Math.min(C * .5, .075), H);
    return {
        bar, "on-bar": "#ffffff", "on-bar-soft": make(.87, Math.min(C * .2, .03), H),
        "bar-lift": make(day ? .39 : .34, Math.min(C * .5, .075), H), "on-bar-lift": "#ffffff",
        "bar-count": "#ffffff", "on-bar-count": bar, "bar-focus": "#ffffff",
    };
};

// ---- the sentence under the colour

const sentences = (kind: ResultKind, near: Meaning | null) => {
    switch (kind) {
        case "as-given":
            return {
                ar: "الأزرار بهذا اللون نهارًا، وبدرجة أفتح منه ليلًا.",
                en: "Buttons use this colour by day and a lighter shade of it at night.",
            };
        case "adjusted":
            return {
                ar: "الأزرار بدرجة معدّلة من هذا اللون لتظهر ويُقرأ الكلام عليها.",
                en: "Buttons use an adjusted shade of this colour so they stand out and their text can be read.",
            };
        case "close": {
            const meaning = MEANINGS[near!];
            return {
                ar: `هذا اللون قريب من لون «${meaning.ar}»، فأخذت الأزرار درجة منه أبعد حتى لا يختلطا.`,
                en: `This colour is close to “${meaning.en}”, so buttons use a shade of it further away and the two aren't confused.`,
            };
        }
        case "neutral":
            return {
                ar: "هذا اللون بلا درجة واضحة، فالأزرار بلون محايد لتظهر جيدًا.",
                en: "This colour has no clear hue, so buttons are neutral and stand out.",
            };
    }
};

/** The meaning the chosen colour itself is close to, by day and to normal eyes: the sentence speaks of nothing else. */
const nearestMeaning = (given: Hex, fixed: FixedValues): Meaning | null => {
    const values = {...fixed.both, ...fixed.light};
    const close = limitsOf(APART.light.main)
        .map(([meaning, [normal]]) => ({meaning, normal, far: distance(given, partnerOf("main", meaning, values))}))
        .filter(({normal, far}) => far < normal)
        .sort((a, b) => a.far - b.far);
    return close[0]?.meaning ?? null;
};

export const derive = (choices: ThemeChoices, fixed: FixedValues): DerivedTheme => {
    const given = choices.colour.toLowerCase();
    // Anything else would be worked on without end
    if (!/^#[0-9a-f]{6}$/.test(given)) throw new Error(`A look's colour is written #RRGGBB, not "${choices.colour}"`);
    const [L, strength, hue] = lch(given);
    const grey = strength < GREY_BELOW;
    const clinic: Clinic = {
        given, grey, L, C: grey ? .012 : strength, H: grey ? 215 : hue,
        onBrand: contrast("#ffffff", given) >= contrast("#000000", given) ? "#ffffff" : "#000000",
    };
    const light = coloursOf("light", choices.topBar, clinic, fixed);
    const dark = coloursOf("dark", choices.topBar, clinic, fixed);

    const near = nearestMeaning(given, fixed);
    const usedAsGiven = distance(given, light.main) < SAME;
    const kind = grey ? "neutral" : near ? "close" : usedAsGiven ? "as-given" : "adjusted";
    return {
        light, dark,
        both: {
            font: FONTS[choices.font],
            ...Object.fromEntries(Object.entries(CORNERS[choices.corners]).map(([place, px]) => [`radius-${place}`, `${px}px`])),
        },
        result: {kind, near, ...sentences(kind, near)},
    };
};

// ---- the pairs a person must be able to read or see

type Pair = readonly [on: string, under: string, least: number];
const text = (on: string, ...under: string[]): Pair[] => under.map(place => [on, place, 4.5]);
const mark = (on: string, ...under: string[]): Pair[] => under.map(place => [on, place, 3]);
const PAGE = ["surface", "surface-quiet", "ground", "ground-top", "sunk"];
const CHOSEN = ["main-soft", "main-soft-strong"];

/** Every pair that carries text (4.5 to 1), or an edge or mark that must be seen (3 to 1). */
export const PAIRS: readonly Pair[] = [
    ...text("ink", ...PAGE, ...CHOSEN, "caller-soft", "paid-soft", "owed-soft", "danger-soft"),
    ...text("ink-soft", ...PAGE, ...CHOSEN),
    ...text("main-ink", ...PAGE, ...CHOSEN),
    ...["main", "paid", "caller", "danger"].flatMap(name => [
        ...text(`on-${name}`, name, `${name}-hover`, `${name}-press`),
        ...mark(name, "surface", "ground", "surface-quiet"),
    ]),
    ...["paid", "caller", "owed", "danger"].flatMap(name => [
        ...text(`${name}-ink`, "surface", "surface-quiet", "ground", `${name}-soft`),
        ...mark(`${name}-edge`, "surface", "surface-quiet"),
    ]),
    ...text("on-call", "call"),
    ...text("on-brand", "brand"),
    ...text("on-bar", "bar"),
    ...text("on-bar-soft", "bar"),
    ...text("on-bar-lift", "bar-lift"),
    ...text("on-bar-count", "bar-count"),
    ...mark("bar-focus", "bar", "bar-lift"),
    ...mark("on-bar-soft", "bar"),
    ...mark("edge", "surface", "surface-quiet", "ground", "ground-top"),
    ...mark("main-edge", "surface", "surface-quiet", "ground", ...CHOSEN),
    // A radio's ring while its choice is under the pointer: `main-edge`, above
    ...mark("focus", ...PAGE, ...CHOSEN, "caller-soft"),
    ...mark("call-edge", "call"),
    ...mark("call-line", "surface", "surface-quiet", "ground"),
];

/** The contrast of every pair in one mode. */
export const measure = (theme: DerivedTheme, mode: Mode, fixed: FixedValues) => {
    const values: Record<string, string> = {...fixed.both, ...fixed[mode], ...theme[mode]};
    return PAIRS.map(([fg, bg, min]) => ({fg, bg, min, ratio: contrast(values[fg], values[bg])}));
};
