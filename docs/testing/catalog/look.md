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

## Today's pages

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| LOOK-040 | Given the css the application is built with, then nothing in it comes from `src/ui`, the gallery, the tests or the scripts: no name, rule or class of theirs reaches a page of today | P0 | unit | [ui-parts § For all parts](../../design/ui-parts.md#for-all-parts) |
| LOOK-041 | Given the parts' built css, then every rule stands under the parts' attribute, none of its layers comes before the application's own, and its keyframes, registered properties and font families have names that today's css doesn't use | P0 | unit | [ui-parts § For all parts](../../design/ui-parts.md#for-all-parts) |
| LOOK-042 | Given the css of today's pages, then it has no `color-scheme`, no night rule and no font face | P0 | unit | [ui-parts § For all parts](../../design/ui-parts.md#for-all-parts) |
| LOOK-043 | Given the application's build, then it holds no gallery and no booking panel | P1 | unit | [ui-parts § For all parts](../../design/ui-parts.md#for-all-parts) |
| LOOK-044 | Given each page and dialog of today (sign-in, clinic choice, drugs, protocols, editor, prescription, the admin pages, print template, print window), when the parts' css is added to it, then no computed property of any element or its before, after and placeholder changes, day and night, Arabic and English, computer and phone; the same values put on `:root` do give a difference | P0 | e2e | [ui-parts § For all parts](../../design/ui-parts.md#for-all-parts) |
| LOOK-045 | Given a parts' root that is shown, opens a window and a menu, closes them and is removed, then `html`, `body` and `head` have the attributes, styles and scroll they had before | P0 | e2e | [ui-parts § For all parts](../../design/ui-parts.md#for-all-parts) |

## A clinic's look

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| LOOK-050 | Given a trial clinic that chose no look, then our look in its own colour, the letter of its name beside it, and nothing beside «شكل العيادة» on the setup page | P0 | ui | [foundation tech § The look](../../features/foundation/tech.md#the-look) |
| LOOK-051 | Given a trial clinic that chose a theme, a colour and a logo, then what is stored and answered is that choice and no shade worked out from it | P0 | api | [foundation tech § The look](../../features/foundation/tech.md#the-look) |
| LOOK-052 | Given a trial clinic with a look, then sign-in, refresh, the switch and `/me` carry it, without what it didn't choose; a list of places never; no choice, an ordinary clinic (also one with a row), the template and the platform: `look` is absent, not null | P0 | api | [foundation tech § The look](../../features/foundation/tech.md#the-look) |
| LOOK-053 | Given clinic A, then no answer holds clinic B's look, and B's logo asked by A's staff is a missing one (404 `notFound`) | P0 | api | [foundation tech § The look](../../features/foundation/tech.md#the-look) |
| LOOK-054 | Given `#07495D`, `#C8102E` and `#FFE98A` on the setup page and in the preview, then the colours of alert, call, paid and owed are the same in all, and every button has the same place and size | P0 | e2e | [foundation tech § The look](../../features/foundation/tech.md#the-look) |
| LOOK-055 | Given `#C8102E`, then the letter's square has exactly that colour, the main button another, and the sentence names «الحساسية والخطر» ("Allergy and danger") | P0 | ui | [foundation tech § The look](../../features/foundation/tech.md#the-look) |
| LOOK-056 | Given a device that kept the clinic's look and a slow answer, when a page of the clinic is opened by its address, then that look is drawn first and no frame has another; what is drawn holds no name, letter or logo | P0 | unit+e2e | [foundation tech § The look](../../features/foundation/tech.md#the-look) |
| LOOK-057 | Given a device that never opened a trial clinic, at an address only such a clinic has, and no answer, then greys, still at 1.9 seconds, and ours after 2 | P0 | unit+e2e | [foundation tech § The look](../../features/foundation/tech.md#the-look) |
| LOOK-058 | Given the answer comes before the 2 seconds, then the greys turn into the clinic's look, and ours is never seen | P0 | unit+e2e | [foundation tech § The look](../../features/foundation/tech.md#the-look) |
| LOOK-059 | Given ours was drawn because the look didn't come, when it comes, then the open screen stays as it is, the next one has the look, and nothing says that it changed | P0 | ui | [foundation tech § The look](../../features/foundation/tech.md#the-look) |
| LOOK-060 | Given a device that knows the clinic and a session that can't be read, then the clinic's last look first, and then today's page «تعذّر الاتصال بالخادم», in its own colours | P0 | unit+e2e | [foundation tech § The look](../../features/foundation/tech.md#the-look) |
| LOOK-061 | Given what the browser keeps, then a clinic's theme and colour, and no name, letter or logo | P0 | unit | [foundation tech § The look](../../features/foundation/tech.md#the-look) |
| LOOK-062 | Given the kept look is broken, of another version, of an unknown theme or a wrong colour, or the browser refuses to keep anything, then it is as on a new device, with no error | P1 | unit | [foundation tech § The look](../../features/foundation/tech.md#the-look) |
| LOOK-063 | Given a person of two trial clinics, then sign-in, the choice of a clinic and the platform never have a clinic's look, whatever was open here before; after the choice, the clinic's | P0 | unit+e2e | [foundation tech § The look](../../features/foundation/tech.md#the-look) |
| LOOK-064 | Given a switch between two trial clinics with different looks, then name, letter and colour change in the same drawing | P0 | ui+e2e | [foundation tech § The look](../../features/foundation/tech.md#the-look) |
| LOOK-065 | Given a switch from a trial clinic to an ordinary one or to the platform, then nothing of the look is left on `html`, on `body` or in a style of the page | P0 | ui+e2e | [foundation tech § The look](../../features/foundation/tech.md#the-look) |
| LOOK-066 | Given an ordinary clinic opened after a trial one in the same tab, day and night, then what the trial clinic's pages left behind changes no computed value of its pages | P0 | e2e | [foundation tech § The look](../../features/foundation/tech.md#the-look) |
| LOOK-067 | Given the look changes while a form is half filled in, then nothing changes and no letter is lost; the next screen has the new look and says «تغيّر شكل «…». كل الأزرار في مكانها.»; the one after it doesn't say it | P0 | ui+e2e | [foundation tech § The look](../../features/foundation/tech.md#the-look) |
| LOOK-068 | Given a new member, also on a device where a colleague saw the former look, or a clinic's first day with its look, then the sentence never shows | P0 | ui | [foundation tech § The look](../../features/foundation/tech.md#the-look) |
| LOOK-069 | Given the sentence, then it is read out politely, takes no press and no focus, and goes on its own after 10 seconds | P1 | ui+e2e | [foundation tech § The look](../../features/foundation/tech.md#the-look) |
| LOOK-070 | Given two tabs in two trial clinics, then each keeps its own look | P1 | e2e | [foundation tech § The look](../../features/foundation/tech.md#the-look) |
| LOOK-071 | Given the platform opens a trial clinic's page, then our look, with the clinic's name in the title | P0 | ui | [foundation tech § The look](../../features/foundation/tech.md#the-look) |
| LOOK-072 | Given a black logo on nothing, then a white plate day and night; given a white one, the dark plate; both whole and in their own proportion | P0 | e2e | [ui-parts § The clinic's mark](../../design/ui-parts.md#the-clinics-mark) |
| LOOK-073 | Given a logo 5 times as wide as high, then it is at most 3 heights wide on the computer and the tablet and 2 on the phone, whole; one of 2 to 1 has the full height | P0 | e2e | [ui-parts § The clinic's mark](../../design/ui-parts.md#the-clinics-mark) |
| LOOK-074 | Given a logo on its way, then its place is there and empty; given it fails or is no picture, then the letter stands beside the name, with no broken picture; in all of them the name and what follows it have the same place | P0 | ui+e2e | [ui-parts § The clinic's mark](../../design/ui-parts.md#the-clinics-mark) |
| LOOK-075 | Given «عيادة النور», «مركز الشفاء», «مجمع السلام», «د. أحمد», «عيادة», `Al Nour Clinic`, `Dr. Ahmed`, then the letters ن، ش، س، أ، ع, N, A | P1 | unit | [foundation tech § The look](../../features/foundation/tech.md#the-look) |
| LOOK-076 | Given spaces around, two general words, no space after «د.», small Latin letters, a digit or an emoji first, then one whole readable character | P2 | unit | [foundation tech § The look](../../features/foundation/tech.md#the-look) |
| LOOK-077 | Given a white, a black, a yellow and a red colour, then the letter is black or white, the clearer one, on exactly that colour, and its square has an edge that is seen on the bar, day and night | P0 | e2e | [ui-parts § The clinic's mark](../../design/ui-parts.md#the-clinics-mark) |
| LOOK-078 | Given a clinic's name of 40 letters, on the computer and the phone, then it is whole, beside the letter and beside a logo | P1 | e2e | [ui-parts § The clinic's mark](../../design/ui-parts.md#the-clinics-mark) |
| LOOK-079 | Given the device turns to night or to day, then the open page follows at once with the values of each; the application has no such setting | P0 | e2e | [foundation tech § The look](../../features/foundation/tech.md#the-look) |
| LOOK-080 | Given a clinic saved with `#1565C0`, when the calculation gives another shade, then the button has the new one, and the stored colour is the same | P0 | ui | [foundation tech § The look](../../features/foundation/tech.md#the-look) |
| LOOK-081 | Given the preview, then a day list of invented names with an alert, a call, a paid and an owed one, each with its word, the main button beside a dangerous one, above it the name and the logo or letter in their real size, and nothing in it can be pressed | P1 | ui+e2e | [ui-parts § The preview of a look](../../design/ui-parts.md#the-preview-of-a-look) |
| LOOK-082 | Given the preview, then it turns between day and night, computer and phone, Arabic and English, whatever the device is, and the page round it stays as it is | P1 | ui+e2e | [ui-parts § The preview of a look](../../design/ui-parts.md#the-preview-of-a-look) |
| LOOK-083 | Given the preview, when `#07495D`, `#00E3FF`, `#C8102E`, `#808080` and `#001F3F` are chosen, then the sentences: as it is, adjusted, close to «الحساسية والخطر», without a clear hue, adjusted, in both languages | P0 | ui | [ui-parts § The preview of a look](../../design/ui-parts.md#the-preview-of-a-look) |
| LOOK-084 | Given `nasim` and `nabd`, then menu, setup page and preview have the same order and the same heights | P0 | e2e | [foundation tech § The look](../../features/foundation/tech.md#the-look) |
| LOOK-085 | Given a printed prescription of a trial clinic with a look, then the paper is the same as without one | P1 | e2e | [foundation tech § The look](../../features/foundation/tech.md#the-look) |
| LOOK-086 | Given the migration, then no clinic has a look and no older row changes; down and up again also with a look chosen | P0 | api | [foundation tech § The look](../../features/foundation/tech.md#the-look) |
| LOOK-087 | Given one person who saw the former look on two devices, then the sentence shows once on each; what the browser keeps for it has the person's id, no name | P1 | ui | [foundation tech § The look](../../features/foundation/tech.md#the-look) |
| LOOK-088 | Given a clinic's logo, then every member gets it whatever their permissions, as it was stored, never cached and never opened as a page; a former one, none, and an ordinary clinic's are the same 404, and nobody signed in gets 401 | P0 | api | [foundation tech § The look](../../features/foundation/tech.md#the-look) |
| LOOK-089 | Given a new device, then the first paint waits in greys at an address that only a trial clinic has (`/setup`) | P1 | unit | [foundation tech § The look](../../features/foundation/tech.md#the-look) |
| LOOK-090 | Given a device last in a trial clinic whose kept look is broken, of another version or gone, then greys at any address of the clinic, and ours after 2 seconds | P1 | unit | [foundation tech § The look](../../features/foundation/tech.md#the-look) |
| LOOK-091 | Given a new device at any other address, and any device at sign-in, the choice of a clinic or the platform, then nothing is drawn, also later | P1 | unit | [foundation tech § The look](../../features/foundation/tech.md#the-look) |
| LOOK-092 | Given the first paint, when the session turns out to be in another place, or can't be read, then it goes; in the same clinic it stays until the frame. The device remembers the trial clinic it is in, and none anywhere else | P1 | unit | [foundation tech § The look](../../features/foundation/tech.md#the-look) |
| LOOK-093 | Given the clinic has a new logo and nothing else, then it comes with the next screen and nothing says that the look changed | P1 | ui | [foundation tech § The look](../../features/foundation/tech.md#the-look) |
| LOOK-094 | Given a theme this version doesn't know, then ours with the clinic's colour; given a theme's own colour as the clinic's, then as if no colour was chosen; the look's css stands inside its root alone | P1 | unit+ui | [foundation tech § The look](../../features/foundation/tech.md#the-look) |
| LOOK-095 | Given a new look came, when an address only takes another's place, then it is still the same screen | P2 | ui | [foundation tech § The look](../../features/foundation/tech.md#the-look) |
| LOOK-096 | Given the session's answer and the one of `/me` differ, then the one that changed last is right | P1 | ui | [foundation tech § The look](../../features/foundation/tech.md#the-look) |
