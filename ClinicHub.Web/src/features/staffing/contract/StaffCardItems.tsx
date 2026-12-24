import type {FC} from "react";
import type {Sentence} from "../../foundation/contract/places.ts";

/** A button or a line on a staff member's card (`StaffCardItem` of the API). `opens`: a page of the clinic app. */
export type StaffCardItem = { name: Sentence; opens: string; state?: Sentence | null };
/** One module's answer (`AnnouncedByModule<StaffCardItem>` of the API). */
export type StaffCardEntry = { module: string; answers: readonly StaffCardItem[]; failed: boolean };

export type StaffCardItemsProps = {
    staffId: number;
    /** What the modules announce for this person's card, those the reader may see alone; `only`: one module again. */
    read: (staffId: number, only?: string) => Promise<readonly StaffCardEntry[]>;
};

/** What the modules add to a staff member's card, in the server's order. Nobody adds anything: nothing at all. */
export const StaffCardItems: FC<StaffCardItemsProps> = () => null;
