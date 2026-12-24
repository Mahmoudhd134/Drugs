# LOOK — Values, colours and the border with today's pages

Source: [the parts' contract § For all parts](../../design/ui-parts.md#for-all-parts), the [theme's README](../../../ClinicHub.Web/src/ui/theme/README.md) and the [design rules](../../design/clinic-ui/SKILL.md). `nasim` and `nabd` are the two looks.

## Calculation and values

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| LOOK-001 | Given the 1,107 stored colours, with light and dark bar, then every value for day, for night and for both, and the sentence, are the agreed ones | P0 | unit | [theme README](../../../ClinicHub.Web/src/ui/theme/README.md) |
| LOOK-002 | Given `nasim` and `nabd`, then all their values are the agreed ones | P0 | unit | [theme README](../../../ClinicHub.Web/src/ui/theme/README.md) |
| LOOK-003 | Given the same colours, then every measured pair reaches its limit, 4.5 for text and 3 for an edge or mark, day and night | P0 | unit | [theme README](../../../ClinicHub.Web/src/ui/theme/README.md), X1 |
| LOOK-004 | Given the same colours, then the main colour, its text and its two tints keep their distance from danger, the call, paid, caller and owed, to normal, red-blind and green-blind eyes | P0 | unit | [theme README](../../../ClinicHub.Web/src/ui/theme/README.md), K3 |
| LOOK-005 | Given `#07495D`, `#00E3FF`, `#C8102E`, `#808080`, `#001F3F`, `#FFFFFF`, `#000000`, then the kinds are as given, adjusted, close (danger), neutral, adjusted, neutral, neutral, each with its sentence in both languages | P1 | unit | [theme README](../../../ClinicHub.Web/src/ui/theme/README.md) |
| LOOK-006 | Given a colour just under and just at the grey limit, then the first is neutral and the second keeps its hue | P1 | unit | [theme README](../../../ClinicHub.Web/src/ui/theme/README.md) |
| LOOK-007 | Given a colour in capitals and in small letters, then the result is the same | P2 | unit | [theme README](../../../ClinicHub.Web/src/ui/theme/README.md) |
| LOOK-008 | Given each of the three corner choices and the two fonts, then the six radii and the font are those of the choice, and no colour changes | P1 | unit | [theme README](../../../ClinicHub.Web/src/ui/theme/README.md), K2, K10 |
| LOOK-009 | Given a look with a missing or unknown field, a colour that isn't `#RRGGBB`, another version, or an unknown bar, corner or font, then the schema refuses it; both looks pass | P1 | unit | [theme README](../../../ClinicHub.Web/src/ui/theme/README.md) |
| LOOK-010 | Given the committed css files, when the script writes them again, then nothing differs; a hand change in one fails and names the file | P0 | unit | [theme README](../../../ClinicHub.Web/src/ui/theme/README.md) |
| LOOK-011 | Given two looks, then their files set the same names and only names the list of names knows; sizes, spacing and meaning colours are in neither | P1 | unit | [theme README](../../../ClinicHub.Web/src/ui/theme/README.md), K2 |
| LOOK-012 | Given the parts' root, when the device goes to night or crosses 1099 and 767 px, then the names take the night, tablet and phone values inside the root; the call's colours stay | P0 | e2e | [theme README](../../../ClinicHub.Web/src/ui/theme/README.md), K2, P13 |
| LOOK-013 | Given either look, then the part's words are drawn in that look's own font, Arabic and Latin, from the application's own files, with no request to another host | P1 | e2e | [theme README](../../../ClinicHub.Web/src/ui/theme/README.md), K2 |
| LOOK-014 | Given each font in the repository, then its licence lies beside it | P2 | unit | [theme README](../../../ClinicHub.Web/src/ui/theme/README.md) |
| LOOK-039 | Given a look's colour that isn't `#RRGGBB` (none, a name, three digits, no sign, see-through), then the calculation refuses it by saying how a colour is written | P1 | unit | [theme README](../../../ClinicHub.Web/src/ui/theme/README.md) |
| LOOK-046 | Given a look with an unknown font, one that no sheet brings, one that is brought and gone, a missing font file or a fixed colour that is none, then the check of the looks fails and names it | P1 | unit | [theme README](../../../ClinicHub.Web/src/ui/theme/README.md) |

## Lint

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| LOOK-020 | Given a colour by hand in `src/ui` (hex, `rgb()`, `oklch()`, a colour's name), in css, in a style object or in a class, then it fails and names file and line | P0 | unit | [ui-parts § For all parts](../../design/ui-parts.md#for-all-parts), K1 |
| LOOK-021 | Given a size, a time, a font or a weight by hand, in the same three places, then it fails the same way | P0 | unit | [ui-parts § For all parts](../../design/ui-parts.md#for-all-parts), K1 |
| LOOK-022 | Given a left or right side (`margin-left`, `left:`, `text-align: right`, `marginLeft`, `ml-2`, `pl-2`, `left-0`, `text-right`, `rounded-l-…`, `border-r`), then it fails; start and end pass | P0 | unit | [ui-parts § For all parts](../../design/ui-parts.md#for-all-parts), X11 |
| LOOK-023 | Given a name that doesn't exist, as `var(--…)` or as a class, then it fails; a name the same file declares passes | P0 | unit | [ui-parts § For all parts](../../design/ui-parts.md#for-all-parts), K1 |
| LOOK-024 | Given a class of Tailwind's or shadcn's own scale (`bg-red-500`, `rounded-lg`, `shadow-md`, `text-sm`, `font-sans`, `p-[13px]`), then it fails, and the parts' css has no rule for it | P0 | unit | [ui-parts § For all parts](../../design/ui-parts.md#for-all-parts) |
| LOOK-025 | Given what K1 allows (0, `0px` inside `calc`, 1 without a unit, percentages, `fr`, `ch`, the width in a media query), then it passes | P1 | unit | [ui-parts § For all parts](../../design/ui-parts.md#for-all-parts), K1 |
| LOOK-026 | Given a gradient or a blur, then it fails | P2 | unit | [ui-parts § For all parts](../../design/ui-parts.md#for-all-parts), K9 |
| LOOK-027 | Given a comment that switches the rule off (for a line, a block or a file), then it fails all the same | P0 | unit | [ui-parts § For all parts](../../design/ui-parts.md#for-all-parts) |
| LOOK-028 | Given a new page's folder, then the rule applies to it without being told; a folder is out only by the written list | P0 | unit | [ui-parts § For all parts](../../design/ui-parts.md#for-all-parts) |
| LOOK-029 | Given the written list of older folders, when one is added, or one stays that is gone, then the check fails: the list only shrinks | P0 | unit | [ui-parts § For all parts](../../design/ui-parts.md#for-all-parts) |
| LOOK-030 | Given the real `src/ui` and the gallery, then nothing is found | P0 | unit | [ui-parts § For all parts](../../design/ui-parts.md#for-all-parts) |
| LOOK-033 | Given an older page that is named only in the lint's list or only in today's css, then the lint stops and names it | P0 | unit | [ui-parts § For all parts](../../design/ui-parts.md#for-all-parts) |
| LOOK-034 | Given a new page or a part that brings a library with a look of its own (components, styles, icons, fonts), however it is imported, then it fails and names it; `lucide-react` and the parts pass, and so do the older pages and the written list | P0 | unit | [ui-parts § For all parts](../../design/ui-parts.md#for-all-parts) |
| LOOK-035 | Given classes in a plain map or constant, from a function, joined from a list, spread into an element or into `cx()`, then they fail; `cx()`, constants and maps of `cx()`, and properties named `className` or `…ClassName` pass | P0 | unit | [ui-parts § For all parts](../../design/ui-parts.md#for-all-parts) |
| LOOK-036 | Given a `.ts` file of a new page, or a css file outside `src/ui`, with a value by hand, then it fails; the older pages' files are left out | P0 | unit | [ui-parts § For all parts](../../design/ui-parts.md#for-all-parts) |
| LOOK-037 | Given a layer, a see-through, a line height, a part of the screen, a move or origin to one side, or an icon's size by hand, also in a style kept apart from its element, then it fails; the names pass, and a move with its `rtl:` twin | P1 | unit | [ui-parts § For all parts](../../design/ui-parts.md#for-all-parts), X11 |
| LOOK-038 | Given what only looks like a value (a table's `size`, "Order #1234", an address or a sentence with 12px, `lineClamp`, both upper corners alike, no shadow), then it passes | P1 | unit | [ui-parts § For all parts](../../design/ui-parts.md#for-all-parts) |

## Today's pages

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| LOOK-040 | Given the css the application is built with, then nothing in it comes from `src/ui`, the gallery, the tests or the scripts: no name, rule or class of theirs reaches a page of today | P0 | unit | [ui-parts § For all parts](../../design/ui-parts.md#for-all-parts) |
| LOOK-032 | Given a new page in any new folder with classes that no part uses, then the parts' css makes each of them with our value and today's css none; today's css has those of the older pages | P0 | unit | [ui-parts § For all parts](../../design/ui-parts.md#for-all-parts) |
| LOOK-041 | Given the parts' built css, then every rule stands under the parts' attribute, none of its layers comes before the application's own, and its keyframes, registered properties and font families have names that today's css doesn't use | P0 | unit | [ui-parts § For all parts](../../design/ui-parts.md#for-all-parts) |
| LOOK-042 | Given the css of today's pages, then it has no `color-scheme`, no night rule and no font face | P0 | unit | [ui-parts § For all parts](../../design/ui-parts.md#for-all-parts) |
| LOOK-043 | Given the application's build, then it holds no gallery and no booking panel | P1 | unit | [ui-parts § For all parts](../../design/ui-parts.md#for-all-parts) |
| LOOK-044 | Given each page and dialog of today (sign-in, clinic choice, drugs, protocols, editor, prescription, the admin pages, print template, print window), when the parts' css is added to it, then no computed property of any element or its before, after and placeholder changes, day and night, Arabic and English, computer and phone; the same values put on `:root` do give a difference | P0 | e2e | [ui-parts § For all parts](../../design/ui-parts.md#for-all-parts) |
| LOOK-045 | Given a parts' root that is shown, opens a window and a menu, closes them and is removed, then `html`, `body` and `head` have the attributes, styles and scroll they had before | P0 | e2e | [ui-parts § For all parts](../../design/ui-parts.md#for-all-parts) |

## A clinic's look

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| LOOK-051 | Given a trial clinic that chose a theme, a colour and a logo, then what is stored and answered is that choice and no shade worked out from it | P0 | api | [foundation tech § The look](../../features/foundation/tech.md#the-look) |
| LOOK-052 | Given a trial clinic with a look, then sign-in, refresh, the switch and `/me` carry it, without what it didn't choose; a list of places never; no choice, an ordinary clinic (also one with a row), the template and the platform: `look` is absent, not null | P0 | api | [foundation tech § The look](../../features/foundation/tech.md#the-look) |
| LOOK-053 | Given clinic A, then no answer holds clinic B's look, and B's logo asked by A's staff is a missing one (404 `notFound`) | P0 | api | [foundation tech § The look](../../features/foundation/tech.md#the-look) |
| LOOK-061 | Given what the browser keeps, then a clinic's theme and colour, and no name, letter or logo | P0 | unit | [foundation tech § The look](../../features/foundation/tech.md#the-look) |
| LOOK-062 | Given the kept look is broken, of another version, of an unknown theme or a wrong colour, or the browser refuses to keep anything, then it is as on a new device, with no error | P1 | unit | [foundation tech § The look](../../features/foundation/tech.md#the-look) |
| LOOK-075 | Given «عيادة النور», «مركز الشفاء», «مجمع السلام», «د. أحمد», «عيادة», `Al Nour Clinic`, `Dr. Ahmed`, then the letters ن، ش، س، أ، ع, N, A | P1 | unit | [foundation tech § The look](../../features/foundation/tech.md#the-look) |
| LOOK-076 | Given spaces around, two general words, no space after «د.», small Latin letters, a digit or an emoji first, then one whole readable character | P2 | unit | [foundation tech § The look](../../features/foundation/tech.md#the-look) |
| LOOK-086 | Given the migration, then no clinic has a look and no older row changes; down and up again also with a look chosen | P0 | api | [foundation tech § The look](../../features/foundation/tech.md#the-look) |
| LOOK-088 | Given a clinic's logo, then every member gets it whatever their permissions, as it was stored, never cached and never opened as a page; a former one, none, and an ordinary clinic's are the same 404, and nobody signed in gets 401 | P0 | api | [foundation tech § The look](../../features/foundation/tech.md#the-look) |
