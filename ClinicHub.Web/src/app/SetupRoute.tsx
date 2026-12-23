import {useTranslation} from "react-i18next";
import {usePermissions} from "../features/access/usePermissions.ts";
import {useAuth} from "../features/auth/useAuth.ts";
import {SetupPage} from "../features/foundation/setup/SetupPage.tsx";
import {NAV_ITEMS} from "./navigation.tsx";
import {PART_PAGES} from "./partPages.ts";

/** The setup page with the modules' pages and those of today this person may open. */
export const SetupRoute = () => {
    const {t} = useTranslation();
    const {can, failed} = usePermissions();
    const {retryMe} = useAuth();
    const links = NAV_ITEMS.filter(({permission}) => can(permission)).map(({to, labelKey}) => ({path: to, label: t(labelKey)}));
    return <SetupPage pages={PART_PAGES} currentPages={{links, retry: failed ? async () => retryMe() : undefined}}/>;
};
