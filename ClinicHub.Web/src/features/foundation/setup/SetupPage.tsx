import {type ReactNode, useContext, useId, useLayoutEffect, useRef, useState} from "react";
import {ChevronDown, ChevronLeft, ChevronRight} from "lucide-react";
import {useTranslation} from "react-i18next";
import {useHref, useLocation, useNavigate} from "react-router-dom";
import {useLanguage} from "../../../hooks/useLanguage.ts";
import {cx} from "../../../ui/cx.ts";
import {PageTop} from "../../../ui/frame/PageTop.tsx";
import {followInside} from "../../../ui/frame/pressed.ts";
import {ignoreHeld} from "../../../ui/root/heldKey.ts";
import {Words} from "../../../ui/text/Words.tsx";
import type {Press} from "../../../ui/types.ts";
import {NotShown} from "../components/NotShown.tsx";
import type {PartPage} from "../contract/partPage.ts";
import {MORE_SETUP_LINES, SETUP_LINES, type SetupLine} from "../contract/parts.ts";
import type {Announced, ReadPlace, SetupLineState} from "../contract/places.ts";
import {useAnnounced} from "../contract/useAnnounced.ts";
import {FROM_SETUP, type SetupPlace, SetupPlaces} from "./setupPlace.ts";

const SURFACE = cx("line-between rounded-surface bg-surface px-4 shadow-raised");
const ROW = cx("relative flex min-h-row-setting items-center gap-x-4 py-2 outline-none");

type SetupPageProps = {
    pages: readonly PartPage[];
    /** The clinic's pages of today that this person may open; `retry`: it isn't known which. */
    currentPages: { links: readonly { path: string; label: string }[]; retry?: Press };
    /** What the modules say on their lines. Without it: names only. When it can't be read, the names stay and one "try again" above them asks for all. */
    readLines?: ReadPlace<SetupLineState>;
};

/**
 * The clinic's setup: seven lines, eight more behind "More options", and at the end the pages of today. A line with a page
 * opens it, any other is plain text.
 */
export const SetupPage = ({readLines, ...props}: SetupPageProps) =>
    readLines ? <SetupPageThatAsks readLines={readLines} {...props}/> : <Setup {...props}/>;

const SetupPageThatAsks = ({readLines, ...props}: SetupPageProps & { readLines: ReadPlace<SetupLineState> }) => {
    const {entries, failed, askAll, askAgain} = useAnnounced(readLines);
    return <Setup {...props} said={entries} onAskAgain={askAgain} onAskAll={failed ? askAll : undefined}/>;
};

type SetupProps = Omit<SetupPageProps, "readLines"> & {
    said?: readonly Announced<SetupLineState>[];
    onAskAgain?: (line: SetupLine) => ReturnType<Press>;
    /** Nothing of what they say could be read. */
    onAskAll?: Press;
};

const Setup = ({pages, currentPages, said = [], onAskAgain, onAskAll}: SetupProps) => {
    const {t} = useTranslation();
    const navigate = useNavigate();
    const {key} = useLocation();
    const ownPlaces = useRef(new Map<string, SetupPlace>());
    const places = useContext(SetupPlaces) ?? ownPlaces.current;
    const [place] = useState(() => places.get(key));
    const [isMoreOpen, setIsMoreOpen] = useState(place?.isMoreOpen ?? false);
    const page = useRef<HTMLDivElement>(null);
    const moreId = useId();
    const currentId = useId();

    useLayoutEffect(() => {
        if (!place) return;
        window.scrollTo(0, place.scroll);
        page.current?.querySelector<HTMLElement>(`[data-opens="${place.pressed}"]`)?.focus({preventScroll: true});
    }, [place]);

    const open = (path: string) => {
        places.set(key, {isMoreOpen, scroll: window.scrollY, pressed: path});
        navigate(path, {state: FROM_SETUP});
    };

    const show = (lines: readonly SetupLine[]) => lines.map(line => {
        const entry = said.find(({line: at}) => at === line);
        const name = t(`parts.${line}`);
        return (
            <Row key={line} name={name} path={pages.find(({part}) => part === line)?.path} onOpen={open}>
                {entry?.failed && onAskAgain
                    // Over the link, which is as large as the line
                    ? <div className="relative"><NotShown of={name} onAskAgain={() => onAskAgain(line)}/></div>
                    : entry?.answers.map(({state, missing}, index) => (
                        <p key={index} className="min-w-0 text-ink-soft">
                            <Words>{t(state.key, {...state.values})}</Words>
                            {missing && <> · <span className="text-ink"><Words>{t(missing.key, {...missing.values})}</Words></span></>}
                        </p>
                    ))}
            </Row>
        );
    });

    return (
        <>
            <PageTop title={t("parts.setup")}/>
            <div ref={page} className="mx-auto flex w-full max-w-form flex-col gap-8">
                <div className="flex flex-col gap-3">
                    {onAskAll && <NotShown onAskAgain={onAskAll}/>}
                    <ul className={SURFACE}>{show(SETUP_LINES)}</ul>
                    <button
                        type="button"
                        aria-expanded={isMoreOpen}
                        aria-controls={isMoreOpen ? moreId : undefined}
                        onKeyDown={ignoreHeld}
                        onClick={() => setIsMoreOpen(is => !is)}
                        className="focus-ring press-change inline-flex min-h-control min-w-target items-center gap-2 self-start rounded-control px-3 py-1 font-label text-main-ink hover:bg-main-soft active:bg-main-soft-strong"
                    >
                        <ChevronDown className={cx("size-icon", isMoreOpen && "rotate-180")} aria-hidden/>
                        <span className="min-w-0 wrap-break-word">{t("setupPage.moreOptions")}</span>
                    </button>
                    {isMoreOpen && <ul id={moreId} aria-label={t("setupPage.moreOptions")} className={SURFACE}>{show(MORE_SETUP_LINES)}</ul>}
                </div>
                {(currentPages.links.length > 0 || currentPages.retry) && (
                    <section data-place aria-labelledby={currentId} className="flex flex-col gap-3">
                        <h2 id={currentId} tabIndex={-1} className="text-section font-strong outline-none">{t("setupPage.currentPages")}</h2>
                        {currentPages.retry ? <NotShown onAskAgain={currentPages.retry}/> : (
                            <ul className={SURFACE}>
                                {currentPages.links.map(({path, label}) => <Row key={path} name={label} path={path} onOpen={open}/>)}
                            </ul>
                        )}
                    </section>
                )}
            </div>
        </>
    );
};

type RowProps = { name: string; path?: string; onOpen: (path: string) => void; children?: ReactNode };

const Row = ({name, path, onOpen, children}: RowProps) => (
    <li data-line tabIndex={-1} className={ROW}>
        <div className="flex min-w-0 grow flex-wrap items-center gap-x-4 gap-y-1">
            {path === undefined
                ? <span className="min-w-0 grow wrap-break-word"><Words>{name}</Words></span>
                : <RowLink name={name} path={path} onOpen={onOpen}/>}
            {children}
        </div>
        {path !== undefined && <Onward/>}
    </li>
);

/** The name is the link; its pressed area is the whole line. */
const RowLink = ({name, path, onOpen}: { name: string; path: string; onOpen: (path: string) => void }) => {
    const href = useHref(path);
    return (
        <a
            href={href}
            data-opens={path}
            onKeyDown={ignoreHeld}
            onClick={event => followInside(event, href, () => onOpen(path))}
            className="focus-ring min-w-0 grow rounded-mark font-label wrap-break-word text-main-ink after:absolute after:inset-0"
        >
            <Words>{name}</Words>
        </a>
    );
};

const Onward = () => {
    const {dir} = useLanguage();
    const Arrow = dir === "rtl" ? ChevronLeft : ChevronRight;
    return <Arrow className="size-icon text-main-ink" aria-hidden/>;
};
