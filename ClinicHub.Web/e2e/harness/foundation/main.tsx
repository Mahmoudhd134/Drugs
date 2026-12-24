import {StrictMode, useState} from "react";
import {createRoot} from "react-dom/client";
import {createHashRouter, Navigate, Outlet, RouterProvider} from "react-router-dom";
import {Languages} from "lucide-react";
import {useLanguage} from "../../../src/hooks/useLanguage.ts";
import i18n from "../../../src/i18n/index.ts";
import {ClinicFrame} from "../../../src/features/foundation/frame/ClinicFrame.tsx";
import {SetupPage} from "../../../src/features/foundation/setup/SetupPage.tsx";
import {createReader, PAGES} from "./exampleModule.tsx";
import "./page.css";

/*
 * The clinic's frame and setup page with the pages of the example modules, which the app's own build never has. The address:
 * `lang` (`ar` unless said), `announce`, `fail` (names, or `all`), `again=fail`, `wait`, `missing` (exampleModule.tsx), `save`, `left`
 * (ExampleScreen.tsx); the page after `#`: `/setup` unless said, `/services`, `/example`, `/changes`.
 */

/** The clinic chose no look: ours. */
const CONTEXT = {type: "clinic"};

const Clinic = () => {
    const {language, setLanguage} = useLanguage();
    const isArabic = language === "ar";
    return (
        <ClinicFrame
            look={{clinicId: 1, clinicName: isArabic ? "عيادة المثال" : "Example clinic", personId: 1, answers: [CONTEXT]}}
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

const router = createHashRouter([{
    element: <Clinic/>,
    children: [
        {path: "/setup", element: <Setup/>},
        ...PAGES.map(({path, element}) => ({path: `${path}/*`, element})),
        {path: "*", element: <Navigate to="/setup" replace/>},
    ],
}]);

void i18n.changeLanguage(new URLSearchParams(window.location.search).get("lang") === "en" ? "en" : "ar").then(() =>
    createRoot(document.getElementById("root")!).render(<StrictMode><RouterProvider router={router}/></StrictMode>));
