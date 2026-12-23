import {useLanguage} from "../../hooks/useLanguage.ts";
import {directionOf} from "../text/direction.ts";
import type {CountProps} from "./types.ts";

/** Plain inline text round the number, so that a screen reader reads it in one go. */
export const Count = ({children}: CountProps) => {
    const {dir} = useLanguage();
    return (
        <bdi dir={directionOf(children, dir)}>
            {children.split(/((?:(?<!\d)[+\u2212-])?\d+(?:[.,:]\d+)*)/).map((piece, index) =>
                index % 2 === 1 ? <span key={index} dir="ltr" className="tabular font-number">{piece}</span> : piece)}
        </bdi>
    );
};
