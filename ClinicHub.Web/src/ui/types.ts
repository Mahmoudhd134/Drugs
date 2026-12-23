import type {LucideIcon} from "lucide-react";

/** An icon of the one set we use (Lucide). */
export type Icon = LucideIcon;

/** What a press does. A promise keeps its button working, and deaf to presses, until it ends. */
export type Press = () => void | Promise<void>;

/** A press with its words: a verb and its object. */
export type Act = { label: string; onPress: Press };
