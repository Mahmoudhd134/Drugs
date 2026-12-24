/** The typed date and the month while they are fetched: the same size, so nothing moves when they come. */
export const DayPickerPlace = ({hasMonth}: { hasMonth: boolean }) => (
    <div aria-hidden className="flex max-w-panel flex-col gap-2">
        <div className="h-control rounded-field bg-sunk"/>
        {hasMonth ? <div>
            <div className="mb-6 flex h-control items-center justify-center"><div className="h-6 w-1/2 rounded-mark bg-sunk"/></div>
            {[1, 2, 3, 4, 5].map(week => <div key={week} className="h-tile py-1"><div className="h-full rounded-mark bg-sunk"/></div>)}
        </div> : <div className="h-control w-1/2 rounded-control bg-sunk"/>}
    </div>
);
