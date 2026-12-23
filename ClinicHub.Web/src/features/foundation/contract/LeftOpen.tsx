import {useEffect, useRef, useState} from "react";
import {useTranslation} from "react-i18next";
import {Strip} from "../../../ui/strip/Strip.tsx";
import {Strips} from "../../../ui/strip/Strips.tsx";
import type {StripItem} from "../../../ui/strip/types.ts";

type Props = {
    /** Each a sentence with the button that opens it again: «حجز لم يكتمل: علي حسن» · «أكمل». */
    items: readonly StripItem[];
};

/** What was left open in a module. It shows where the module puts it, on its own screens, and nowhere else. */
export const LeftOpen = ({items}: Props) => {
    const {t} = useTranslation();
    const [isWhole, setIsWhole] = useState(false);
    const list = useRef<HTMLUListElement>(null);
    // The button that opened the list is gone
    useEffect(() => {
        if (isWhole) list.current?.focus({preventScroll: true});
    }, [isWhole]);

    if (items.length === 0) return null;
    if (!isWhole) return <Strips items={items} rest={count => t("leftOpen.rest", {count})} onOpenRest={() => setIsWhole(true)}/>;
    return (
        <ul ref={list} tabIndex={-1} aria-label={t("leftOpen.all")} className="flex flex-col gap-2 outline-none">
            {items.map(({id, text, act}) => <li key={id}><Strip act={act}>{text}</Strip></li>)}
        </ul>
    );
};
