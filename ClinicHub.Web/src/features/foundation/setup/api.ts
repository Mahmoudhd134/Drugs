import {api} from "../../../api/client.ts";
import type {ReadPlace, SetupLineState} from "../contract/places.ts";

/** What the modules say on the setup page's lines, those this person may see alone; `only`: one line again. */
export const getSetupLines: ReadPlace<SetupLineState> = async only =>
    (await api.get<Awaited<ReturnType<ReadPlace<SetupLineState>>>>("/clinic-setup/lines", {params: {only}, timeout: 10_000})).data;
