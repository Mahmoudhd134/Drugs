import {type ReactNode, useLayoutEffect, useMemo} from "react";
import {ChartNoAxesColumn, List, Settings2, Users, Wallet} from "lucide-react";
import {useTranslation} from "react-i18next";
import {useHref, useLocation, useNavigate, useNavigationType} from "react-router-dom";
import {Frame} from "../../../ui/frame/Frame.tsx";
import type {MenuItem} from "../../../ui/menu/types.ts";
import {UiRoot} from "../../../ui/root/UiRoot.tsx";
import type {Icon} from "../../../ui/types.ts";
import type {PartPage} from "../contract/partPage.ts";
import {MENU_PARTS, type MenuPart} from "../contract/parts.ts";
import {SETUP_PATH, type SetupPlace, SetupPlaces} from "../setup/setupPlace.ts";

const ICONS: Record<MenuPart, Icon> = {dayList: List, patients: Users, cash: Wallet, clinicToday: ChartNoAxesColumn, setup: Settings2};

const isMenuPart = (part: string): part is MenuPart => MENU_PARTS.some(item => item === part);
const isUnder = (pathname: string, path: string) => pathname === path || pathname.startsWith(`${path}/`);
/** What stands in place of a logo. */
const letterOf = (name: string) => ([...name].find(letter => /[\p{L}\p{N}]/u.test(letter)) ?? "").toUpperCase();

type Props = {
    clinicName: string;
    person: string;
    /** What the person's name opens: the language, another clinic, leaving. */
    account: readonly MenuItem[];
    pages: readonly PartPage[];
    /** The page on the screen brings its own look: one of today's pages. */
    ownLook?: boolean;
    children: ReactNode;
};

/** The frame of a clinic with the fixed menu: five items in order, a link for the ones that have a page. */
export const ClinicFrame = ({clinicName, person, account, pages, ownLook, children}: Props) => {
    const {t} = useTranslation();
    const {pathname} = useLocation();
    const type = useNavigationType();
    const navigate = useNavigate();
    const root = useHref("/").replace(/\/$/, "");
    const places = useMemo(() => new Map<string, SetupPlace>(), []);

    const pathOf = (part: MenuPart) => part === "setup" ? SETUP_PATH : pages.find(page => page.part === part)?.path;
    const openPart = pages.find(({path}) => isUnder(pathname, path))?.part ?? (isUnder(pathname, SETUP_PATH) ? "setup" : undefined);
    // A page of a setup line belongs to the setup
    const current = openPart && (isMenuPart(openPart) ? openPart : "setup");

    // A new page starts at its top; back is the page's own to put right. The focus never stays on what is gone
    useLayoutEffect(() => {
        if (type !== "POP") window.scrollTo(0, 0);
        const {activeElement} = document;
        if (type !== "POP" && (!activeElement || activeElement === document.body)) document.querySelector("main")?.focus({preventScroll: true});
    }, [pathname, type]);

    return (
        <SetupPlaces value={places}>
            <UiRoot>
                <Frame
                    clinic={{name: clinicName, letter: letterOf(clinicName)}}
                    destinations={MENU_PARTS.map(part => {
                        const path = pathOf(part);
                        return {id: part, label: t(`parts.${part}`), icon: ICONS[part], href: path === undefined ? undefined : root + path};
                    })}
                    current={current}
                    onNavigate={href => navigate(href.slice(root.length))}
                    person={person}
                    account={account}
                    ownLook={ownLook}
                >
                    {children}
                </Frame>
            </UiRoot>
        </SetupPlaces>
    );
};
