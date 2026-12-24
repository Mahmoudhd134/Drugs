/** `url` null: still loading, and its place is kept. `failed`: the letter stands in that place. */
export type Logo = { url: string | null; failed?: boolean };
export type MarkProps = {
    name: string;
    /** Shown with no logo, or when it fails. */
    letter: string;
    logo?: Logo;
};
