import {useTranslation} from "react-i18next";
import {usePermissions} from "../features/access/usePermissions.ts";
import {useAuth} from "../features/auth/useAuth.ts";
import type {ReadPlace, SetupLineState} from "../features/foundation/contract/places.ts";
import {getSetupLines} from "../features/foundation/setup/api.ts";
import {SetupPage} from "../features/foundation/setup/SetupPage.tsx";
import {NAV_ITEMS} from "./navigation.tsx";
import {PART_PAGES} from "./partPages.tsx";

/** A line without a page has nowhere to put right what is missing, so it says nothing. */
const readLines: ReadPlace<SetupLineState> = async only =>
    (await getSetupLines(only)).filter(({line}) => PART_PAGES.some(({part}) => part === line));

/** The setup page with the modules' pages and those of today this person may open. */
export const SetupRoute = () => {
    const {t} = useTranslation();
    const {can, failed} = usePermissions();
    const {retryMe} = useAuth();
    const links = NAV_ITEMS.filter(({permission}) => can(permission)).map(({to, labelKey}) => ({path: to, label: t(labelKey)}));
    const pages = PART_PAGES.filter(({needs}) => !needs || can(needs));
    return <SetupPage pages={pages} readLines={readLines} currentPages={{links, retry: failed ? retryMe : undefined}}/>;
};
