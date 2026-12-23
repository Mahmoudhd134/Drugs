import type {CalledLineProps} from "./types.ts";

export const CalledLine = ({called, children}: CalledLineProps) => (
    <div className="relative">
        {children}
        {/* Drawn over the line, so its size stays */}
        {called && (
            <div aria-hidden className="pointer-events-none absolute inset-0 arrive-fade">
                <div className="breathing size-full rounded-control border-(length:--focus-width) border-solid border-call-line"/>
            </div>
        )}
    </div>
);
