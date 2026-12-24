import {lazy} from "react";
import type {PartPage} from "../features/foundation/contract/partPage.ts";

const ClinicProfilePage = lazy(() => import("../features/foundation/profile/ClinicProfilePage.tsx")
    .then(m => ({default: m.ClinicProfilePage})));

/** The modules' pages in a clinic with the fixed menu, each on its piece of the screens. A module adds its own here. */
export const PART_PAGES: readonly PartPage[] = [
    {part: "clinicProfile", path: "/clinic-profile", element: <ClinicProfilePage/>},
];
