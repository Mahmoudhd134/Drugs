import {StrictMode, useEffect, useMemo, useState} from "react";
import {createRoot} from "react-dom/client";
import {createHashRouter, Navigate, Outlet, RouterProvider} from "react-router-dom";
import {Languages} from "lucide-react";
import {ThemeProvider} from "@mui/material";
import toast from "react-hot-toast";
import {createAppTheme} from "../../../src/app/theme.ts";
import {AppToaster} from "../../../src/components/common/AppToaster.tsx";
import type {ChosenLook} from "../../../src/features/foundation/contract/chosenLook.ts";
import {useLanguage} from "../../../src/hooks/useLanguage.ts";
import i18n from "../../../src/i18n/index.ts";
import {ClinicFrame} from "../../../src/features/foundation/frame/ClinicFrame.tsx";
import {SetupPage} from "../../../src/features/foundation/setup/SetupPage.tsx";
import {createReader, PAGES} from "./exampleModule.tsx";
import "./page.css";

/*
 * The clinic's frame and setup page with the pages of the example modules, which the app's own build never has. The address:
 * `lang` (`ar` unless said), `announce`, `fail` (names, or `all`), `again=fail`, `wait`, `missing` (exampleModule.tsx), `save`, `left`
 * and `work` (ExampleScreen.tsx); the page after `#`: `/setup` unless said, `/services`, `/example`, `/changes`. What comes later is
 * told by an event of the window, `harness`: `{look}`, what the clinic chose, or `{toast}`, one of today's messages, which stays.
 */
type Told = { look?: ChosenLook; toast?: string };

const Clinic = () => {
    const {language, setLanguage} = useLanguage();
    const isArabic = language === "ar";
    /** Until it is told, the clinic chose no look: ours. */
    const [look, setLook] = useState<ChosenLook>();
    useEffect(() => {
        const hear = (event: Event) => {
            const told = (event as CustomEvent<Told>).detail;
            if (told.look) setLook(told.look);
            if (told.toast) toast(told.toast, {duration: Infinity});
        };
        window.addEventListener("harness", hear);
        return () => window.removeEventListener("harness", hear);
    }, []);
    return (
        <ClinicFrame
            look={{clinicId: 1, clinicName: isArabic ? "عيادة المثال" : "Example clinic", personId: 1, answers: [{type: "clinic", look}]}}
            person={isArabic ? "منى سعيد" : "Mona Said"}
            account={[{id: "language", label: isArabic ? "English" : "العربية", icon: Languages, onPress: () => void setLanguage(isArabic ? "en" : "ar")}]}
            pages={PAGES}
        >
            <Outlet/>
        </ClinicFrame>
    );
};

const Setup = () => {
    const [read] = useState(createReader);
    return <SetupPage pages={PAGES} currentPages={{links: []}} readLines={read}/>;
};

/** Today's messages, outside the frame as in the application. */
const Messages = () => {
    const {dir} = useLanguage();
    const theme = useMemo(() => createAppTheme(dir), [dir]);
    return <ThemeProvider theme={theme}><AppToaster/></ThemeProvider>;
};

const router = createHashRouter([{
    element: <Clinic/>,
    children: [
        {path: "/setup", element: <Setup/>},
        ...PAGES.map(({path, element}) => ({path: `${path}/*`, element})),
        {path: "*", element: <Navigate to="/setup" replace/>},
    ],
}]);

void i18n.changeLanguage(new URLSearchParams(window.location.search).get("lang") === "en" ? "en" : "ar").then(() =>
    createRoot(document.getElementById("root")!).render(<StrictMode><RouterProvider router={router}/><Messages/></StrictMode>));
