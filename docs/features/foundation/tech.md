# Foundation: technical

> **Being built.** The declarations, tables, errors, keys and texts below are in the code, and so are the server side and the SPA, but for what is marked
> *to write*. This file is the contract both the code and its tests follow.

## Summary
What every module stands on: which features and permissions exist, how a command says who may run it, the fixed pieces of the clinic's screens,
the places where a module adds to a screen it doesn't own, and one interface for each shared mechanism with a temporary answer.

**Nothing changes in an ordinary clinic**, whenever it was created: same permissions, roles, role screen, menu and answers. All of this
works in **trial clinics** (`Clinics.IsTrial`). An ordinary clinic, the template clinic and the platform get `notReleased` and nothing is saved.

## Features, permissions, words
- `Feature` (`Common/Access`): `Base` belongs to every clinic; the 13 others are sold (`IsSold()`).
- `Permissions.<Module>.cs` (`Common/Access`): 43 keys, each with its feature (`[PartOf]`, on the class or the key). The first 11 are the
  older ones, unchanged. **Registering a key gives it to nobody**: `ClinicPermissions` names the 11 of an ordinary clinic
  ([access](../access/tech.md)).
- `PermissionWords` (`Features/Access/Roles`): the 35 base permissions as a clinic reads them, in six groups, each with its keys and the ready roles
  it is suggested for. 32 words stand for one new key. Three stand for older ones: `managesDrugs` (5 keys), `managesProtocols` (5) and
  `writesPrescriptions` (`prescriptions.create`). Suggested: Owner 20, Manager 19, Doctor 23, Secretary 10, Assistant 5.
- A sold feature's own permissions are registered by its module.

**In a trial clinic**
- The ready roles are Owner, Manager, Doctor, Secretary and Assistant. Each but the Owner gets the keys of its suggested words and nothing else. The Owner
  holds every registered key, those outside its suggestion included. `DefaultRoles.TrialTemplates` is this second list, built from `PermissionWords`; `DefaultRolesSeeder`
  picks a list by the clinic's mark (`ClinicSeedContext.IsTrial`). A trial clinic that existed before keeps the roles it has.
- A role may hold any registered key. The list a role screen shows is the one its clinic has: it is `permissions` of the Owner's role in the roles answer,
  so that answer keeps its shape. `GET /permissions` stays the 11.

## Acts
A command or query declares what it does: `IHasAct`, `static Act Act` (`Features/Access/Contract`).

| `Act` | Means |
|---|---|
| `Who` | `Holds(key)`, `HoldsAny(keys)`, `EveryStaffMember`, `OwnerAsOwner`, `LinkHolder`, `PlatformTeam(from level)` |
| `Feature`, `Part` | The feature it belongs to, and the piece of the screens that is released to a clinic |
| `WhenClosed` | `New` stops with a closed feature; `ReadOld` and `FinishBegun` go on. Needed when the feature is sold |
| `Own` | `OwnOnly(liftedBy)`: without that key, only the person's own |
| `OpensPatientData` | Never with `LinkHolder` |

- `ActBehavior` checks before validation, wherever the command is sent from. A command without an act passes.
- `IActCheck` (`ActCheck`) answers `Yes`, `YesOwnOnly` or `No` with the **first** reason in this order:

| Reason | Asked | 403 code |
|---|---|---|
| `Clinic` | the clinic is suspended | `clinicSuspended` |
| `Account` | the staff member is stopped or gone, or the clinic is deleted | `noAccess` |
| `Release` | `IReleases`: only a trial clinic for now | `notReleased` |
| `Feature` | `IOpenFeatures` (`Access/Authorization`): every feature is open for now | `featureClosed` |
| `Permission` | the caller's permissions | `forbidden` |

  - A closed feature stops only a `New` act: never one of `Base`, `ReadOld`, `FinishBegun` or `OwnerAsOwner`.
  - `OwnerAsOwner` needs the Owner role, not its permissions.
  - `PlatformTeam`: the super admin with a platform token, both levels for now. They work from outside the clinic, so its state, releases and features
    aren't asked. Anyone else goes through the five reasons and gets `No`.
  - `LinkHolder`: `No` for now.
  - A caller in no clinic gets `Release`, since nothing is released there; an act without a `Part` too.
  - `YesOwnOnly` needs the act's own permission; holding only the lifting key is `No`.
- **Refused by a unit test over the assemblies**, naming the act or key and what is missing: a key registered twice or without a feature; an act
  without `Who`, `Feature` or `Part`; a sold feature's act without `WhenClosed`; `OwnOnly` without its lifting key; a key or feature nobody registered; a link holder's act that
  opens patient data; a new command or query without an act. Those of before are a written list next to the test that only shrinks. Today's endpoints keep
  `[HasPermission]`.

## The pieces of the screens
`Part` (`Common/Access`; SPA copy `features/foundation/contract/parts.ts`): five menu items, seven setup lines, eight more behind "More options", in
this order. A module never adds one: it hangs its screen on one.

### In the SPA
On the parts of `src/ui`; nothing below is loaded in a clinic that isn't a trial one (`context.isTrial`).

| Piece | Does |
|---|---|
| `app/ClinicLayout.tsx` | The layout of every clinic page: `TrialClinicLayout` in a trial clinic, else today's `AppLayout`. `OnlyInTrialClinic` guards the routes only a trial clinic has: elsewhere their address goes where every unknown one goes |
| `app/TrialClinicLayout.tsx` | Gives `ClinicFrame` the clinic, the person and what the name opens (the other language, "Switch clinic" with several, "Log out"), and wraps one of today's pages in the look and margins it has under `AppShell` |
| `app/partPages.ts` | `PART_PAGES`, the modules' pages: `{part, path, element}`. Empty for now. A module adds its line here; the route (`path` and below it), the menu item or the setup line follow |
| `app/SetupRoute.tsx` | The setup page with `PART_PAGES` and today's pages (`NAV_ITEMS`) the person's permissions open |
| `features/foundation/frame/ClinicFrame.tsx` | The Frame with the five menu items. An item without a page is plain text. A page on a setup line marks "Clinic setup" as the open one |
| `features/foundation/setup/SetupPage.tsx` | `/setup`: seven lines, "More options" (a button with `aria-expanded`) with eight, then "Current pages" |

- **Names and order only.** A line or an item without a page is plain text: not pressable, no stop for Tab, read as text. `readLines` lets the modules' sentences stand on their lines;
  the app passes none, since no route reads the place yet.
- **Current pages:** links to prescription, protocols and drugs, those the person's permissions open; none: no block, heading included. When `/me` failed, the block says so with "Try again".
  The three keep their addresses, their own look (also at night) and their work.
- **First screen** (`/`): the prescription page for whoever may open it; everyone else `/setup`, never the "no permission" page.
- **Back to the same place:** the setup page remembers, for each history entry, how far it was scrolled, whether "More options" was open and the line pressed, which gets the focus back.
  A page on a line takes `useBackToSetup()` for its `PageTop`: it goes back in the history when it was opened from there, else opens `/setup`. From the menu the page starts at its top.
- **One frame:** it stands in the layout route and stays when the page changes. Without internet it gets `offline`, the sentence of its strip.
- **Changing clinic:** the routes are mounted anew for each context, so nothing of one frame stays in the other.
- **Every other clinic, the template and the platform:** today's menu, look and css. There `/setup` and the modules' addresses are unknown ones, which go to `/` as before.
- **The styles:** `src/index.css` leaves out the files of the new pages and `src/ui/ui.css` reads them, so a class of a new page never reaches today's css.

### The role editor of a trial clinic
`RoleList` and `RoleEditorDialog` (`features/roles`) take the clinic's permissions from the Owner's role. When it holds more than `GET /permissions` has, the clinic reads words: `WordPicker` shows
the 35 by group and counts them ("Selected: 23 of 35"), and the role's line in the list names the groups. An ordinary clinic's editor is as it was.

- `features/access/contract/permissionWords.ts` is a written copy of `PermissionWords` and of `[Requires]`. Texts: `permissions.<key>`, `permissionWords.<name>` for the three older words, `permissionGroups.<group>`.
- The rules are in `features/roles/wordChoice.ts`. A word is ticked when the role holds all of its keys, and a press gives or takes all of them. A word another one needs is locked and says by whom, as in the other editor.
- A role that holds only some keys of a word has it half ticked, with "The role has a part of this"; saving without a press leaves it so. Keys held only because another word needs them
  (`drugs.list` for writing prescriptions) don't show it as half ticked.
- A key without a word is shown last, under "Other permissions".

## Places
A place is an interface of the foundation that other modules implement and register (`Features/Foundation/Contract/Places.cs`): `ISetupLine`, `ISetupLeft`, `IDownloadPart`,
`IOpenWork`, `IPaperFields`, `IWorthALook`, `ICopiedSetup`. The screen that gathers names no module.

`IPlaceReader.ReadAsync` (`PlaceReader`):
- asks one after another (they share a `DbContext`), in the order of `Part`, whatever the order of registration;
- an announcer that throws gives `Failed` at its own line and the others stay. The log names the announcer; the answer never carries the exception's text;
- each is asked through `ITransactionRunner.ReadAsync`: inside a transaction, behind a savepoint, so a failed query doesn't take the transaction down;
- a cancelled request goes up, never becomes `Failed`;
- nobody announces: an empty list. `only` asks one line again.

A line that isn't a setup line, or two modules on one line, is refused by a unit test.

## Mechanisms and their temporary answers
Each is an interface in `Features/Foundation/Contract` with a `Temporary…` class (`Features/Foundation/Temporary`). Replacing one is its line in `AddApplication`. In a clinic that isn't a
trial one (`ICurrentClinic`), each `Result` is `notReleased` and nothing is saved.

| Interface | Temporary answer in a trial clinic |
|---|---|
| `IReleases` | Yes; everywhere else no (an answer, not an error) |
| `ITestMode` | Ordinary patients; nobody is the test patient. The same everywhere |
| `IClinicProfile` | No short name, phone or address; one place |
| `IClinicDay` | The date in `Africa/Cairo` now, from `TimeProvider` |
| `ISeesPatients` | Every active staff member (`IActiveStaff`) |
| `IWaysOfWorking` | The point's suggested way. A point nobody declared (`IWorkingPoint`) throws and names it |
| `IStopping` | May stop, may not delete, no uses |
| `IChangeLog`, `IWaitingForYou`, `IApprovals`, `IAccessLog` | Saved in the caller's transaction and shown nowhere; an approval stays `Waiting`. When an access line can't be saved, the data isn't opened |
| `IVersions` | One draft per thing; publishing gives numbers from 1 up; an earlier number still reads the same; a draft is never given as published. What someone else changed or published since it was read: `changedByOther` |

What is saved is a row of `FoundationEntries`, written by `IFoundationEntryWriter` (the drafts and versions by `TemporaryVersions` itself), saved at once in the
caller's transaction when one is open. A row that can't be saved throws, so whoever writes an access line before opening the data never opens it.

- **Waiting:** one row per subject: adding it again replaces the row that still waits. Settling keeps the row and turns its `Kind` from `waiting` to `settled`; when nothing waits about the subject, nothing happens and it is a success.
- **Approvals:** `GetAsync` for a subject nobody asked about is `None`, a success.
- **Drafts:** `SaveDraftAsync` takes what the person had open (`SeenVersion`): the draft's `ChangedAt`, or with no draft the newest published number (null = nothing published). Anything else than what is there now is `changedByOther`: also a
  draft that was started or published in the meantime, and a first save made on an older number. Each save's `ChangedAt` is later than the one before, to the microsecond.
- **Publishing** turns the draft's own row into the version, so no draft is left, and the next one starts from its number. Without a draft it is `changedByOther`:
  someone published it first. Of two people at once one gets the next number and the other `changedByOther`: one draft never becomes two versions.
- **Two people at once:** the change and the publishing are single updates that expect the draft as it was read, and the unique indexes stop two first drafts. The second
  person gets `changedByOther`, and a transaction they had open goes on.
- **The content** is kept as text inside `Data`, so it reads back letter for letter (`jsonb` would reorder it). It isn't checked.

In the SPA (`features/foundation/contract`):

What they do is a `Press` of the parts: it answers nothing, `"notDone"` or `"unknown"` ([ui-parts](../../design/ui-parts.md#for-all-parts)). What saves is marked `records`.

| Name | Temporary answer |
|---|---|
| `useClinicLook()` | No temporary answer: the look on the screen, as the letter, the logo, and the colours of the main button and of danger by day and at night ([the look](#the-look)). Only inside a trial clinic's frame |
| `formatAmount(300)` | «300 ج», "EGP 300"; piastres only when there are any: "EGP 1,250.50" |
| `<ConfirmChange open onClose title from to act problem?>` | A window with both values, starting now; giving up changes nothing. It closes when `act` answers that it is done. On `"notDone"` it stays with `problem`, or "Not saved. Try again."; on `"unknown"` it says that we don't know |
| `useSaveItself(save)` | `{state, change, tryAgain}`: saves 800 ms after typing stops, and at once when the screen or the tab is left. One save at a time, the newest text last. `save` answers like every act: `saved` only after it was done; `failed` and `unknown` keep the text for `tryAgain`. `<SavedMark>` says it |
| `<LeftOpen items>` | The return strip, on the screens the module puts it on and no other; "the others" opens the whole list in the page |
| `<StartFrom onStartEmpty records?>` | "Start empty" only |
| `<ReadyMessage text>` | The text and "Copy the text", letter for letter |
| `<AnnouncedLines read show>`, `useAnnounced(read)` | A place on a screen: its lines in the fixed order. One that failed has "We couldn't show this part" and "Try again", which asks that line only; the button's accessible name ends with the line's. Nobody announces: nothing, heading included |
| `useBackToSetup()` | The back button of a page on a setup line |

**The example modules** (`e2e/harness/foundation`, `npm run build:harness`): "Services and prices" with "8 services", its page, and a screen with every answer above, in the same frame and setup page. They are outside
the application's build; the browser tests' API serves them at `/__harness/foundation/index.html`. What the address takes is at the top of `main.tsx`.

## The look
A trial clinic's own look: a theme, a colour and a logo (`Features/Foundation/Looks`). The server keeps **the choice only**, a row of `ClinicLooks`, never a shade worked out from it, and no endpoint writes it.

- **With the context:** login, refresh, the context switch and `/me` carry `look: { theme, color, logoId }` in the context the person is in ([auth](../auth/tech.md)). Identity asks
  `IClinicLooks` (`Contract`), by the clinic's id, since at login the request has no clinic yet. No row, an ordinary clinic (also one that has a row), the template clinic and the
  platform: no `look` at all. The question is asked for a trial clinic only.
- **The logo:** `GET /api/v1/clinic-look/logo/{id}` is the file, for every staff member whatever their permissions (`[InClinic]`, and the act of `OpenClinicLogoQuery`:
  `EveryStaffMember`, `Part.ClinicLook`). Only the id the clinic's own row names opens. Another clinic's, a former logo, no logo and a clinic that isn't a trial one get the same 404
  `notFound`: the controller turns the act's `notReleased` into it. The headers are those of every file: `attachment`, `nosniff`, `private, no-store`.
- **Whose file:** an attachment of the module `clinicLogo` whose ref ID is the clinic's id (`ClinicLogo.OwnerOf`). Whoever stores a logo uses the same owner.

**In the SPA** (`features/foundation/look`). The look is in force inside a trial clinic's `UiRoot` and nowhere else: sign-in, the choice of a clinic and the platform have ours, every other clinic today's `theme.ts`.

- **Shades** are worked out in the browser from the theme and the colour (`src/ui/theme/look.ts`). A clinic with its own colour gets a `<style>` inside its root, by day and at night, so it goes with the root. A theme this version doesn't know is ours with the clinic's colour; the theme's own colour counts as no colour chosen.
- **`useAppliedLook`** gives the look of this screen, the name, the letter and the logo, and **`ClinicLookRoot`** is the UiRoot that has them. `answers` are the session's context and `/me`'s: the one that changed last is right. The hook is mounted anew for each clinic (`RequireAuth`), so name, logo and colours change in one drawing.
- **A look that comes while someone works** changes nothing on the open screen. It applies with the next address (a redirect is the same screen), its logo with it.
- **The sentence** `clinicLook.changed` (`LookChanged`) then lies over the page once, is read out politely, takes no press and no focus, and goes after 10 seconds or with the next screen. It is for whoever saw another theme or colour of this clinic on this device; a new logo alone says nothing. Where the browser keeps nothing it is never shown.
- **The first paint** (`firstPaint.entry.ts`): a script that `tools/firstPaint.ts` puts into `index.html`. It draws the frame's bars and ground behind the page before the application is loaded:

  | The device | It draws |
  |---|---|
  | Was last in a trial clinic whose look it kept | That look |
  | Was last in a trial clinic, and what it kept can't be read; or the address is one that only a trial clinic has (`/setup`) | Greys, and ours when the clinic isn't known after 2 seconds |
  | Anything else, and always at sign-in, the choice of a clinic and the platform | Nothing |

  It stays until the clinic's frame is drawn. `main.tsx` takes it away when the session turns out to be anywhere else, can't be read, or a part of the application can't be loaded. What it drew in colour stays on the first screen, also when the answer brings another look: that one is for the next screen.
- **The logo** is read with the person's token and shown from an object URL (`useClinicLogo`), as the paper image is. How it is drawn: [ui-parts](../../design/ui-parts.md#the-clinics-mark).
- **The letter** (`letter.ts`): the first letter after «عيادة», «مركز», «مجمع», «د.», «ال» and "Clinic", "Center", "Complex", "Dr.", "The", "Al", "El"; nothing left: the first letter of the name. A digit or an emoji stands for itself.
- **`LookPreview`**: a look from outside on a day list of invented people, with the sentence about the colour. It turns between day and night, computer and phone, and the two languages; the page round it doesn't change, and nothing in it can be pressed.
- What the browser keeps: [browser storage](../../tech/overview.md#browser-storage).

## Data model
Migration `AddCoreFoundation`: adds only, existing rows keep their data.

| Table | Columns |
|---|---|
| `FoundationEntries` (a clinic's) | `Kind` (`change`, `access`, `waiting`, `settled`, `approval`, `draft`, `version`), `StaffId` (null = the system or the platform team), `At`, `Subject`, `Number` (versions only), `Data` jsonb. One draft per clinic and subject, one version per clinic, subject and number: unique indexes, so two people at once can't get the same. `Subject` of a versioned thing is `<kind>:<id>` |
| `ClinicLooks` (one per clinic at most) | `Theme`, `Color` (`#RRGGBB` or null), `LogoId` (an attachment of the module `clinicLogo`): the choice, never worked-out shades. No row = ours. No screen writes it yet |

## Errors
`FoundationErrors`: `notReleased` (403), `changedByOther` (409). `AccessErrors`: `featureClosed` (403).

## Testing notes
Areas `act`, `place`, `ans` of the [test catalog](../../testing/catalog/README.md), with their first tests. The example module and the example screen exist only
in the tests and the harness.
