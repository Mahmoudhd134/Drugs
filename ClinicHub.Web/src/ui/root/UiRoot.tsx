import {type ReactNode, useEffect, useMemo, useState} from "react";
import {DirectionProvider} from "@base-ui/react/direction-provider";
import {useLanguage} from "../../hooks/useLanguage.ts";
import {type Held, type LookChoice, rootLook, type ThemeName} from "../theme/look.ts";
import {watchEveryPress} from "./everyPress.ts";
import {followPresses} from "./whenReleased.ts";
import {PortalPlace} from "./portalPlace.ts";
import "../ui.css";

/** A look that comes with the app, or one with a clinic's own colour. */
export type Look = ThemeName | LookChoice;

type UiRootProps = {
    look?: Look;
    /** A preview: this time of day and this screen, whatever the device is. */
    held?: Held;
    children: ReactNode;
};

/**
 * Everything of `src/ui` lives under one of these: the values, the styles and the fonts are in force inside it and nowhere
 * else. Windows, menus and messages are drawn in its last child, so they get the same look, language and direction.
 */
export const UiRoot = ({look = "nasim", held, children}: UiRootProps) => {
    const {language, dir} = useLanguage();
    const [place, setPlace] = useState<HTMLElement | null>(null);
    const {theme, colour} = typeof look === "string" ? {theme: look, colour: null} : look;
    const {mode, size} = held ?? {};
    const {name, css} = useMemo(() => rootLook({theme, colour}, mode && size && {mode, size}), [theme, colour, mode, size]);
    useEffect(followPresses, []);
    useEffect(watchEveryPress, []);
    return (
        <DirectionProvider direction={dir}>
            <div data-clinic-ui={name} lang={language} dir={dir}>
                {/* Inside, so it goes with the root and leaves nothing on the page */}
                {css && <style>{css}</style>}
                <PortalPlace value={place}>{children}</PortalPlace>
                <div ref={setPlace}/>
            </div>
        </DirectionProvider>
    );
};
