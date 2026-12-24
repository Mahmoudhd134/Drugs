# Foundation: technical

> This file is the contract both the code and its tests follow. Four of the shared mechanisms are real: [the clinic's day](#the-clinics-day), [its details](#the-clinics-details), [saving in pieces](#saving-in-pieces) and the places. The others have temporary answers for now ([below](#mechanisms-and-their-temporary-answers)).

## Summary
What every module stands on: which features and permissions exist, how a command says who may run it, the fixed pieces of the clinic's screens,
the places where a module adds to a screen it doesn't own, and one interface for each shared mechanism, real or with a temporary answer.

**Nothing changes in an ordinary clinic**, whenever it was created: same permissions, roles, role screen, menu and answers. All of this
works in **trial clinics** (`Clinics.IsTrial`). An ordinary clinic, the template clinic and the platform get `notReleased` and nothing is saved.

## Features, permissions, words
- `Feature` (`Common/Access`): `Base` belongs to every clinic; the 13 others are sold (`IsSold()`).
- `Permissions.<Module>.cs` (`Common/Access`): 46 keys, each with its feature (`[PartOf]`, on the class or the key). The first 11 are the
  older ones, unchanged. **Registering a key gives it to nobody**: `ClinicPermissions` names the 11 of an ordinary clinic
  ([access](../access/tech.md)).
- `PermissionWords` (`Features/Access/Roles`): the 38 permissions as a clinic reads them, the 35 of the base in six groups and then a group for each sold feature that has permissions, each with its keys and the ready roles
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
| `Who` | `Holds(key)`, `HoldsAny(keys)`, `EveryStaffMember`, `OwnerAsOwner`, `LinkHolder`, `PlatformTeam(from level)`, `TheSystem` |
| `SystemToo` | The application's own work may do it as well (The system, below) |
| `PlatformToo` | The platform team may do it as well, in the clinic it has entered (The platform team, below). Not said: it may not |
| `Feature`, `Part` | The feature it belongs to, and the piece of the screens that is released to a clinic |
| `WhenClosed` | `New` stops with a closed feature; `ReadOld` and `FinishBegun` go on. Needed when the feature is sold |
| `Own` | `OwnOnly(liftedBy)`: without that key, only the person's own |
| `OpensPatientData` | Leaves an access line, or fails. Never with `LinkHolder` |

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
- **What the handler must do** (`IRunningAct`, scoped). A handler of an act with `Own` asks `LimitedTo()`: the staff member whose own things it is limited to, or null = no limit, and filters by it. A handler of
  an act with `OpensPatientData` writes its line with `IAccessLog`, before it opens the data. `RunningActBehavior`, the closest to the handler, checks both when the handler ended well: limited and never asked, or no line saved, throws
  `InvalidOperationException` **inside the command's transaction**, so nothing is saved, it is logged and the answer is a 500 without a detail. A failed `Result` isn't checked.
  - **What opens patient data:** an answer that holds anything of a patient: a name or a phone, in a list or a search too, or anything written about them. A number of patients or a sum that names nobody doesn't. In doubt it does.
  - **One line for each act that ended well,** whatever it found. One patient's data: with that patient. A list or a search: one line without a patient (`PatientId` null), written before it reads, so also when it finds nobody. There is no way to say "nobody was opened": forgetting the line and finding nobody would look the same.
  - A query writes its line too, the one thing a query writes (`IQuery`).
  - A command may send another: each has its own entry, the innermost on top, and must ask for its own limit. A line saved by an inner one that ended well counts for the outer one too; that of one that failed is rolled back and doesn't.
  - `LimitedTo()` throws where no act runs, also in a command without one. For an act without `Own` it is null.
  - **Not covered:** an endpoint or a job that asks `IActCheck` itself. It reads `YesOwnOnly` and writes the access line itself, and nothing notices when it forgets. Whoever implements `IAccessLog` calls `AccessLineSaved()` after each line. A line that is rolled back, with a savepoint too, doesn't count (`IRolledBack`).
- **The system** is the application's timed and background work, with nobody signed in. Its unit of trust is one rule, written at `ISystemCaller` (`Common/Abstractions`): `Enter()` is called only by whoever starts such work, in the scope made for it (`BackgroundWorkService`,
  `TimedWorkRound`), never by what serves a request, and it reads nothing a client sends. It throws when someone is signed in. In a clinic the system is asked the clinic, the release and the feature like anyone; then the act's word counts: `SystemToo` or
  `TheSystem`, else `forbidden`. It holds no permission and is never limited to "its own". What it writes has no staff member.
- **The platform team in a clinic's act** (`PlatformToo`): the check says yes before it asks anything of the clinic, so not whether it is a trial one. **The handler does**: through a mechanism that answers `notReleased` before anything is
  written (`ISavedChanges`), or by asking `ICurrentClinic` itself. What the team writes has no staff member (`StaffId` null). No route lets a platform token into these acts yet: those of a clinic need a clinic's token.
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
| `app/partPages.tsx` | `PART_PAGES`, the modules' pages: `{part, path, element, needs?}`. `needs`: the permission without which the setup page shows the line as a name alone. For now the clinic's details at `/clinic-profile`. A module adds its line here; the route (`path` and below it), the menu item or the setup line follow |
| `app/SetupRoute.tsx` | The setup page with `PART_PAGES`, what the server says at the lines that have a page ([the route](#places)), and today's pages (`NAV_ITEMS`) the person's permissions open |
| `features/foundation/frame/ClinicFrame.tsx` | The Frame with the five menu items. An item without a page is plain text. A page on a setup line marks "Clinic setup" as the open one |
| `features/foundation/setup/SetupPage.tsx` | `/setup`: seven lines, "More options" (a button with `aria-expanded`) with eight, then "Current pages" |

- **Names and order only.** A line or an item without a page is plain text: not pressable, no stop for Tab, read as text. `readLines` lets the modules' sentences stand on their lines;
  the app passes those of the lines that have a page: a sentence with nowhere to go isn't shown. A line that fails says so at its own place. When the place can't be read at all, the names stay and "We couldn't show this part" with "Try again" stands once above them, which asks for all of it.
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
the 38 by group and counts them ("Selected: 23 of 38"), and the role's line in the list names the groups. An ordinary clinic's editor is as it was.

- `features/access/contract/permissionWords.ts` is a written copy of `PermissionWords` and of `[Requires]`. Texts: `permissions.<key>`, `permissionWords.<name>` for the three older words, `permissionGroups.<group>`.
- The rules are in `features/roles/wordChoice.ts`. **How a word looks comes from the keys the role holds, and from nothing else**, so the same role looks the same just opened or after a word was unticked:

  | The word | When | Under it | A press |
  |---|---|---|---|
  | Ticked | Every key of it is held | | Takes it away |
  | Ticked and locked | The same, and other words need all of it | "Needed by: …" | Nothing: it could take nothing away. `aria-disabled` |
  | Half ticked | Some keys are held, at least one of them needed by no other word | "The role has a part of this…" | Gives all of it |
  | Empty | The only keys held are those other words need (`drugs.list` for writing prescriptions) | "A part of this is needed by: …" | Gives all of it |
  | Empty | No key is held | | Gives all of it |

- **What goes with a word** comes from what was chosen. The editor keeps the chosen keys; the role holds these and all they need. A press adds the word's keys to the chosen ones or takes them out, so what a word brought only because it needs it goes again with it, unless another chosen
  key is it or needs it. Unticking a word others need a part of leaves that part. Ticking and unticking "Write and print prescriptions" leaves the role as it was.
- **When a role is opened,** the chosen keys are those of each word held whole, and each held key that no other held key needs (`chosenOfRole`). So a whole word stays when the one that needs it is unticked.
- Saving without a press leaves the role as it was, a half-ticked word too. The sentence under a word is its box's description (`aria-describedby`).
- The list counts like the editor: only a word held whole. A role that holds keys and no whole word says "Only part of a permission: …" (`roles.onlyParts`) with the groups of its half-ticked words.
- A key without a word is shown last, under "Other permissions".

## Places
A place is an interface of the foundation that other modules implement (`Features/Foundation/Contract/Places.cs`). At `ISetupLine` and `ISetupLeft` a module announces at its line of the setup page
(`IAtSetupLine`); at `IDownloadPart`, `IOpenWork`, `IPaperFields`, `IWorthALook`, `ICopiedSetup` and `IUsedIn` by its own name (`IByModule`), so a module without a line there announces too. The screen that gathers names no module. `IClinicSessions` is a place by name too: [the clinic's day](#the-clinics-day) asks it.

**Registering** (`AnnouncerSetup`, `Features/Foundation/Places`), in `AddApplication`: `services.AddAnnouncer<ISetupLine, ServicesLine>(Part.Services)`, or with the module's name: `services.AddAnnouncer<IUsedIn, BookingUses>("booking")`. The line or the name is said there, not by the class.
**Who sees it** is said there too, as an `Act`, at a place that isn't for everyone (`ISeenBySome`, so `ISetupLine`): `services.AddAnnouncer<ISetupLine, ClinicProfileLine>(Part.ClinicProfile, SaveClinicProfileCommand.Act)`. Whoever may not do that act gets
nothing of the entry, not that it failed either: it is asked before the announcer is built. At the other places the act may be left out: everyone who reads the place sees it.
These throw when the application starts: a name where a line belongs or a line where a name does, two announcers at one place with the same line or name, a line that isn't one of the setup page, an empty name, an entry of `ISeenBySome` without who sees it, a "who sees it" that nobody could ever be (no feature or no part, one of no permissions, a permission nobody registered: `ActFaults`), and an announcer registered as any other service. One of the last kind that is
added past that check is logged when its place is read, and the others are shown.

`IPlaceReader.ReadAsync` (`PlaceReader`):
- builds and asks each on its own, one after another (they share a `DbContext`), in the order of `Part`, whatever the order of registration;
- an announcer that throws, in its constructor too, or answers null gives `Failed` at its own line and the others stay. The log names the announcer; the answer never carries the exception's text;
- each is asked through `ITransactionRunner.ReadAsync`: inside a transaction, behind a savepoint, so a failed query doesn't take the transaction down, and what a failed one had added to the context or changed in it is forgotten, so the caller's next save doesn't write it;
- a cancelled request goes up, never becomes `Failed`;
- nobody announces: an empty list. `only` asks one line again;
- there is no time limit: a slow announcer holds the page.

`ReadByModuleAsync` is the same for the places read by name, in the order of the modules' names.

**The setup lines' route:** `GET /api/v1/clinic-setup/lines` (`GetSetupLines`, `Features/Foundation/Setup`), for every staff member: `[{ line, answers: [{ state, missing }], failed }]`, the lines the caller may see alone, in their order, by the names of `parts.ts`. `?only=clinicProfile` asks one
again; a name that is no line gives an empty list.

## The clinic's day
`IClinicDay` (`ClinicDay`, `Features/Foundation/Days`): no module works a day out itself.

- **One rule for all its questions:** a day begins at its midnight in Cairo, or when the last session of the day before ends if that is later, and at the next midnight at the latest. So `DayOfAsync`, `StartOfAsync` and `BoundsOfAsync` agree at every moment, also in the nights the clock
  changes: the day summer time begins has 23 hours and starts at 1:00, the day it ends has 25.
- **What follows a session** has the day the session began: the module asks `DayOfAsync` with the session's start. Anything else asks with its own moment.
- **Sessions** are announced at `IClinicSessions`, by the module's name, asked with the day they began: `SessionSpan(Start, End)`, `End` null = it still runs. For now no module announces: every day is the date in Cairo. An announcer never asks `IClinicDay` itself.
  - Only sessions that began **the day before** hold a day back; a span of another day is left out, also when a module sends it. So one that nobody closed holds back one day and never the next.
  - A question about a past moment asks for the sessions of the day before **that moment**, with their real start and end.
- **While such a session runs** the day hasn't begun: `StartOfAsync` is null. Only until the next midnight: a day whose latest moment has come has begun, though nobody ever closes that session, and then it is that midnight. `BoundsOfAsync` can't know the end yet and gives the latest it can be, the next midnight: the running day holds everything up to now, and the one that waits is empty (`Start == End`).
- **An announcer that fails**, can't be built or answers null: the question fails with `unexpected` (500), whatever the others said, and the log names the announcer. Never a guessed day: `Data` of a failed `Result` throws.
- `GET /api/v1/clinic-day` (`GetClinicDay`), for every staff member: `{ today, now }`, both of one moment of the server.

## Saving in pieces
`ISavedChanges` (`Features/Foundation/Saving`, table `SavedChanges`): the one rule for two people on one thing, and for a press that arrives twice. **Every module whose commands change a record that two people may have open uses it.**

- **A thing** is a `Subject`, saved in pieces with names of the module's own (`phone`). Each saved change of a piece takes its next number: 1, 2, 3.
- **Reading:** the page gets the last number of each piece with the values (`LastAsync`; one that isn't there is 0). **Read the numbers before the values:** a change saved in between is then refused later, instead of being written over in silence.
- **Saving:** the command carries `operation`, a uuid the browser makes for each press, and for each changed piece its value and the number that was seen. The handler calls `SaveAsync` **before it changes anything**, in its transaction:

  | Answer | When | The handler |
  |---|---|---|
  | `Saved` | Every piece was at the number seen. All got their next one | Writes the values |
  | `AlreadySaved` | This operation was saved for this thing before, also a moment ago by the same press | Changes nothing and answers with what is there |
  | `changedByOther` (409) | A piece is at another number than the one seen | Returns the error |
  | `notReleased` | Not a trial clinic, whoever asks | Returns the error |

- **All pieces or none:** they are taken behind a savepoint of their own, so a refused one leaves nothing of the others, whatever the command does next. The failed `Result` then rolls back the command's transaction (`TransactionBehavior`).
- **At the same moment:** each number is one `INSERT ... ON CONFLICT DO NOTHING` (`ISavedChangeRows`) against the two unique indexes, so the second waits for the end of the first and is then told. The pieces are taken in the order of their names, so two people never wait for each other.
  The number guards the piece only: rows that two pieces share, such as a record's first row, are the module's to guard.
- **Throws** (a mistake of the code): no pieces, a piece twice, a name that is empty or over 50 characters, an empty operation. So the command's validator refuses an empty operation with `invalidRequest`. A number comes from the browser: a wrong one, a negative one too, is `changedByOther`.
- `GET /api/v1/saved-changes/{operation}` (`GetSavedChange`), for every staff member: `{ saved }`, for a page that got no answer. An operation of another clinic: false. False also while the save still runs: pressing again with the **same** operation is always safe.

## The clinic's details
Short name, phone and address (`Features/Foundation/Profiles`). A module asks `IClinicProfile` each time and keeps no copy, but in what was printed or sent. What is missing is null, never empty text; whoever shows it leaves its whole line out.

- **The place:** every clinic, ordinary ones and the template too, has one `ClinicPlaces` row from the moment it is made (`IFirstPlace`, in the transaction that makes the clinic); the migration gave one to those of before. It holds the address, and what belongs to a place later carries its id.
  No answer of the API tells of it.
- `GET /api/v1/clinic-profile`, for every staff member: `{ name, shortName, phone, address, numbers: { shortName, phone, address } }`. `name` is the clinic's full name: only the platform changes it.
- `PUT /api/v1/clinic-profile` `{ operation, shortName?, phone?, address? }`, each `{ value, seen }`, only what changed → the same answer as the GET. For whoever holds `clinic.details`, or the platform team (`PlatformToo`).

  | Value | Rule | Error |
  |---|---|---|
  | All | Trimmed; empty or only spaces clears it. The spaces around it don't count to its limit | |
  | Short name | At most 30 characters | `shortNameTooLong` |
  | Phone | 5 to 15 digits, Arabic ones too; spaces, dashes and a + at its start are allowed. Kept as 0 to 9, with the + | `clinicPhoneInvalid` |
  | Address | At most 120 characters | `addressTooLong` |
  | Short name, address | No line breaks, control characters or marks that turn the text round | `invalidText` |
  | `operation` missing or empty, or nothing to save | | `invalidRequest` |

  All that is wrong is answered together, in the order of the page.
- **The history:** what is saved together is one line of `IChangeLog`, each changed value from and to, in the same transaction. A value that was sent and is the same as before is saved and stays out of it; nothing changed at all: no line.
- **What it announces:** its setup line (`clinicProfile.line.*`: what it holds, and the short name, the phone or both missing), seen by whoever may save; one entry of `ISetupLeft` for each of the two that is missing, opening `/clinic-profile`, which never blocks the handover; and `clinic.csv`
  of the data download. A missing address is said nowhere.
- The print template of a clinic doesn't read these values.

**The page** (`features/foundation/profile`, `/clinic-profile`): the full name to read, the three fields, and one "Save".
- The limits are checked when a field is left and before the window opens; the server's refusals show at the same fields, `invalidText` too: it is mostly an unseen mark in a pasted text. The phone keeps a text with letters, so the page can say that it is no number.
- "Save" is the MainButton, so on a phone it stays in reach; after a press with errors it says how many fields need fixing. It opens `ConfirmChange` with the changed values alone, a phone number in groups, and sends only those, each with the number it was read with. With nothing changed the button says so and no window opens.
- **One press, one operation id** (`useSaveOnce`, [ui-parts](../../design/ui-parts.md#a-save-that-may-get-no-answer)). After "We don't know if it was saved" the button "Check now" asks `GET /saved-changes/{operation}`. "Save" asks the same first, before its window opens; the same values go under the same id, others under a new one. Someone else's change, a lost permission and an unknown answer close the window and stand in the page's result; what was typed stays.
- **Leaving with unsaved text asks:** another page, the browser's back, switching clinic, closing the tab, and a logout, which asks through `utils/leaveCheck.ts`. A session that ends by itself asks nothing. After a logout that failed the next way out asks again.
- Whoever may not save (`clinic.details`) and opens the address reads the values as text, «—» for a missing one, with no "Save". One who loses the permission while the form is open keeps it and what they typed; the server refuses the save.

## Amounts and digits
`Money.Split(amount, parts)` (`Common/Amounts`): the parts always add up to the amount, the larger ones first (100 over 3 = 33.34, 33.33, 33.33). A negative amount is split like the positive one, with the sign on each part. Less than one part, or less than a piastre in the amount, throws.
`Digits.Latin(text)` (`Common/Text`): Arabic and Persian digits as 0 to 9.

## Mechanisms and their temporary answers
Each is an interface in `Features/Foundation/Contract` with a `Temporary…` class (`Features/Foundation/Temporary`). Replacing one is its line in `AddApplication`. In a clinic that isn't a
trial one (`ICurrentClinic`), each `Result` is `notReleased` and nothing is saved; so it is for the real ones above.

| Interface | Temporary answer in a trial clinic |
|---|---|
| `IReleases` | Yes; everywhere else no (an answer, not an error) |
| `ITestMode` | Ordinary patients; nobody is the test patient. The same everywhere |
| `ISeesPatients` | Every active staff member (`IActiveStaff`); on request with those who were stopped, marked |
| `IWaysOfWorking` | The key of the point's suggested way; each way has a name and a sentence for what it brings. A point nobody declared (`IWorkingPoint`) throws and names it |
| `IStopping` | Asks `IUsedIn`: may stop, unless a use blocks it or a module couldn't say; may not delete; the uses, by module |
| `IChangeLog`, `IWaitingForYou`, `IApprovals`, `IAccessLog` | Saved in the caller's transaction and shown nowhere; an approval waits until it is withdrawn. When an access line can't be saved, the data isn't opened |
| `IVersions` | One draft per thing; publishing gives numbers from 1 up; an earlier number still reads the same; a draft is never given as published. What someone else changed or published since it was read: `changedByOther` |

What is saved is a row of `FoundationEntries`, written by `IFoundationEntryWriter` (the drafts and versions by `TemporaryVersions` itself), saved at once in the
caller's transaction when one is open. A row that can't be saved throws, so whoever writes an access line before opening the data never opens it.

- **What a row is about** is a `Subject(Module, Id)`, kept as `module:id`: the history of changes, waiting items, approvals, drafts and versions, and the question of `IStopping`. Two modules never meet on one. A blank or too long part, or a colon in the module, throws.
- **Waiting:** one open row per subject (a unique index). Adding it again gives that row the new content, person and time, in one statement, also when two add at once. Settling keeps the row, turns its `Kind` from `waiting` to `settled` and writes
  who and when; when nothing waits about the subject, nothing happens and it is a success. `IsForInformation`: nothing to do about it, only to know it.
- **Approvals:** one waiting request per subject (a unique index).
  - `AskAsync` gives the whole request with its id. Exactly the same asked again is the one that waits. Anything different withdraws that one and makes a new one, in one transaction, also when several ask at once.
  - `GetAsync(id)` and `GetLastAsync(subject)` read it whole: state, from, to, reason, what holds until the answer and after a refusal, who may approve (a permission or people), who asked, who ended it and when. Null, a success, when there is none. A module keeps the id and checks the values, not only the state:
    what was approved may not be what it says now.
  - `WithdrawAsync(id)` withdraws it only while it waits, and gives it as it stands: an answer that came first stays.
  - `ApprovalEnded(Id, Subject)`, a MediatR notification, is published once a request doesn't wait any more. Nobody answers in the temporary answer, so only a withdrawal raises it, its own or that of a changed request. It is published after the commit (`IAfterCommit`), so never for what was rolled back, in the scope and with the caller of whoever ended it.
    The module looks at the subject's module and **reads the approval again**. It isn't kept: when the application stops between the commit and the publishing, or a handler before it throws, a module hears nothing, so it also reads the approval before it acts on it.
- **An access line** names what was opened with a `PatientPart`, made only from a value of the module's own enum (`PatientPart.Of(VisitPart.Notes)`, kept as `VisitPart.Notes`), so no text about a patient can get into it.
- **Mistakes of the code throw** where they are written, before anything else: a permission nobody registered, an item or a request for nobody.
- **`Sentence.Values`** never hold a patient's name, phone or anything written about them: a sentence stays in rows and is shown to people who may not open the patient.
- **Drafts:** `SaveDraftAsync` takes what the person had open (`SeenVersion`): the draft's `ChangedAt`, or with no draft the newest published number (null = nothing published). Anything else than what is there now is `changedByOther`: also a
  draft that was started or published in the meantime, and a first save made on an older number. Each save's `ChangedAt` is later than the one before, to the microsecond.
- **Publishing** takes what the person had open too, so nobody publishes a text they never saw: a draft changed since is `changedByOther`. It turns the draft's own row into the version, so no draft is left, and the next one starts from its number. Without a draft it is `changedByOther`:
  someone published it first. Of two people at once one gets the next number and the other `changedByOther`: one draft never becomes two versions.
- **Two people at once:** the change and the publishing are single updates that expect the draft as it was read, and the unique indexes stop two first drafts. The second
  person gets `changedByOther`, and a transaction they had open goes on.
- **The content** is kept as text inside `Data`, so it reads back letter for letter (`jsonb` would reorder it). It isn't checked.

In the SPA (`features/foundation/contract`):

What they do is a `Press` of the parts: it answers nothing, `"notDone"` or `"unknown"` ([ui-parts](../../design/ui-parts.md#for-all-parts)). What saves is marked `records`.

| Name | Temporary answer |
|---|---|
| `useClinicLook()` | No temporary answer: the look on the screen, as the letter, the logo, and the colours of the main button and of danger by day and at night ([the look](#the-look)). Only inside a trial clinic's frame |
| `formatAmount(300)` | «300 ج», "EGP 300"; piastres only when there are any: "EGP 1,250.50". `"paper"`, also for a message: «1,250 ج.م» in both languages |
| `<Amount>{300}</Amount>` | The same on a screen; a screen reader hears «300 جنيه» |
| `useClinicDay()` | `{today, now}` from `GET /clinic-day`, never the device's; `undefined` until it is here. Asked again every 5 minutes and when the tab comes back |
| `formatDay(day, today)`, `formatTime(moment)`, `formatMoment(moment, day)` | «السبت 2 يناير», "Saturday 2 January": with the year only for another year than today's when the day has passed or is more than 60 days away. «12:40 ص». «يوم السبت، 12:40 ص» with the clinic's day, given by the server. In Cairo, whatever the device's zone |
| `<ConfirmChange open onClose title changes act problem?>` | `changes: {name?, from, to}[]`, those that change alone. A window with each value now and after, starting now; giving up changes nothing. It closes when `act` answers that it is done. On `"notDone"` it stays with `problem`, or "Not saved. Try again."; on `"unknown"` it says that we don't know |
| `useSaveItself(save)` | `{state, change, tryAgain}`: saves 800 ms after typing stops, and at once when the screen or the tab is left. One save at a time, the newest text last. `save` answers like every act: `saved` only after it was done; `failed` and `unknown` keep the text for `tryAgain`. While the Frame is offline nothing is tried: `offline`, and the text is saved when the internet is back, if the screen is still there; left before that, it is lost. `<SavedMark>` says it |
| `<LeftOpen items>` | The return strip, on the screens the module puts it on and no other; "the others" opens the whole list in the page |
| `<StartFrom onStartEmpty records?>` | "Start empty" only |
| `<ReadyMessage text>` | The text and "Copy the text", letter for letter |
| `<AnnouncedLines read show>`, `useAnnounced(read)` | A place on a screen: its lines in the fixed order. One that failed has "We couldn't show this part" and "Try again", which asks that line only; the button's accessible name ends with the line's. Nobody announces: nothing, heading included. [The focus](#the-focus-after-try-again) |
| `useBackToSetup()` | The back button of a page on a setup line |

#### The focus after "Try again"
On the setup page and in `<AnnouncedLines>` (`foundation/components/NotShown.tsx`):
- The part came back: the focus goes from the button to its line. When there is no line that can hold it (the line is gone, or the whole place was asked), to the heading above: that of the place, else the page's. Never to nothing.
- It fails again: the focus stays on the button.
- Whoever moved the focus elsewhere meanwhile keeps it there.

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
Migrations `AddCoreFoundation` and `AddClinicDetails` (the last three tables): they add only, existing rows keep their data. `AddClinicDetails` makes one place for every clinic there is.

| Table | Columns |
|---|---|
| `FoundationEntries` (a clinic's) | `Kind` (`change`, `access`, `waiting`, `settled`, `approval`, `draft`, `version`), `StaffId` (null = the system or the platform team), `At`, `Subject` (`module:id`; free text for a `change`), `Number` (versions only), `State` (approvals only), `EndedBy` and `EndedAt` (settled items and ended approvals), `Data` jsonb. Per clinic and subject one draft, one `waiting` item and one approval in state `waiting`, and one version per number: unique indexes, so two people at once can't make a second. `IFoundationRows` (Infrastructure) holds the writes that lean on them |
| `ClinicLooks` (one per clinic at most) | `Theme`, `Color` (`#RRGGBB` or null), `LogoId` (an attachment of the module `clinicLogo`): the choice, never worked-out shades. No row = ours. No screen writes it yet |
| `ClinicPlaces` (a clinic's) | `Address` (≤120, null = missing), `IsFirst`. One first place per clinic: a partial unique index. Alternate key `(Id, ClinicId)`, for the foreign keys of what belongs to a place |
| `ClinicProfiles` (one per clinic at most) | `ShortName` (≤30), `Phone` (≤20); null = missing. No row = nothing written |
| `SavedChanges` (a clinic's, only added to) | `Subject` (`module:id`), `Piece`, `Number` (from 1), `Operation` uuid, `StaffId` (null = the system or the platform team), `At`. Unique `(ClinicId, Subject, Piece, Number)` and `(ClinicId, Operation, Subject, Piece)`. Written by `ISavedChanges` alone; the set is `SavedChangeRows` |

## Errors
`FoundationErrors`: `notReleased` (403), `changedByOther` (409), `shortNameTooLong`, `clinicPhoneInvalid`, `addressTooLong` (400). `AccessErrors`: `featureClosed` (403).

## Testing notes
Areas `act`, `place`, `ans`, `day`, `clin` of the [test catalog](../../testing/catalog/README.md), with their first tests. The example module and the example screen exist only
in the tests and the harness.
