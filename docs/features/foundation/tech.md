# Foundation: technical

> **Being built.** The declarations, tables, errors, keys and texts below are in the code. The server side is built; what is marked *to write* is the
> SPA's. This file is the contract both the code and its tests follow.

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
| `Who` | `Holds(key)`, `HoldsAny(keys)`, `EveryStaffMember`, `OwnerAsOwner`, `LinkHolder`, `PlatformTeam(from level)`, `TheSystem` |
| `SystemToo` | The application's own work may do it as well (The system, below) |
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
  - A command may send another: each has its own entry, the innermost on top, and must ask for its own limit. A line saved by an inner one that ended well counts for the outer one too; that of one that failed is rolled back and doesn't.
  - `LimitedTo()` throws where no act runs, also in a command without one. For an act without `Own` it is null.
  - **Not covered:** an endpoint or a job that asks `IActCheck` itself. It reads `YesOwnOnly` and writes the access line itself, and nothing notices when it forgets. Whoever implements `IAccessLog` calls `AccessLineSaved()` after each line.
- **The system** is the application's timed and background work, with nobody signed in. Its unit of trust is one rule, written at `ISystemCaller` (`Common/Abstractions`): `Enter()` is called only by whoever starts such work, in the scope made for it (`BackgroundWorkService`,
  `TimedWorkRound`), never by what serves a request, and it reads nothing a client sends. It throws when someone is signed in. In a clinic the system is asked the clinic, the release and the feature like anyone; then the act's word counts: `SystemToo` or
  `TheSystem`, else `forbidden`. It holds no permission and is never limited to "its own". What it writes has no staff member.
- **Refused by a unit test over the assemblies**, naming the act or key and what is missing: a key registered twice or without a feature; an act
  without `Who`, `Feature` or `Part`; a sold feature's act without `WhenClosed`; `OwnOnly` without its lifting key; a key or feature nobody registered; a link holder's act that
  opens patient data; a new command or query without an act. Those of before are a written list next to the test that only shrinks. Today's endpoints keep
  `[HasPermission]`.

## The pieces of the screens
`Part` (`Common/Access`; SPA copy `features/foundation/contract/parts.ts`): five menu items, seven setup lines, eight more behind "More options", in
this order. A module never adds one: it hangs its screen on one.

SPA (*to write*, on the parts of `src/ui`):
- A trial clinic gets the clinic frame with the five menu items and the setup page: names and order only. A piece without a page is plain text. A module
  hangs a page with `{part, path, element}`; the list is put together in `src/app`.
- At the end of the setup page, "Current pages": links to prescription, protocols and drugs, those the person's permissions open; none: no block. The three keep their addresses.
- First screen: the prescription page for whoever may open it; everyone else the setup page.
- Every other clinic, the template and the platform: today's menu and look. There the setup page's address is "page not found".

## Places
A place is an interface of the foundation that other modules implement (`Features/Foundation/Contract/Places.cs`): `ISetupLine`, `ISetupLeft`, `IDownloadPart`,
`IOpenWork`, `IPaperFields`, `IWorthALook`, `ICopiedSetup`, `IUsedIn`. The screen that gathers names no module. The setup page asks for no announced lines: no module announces one, and there is no server route for them.

**Registering** (`AnnouncerSetup`, `Features/Foundation/Places`), in `AddApplication`: `services.AddAnnouncer<ISetupLine, ServicesLine>(Part.Services)`; at `IUsedIn` with the module's name: `services.AddAnnouncer<IUsedIn, BookingUses>("booking")`. The line is said there, not by the class.
These throw when the application starts: two announcers at one place and line, a line that isn't one of the setup page, and an announcer registered as any other service. The last one also throws when its place is read.

`IPlaceReader.ReadAsync` (`PlaceReader`):
- builds and asks each on its own, one after another (they share a `DbContext`), in the order of `Part`, whatever the order of registration;
- an announcer that throws, in its constructor too, or answers null gives `Failed` at its own line and the others stay. The log names the announcer; the answer never carries the exception's text;
- each is asked through `ITransactionRunner.ReadAsync`: inside a transaction, behind a savepoint, so a failed query doesn't take the transaction down, and what a failed one had added to the context is forgotten, so the caller's next save doesn't write it;
- a cancelled request goes up, never becomes `Failed`;
- nobody announces: an empty list. `only` asks one line again;
- there is no time limit: a slow announcer holds the page.

`ReadByModuleAsync` is the same for `IUsedIn`, in the order of the modules' names.

## Mechanisms and their temporary answers
Each is an interface in `Features/Foundation/Contract` with a `Temporary…` class (`Features/Foundation/Temporary`). Replacing one is its line in `AddApplication`. In a clinic that isn't a
trial one (`ICurrentClinic`), each `Result` is `notReleased` and nothing is saved.

| Interface | Temporary answer in a trial clinic |
|---|---|
| `IReleases` | Yes; everywhere else no (an answer, not an error) |
| `ITestMode` | Ordinary patients; nobody is the test patient. The same everywhere |
| `IClinicProfile` | No short name, phone or address; one place |
| `IClinicDay` | Days of `Africa/Cairo`: today (from `TimeProvider`), the day of a moment, and a day's first moment and the next day's, in UTC. The day summer time begins has 23 hours and starts at 1:00; the day it ends has 25 |
| `ISeesPatients` | Every active staff member (`IActiveStaff`) |
| `IWaysOfWorking` | The key of the point's suggested way; each way has a name and a sentence for what it brings. A point nobody declared (`IWorkingPoint`) throws and names it |
| `IStopping` | Asks `IUsedIn`: may stop, unless a use blocks it or a module couldn't say; may not delete; the uses, by module |
| `IChangeLog`, `IWaitingForYou`, `IApprovals`, `IAccessLog` | Saved in the caller's transaction and shown nowhere; an approval waits until it is withdrawn. When an access line can't be saved, the data isn't opened |
| `IVersions` | One draft per thing; publishing gives numbers from 1 up; an earlier number still reads the same; a draft is never given as published. What someone else changed or published since it was read: `changedByOther` |

What is saved is a row of `FoundationEntries`, written by `IFoundationEntryWriter` (the drafts and versions by `TemporaryVersions` itself), saved at once in the
caller's transaction when one is open. A row that can't be saved throws, so whoever writes an access line before opening the data never opens it.

- **What a row is about** is a `Subject(Module, Id)`, kept as `module:id`: waiting items, approvals, drafts and versions, and the question of `IStopping`. Two modules never meet on one. A blank or too long part, or a colon in the module, throws.
- **Waiting:** one open row per subject (a unique index). Adding it again gives that row the new content, person and time, in one statement, also when two add at once. Settling keeps the row, turns its `Kind` from `waiting` to `settled` and writes
  who and when; when nothing waits about the subject, nothing happens and it is a success. `IsForInformation`: nothing to do about it, only to know it.
- **Approvals:** one waiting request per subject (a unique index).
  - `AskAsync` gives the whole request with its id. Exactly the same asked again is the one that waits. Anything different withdraws that one and makes a new one, in one transaction, also when several ask at once.
  - `GetAsync(id)` and `GetLastAsync(subject)` read it whole: state, from, to, reason, what holds until the answer and after a refusal, who may approve (a permission or people), who asked, who ended it and when. Null, a success, when there is none. A module keeps the id and checks the values, not only the state:
    what was approved may not be what it says now.
  - `WithdrawAsync(id)` withdraws it only while it waits, and gives it as it stands: an answer that came first stays.
  - `ApprovalEnded(Id, Subject)`, a MediatR notification, is published once a request doesn't wait any more. Nobody answers in the temporary answer, so only a withdrawal raises it, its own or that of a changed request. It is published after the commit (`IAfterCommit`), so never for what was rolled back, in the scope and with the caller of whoever ended it.
    The module looks at the subject's module and **reads the approval again**. It isn't kept: when the application stops between the commit and the publishing, or a handler before it throws, a module hears nothing, so it also reads the approval before it acts on it.
- **Mistakes of the code throw** where they are written, before anything else: a permission nobody registered, an item or a request for nobody.
- **`Sentence.Values`** never hold a patient's name, phone or anything written about them: a sentence stays in rows and is shown to people who may not open the patient.
- **Drafts:** `SaveDraftAsync` takes what the person had open (`SeenVersion`): the draft's `ChangedAt`, or with no draft the newest published number (null = nothing published). Anything else than what is there now is `changedByOther`: also a
  draft that was started or published in the meantime, and a first save made on an older number. Each save's `ChangedAt` is later than the one before, to the microsecond.
- **Publishing** takes what the person had open too, so nobody publishes a text they never saw: a draft changed since is `changedByOther`. It turns the draft's own row into the version, so no draft is left, and the next one starts from its number. Without a draft it is `changedByOther`:
  someone published it first. Of two people at once one gets the next number and the other `changedByOther`: one draft never becomes two versions.
- **Two people at once:** the change and the publishing are single updates that expect the draft as it was read, and the unique indexes stop two first drafts. The second
  person gets `changedByOther`, and a transaction they had open goes on.
- **The content** is kept as text inside `Data`, so it reads back letter for letter (`jsonb` would reorder it). It isn't checked.

In the SPA (`features/foundation/contract`, *to write*):

| Name | Temporary answer |
|---|---|
| `useClinicLook()` | Nasim's colours and the first letter of the clinic's name |
| `formatAmount(300)` | «300 ج», "EGP 300" |
| `<ConfirmChange>` | A window with both values, starting now; giving up changes nothing |
| `useSaveItself(save)` | Saves when typing stops; says "saved" only after it was |
| `<LeftOpen>` | On the module's own screens only |
| `<StartFrom>` | "Start empty" only |
| `<ReadyMessage>` | "Copy the text" |

## Data model
Migration `AddCoreFoundation`: adds only, existing rows keep their data.

| Table | Columns |
|---|---|
| `FoundationEntries` (a clinic's) | `Kind` (`change`, `access`, `waiting`, `settled`, `approval`, `draft`, `version`), `StaffId` (null = the system or the platform team), `At`, `Subject` (`module:id`; free text for a `change`), `Number` (versions only), `State` (approvals only), `EndedBy` and `EndedAt` (settled items and ended approvals), `Data` jsonb. Per clinic and subject one draft, one `waiting` item and one approval in state `waiting`, and one version per number: unique indexes, so two people at once can't make a second. `IFoundationRows` (Infrastructure) holds the writes that lean on them |
| `ClinicLooks` (one per clinic at most) | `Theme`, `Color` (`#RRGGBB` or null), `LogoId` (an attachment of the module `clinicLogo`): the choice, never worked-out shades. No row = ours. No screen writes it yet |

## Errors
`FoundationErrors`: `notReleased` (403), `changedByOther` (409). `AccessErrors`: `featureClosed` (403).

## Testing notes
Areas `act`, `place`, `ans` of the [test catalog](../../testing/catalog/README.md), with their first tests. The example module and the example screen exist only
in the tests and the harness.
