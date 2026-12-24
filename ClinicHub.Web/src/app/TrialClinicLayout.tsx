import {Outlet, useLocation, useNavigate} from "react-router-dom";
import {Box} from "@mui/material";
import {ArrowLeftRight, Languages, LogOut} from "lucide-react";
import {useTranslation} from "react-i18next";
import {PageBoundary} from "../components/common/PageBoundary.tsx";
import {useAuth, useClinic} from "../features/auth/useAuth.ts";
import {ClinicFrame} from "../features/foundation/frame/ClinicFrame.tsx";
import {SETUP_PATH} from "../features/foundation/setup/setupPlace.ts";
import {confirmLeave} from "../features/printTemplates/unsavedGuard.ts";
import {useLanguage} from "../hooks/useLanguage.ts";
import {LANGUAGES} from "../i18n/languages.ts";
import type {MenuItem} from "../ui/menu/types.ts";
import type {Outcome} from "../ui/types.ts";
import {PART_PAGES} from "./partPages.tsx";

const OWN_PATHS = [SETUP_PATH, ...PART_PAGES.map(({path}) => path)];

/** The frame of a trial clinic, with what the app bar's menus hold today under the person's name. */
export const TrialClinicLayout = () => {
    const {t} = useTranslation();
    const {pathname} = useLocation();
    const navigate = useNavigate();
    const {language, setLanguage} = useLanguage();
    const {me, contexts, logout} = useAuth();
    const clinic = useClinic();
    const isNew = OWN_PATHS.some(path => pathname === path || pathname.startsWith(`${path}/`));

    // Each of them shows another page, or this one in the other language: what comes under the finger can be pressed at once
    const account: MenuItem[] = [
        ...LANGUAGES.filter(({code}) => code !== language).map(({code, label}): MenuItem => ({id: code, label, lang: code, icon: Languages, onPress: () => {
            void setLanguage(code);
            return "opened";
        }})),
        ...contexts.length > 1 ? [{id: "switch", label: t("auth.switchContext"), icon: ArrowLeftRight, onPress: (): Outcome => {
            navigate("/select-clinic");
            return "opened";
        }}] : [],
        // A logout changes the session first, which nothing blocks: unsaved changes ask here, as in UserMenu
        {id: "logout", label: t("auth.logout"), icon: LogOut, onPress: async (): Promise<Outcome> => {
            if (await confirmLeave()) await logout();
            return "opened";
        }},
    ];

    return (
        <ClinicFrame
            look={{clinicId: clinic.clinicId, clinicName: clinic.clinicName, personId: me?.user.id, answers: [clinic, me?.context]}}
            person={me?.staff?.fullName ?? me?.user.phone ?? t("auth.account")}
            account={account}
            pages={PART_PAGES}
            ownLook={!isNew}
        >
            {isNew ? <PageBoundary><Outlet/></PageBoundary> : <TodaysPage/>}
        </ClinicFrame>
    );
};

/** One of today's pages inside the new frame: the colours, type and margins it has under `AppShell`, by day at night too. */
const TodaysPage = () => (
    <Box data-older-page sx={{flexGrow: 1, isolation: "isolate", colorScheme: "light", bgcolor: "background.default", color: "text.primary", typography: "body1"}}>
        <Box sx={{p: {xs: 2, md: 3}, maxWidth: 1400, mx: "auto"}}>
            <PageBoundary><Outlet/></PageBoundary>
        </Box>
    </Box>
);
