import {Words} from "../../../ui/text/Words.tsx";
import {formatAmount} from "./formatAmount.ts";

/** An amount of money on a screen; a screen reader hears «جنيه», not the letter. */
export const Amount = ({children}: { children: number }) => <Words>{formatAmount(children)}</Words>;
