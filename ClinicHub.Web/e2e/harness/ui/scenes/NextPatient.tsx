import {useState} from "react";
import {Button} from "../../../../src/ui/button/Button.tsx";
import type {Outcome} from "../../../../src/ui/types.ts";
import type {ExampleTools} from "../Example.ts";
import {PEOPLE} from "./people.ts";

/** One button that stays where it is while its patient changes: after done and unknown the next one's turn has come. */
export const NextPatient = ({log, answer, opens = false}: ExampleTools & { opens?: boolean }) => {
    const [turn, setTurn] = useState(0);
    return (
        <div className="flex p-4">
            <Button kind="main" onPress={async (): Promise<Outcome> => {
                log(`send in ${PEOPLE[turn]}`);
                const outcome = await answer();
                if (opens) return "opened";
                if (outcome !== "notDone") setTurn(turn + 1);
                return outcome;
            }}>{`أدخل ${PEOPLE[turn]}`}</Button>
        </div>
    );
};
