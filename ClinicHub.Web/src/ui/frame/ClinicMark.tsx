import {cx} from "../cx.ts";
import {MarkAndName} from "../logo/MarkAndName.tsx";
import type {MarkProps} from "../logo/types.ts";

/** The clinic's logo or letter, and its name, in the bar. `isHidden`: a call has its place, except on the computer. */
export const ClinicMark = ({isHidden, ...mark}: MarkProps & { isHidden: boolean }) => (
    <div className={cx("min-w-0 computer:shrink-0", mark.logo ? "computer:max-w-1/4" : "computer:max-w-1/6", isHidden && "max-computer:hidden")}>
        <MarkAndName {...mark}/>
    </div>
);
