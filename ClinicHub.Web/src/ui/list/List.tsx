import type {ListProps} from "./types.ts";

export const List = ({label, children, busy}: ListProps) => (
    <ul aria-label={label} aria-busy={busy} className="line-between rounded-surface bg-surface px-4 shadow-raised">{children}</ul>
);
