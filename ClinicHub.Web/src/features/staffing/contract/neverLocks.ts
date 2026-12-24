/** A screen that stays open when nobody touches it. It says itself that no patient's full name is on it. */
export type UnlockedScreen = { name: string; showsFullNames: false };

const names = new Set<string>();

/** Puts a screen on the list; without a name, or when it shows full names, it throws. */
export const neverLocks = (screen: UnlockedScreen): UnlockedScreen => {
    // Also for what the types can't see: a value that came from elsewhere, or nothing said
    const {name, showsFullNames} = screen as { name?: string; showsFullNames?: boolean };
    if (!name?.trim()) throw new Error("A screen that never locks must say its name.");
    if (showsFullNames !== false) throw new Error(`${name}: a screen that never locks must say that it shows no patient's full name.`);
    names.add(name);
    return screen;
};

/** The names of those screens. */
export const unlockedScreens = (): readonly string[] => [...names];
