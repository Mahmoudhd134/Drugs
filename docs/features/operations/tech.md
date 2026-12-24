# Operations: technical

## Summary
What a module asks of the machine it runs on (six requests, each with a temporary answer), work with nobody pressing, what runs after a commit, the self-check, and the strip of a trial copy.

## Settings
`Deployment` (`DeploymentSettings`):

| Key | Default | |
|---|---|---|
| `IsTrialCopy` | false | This running copy is for trying things, with invented data only. On in Development. It has nothing to do with a trial **clinic** |
| `RunsBackgroundWork` | true | Off in Testing: the tests call the work itself |

A copy without this section starts, and is a real copy. How to set up each: [DEPLOY.md](../../../DEPLOY.md).

## The six requests
`Features/Operations/Contract`. The rule in a real copy (`IsTrialCopy` off): what isn't built says "not delivered" or "failed" (`FailureKind.NotAvailable`), never that it was done.

| Interface | In a trial copy | In a real copy |
|---|---|---|
| `ISending` | No `ICarrier`: `Sent` (in a transaction `Waiting`), and a code comes back in `CodeForScreen` | No carrier: `NotDelivered` (in a transaction first `Waiting`); no code in the answer |
| `IAttempts` | Today's login limits for the number (`ILoginLimits`, Identity): yes, or no with the time. Asking uses nothing up | The same |
| `IErasing` | The test patient's files of the named records are hidden as a delete hides them; the bytes stay: `Erased`. Another patient, or nobody is the test patient (the answer for now): `Refused`, nothing changes | `Failed`, nothing changes |
| `IOutcomes` | One row, nobody is alerted | The same |
| `IBackups` | Null: none yet | The same |
| `ITimedRequests` | Done once at its time by its `ITimedWork`, no second try; at most 5 minutes | `Failed`, never runs |

- **One key, one request.** `RequestKey(Module, Key)` counts per clinic and module, also with no clinic and also at the same moment: a unique index and "on conflict do
  nothing", never a check before the insert. The second one gets the first one's state; what it asked differently is ignored. If the first rolls back, the second is made.
- A blank or too long module (over 50) or key (over 200), a timed request's subject over 200 and an outcome's name over 50 throw with a clear message: a programmer error. So do a work name nobody registered and a `UsefulUntil` that isn't after `DueAt`. That none of them holds a phone, a name or a text is the module's to keep to. The one-statement writes are `IRequestRows` (`RequestRows`, Infrastructure).
- **Sending.** The waiting row is committed first, then the carrier is called, with no transaction and no connection held, then its answer is written: so a key never sends twice, whatever stops in between. The answer is written also when the caller has gone. An equal request at the same moment gets the state there is, `Waiting` while the first one is
  being carried.
- **Inside a transaction**, so in every command, the row is saved with it, the answer is `Waiting`, and the carrier is called after the commit (`IAfterCommit`); rolled back, nothing is sent and no row is left. The number and the text wait in memory only. In a trial copy without a carrier the code comes back beside `Waiting`, since
  the screen hears no other answer: the caller hands it out only with its own success. With no transaction open the answer says how it went.
- **What became of it:** `ISending.GetAsync(key)`, in the clinic that asked: the state and the failure, never a number, a text or a code; null when nobody asked. It sends nothing.
- **`Unknown`:** a carrier has 30 seconds (`ICarrier.Longest`); one that takes longer, or gives up by itself for time, may still have delivered. When the application stops after the commit and before the answer is written, the row stays `Waiting` until the next round (`SendingRound`, every minute) finds it older than those 30 seconds or past
  `UsefulUntil`, and makes it `Unknown`. It isn't sent again by itself: a module that wants that asks with another key. A real answer that comes after the round takes the place of `Unknown`; the round never changes any other state.
- Only the request that made the row gets
  `CodeForScreen`: a repeated one's code was never sent. A carrier that throws: `NotDelivered`/`Fault`. The row holds the state only, never the number, the text or the code. The code is handed on in memory. Neither goes into a log line. "Sent" without a carrier is marked in the row (`IsTrialAnswer`): when the copy becomes a real one, the same key answers `NotDelivered`/`NotAvailable`, never `Sent`. At `UsefulUntil` or later: `TooLate`,
  not sent. A carrier that never tells of an arrival leaves it `Sent`. **Today's login doesn't use this** and shows its code as before in every copy.
- **Attempts.** `LoginLimits` and the login share one set of rules (`LoginRules`), and the number is first brought to its stored form, as the login does; one that is no phone number is "no" without a time. `WrongCode` is "no" when the phone's latest code took all its wrong tries; the time is then when a new code may be asked for.
- **Outcomes** are saved apart from the caller's transaction, so a failure told while it rolls back isn't lost. A success is told only after the commit (`IAfterCommit`): told inside, it stays also when the transaction rolls back.
- **Moving and cancelling.** The key names the thing, not the time. `AskAsync` with a key that exists changes nothing; a booking that moves calls `ReplaceAsync` with the same key, one that is cancelled `CancelAsync`. `ReplaceAsync` makes the request when there is none, and one that
  waits, is done, was cancelled, missed or failed waits for its new time: a booking that moves after its reminder went out gets a second one. A done one asked for the time it already had stays done, so saving a booking that didn't move sends nothing. One that is being done stays, and the answer is `Working`: the new time isn't kept, and the module asks again later. `CancelAsync` turns only a waiting one into `NoLongerNeeded`; null when nobody asked. Both are single updates with the
  state in the condition, so at the same moment as a round the task is either moved or done, never both.
- **Registering timed work:** `services.AddTimedWork<ReminderWork>("booking.remind")` in `AddApplication`. The name stays in the rows. Two works with one name throw when the application starts.
- **Timed work** (`TimedWorkRound`) asks for a clinic in context. At `DueAt` it runs once, also when two rounds overlap (the row is claimed in one statement), inside the clinic. At `UsefulUntil` or later: `Missed`. `NoLongerNeeded`: the work says so,
  its name isn't registered any more (one line in the log), or the clinic is suspended or deleted (`IOpenClinic`, Platform). Each task has a DI scope of its own, where the caller is the system (`ISystemCaller`), so it may send the commands whose act allows that ([foundation](../foundation/tech.md#acts)). Only the work it asks for is built, so one that can't
  be built fails its own tasks alone.
  - **One transaction** holds the whole run and its `Done`: what the work saved in its scope is committed with that, or not at all. `RunAsync` gives a `Result`: a failure is `Failed`/`Refused`, and the log gets its codes. An exception is `Failed`/`Fault`. The others still run.
  - **The limit** is 5 minutes (`ITimedWork.Longest`): then its token ends, the task is `Failed`/`TookTooLong` and the next one runs, also when the work never looks at the token. Such a one keeps its connection until it ends, but finds its row closed, so nothing it saved is committed. What isn't in that transaction can't be taken back: a connection of its own, a file, a call to
    another service. So the work passes the token on and stops when it ends; what must happen outside goes through `IAfterCommit`.
  - **A stop of the application** ends the token: `Failed`/`Interrupted`, written at once. A task that had just ended well is still committed. After a hard stop the row stays `Working`; the first round that finds it so for more than 6 minutes makes it `Failed`/`Interrupted`. So a second running copy never touches what the first one is doing. It isn't run again by itself.
  - What still waits when a trial copy becomes a real one: `Failed`/`NotAvailable` at its time.
- **Failures** are a kind (`FailureKind`), what failed (a fixed name of the code), the clinic and the time. No place for a patient, a number, a text or a code. The log gets the exception's type, not its message.
- States in the tables are the enum's names in camel case; their texts are `sendStates.*` and `timedStates.*`.
- `IErasing` hides through `IAttachmentService`, all the records or none, so it needs a signed-in user as every delete of a file does; only the module that owns the files names the records.
- Reading, claiming and giving up rows of every clinic at once is the only bypass of the clinic filter here; the work itself runs under `IClinicScope.Use`.

## After a commit
`IAfterCommit` (`TransactionRunner`), beside `IPostCommitActions`, which stays as it is and also runs after a rollback. It runs once, after the **outermost** transaction
really committed, and already sees the saved data. `IsInTransaction` tells whether an action would wait. An action runs in the clinic it was queued in, or in none, also when that block is over by then. Forgotten on a rollback, at every retry, and when the inner command that queued it goes back to its savepoint. No transaction: at once. A transaction the runner
didn't open: throws and runs nothing. One that throws is logged by type and what it left unsaved is forgotten, so the next one doesn't save it; the others run and the caller keeps its success. The caller waits for all of them, one after another. An action may never run, when the application stops after the commit: what must not be lost is saved in the transaction. The post-commit actions run first.

## Work with nobody pressing
`IBackgroundWork` (`RunAsync`), registered with its interval in `AddApplication`: `services.AddBackgroundWork<SendingRound>(every: TimeSpan.FromMinutes(1))`; one registered as any other service, or twice, throws when the application starts. One hosted service per work (`BackgroundWorkService`, `Api/Shared`: Infrastructure has no hosting
reference), which does nothing when `RunsBackgroundWork` is off. Each builds its own work only, for each round: one that can't be built costs one log line a round, and the application and the others go on. The first round runs when the application starts, then one every interval, never two of a work together. A new DI scope each round,
the system as its caller (`ISystemCaller`), no clinic until the work enters one. The rounds' SQL isn't logged at `Information`, whatever the settings file says (`BackgroundLogs`, a condition added to every filter rule); at `Debug` it still is, and so are warnings and errors. A round that throws is logged by type and the next still runs. Users, every minute: `SelfCheckRound`, `TimedWorkRound` and `SendingRound`. A test takes the registered `BackgroundWorkEntry`s, resolves each `Work` and calls it.

## Self-check
`ISelfCheck` (`LastSelfCheck`, a singleton), parts `ICheckedPart` (singletons, Infrastructure):
- `Data` (`CheckedData`): writes the one row of `SelfCheck` with a new value and reads it back. `Files` (`CheckedFiles`): the same with one file, `self-check.txt`, in the attachments' root, tried three times half a second apart, since a backup or a scanner may hold it for a moment.
- 30 seconds each at most, then "no" for that part; an attempt still hanging doesn't stop the next minute's.
- `Last`: "no" without a part before the first check ended and when the result is older than 3 minutes (at exactly 3 it still counts; `checkedAt` stays the old time). It never touches the database and never starts a check.

## The strip
In a trial copy, on every page of both frames, sign-in, clinic choice, the platform, "no permission" and "page not found" (`trialCopy` in the texts). Nothing closes it. Never on paper. Covers no button or field from
320 px, scrolled or not, also with a window, a menu or the phone's bottom bar open. A part of the page of its own for a screen reader, read once. It follows the deployment, not the clinic. Until the answer comes, or when it fails: no strip, and sign-in works.

`features/operations/components/TrialStrip.tsx`, mounted once in `App.tsx` above every route; it asks `/deployment` once. An `<aside>` in the page's flow, stuck to the top. While it shows, and only then, it sets `--trial-strip-height` on the page and
moves down by it what MUI fixes to the top of the screen: the app bar, the drawer, windows and menus. It also keeps what gets the focus on today's pages from stopping under it (`scroll-padding-top` of the page; the new frame does it for its own pages). Anything else fixed or stuck to the top, or as high as the screen, uses `var(--trial-strip-height, 0px)` itself (the two layouts, the protocol
editor's side panel). The variable doesn't exist on paper.

## API

| Method | Route | Response | |
|---|---|---|---|
| GET | `/deployment` | `{ isTrialCopy }` | No login. Nothing else in it |
| GET | `/self-check` | `{ works, stopped: ["data", "files"], version, checkedAt }` | No login. 200, or 503 when `works` is false. `no-store`. `version` is the build's, with its commit |

## Data model
Migration `AddCoreFoundation`. `SendRequests` and `OutcomeReports` are `IClinicOrNone`: a row of one clinic, or of none, seen only from there.

| Table | Columns |
|---|---|
| `SendRequests` | `ClinicId?`, `Module`, `Key`, `IsCode`, `State`, `Failure`, `IsTrialAnswer`, `UsefulUntil`. Unique `(ClinicId, Module, Key)`, nulls equal. `IX_SendRequests_Waiting`: `CreatedAt` of the waiting rows only, for the round |
| `TimedTasks` | `ClinicId`, `Module`, `Key`, `Work`, `Subject`, `DueAt`, `UsefulUntil`, `State`, `Failure`. Unique `(ClinicId, Module, Key)`; index `(State, DueAt)` |
| `OutcomeReports` | `ClinicId?`, `What`, `At`, `Level` (null = it succeeded), `Failure` |
| `SelfCheck` | One row, `Id` 1 (a check constraint): `Value`, `At` |

## Testing notes
Areas `req` and `run` of the [test catalog](../../testing/catalog/README.md), with their first tests.
