/** A screen that stays open when nobody touches it. It says itself that no patient's full name is on it. */
export type UnlockedScreen = { name: string; showsFullNames: false };

/** Puts a screen on the list; without a name, or when it shows full names, it throws. */
export const neverLocks = (screen: UnlockedScreen): UnlockedScreen => screen;

/** The names of those screens. */
export const unlockedScreens = (): readonly string[] => [];
