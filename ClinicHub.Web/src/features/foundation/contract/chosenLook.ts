/** What a clinic chose for its look, as its context carries it: the choice, never a shade. Absent: nothing was chosen. */
export type ChosenLook = {
    /** The ready-made look's name */
    theme: string;
    /** `#RRGGBB`; absent = the look's own colour */
    color?: string | null;
    /** Read at `GET /clinic-look/logo/{id}`; absent = the first letter of the clinic's name */
    logoId?: string | null;
};
