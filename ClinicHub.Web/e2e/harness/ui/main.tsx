import {StrictMode} from "react";
import {createRoot} from "react-dom/client";
import i18n from "../../../src/i18n/index.ts";
import {Gallery} from "./Gallery.tsx";
import "./page.css";

void i18n.changeLanguage(new URLSearchParams(window.location.search).get("lang") === "en" ? "en" : "ar").then(() =>
    createRoot(document.getElementById("root")!).render(<StrictMode><Gallery/></StrictMode>));
