import {lazy} from "react";
import {PERMISSIONS, type Permission} from "../features/access/permissions.ts";
import type {PartPage} from "../features/foundation/contract/partPage.ts";

const ClinicProfilePage = lazy(() => import("../features/foundation/profile/ClinicProfilePage.tsx")
    .then(m => ({default: m.ClinicProfilePage})));

/** `needs`: without it the page's line on the setup page is its name alone, as the server says nothing of it to them. */
type AppPage = PartPage & { needs?: Permission };

/** The modules' pages in a clinic with the fixed menu, each on its piece of the screens. A module adds its own here. */
export const PART_PAGES: readonly AppPage[] = [
    {part: "clinicProfile", path: "/clinic-profile", needs: PERMISSIONS.clinic.details, element: <ClinicProfilePage/>},
];
