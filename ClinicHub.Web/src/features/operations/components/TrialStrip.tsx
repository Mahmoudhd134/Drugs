import {useEffect, useLayoutEffect, useRef, useState} from "react";
import {Box, GlobalStyles} from "@mui/material";
import {useTranslation} from "react-i18next";
import {api} from "../../../api/client.ts";

/**
 * The strip of a trial copy, above every page (docs/features/operations/tech.md, "The strip"). In the page's flow and
 * stuck to the top, over windows and their shade. What is fixed to the top of the screen moves down by the strip's
 * height, `--trial-strip-height`, which exists only while the strip does: without it nothing here touches a page.
 */
export const TrialStrip = () => {
    const {t} = useTranslation();
    const [isTrialCopy, setIsTrialCopy] = useState(false);
    const [height, setHeight] = useState(0);
    const strip = useRef<HTMLElement>(null);

    useEffect(() => {
        // Not a query: the cache is emptied at every change of clinic, and the strip would blink. No answer = no strip
        api.get<{ isTrialCopy: boolean }>("/deployment").then(r => setIsTrialCopy(r.data.isTrialCopy === true), () => undefined);
    }, []);

    // One line or two, by the width, the language and the font
    useLayoutEffect(() => {
        const element = strip.current;
        if (!element) return;
        const measure = () => setHeight(element.getBoundingClientRect().height);
        measure();
        if (typeof ResizeObserver === "undefined") return;
        const observer = new ResizeObserver(measure);
        observer.observe(element);
        return () => observer.disconnect();
    }, [isTrialCopy]);

    if (!isTrialCopy) return null;
    return (
        <>
            <GlobalStyles styles={{"@media screen": {
                ":root": {"--trial-strip-height": `${height}px`},
                // What gets the focus never stops under it. The new frame keeps its own page clear, of the strip too
                ":root:not(:has([data-kept-clear]))": {scrollPaddingTop: "var(--trial-strip-height)"},
                ".MuiAppBar-root.MuiAppBar-positionFixed, .MuiModal-root.MuiDialog-root, .MuiModal-root.MuiPopover-root": {top: "var(--trial-strip-height)"},
                // A menu is placed from the top of the screen; only the room it may fill gets smaller
                ".MuiPopover-root .MuiPopover-paper": {marginTop: "calc(-1 * var(--trial-strip-height))"},
                ".MuiDrawer-root .MuiDrawer-paper": {top: "var(--trial-strip-height)", height: "calc(100% - var(--trial-strip-height))"},
            }}}/>
            <Box
                component="aside"
                ref={strip}
                sx={{
                    position: "sticky",
                    top: 0,
                    // Over a window and its shade (`modal`), under a message (`snackbar`)
                    zIndex: theme => theme.zIndex.modal + 1,
                    px: 1,
                    py: 0.5,
                    bgcolor: "warning.main",
                    color: "warning.contrastText",
                    typography: "body2",
                    fontWeight: 600,
                    textAlign: "center",
                    displayPrint: "none",
                }}
            >
                {t("trialCopy")}
            </Box>
        </>
    );
};
