import {ClinicMark} from "../../../../src/ui/frame/ClinicMark.tsx";
import type {Logo} from "../../../../src/ui/logo/types.ts";
import {clinicLetter} from "../../../../src/features/foundation/look/letter.ts";
import {LookPreview} from "../../../../src/features/foundation/look/LookPreview.tsx";
import type {Example} from "../Example.ts";
import {InLanguage, type Say} from "../InLanguage.tsx";

/** A cross beside a bar, `wide` times as wide as high, on nothing. */
const drawing = (colour: string, wide: number): Logo => ({
    url: "data:image/svg+xml," + encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" width="${wide * 80}" height="80" viewBox="0 0 ${wide * 8} 8" fill="${colour}">` +
        `<path d="M3 0h2v3h3v2H5v3H3V5H0V3h3z"/>${wide > 1 ? `<path d="M9 1h${wide * 8 - 9}v6H9z"/>` : ""}</svg>`),
});
const BLACK = drawing("black", 1);
const nameOf = (say: Say) => say("عيادة النور", "El Nour Clinic");

const mark = (title: string, logo?: Logo, name = nameOf): Example => ({
    title,
    show: () => (
        <InLanguage>
            {say => (
                <div className="flex min-h-bar-height items-center gap-2 bg-bar px-4 text-on-bar">
                    <ClinicMark name={name(say)} letter={clinicLetter(name(say))} logo={logo} isHidden={false}/>
                    <span>{say("قائمة اليوم", "Today's list")}</span>
                </div>
            )}
        </InLanguage>
    ),
});

const params = new URLSearchParams(window.location.search);
/** The look the address asks for, as a clinic chose it. */
const asked = () => ({theme: params.get("look") ?? "nasim", color: params.has("colour") ? `#${params.get("colour")}` : null});
const preview = (title: string, logo?: Logo): Example => ({
    title, show: () => <InLanguage>{say => <LookPreview look={asked()} clinic={{name: nameOf(say), logo}}/>}</InLanguage>,
});

export const examples: Example[] = [
    mark("Letter"),
    mark("Long name", BLACK, say => say("مركز النور التخصصي لطب الأطفال والجلدية", "El Nour Special Center of Children & Skin")),
    mark("Black logo", BLACK),
    mark("White logo", drawing("white", 1)),
    mark("Logo twice as wide", drawing("teal", 2)),
    mark("Logo five times as wide", drawing("teal", 5)),
    mark("Logo on its way", {url: null}),
    mark("Logo that failed", {url: null, failed: true}),
    mark("Logo that is no picture", {url: "data:image/png;base64,AAAA"}),
    preview("Preview"),
    preview("Preview with a logo", BLACK),
];
