# Operations: technical

> **Being built.** The declarations, tables and texts below are in the code. Everything marked *stub* compiles and throws until it is written. This
> file is the contract both the code and its tests follow.

## Summary
What a module asks of the machine it runs on (six requests, each with a temporary answer), work with nobody pressing, what runs after a commit, the self-check, and the strip of a trial copy.

## Settings
`Deployment` (`DeploymentSettings`):

| Key | Default | |
|---|---|---|
| `IsTrialCopy` | false | This running copy is for trying things, with invented data only. On in Development. It has nothing to do with a trial **clinic** |
| `RunsBackgroundWork` | true | Off in Testing: the tests call the work itself |

## The six requests
`Features/Operations/Contract`. The rule in a real copy (`IsTrialCopy` off): what isn't built says "not delivered" or "failed" (`FailureKind.NotAvailable`), never that it was done.

| Interface | In a trial copy | In a real copy |
|---|---|---|
| `ISending` | No `ICarrier`: `Sent`, and a code comes back in `CodeForScreen` | No carrier: `NotDelivered`; no code in the answer |
| `IAttempts` | Today's login limits for the number (`ILoginLimits`, Identity): yes, or no with the time. Asking uses nothing up | The same |
| `IErasing` | The test patient's files of the named records are hidden as a delete hides them; the bytes stay: `Erased`. Another patient, or nobody is the test patient (the answer for now): `Refused`, nothing changes | `Failed`, nothing changes |
| `IOutcomes` | One row, nobody is alerted | The same |
| `IBackups` | Null: none yet | The same |
| `ITimedRequests` | Done once at its time by its `ITimedWork`, no second try | `Failed`, never runs |

- **One key, one request.** `RequestKey(Module, Key)` counts per clinic and module, also with no clinic and also at the same moment: a unique index and "on conflict do
  nothing", never a check before the insert. The second one gets the first one's state; what it asked differently is ignored. If the first rolls back, the second is made.
- **Sending.** The row holds the state only, never the number, the text or the code. The code is handed on in memory. Neither goes into a log line. At `UsefulUntil` or later: `TooLate`,
  not sent. A carrier that never tells of an arrival leaves it `Sent`. **Today's login doesn't use this** and shows its code as before in every copy.
- **Timed work.** At `DueAt` it runs once, also when two rounds overlap (the row is claimed in one statement), inside the clinic. At `UsefulUntil` or later: `Missed`. `NoLongerNeeded`: the work says so,
  its `ITimedWork` is gone, or the clinic is suspended or deleted. It throws: `Failed`/`Fault`; the others still run. Found `Working` when the application starts: `Failed`/`Interrupted`, not run again.
- **Failures** are a kind (`FailureKind`), what failed (a fixed name of the code), the clinic and the time. No place for a patient, a number, a text or a code. The log gets the exception's type, not its message.
- States in the tables are the enum's names in camel case; their texts are `sendStates.*` and `timedStates.*`.
- `IErasing` hides through `IAttachmentService`; only the module that owns the files names the records.
- Reading and claiming rows of every clinic at once is the only bypass of the clinic filter here; the work itself runs under `IClinicScope.Use`.

## After a commit
`IAfterCommit` (`TransactionRunner`, *stub*), beside `IPostCommitActions`, which stays as it is and also runs after a rollback. It runs once, after the **outermost** transaction
really committed, and already sees the saved data. Forgotten on a rollback, at every retry, and when the inner command that queued it goes back to its savepoint. No transaction: at once. A transaction the runner
didn't open: throws and runs nothing. One that throws is logged; the others run and the caller keeps its success.

## Work with nobody pressing
`IBackgroundWork` (`Every`, `RunAsync`), registered as such; one hosted service per work (*to write*, Infrastructure), only when `RunsBackgroundWork`. A new DI scope each round, no caller, no clinic until the work
enters one. A round that throws is logged by type and the next still runs. First users, every minute: the self-check and the timed work.

## Self-check
`ISelfCheck` (*stub* `LastSelfCheck`, a singleton), parts `ICheckedPart`:
- `Data`: writes the one row of `SelfCheck` with a new value and reads it back. `Files`: the same with one file of its own under the attachments' root, always the same name.
- 30 seconds each at most, then "no" for that part; an attempt still hanging doesn't stop the next minute's.
- `Last`: "no" without a part before the first check ended and when the result is older than 3 minutes (at exactly 3 it still counts). It never touches the database and never starts a check.

## The strip
In a trial copy, on every page of both frames, sign-in, clinic choice, the platform, "no permission" and "page not found" (`trialCopy` in the texts; *to write*). Nothing closes it. Never on paper. Covers no button or field from
320 px, scrolled or not, also with a window, a menu or the phone's bottom bar open. A part of the page of its own for a screen reader, read once. It follows the deployment, not the clinic. Until the answer comes, or when it fails: no strip, and sign-in works.

## API

| Method | Route | Response | |
|---|---|---|---|
| GET | `/deployment` | `{ isTrialCopy }` | No login. Nothing else in it |
| GET | `/self-check` | `{ works, stopped: ["data", "files"], version, checkedAt }` | No login. 200, or 503 when `works` is false. `no-store`. `version` is the build's, with its commit |

## Data model
Migration `AddCoreFoundation`. `SendRequests` and `OutcomeReports` are `IClinicOrNone`: a row of one clinic, or of none, seen only from there.

| Table | Columns |
|---|---|
| `SendRequests` | `ClinicId?`, `Module`, `Key`, `IsCode`, `State`, `Failure`, `UsefulUntil`. Unique `(ClinicId, Module, Key)`, nulls equal |
| `TimedTasks` | `ClinicId`, `Module`, `Key`, `Work`, `Subject`, `DueAt`, `UsefulUntil`, `State`, `Failure`. Unique `(ClinicId, Module, Key)`; index `(State, DueAt)` |
| `OutcomeReports` | `ClinicId?`, `What`, `At`, `Level` (null = it succeeded), `Failure` |
| `SelfCheck` | One row, `Id` 1 (a check constraint): `Value`, `At` |

## Testing notes
Areas `req` and `run` of the [test catalog](../../testing/catalog/README.md), with their first tests.
