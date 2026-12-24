import {Navigate} from "react-router-dom";
import {NAV_ITEMS} from "./navigation.tsx";
import {usePermissions} from "../features/access/usePermissions.ts";
import {useAuth} from "../features/auth/useAuth.ts";
import {NoPermissionPage, PermissionsLoadError} from "../features/access/components/RequirePermission.tsx";
import {FullPageSpinner} from "../components/common/FullPageSpinner.tsx";

/** For `/` without the prescription permission: the first page the user may open, or "no permission"; in a trial clinic the setup page. */
export const FirstAllowedPage = () => {
    const {can, ready, failed} = usePermissions();
    const {context} = useAuth();
    if (failed) return <PermissionsLoadError/>;
    if (!ready) return <FullPageSpinner/>;
    if (context?.type === "clinic" && context.isTrial) return <Navigate to="/setup" replace/>;
    const first = NAV_ITEMS.find(item => item.to !== "/" && can(item.permission));
    return first ? <Navigate to={first.to} replace/> : <NoPermissionPage showHome={false}/>;
};
