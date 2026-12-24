import {useState} from "react";
import {Button} from "../../../../src/ui/button/Button.tsx";
import {PressGuard} from "../../../../src/ui/button/PressGuard.tsx";
import type {Outcome} from "../../../../src/ui/types.ts";
import type {ExampleTools} from "../Example.ts";
import {PEOPLE} from "./people.ts";

/** One button that stays where it is while its patient changes: after done and unknown the next one's turn has come. */
export const NextPatient = ({log, answer, opens = false, isGuarded = false}: ExampleTools & { opens?: boolean; isGuarded?: boolean }) => {
    const [turn, setTurn] = useState(0);
    const button = (
        <Button kind="main" onPress={async (): Promise<Outcome> => {
            log(`send in ${PEOPLE[turn]}`);
            const outcome = await answer();
            if (opens) return "opened";
            if (outcome !== "notDone") setTurn(turn + 1);
            return outcome;
        }}>{`أدخل ${PEOPLE[turn]}`}</Button>
    );
    return <div className="flex p-4">{isGuarded ? <PressGuard>{button}</PressGuard> : button}</div>;
};
