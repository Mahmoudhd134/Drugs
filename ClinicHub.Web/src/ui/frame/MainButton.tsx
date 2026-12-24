import {Button} from "../button/Button.tsx";
import {InPlace} from "./InPlace.tsx";
import type {MainButtonProps} from "./types.ts";

export const MainButton = ({leave, kind = "main", ...button}: MainButtonProps) => (
    <InPlace name="mainButton">
        <div className="flex flex-wrap items-center gap-3">
            <div className="min-w-0 max-computer:flex-1"><Button {...button} kind={kind} size="big" wide/></div>
            {leave && <Button kind="quiet" size="big" name={leave.name} records={leave.records} onPress={leave.onPress}>{leave.label}</Button>}
        </div>
    </InPlace>
);
