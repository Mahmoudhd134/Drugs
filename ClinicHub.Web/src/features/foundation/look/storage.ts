/** The browser's storage for the looks. One that refuses is an empty one: the page never fails over it. */
const PREFIX = "clinichub.clinicLook";
export const LAST = `${PREFIX}.last`;
export const lookKey = (clinicId: string | number) => `${PREFIX}.${clinicId}`;
export const seenKey = (clinicId: number, personId: number) => `${PREFIX}.${clinicId}.seenBy.${personId}`;

export const readItem = (key: string) => {
    try {
        return localStorage.getItem(key);
    } catch {
        return null;
    }
};
/** `null` removes it. */
export const writeItem = (key: string, value: string | null) => {
    try {
        if (value === null) localStorage.removeItem(key);
        else localStorage.setItem(key, value);
    } catch {
        // Next time it is a new device
    }
};
