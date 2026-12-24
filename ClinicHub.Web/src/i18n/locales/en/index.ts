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

// The English texts: one file per module, joined here. A new module is a new file plus its line here and in ar/index.ts.
// A top-level key lives in one file only: a second one would silently replace the first (locales.test.ts refuses it).
//
// Counts are shown as "label: n" rather than with plural forms,
// which keeps phrasing correct in languages with complex plurals (e.g. Arabic).
// Interpolated names (clinic content, English or Arabic) sit inside \u2068…\u2069 (bidi isolates, in both
// files) so the quotes around them and what follows stay in place whatever the UI direction.
const en = {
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

export default en;
export type Translations = typeof en;
