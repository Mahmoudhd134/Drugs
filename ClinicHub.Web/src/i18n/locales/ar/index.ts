import type {Translations} from "../en/index.ts";
import common from "./common.ts";
import errors from "./errors.ts";
import auth from "./auth.ts";
import prescription from "./prescription.ts";
import drugs from "./drugs.ts";
import dosing from "./dosing.ts";
import protocols from "./protocols.ts";
import admin from "./admin.ts";
import printTemplates from "./printTemplates.ts";
import roles from "./roles.ts";
import staff from "./staff.ts";
import attachments from "./attachments.ts";
import access from "./access.ts";
import foundation from "./foundation.ts";
import clinicProfile from "./clinicProfile.ts";
import staffing from "./staffing.ts";
import operations from "./operations.ts";
import ui from "./ui.ts";

// The Arabic texts, one file per module like the English ones. Each file is typed against its English file, and the whole
// against Translations, so a missing key or module is a compile error.
const ar: Translations = {
    ...common,
    ...errors,
    ...auth,
    ...prescription,
    ...drugs,
    ...dosing,
    ...protocols,
    ...admin,
    ...printTemplates,
    ...roles,
    ...staff,
    ...attachments,
    ...access,
    ...foundation,
    ...clinicProfile,
    ...staffing,
    ...operations,
    ...ui,
};

export default ar;
