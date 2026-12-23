import type {CountProps} from "./types.ts";

/** Plain inline text round the number, so that a screen reader reads it in one go. */
export const Count = ({children}: CountProps) => (
    <span>
        {children.split(/(\d[\d,.]*)/).map((piece, index) =>
            index % 2 === 1 ? <span key={index} className="tabular font-number">{piece}</span> : piece)}
    </span>
);
