import {Box, Typography} from "@mui/material";
import type {ElementViewProps} from "../types.ts";
import type {BoxConfig} from "./index.ts";

const NARROW = "@container (max-width: 559px)";

/** The box is the query's container, so it answers its own width, in Preview's device widths too. */
export const BoxView = ({config, slot}: ElementViewProps<BoxConfig>) => {
    const narrow = config.collapseOnNarrow;
    const layouts = {
        stack: {display: "flex", flexDirection: "column"},
        row: {display: "flex", flexDirection: "row", flexWrap: config.wrap ? "wrap" : "nowrap", ...(narrow && {[NARROW]: {flexDirection: "column"}})},
        grid: {display: "grid", gridTemplateColumns: `repeat(${config.columns}, minmax(0, 1fr))`},
    } as const;
    return (
        <Box sx={{containerType: "inline-size"}}>
            {config.title && <Typography variant="h6" component="h3" sx={{mb: 1}}>{config.title}</Typography>}
            {slot(0, {
                axis: config.layout === "stack" ? "y" : "x",
                sx: {...layouts[config.layout], gap: `${config.gap}px`, justifyContent: config.justify, alignItems: config.align},
            })}
        </Box>
    );
};
