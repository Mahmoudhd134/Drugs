# REQ — Requests to the infrastructure, after a commit, timed work

Source: [operations tech](../../features/operations/tech.md). "Trial copy" is a running copy with `Deployment:IsTrialCopy` on, "real copy" one with it off; neither is a trial clinic.
The examples (a module, a carrier, timed work, a test patient) exist in the tests only. The hosted services are off there: the tests call the work itself.

## Sending and the login

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| REQ-001 | Given a trial copy and no carrier, when a module asks to send a code to 01000000001, then `Sent`, and the answer carries the code for the screen; a message is `Sent` too, with no code | P0 | api | [operations tech § The six requests](../../features/operations/tech.md#the-six-requests) |
| REQ-002 | Given a real copy and no carrier, then the same request answers `NotDelivered` with the reason `NotAvailable`, and the code is in no answer; with a carrier the code reaches the phone and still no answer | P0 | api | [operations tech § The six requests](../../features/operations/tech.md#the-six-requests) |
| REQ-003 | Given a code and a message were sent, in either copy, then the code, the text and the number are in no table and no log line, at the lowest level either | P0 | api | [operations tech § The six requests](../../features/operations/tech.md#the-six-requests) |
| REQ-004 | Given the setting isn't written at all, then it is a real copy; the development settings make it a trial copy | P0 | unit | [operations tech § Settings](../../features/operations/tech.md#settings) |
| REQ-005 | Given either copy, then today's login gives, shows, counts and accepts its code exactly as before, and asks nothing of the new sending | P0 | api | [operations tech § The six requests](../../features/operations/tech.md#the-six-requests) |
| REQ-006 | Given the same key twice in a clinic at the same moment, then there is one request, the phone gets one message, and both calls get its state: sent, or waiting while it is on its way | P0 | api | [operations tech § The six requests](../../features/operations/tech.md#the-six-requests) |
| REQ-007 | Given the same key twice without a clinic at the same moment, then the same | P0 | api | [operations tech § The six requests](../../features/operations/tech.md#the-six-requests) |
| REQ-008 | Given the same key from another clinic, without a clinic, or from another module, then each is a request of its own, and nothing tells of the other | P0 | api | [operations tech § The six requests](../../features/operations/tech.md#the-six-requests) |
| REQ-009 | Given the same key again with another text, number or time, then the first stays as it was and its state comes back | P1 | api | [operations tech § The six requests](../../features/operations/tech.md#the-six-requests) |
| REQ-010 | Given the first of two equal requests at the same moment is rolled back, then the second is made, not lost | P0 | api | [operations tech § The six requests](../../features/operations/tech.md#the-six-requests) |
| REQ-011 | Given a code or a message whose time to be useful has come or passed, then `TooLate` and it isn't sent; one second before, it is | P1 | api | [operations tech § The six requests](../../features/operations/tech.md#the-six-requests) |
| REQ-012 | Given a message taken by a carrier that never tells of an arrival, when a day passes, then it is still `Sent`, never `Delivered` | P0 | api | [operations tech § The six requests](../../features/operations/tech.md#the-six-requests) |
| REQ-013 | Given the states, then a message has its six and a task its six, by these names, each with a text of its own in Arabic and English | P1 | unit | [operations tech § The six requests](../../features/operations/tech.md#the-six-requests) |
| REQ-014 | Given a code asked for again with the same key, then the state comes back and no code for the screen: that one was never sent | P0 | api | [operations tech § The six requests](../../features/operations/tech.md#the-six-requests) |
| REQ-015 | Given a carrier that throws, then `NotDelivered` with the reason `Fault`, kept for the same key, and what the exception says is in no table and no log line | P0 | api | [operations tech § The six requests](../../features/operations/tech.md#the-six-requests) |
| REQ-016 | Given a blank module or key, a module over 50 or a key over 200, then the request throws and nothing is saved; at 50 and 200 it is taken | P1 | api | [operations tech § The six requests](../../features/operations/tech.md#the-six-requests) |

## What a request must have, and failures

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| REQ-020 | Given a message without the time it is useful until, a task without its times, or a request without a key, then it can't be written: the constructor asks for it, and a check over the types refuses one that doesn't, naming the module and what is missing | P0 | unit | [operations tech § The six requests](../../features/operations/tech.md#the-six-requests) |
| REQ-021 | Given a failure type with a place for a patient, a number, a message's text or a code, then a check over the types refuses it and names it | P0 | unit | [operations tech § The six requests](../../features/operations/tech.md#the-six-requests) |
| REQ-022 | Given an urgent failure, one for the morning message and a success are reported, in a clinic or in none, then each is saved with what, clinic, time and level, and nobody is alerted | P1 | api | [operations tech § The six requests](../../features/operations/tech.md#the-six-requests) |
| REQ-023 | Given a failure caused by an exception whose text holds a phone number, then neither the saved failure nor a log line has it; the log has the exception's type | P0 | api | [operations tech § The six requests](../../features/operations/tech.md#the-six-requests) |
| REQ-024 | Given a failure told in a transaction that rolls back, then it is kept | P0 | api | [operations tech § The six requests](../../features/operations/tech.md#the-six-requests) |

## Timed work

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| REQ-030 | Given a task due at 6:00 PM, when the work runs at that time, then it is done once and is `Done`; at 5:59 it hasn't run. The work runs every minute | P0 | api | [operations tech § The six requests](../../features/operations/tech.md#the-six-requests) |
| REQ-031 | Given two rounds at the same moment, or a second one while the task is being done, then the task still runs once | P0 | api | [operations tech § The six requests](../../features/operations/tech.md#the-six-requests) |
| REQ-032 | Given a task that says it isn't needed any more when its time comes, then `NoLongerNeeded`, not run | P0 | api | [operations tech § The six requests](../../features/operations/tech.md#the-six-requests) |
| REQ-033 | Given a task of a module that was taken out, then `NoLongerNeeded`, once, and never a failure | P0 | api | [operations tech § The six requests](../../features/operations/tech.md#the-six-requests) |
| REQ-034 | Given a task that throws, then `Failed` with the reason `Fault`, not run again, and the other due tasks still run | P0 | api | [operations tech § The six requests](../../features/operations/tech.md#the-six-requests) |
| REQ-035 | Given the application was stopped at a task's time, when it starts again while the task is still useful, then it runs once; from the moment its time to be useful has passed, `Missed`, not run | P1 | api | [operations tech § The six requests](../../features/operations/tech.md#the-six-requests) |
| REQ-036 | Given a real copy, then a timed request answers `Failed` (`NotAvailable`), stays so and never runs | P0 | api | [operations tech § The six requests](../../features/operations/tech.md#the-six-requests) |
| REQ-037 | Given a task of clinic A, then it sees A's data only, what it saves is A's and another clinic doesn't find it by its key; given a suspended or deleted clinic, then `NoLongerNeeded`, not run | P0 | api | [operations tech § The six requests](../../features/operations/tech.md#the-six-requests) |
| REQ-038 | Given two tasks of two clinics one after the other, then the second sees nothing of the first's clinic, and nothing the first left unsaved reaches it | P0 | api | [operations tech § Work with nobody pressing](../../features/operations/tech.md#work-with-nobody-pressing) |
| REQ-039 | Given the application stopped in the middle of a task, when it starts again after the time of a lost task, then the task is `Failed` (`Interrupted`) and isn't run again | P1 | api | [operations tech § The six requests](../../features/operations/tech.md#the-six-requests) |
| REQ-045 | Given a task still waiting when a trial copy becomes a real one, then at its time it is `Failed` (`NotAvailable`) and never runs; before its time it still waits | P0 | api | [operations tech § The six requests](../../features/operations/tech.md#the-six-requests) |

## Erasing, backups, attempts

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| REQ-040 | Given the test patient's files are to be erased in a real copy, then `Failed`, and the files are as they were | P0 | api | [operations tech § The six requests](../../features/operations/tech.md#the-six-requests) |
| REQ-041 | Given a trial copy and an example answer that names the test patient, then the files of the named records are hidden as a delete hides them and the bytes stay; other records keep theirs | P1 | api | [operations tech § The six requests](../../features/operations/tech.md#the-six-requests) |
| REQ-042 | Given nobody is the test patient (the answer for now), or another patient is named, then `Refused` and nothing is hidden; given a record of another clinic, then that clinic's files stay | P0 | api | [operations tech § The six requests](../../features/operations/tech.md#the-six-requests) |
| REQ-046 | Given several records and one whose files can't be hidden, then none are and the answer isn't `Erased` | P1 | api | [operations tech § The six requests](../../features/operations/tech.md#the-six-requests) |
| REQ-043 | Given the last backup is asked for, then there is none yet, in either copy | P1 | unit | [operations tech § The six requests](../../features/operations/tech.md#the-six-requests) |
| REQ-044 | Given whether an attempt is allowed, then the answer is today's login's for that number at that moment: yes up to its limits, then no with the time to try again; after the wrong tries of a code, the time when a new one may be asked for; asking uses nothing up; the same in either copy | P0 | api | [operations tech § The six requests](../../features/operations/tech.md#the-six-requests) |
| REQ-047 | Given a number without a code, or whose code has expired, then another try is allowed: only used-up tries block | P1 | api | [operations tech § The six requests](../../features/operations/tech.md#the-six-requests) |
| REQ-048 | Given a task whose work gives back a refusal, then `Failed` with the reason `Refused`, not run again | P0 | api | [operations tech § The six requests](../../features/operations/tech.md#the-six-requests) |
| REQ-049 | Given a waiting task, when it is replaced, then it runs once at its new time and not at the old one; replacing what nobody asked for asks for it | P0 | api | [operations tech § The six requests](../../features/operations/tech.md#the-six-requests) |
| REQ-067 | Given a waiting task, when it is cancelled, then `NoLongerNeeded` and never run; asked for again it stays so, replaced it waits again; a key nobody used answers none | P0 | api | [operations tech § The six requests](../../features/operations/tech.md#the-six-requests) |
| REQ-068 | Given a task that is done, missed or failed, when it is replaced, then it waits again for its new time and runs once then, but a done one replaced with the time it had stays done; cancelled, it stays as it was; one that is being done stays so either way | P1 | api | [operations tech § The six requests](../../features/operations/tech.md#the-six-requests) |
| REQ-069 | Given a task is replaced at the moment a round finds it due, then it runs once, never at both times | P0 | api | [operations tech § The six requests](../../features/operations/tech.md#the-six-requests) |
| REQ-075 | Given a task asked twice with one key, then the first stays as it was, its time and what it is about; asked again after it was done, it isn't done again | P0 | api | [operations tech § The six requests](../../features/operations/tech.md#the-six-requests) |
| REQ-076 | Given several tasks are due, then the oldest is done first | P2 | api | [operations tech § The six requests](../../features/operations/tech.md#the-six-requests) |
| REQ-077 | Given a task that throws when it is asked whether it is still needed, then `Failed` (`Fault`), not run, and the others run | P1 | api | [operations tech § The six requests](../../features/operations/tech.md#the-six-requests) |
| REQ-070 | Given a command in which a query failed and its handler went on, when it answers success, then the caller gets no success, nothing is saved and nothing that waited for the commit runs; the same for a command that commits also when it fails | P0 | api | [operations tech § After a commit](../../features/operations/tech.md#after-a-commit) |
| REQ-071 | Given a timed request that can't be written, when the handler goes on, then the rest of its command is saved | P1 | api | [operations tech § The six requests](../../features/operations/tech.md#the-six-requests) |
| REQ-072 | Given something queued for after the commit inside a clinic's block, or outside any, then it runs in that clinic, or in none, also when the block is over; the caller's own clinic is as before | P0 | api | [operations tech § After a commit](../../features/operations/tech.md#after-a-commit) |
| REQ-073 | Given a trial copy said "sent" with no carrier, when the copy is a real one and the same key is asked, then `NotDelivered`, never sent, and no code; what a carrier really took stays `Sent` | P0 | api | [operations tech § The six requests](../../features/operations/tech.md#the-six-requests) |
| REQ-074 | Given a carrier took a message and the caller left, then its state is written and the same key doesn't send again; the request was saved before the carrier was called | P0 | api | [operations tech § The six requests](../../features/operations/tech.md#the-six-requests) |
| REQ-078 | Given a message left waiting by a process that stopped, then the next round after the carrier's 30 seconds, or after its time to be useful, makes it `Unknown`; it isn't sent again; not before | P0 | api | [operations tech § The six requests](../../features/operations/tech.md#the-six-requests) |
| REQ-079 | Given a carrier that never answers, then after 30 seconds it is told to stop and the answer is `Unknown`; until then the same request beside it answers at once | P0 | api | [operations tech § The six requests](../../features/operations/tech.md#the-six-requests) |
| REQ-080 | Given a task that runs, when a second process starts and has its round, then the task isn't touched, runs once and is `Done` | P0 | api | [operations tech § The six requests](../../features/operations/tech.md#the-six-requests) |
| REQ-081 | Given a task left by a process that stopped, then the first round that finds it so for more than 6 minutes makes it `Failed` (`Interrupted`), not before, also with no new start; it isn't run again | P1 | api | [operations tech § The six requests](../../features/operations/tech.md#the-six-requests) |
| REQ-082 | Given the application stops just as a task ends, then its end is written: `Done`, or `Failed` with its reason | P0 | api | [operations tech § The six requests](../../features/operations/tech.md#the-six-requests) |
| REQ-083 | Given a task that never ends, then after 5 minutes it is `Failed` (`TookTooLong`), it is told to stop, the next task runs, and what it saved isn't kept, also when it ends later | P0 | api | [operations tech § The six requests](../../features/operations/tech.md#the-six-requests) |
| REQ-084 | Given a module whose timed work can't be built, then its task is `Failed` (`Fault`) and the other modules' tasks run | P0 | api | [operations tech § The six requests](../../features/operations/tech.md#the-six-requests) |
| REQ-085 | Given a task asked for or replaced with a work nobody registered, or with a time to be useful at or before its own time, then it throws and nothing is written | P1 | api | [operations tech § The six requests](../../features/operations/tech.md#the-six-requests) |
| REQ-086 | Given two works with one name, then the application doesn't start | P1 | api | [operations tech § The six requests](../../features/operations/tech.md#the-six-requests) |
| REQ-087 | Given a background work that can't be built, then it is logged by the error's type, the application goes on and the other works have their rounds | P0 | unit | [operations tech § Work with nobody pressing](../../features/operations/tech.md#work-with-nobody-pressing) |
| REQ-088 | Given a task that saved something, then it stays when the task ended well, and is gone when it was refused or threw | P0 | api | [operations tech § The six requests](../../features/operations/tech.md#the-six-requests) |
| REQ-089 | Given the application stops in the middle of a task, then it is `Failed` (`Interrupted`) at once and what it saved is gone | P0 | api | [operations tech § The six requests](../../features/operations/tech.md#the-six-requests) |
| REQ-090 | Given a timed request's subject over 200 letters or an outcome's name over 50, then it throws and nothing is written; at 200 and 50 it is taken | P1 | api | [operations tech § The six requests](../../features/operations/tech.md#the-six-requests) |
| REQ-091 | Given a number written in another form, then the answer to an attempt is that number's; what is no number may never try, without a time | P1 | api | [operations tech § The six requests](../../features/operations/tech.md#the-six-requests) |
| REQ-092 | Given a background work registered twice, without its interval, or with none, then the application doesn't start | P1 | unit | [operations tech § Work with nobody pressing](../../features/operations/tech.md#work-with-nobody-pressing) |
| REQ-093 | Given a command that added a row and was refused, threw or could not save, when the next command of the same scope runs in another clinic, then it goes well, saves its own row in its own clinic, and the first one's row is nowhere | P0 | api | [architecture](../../design/architecture.md) |
| REQ-094 | Given two things queued for after a commit, when the first one's save fails, then the second one's is saved and nothing of the first | P0 | api | [operations tech § After a commit](../../features/operations/tech.md#after-a-commit) |
| REQ-095 | Given a command sent inside another that added or changed something and failed, when the outer one goes on and saves, then neither the row nor the change is saved | P0 | api | [architecture](../../design/architecture.md) |
| REQ-096 | Given an outer command with a row not saved yet, when an inner command or a read saves and then fails, then the outer one's row is saved with it | P0 | api | [architecture](../../design/architecture.md) |
| REQ-097 | Given a command that may write the shared catalog, then what it queued for after its commit may not, also while the block that allows it is still open | P0 | api | [operations tech § After a commit](../../features/operations/tech.md#after-a-commit) |
| REQ-098 | Given a round made a message `Unknown` while its carrier was still at it, when the carrier says it was sent, then `Sent`; no later round changes that | P1 | api | [operations tech § The six requests](../../features/operations/tech.md#the-six-requests) |
| REQ-099 | Given a task that was given up, replaced and is running again, when the first run ends late, then the second one goes on, ends `Done` with what it saved, and nothing of the first is kept | P0 | api | [operations tech § The six requests](../../features/operations/tech.md#the-six-requests) |
| REQ-100 | Given a message or a code asked for with a key, when the clinic asks later what became of it, then its state and failure, never the code, and nothing is sent; nobody asked, or another clinic asks: nothing; a trial copy's "sent" is `NotDelivered` in a real one | P0 | api | [operations tech § The six requests](../../features/operations/tech.md#the-six-requests) |
| REQ-101 | Given a drug with a default dosing or a protocol with lines, loaded by a command, when an inner command or a read changes its name and fails, saved or not, then the outer one's next save writes its own change only, and the dosing and the lines are still there | P0 | api | [architecture](../../design/architecture.md) |
| REQ-102 | Given a protocol or one of its lines that an inner command or a read deleted before it failed, saved or not, then it is there again for the outer one, the same object, with its lines and their dosing, and can be changed and saved | P0 | api | [architecture](../../design/architecture.md) |
| REQ-103 | Given a dosing that an inner command or a read changed, replaced or emptied before it failed, saved or not, then it has its values again, in the row and in the table | P0 | api | [architecture](../../design/architecture.md) |
| REQ-104 | Given a line that an inner command or a read pointed to another drug before it failed, by the drug or by its number, saved or not, then it points to its own drug again | P0 | api | [architecture](../../design/architecture.md) |
| REQ-105 | Given a list changed in place by a command and by one inside it, when both fail, then each has its own list again: the middle one's, then the outer one's | P1 | api | [architecture](../../design/architecture.md) |
| REQ-106 | Given one dosing object held by a drug and by a line, then an inner command or a read runs and may fail, and nothing of either is lost | P1 | api | [architecture](../../design/architecture.md) |
| REQ-107 | Given a row not saved yet, when the clinic changes and an inner command or a read begins, then it throws and the row is in neither clinic; saved before the change, it goes on | P0 | api | [architecture](../../design/architecture.md) |
| REQ-108 | Given two actions for after a command, when the first one adds a row and fails without saving, then the second one's save doesn't take it along | P0 | api | [operations tech § After a commit](../../features/operations/tech.md#after-a-commit) |
| REQ-109 | Given the requests left waiting, then their table has the index of the waiting ones only, also after down and up | P1 | api | [operations tech](../../features/operations/tech.md) |
| REQ-064 | Given the same key in another clinic or of another module, then replacing and cancelling leave that one alone | P0 | api | [operations tech § The six requests](../../features/operations/tech.md#the-six-requests) |
| REQ-065 | Given a message or a code sent inside a command, then the answer is `Waiting` and it goes out after the commit, never when it is rolled back; the code for the screen comes back in a trial copy alone | P0 | api | [operations tech § The six requests](../../features/operations/tech.md#the-six-requests) |
| REQ-066 | Given the same key twice in a command and once more after it, then one request and one message | P0 | api | [operations tech § The six requests](../../features/operations/tech.md#the-six-requests) |

## After a commit

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| REQ-050 | Given a command that queues something for after the commit, when it commits, then it runs once and already sees the saved data; also for a command that commits though it answers a failure | P0 | api | [operations tech § After a commit](../../features/operations/tech.md#after-a-commit) |
| REQ-051 | Given the command answers a failure, its save fails or its commit fails, then it never runs, not with the next command either | P0 | api | [operations tech § After a commit](../../features/operations/tech.md#after-a-commit) |
| REQ-052 | Given the transaction is retried after a passing database error, then what the lost tries queued doesn't run, and the last try's runs once | P0 | api | [operations tech § After a commit](../../features/operations/tech.md#after-a-commit) |
| REQ-053 | Given an inner command goes back to its savepoint and the outer one commits, then only the outer one's runs; what an inner command that ended well queued waits for the outer commit | P0 | api | [operations tech § After a commit](../../features/operations/tech.md#after-a-commit) |
| REQ-054 | Given one of the queued throws, then it is logged by its type, not its text, the saved data stays, the others run and the caller gets its success | P1 | api | [operations tech § After a commit](../../features/operations/tech.md#after-a-commit) |
| REQ-055 | Given the older actions for after a commit (`IPostCommitActions`), then they still run after a rollback, an exception and every lost try too | P0 | api | [operations tech § After a commit](../../features/operations/tech.md#after-a-commit) |
| REQ-056 | Given something queued with no transaction open, then it runs at once; inside a transaction the runner didn't open, then it throws and nothing runs | P1 | api | [operations tech § After a commit](../../features/operations/tech.md#after-a-commit) |
| REQ-057 | Given both kinds of action queued by one command, then the older ones (`IPostCommitActions`) run first | P1 | api | [operations tech § After a commit](../../features/operations/tech.md#after-a-commit) |

## Work with nobody pressing

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| REQ-060 | Given the application starts, then the first round of a work runs at once, then one every interval, each in a scope of its own | P0 | unit | [operations tech § Work with nobody pressing](../../features/operations/tech.md#work-with-nobody-pressing) |
| REQ-061 | Given a round that throws, then it is logged by its type, not its text, and the next still runs | P0 | unit | [operations tech § Work with nobody pressing](../../features/operations/tech.md#work-with-nobody-pressing) |
| REQ-062 | Given a round that takes longer than `Every`, then no second one runs beside it | P0 | unit | [operations tech § Work with nobody pressing](../../features/operations/tech.md#work-with-nobody-pressing) |
| REQ-063 | Given `RunsBackgroundWork` off, then nothing starts and nothing runs | P1 | unit | [operations tech § Work with nobody pressing](../../features/operations/tech.md#work-with-nobody-pressing) |
