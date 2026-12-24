import {type FC, useCallback, useEffect, useRef, useState} from "react";
import {useTranslation} from "react-i18next";
import {useNavigate} from "react-router-dom";
import {ErrorBlock} from "../../../ui/block/ErrorBlock.tsx";
import {Button} from "../../../ui/button/Button.tsx";
import {Loading} from "../../../ui/placeholder/Loading.tsx";
import {Placeholder} from "../../../ui/placeholder/Placeholder.tsx";
import {Words} from "../../../ui/text/Words.tsx";
import type {Outcome} from "../../../ui/types.ts";
import type {Sentence} from "../../foundation/contract/places.ts";

/** A button or a line on a staff member's card (`StaffCardItem` of the API). `opens`: a page of the clinic app. */
export type StaffCardItem = { name: Sentence; opens: string; state?: Sentence | null };
/** One module's answer (`AnnouncedByModule<StaffCardItem>` of the API). */
export type StaffCardEntry = { module: string; answers: readonly StaffCardItem[]; failed: boolean };

export type StaffCardItemsProps = {
    staffId: number;
    /** What the modules announce for this person's card, those the reader may see alone; `only`: one module again. */
    read: (staffId: number, only?: string) => Promise<readonly StaffCardEntry[]>;
};

/**
 * What the modules add to a staff member's card, in the server's order: a button that opens the module's page, and what it says now. A module that
 * couldn't answer says so in its place and is asked again alone. Nobody adds anything: nothing at all.
 */
export const StaffCardItems: FC<StaffCardItemsProps> = props => <ItemsOfOne key={props.staffId} {...props}/>;

const ItemsOfOne = ({staffId, read}: StaffCardItemsProps) => {
    const {t} = useTranslation();
    const navigate = useNavigate();
    const {entries, failed, askAll, askAgain} = useStaffCard(staffId, read);
    if (failed) return <ErrorBlock size="part" onTryAgain={askAll}/>;
    if (!entries) return <Loading><Placeholder shape="row" count={1}/></Loading>;

    const shown = entries.filter(({answers, failed: isFailed}) => isFailed || answers.length > 0);
    if (shown.length === 0) return null;
    return (
        <ul className="flex flex-col gap-3">
            {shown.map(({module, answers, failed: isFailed}) => (
                <li key={module} data-line tabIndex={-1} className="flex flex-col gap-3 outline-none">
                    {isFailed ? <ErrorBlock size="part" onTryAgain={() => askAgain(module)}/> : answers.map(({name, opens, state}, index) => (
                        <div key={index} className="flex flex-wrap items-center gap-x-4 gap-y-1">
                            <Button
                                onPress={() => {
                                    navigate(opens);
                                    return "opened";
                                }}
                            >
                                {t(name.key, {...name.values})}
                            </Button>
                            {state && <p className="min-w-0 text-ink-soft wrap-break-word"><Words>{t(state.key, {...state.values})}</Words></p>}
                        </div>
                    ))}
                </li>
            ))}
        </ul>
    );
};

/** Reads the card once, when it opens. */
const useStaffCard = (staffId: number, read: StaffCardItemsProps["read"]) => {
    const [entries, setEntries] = useState<readonly StaffCardEntry[]>();
    const [failed, setFailed] = useState(false);
    const ask = useRef(read);
    useEffect(() => {
        ask.current = read;
    });

    const askAll = useCallback(async (): Promise<Outcome> => {
        try {
            setEntries(await ask.current(staffId));
            setFailed(false);
        } catch {
            setFailed(true);
            return "notDone";
        }
    }, [staffId]);
    useEffect(() => {
        void askAll();
    }, [askAll]);

    /** In its own place; what the others said stays as it is. */
    const askAgain = useCallback(async (module: string): Promise<Outcome> => {
        let answer: StaffCardEntry | undefined;
        try {
            answer = (await ask.current(staffId, module)).find(entry => entry.module === module);
        } catch {
            return "notDone";
        }
        setEntries(was => was?.flatMap(entry => entry.module !== module ? [entry] : answer ? [answer] : []));
        if (answer?.failed) return "notDone";
    }, [staffId]);

    return {entries, failed, askAll, askAgain};
};
