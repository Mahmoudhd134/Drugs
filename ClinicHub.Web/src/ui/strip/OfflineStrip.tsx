import {WifiOff} from "lucide-react";
import {Words} from "../text/Words.tsx";
import type {OfflineStripProps} from "./types.ts";

export const OfflineStrip = ({children}: OfflineStripProps) => (
    <div role="status" aria-live="polite" className="flex min-h-row-strip w-full items-center gap-3 bg-ink px-4 py-1 text-surface computer:px-6">
        <WifiOff className="size-icon" aria-hidden/>
        <span className="min-w-0 wrap-break-word"><Words>{children}</Words></span>
    </div>
);
