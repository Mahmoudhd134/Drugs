import {lazy, type ReactNode} from "react";
import {Navigate} from "react-router-dom";
import {AppLayout} from "../components/layout/AppLayout.tsx";
import {PageBoundary} from "../components/common/PageBoundary.tsx";
import {useClinic} from "../features/auth/useAuth.ts";

// Its styles come with it, so a clinic with today's frame never loads them
const TrialClinicLayout = lazy(() => import("./TrialClinicLayout.tsx").then(m => ({default: m.TrialClinicLayout})));

/** A trial clinic's frame, or today's for every other clinic and the template. */
export const ClinicLayout = () =>
    useClinic().isTrial ? <PageBoundary><TrialClinicLayout/></PageBoundary> : <AppLayout/>;

/** A page only a trial clinic has. Anywhere else its address is one that doesn't exist. */
export const OnlyInTrialClinic = ({children}: { children: ReactNode }) =>
    useClinic().isTrial ? children : <Navigate to="/" replace/>;
