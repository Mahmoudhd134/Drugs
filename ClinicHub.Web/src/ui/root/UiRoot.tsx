import {type ReactNode, useEffect, useState} from "react";
import {DirectionProvider} from "@base-ui/react/direction-provider";
import {useLanguage} from "../../hooks/useLanguage.ts";
import {followPresses} from "./whenReleased.ts";
import {PortalPlace} from "./portalPlace.ts";
import "../ui.css";

/** The looks that come with the app (theme/looks). */
export type Look = "nasim" | "nabd";

/**
 * Everything of `src/ui` lives under one of these: the values, the styles and the fonts are in force inside it and nowhere
 * else. Windows, menus and messages are drawn in its last child, so they get the same look, language and direction.
 */
export const UiRoot = ({look = "nasim", children}: { look?: Look; children: ReactNode }) => {
    const {language, dir} = useLanguage();
    const [place, setPlace] = useState<HTMLElement | null>(null);
    useEffect(followPresses, []);
    return (
        <DirectionProvider direction={dir}>
            <div data-clinic-ui={look} lang={language} dir={dir}>
                <PortalPlace value={place}>{children}</PortalPlace>
                <div ref={setPlace}/>
            </div>
        </DirectionProvider>
    );
};
