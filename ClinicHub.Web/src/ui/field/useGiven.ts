import {useState} from "react";

/**
 * A field that shows more than its value (a half typed date, an open «يوم آخر») keeps it until the page sets another
 * value by itself: `onOutside` is told then. Returns the way to give the page a value.
 */
export const useGiven = <T>(value: T, onChange: (value: T) => void, onOutside: (value: T) => void) => {
    const [given, setGiven] = useState(value);
    const [seen, setSeen] = useState(value);
    if (value !== seen) {
        setSeen(value);
        if (value !== given) {
            setGiven(value);
            onOutside(value);
        }
    }
    return (next: T) => {
        setGiven(next);
        if (next !== value) onChange(next);
    };
};
