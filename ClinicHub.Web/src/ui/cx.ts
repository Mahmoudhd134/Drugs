/** Joins class names, leaving out what is off. The lint checks every class written in it. */
export const cx = (...classes: (string | false | null | undefined)[]): string => classes.filter(Boolean).join(" ");
