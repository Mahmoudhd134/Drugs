# ACT — Features, permissions and acts

Sources: [foundation tech](../../features/foundation/tech.md), [access tech](../../features/access/tech.md).
"Ordinary" and "trial" clinics as in [TRIAL](trial.md). "The 11" are the older permission keys (ACC-001), "the newer ones" the 35 registered after them; the agreed keys, words and
suggestions stand in `tests/fixtures/permissions.json`. The modules and commands that declare acts here are examples, in the tests only.

## Features, permissions, words

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| ACT-001 | Given the registered features, then they are the base and the 13 sold ones, once each, and only the base is never sold | P0 | unit | [foundation tech § Features](../../features/foundation/tech.md#features-permissions-words) |
| ACT-002 | Given the base permissions in the clinic's words, then they are the 35 agreed ones, in six groups in order: patients 5, visit 8, files 2, prescription and printouts 5, booking and queue 8, clinic 7 | P0 | unit | [foundation tech § Features](../../features/foundation/tech.md#features-permissions-words) |
| ACT-073 | Given the web app's written copy of the words and of what a key needs, then both are the server's: names, groups, order, keys | P0 | unit | [foundation tech § Features](../../features/foundation/tech.md#features-permissions-words) |
| ACT-003 | Given the written map from words to keys, then "manages the clinic's drugs" stands for the 5 drug keys, "manages protocols" for the 5 protocol keys, "writes and prints prescriptions" for `prescriptions.create`, every other word for exactly one newer key; no key is under two words and no key of the base is left out | P0 | unit | [foundation tech § Features](../../features/foundation/tech.md#features-permissions-words) |
| ACT-004 | Given the 11, then their names, order, module, resource and requirements are unchanged, and the newer ones come after them | P0 | unit | [foundation tech § Features](../../features/foundation/tech.md#features-permissions-words) |
| ACT-005 | Given every permission word, group and feature, then it has its Arabic and its English text, and no two of these texts are equal in a language | P1 | unit | [foundation tech § Features](../../features/foundation/tech.md#features-permissions-words) |
| ACT-006 | Given the web app's copy of the keys, then it equals the backend's, order included | P1 | unit | [foundation tech § Features](../../features/foundation/tech.md#features-permissions-words) |
| ACT-007 | Given the five ready roles, then the suggested words are Owner 20, Manager 19, Doctor 23, Secretary 10, Assistant 5, each exactly the agreed ones (compared by word, not by count) | P0 | unit | [foundation tech § Features](../../features/foundation/tech.md#features-permissions-words) |

## An ordinary clinic: nothing changes

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| ACT-010 | Given a clinic with changed roles of its own, when the application starts, then no role, role permission or staff row is added, removed or altered | P0 | api | [foundation tech § Summary](../../features/foundation/tech.md#summary) |
| ACT-011 | Given an ordinary clinic, when its Owner, Doctor and Assistant read `/me`, then the permissions are the 11, the 11 and the 9 of before, byte for byte | P0 | api | [foundation tech § Summary](../../features/foundation/tech.md#summary) |
| ACT-012 | Given a new ordinary clinic, then it has three ready roles, Owner, Doctor (the 11) and Assistant (the 9), no Manager and no Secretary, and stores no newer key | P0 | api | [foundation tech § Summary](../../features/foundation/tech.md#summary) |
| ACT-013 | Given the super admin in the template clinic, then `/me` gives the 11 | P0 | api | [access tech § Backend](../../features/access/tech.md#backend) |
| ACT-014 | Given an ordinary clinic, when a role is created or changed with a newer key, alone or beside known ones, then 400 `unknownPermission` on `permissions` as for an invented key, and nothing is saved | P0 | api | [access tech § Backend](../../features/access/tech.md#backend), [platform-admin tech](../../features/platform-admin/tech.md#roles-and-staff-m153) |
| ACT-015 | Given a newer key written into a role's row of an ordinary clinic by SQL, then nobody gets it and the role doesn't show it | P1 | api | [access tech § Backend](../../features/access/tech.md#backend) |
| ACT-016 | Given an ordinary clinic, when a role is opened, then the editor has the 11 boxes under the two sections of before and counts out of 11, with none of the words of a trial clinic and no half-ticked box; in the list a role with the 11 reads "All permissions" | P0 | ui | [foundation tech § The role editor](../../features/foundation/tech.md#the-role-editor-of-a-trial-clinic) |
| ACT-017 | Given an assistant of an ordinary clinic, when they log in, then the first screen, the menu, the bar and the buttons of the three pages are those of before | P0 | e2e | [foundation tech § Summary](../../features/foundation/tech.md#summary), [access business](../../features/access/business.md) |
| ACT-055 | Given an ordinary clinic, when a role is created or changed with an empty name and a newer key, then 400 names both, `nameRequired` and `unknownPermission`, as with an invented key | P1 | api | [access tech § Backend](../../features/access/tech.md#backend), [platform-admin tech](../../features/platform-admin/tech.md#roles-and-staff-m153) |

## A trial clinic

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| ACT-020 | Given a new trial clinic, then it has the five ready roles, each but the Owner with the keys of its suggested words and nothing else; an ordinary clinic made at the same time has its three | P0 | api | [foundation tech § Features](../../features/foundation/tech.md#features-permissions-words) |
| ACT-021 | Given the owner of a trial clinic, then they hold every registered key, those outside the suggestion included, and none is stored for them (so a key registered later is theirs with no data changed) | P0 | api | [foundation tech § Features](../../features/foundation/tech.md#features-permissions-words) |
| ACT-022 | Given a trial clinic's ready Assistant, then `/me` has the 5 newer keys of the suggestion and none of the 11; `GET /drugs` → 403 `forbidden` | P0 | api | [foundation tech § Features](../../features/foundation/tech.md#features-permissions-words) |
| ACT-023 | Given a trial clinic, when a role is created with every registered key, then 201 and they are stored; with an invented key, then 400 `unknownPermission` | P0 | api | [foundation tech § Features](../../features/foundation/tech.md#features-permissions-words) |
| ACT-024 | Given a role of a trial clinic, then its editor shows the 35 words in their six groups, in order and in both languages, before those of the sold features (ACT-075), and counts the ticked ones; a press gives or takes every key of a word, a word another one needs is locked and says by whom, a word the role has a part of is half ticked with its sentence and is saved as it was unless it is pressed, a word that holds only keys another one needs stays empty (ACT-067), a key without a word comes last; the list names the groups; at 320 px every word is whole and can be pressed | P1 | ui+e2e | [foundation tech § The role editor](../../features/foundation/tech.md#the-role-editor-of-a-trial-clinic), [foundation business](../../features/foundation/business.md) |
| ACT-072 | Given the list of a trial clinic's roles, then a role that holds only parts of words says «جزء من صلاحية فقط: …» / "Only part of a permission: …" with the groups of those words, each once; one with whole words and parts of others counts and names the whole ones only, and a key held only because another word needs it isn't counted; at 320 px the line is whole | P1 | ui+e2e | [foundation tech § The role editor](../../features/foundation/tech.md#the-role-editor-of-a-trial-clinic), [foundation business](../../features/foundation/business.md) |
| ACT-025 | Given one person who is staff of a trial and of an ordinary clinic, when they switch there and back, then each clinic gives its own set and nothing of the other | P0 | api | [foundation tech § Features](../../features/foundation/tech.md#features-permissions-words) |
| ACT-026 | Given a trial clinic whose role changes, when its holder's next request runs, then it uses the role's new keys | P0 | api | [access tech § Cache](../../features/access/tech.md#cache-accesscache) |
| ACT-027 | Given `GET /permissions` on the platform, in a trial or in an ordinary clinic, then the 11 as before; given the roles answer of a clinic, then its Owner's role carries that clinic's own list: the 11 in an ordinary one, every registered key in a trial one | P0 | api | [foundation tech § Features](../../features/foundation/tech.md#features-permissions-words) |

## Declarations

"Refused" = the check of `tests/ClinicHub.UnitTests/Architecture` fails and its message names the act or the key and what is missing. Each fault is proven on a small example that has that fault only.

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| ACT-030 | Given a key registered twice, then it is refused, naming the key | P0 | unit | [foundation tech § Acts](../../features/foundation/tech.md#acts) |
| ACT-031 | Given a permission without a feature, then it is refused, naming it | P0 | unit | [foundation tech § Acts](../../features/foundation/tech.md#acts) |
| ACT-032 | Given an act of a sold feature that does not say what it is when the feature is closed, then it is refused, naming the act; the same act in the base needs none | P0 | unit | [foundation tech § Acts](../../features/foundation/tech.md#acts) |
| ACT-033 | Given an act without who, without a feature or without its part of the screens, or that is limited to one's own without saying what lifts it, then each is refused | P0 | unit | [foundation tech § Acts](../../features/foundation/tech.md#acts) |
| ACT-034 | Given an act that names a key or a feature nobody registered, then it is refused | P0 | unit | [foundation tech § Acts](../../features/foundation/tech.md#acts) |
| ACT-035 | Given an act for the holder of a link that opens patient data, then it is refused | P0 | unit | [foundation tech § Acts](../../features/foundation/tech.md#acts) |
| ACT-036 | Given a new command or query without an act, then it is refused, naming it; the older ones are a written list | P0 | unit | [foundation tech § Acts](../../features/foundation/tech.md#acts) |
| ACT-037 | Given that list, when an entry stays for a request that was declared or removed, or is repeated, then it is refused; an entry added to it is refused against the base branch (`tests/tools/crossings`) | P0 | unit | [foundation tech § Acts](../../features/foundation/tech.md#acts) |
| ACT-038 | Given the real assemblies, then nothing is refused | P0 | unit | [foundation tech § Acts](../../features/foundation/tech.md#acts) |
| ACT-056 | Given an act that lacks nothing and contradicts itself (limited to one's own until the very key it asks for, a command that says it only reads, one of the base that asks for a sold feature's key alone), then each is refused | P1 | unit | [foundation tech § Acts](../../features/foundation/tech.md#acts) |
| ACT-057 | Given something that can be sent and is neither a command nor a query (no answer, an answer of its own, a stream), then it is refused, with an act or in the list too: the check never sees it | P1 | unit | [foundation tech § Acts](../../features/foundation/tech.md#acts) |
| ACT-058 | Given an act limited to one's own, when its command or query asks, then it is told the staff member's id, and no limit for whoever holds the lifting key or is the owner | P0 | api | [foundation tech § Acts](../../features/foundation/tech.md#acts) |
| ACT-059 | Given such a command or query that ends well and never asked for its limit, then it fails (500 `unexpected`), nothing is saved and the log names it; whoever has no limit isn't stopped, and a refusal stays a refusal | P0 | api | [foundation tech § Acts](../../features/foundation/tech.md#acts) |
| ACT-060 | Given an act that opens patient data and ends well without an access line, then it fails and nothing is saved; a line it saved, or a command it sent that ended well, is enough | P0 | api | [foundation tech § Acts](../../features/foundation/tech.md#acts) |
| ACT-061 | Given a command sent inside another, then each asks for its own limit: the inner one's asking doesn't count for the outer one; where no act runs, asking throws | P0 | api | [foundation tech § Acts](../../features/foundation/tech.md#acts) |
| ACT-062 | Given the application's own timed work in a clinic, then it may send the commands whose act says so, saved in that clinic with nobody's name; any other is `forbidden` | P0 | api | [foundation tech § Acts](../../features/foundation/tech.md#acts) |
| ACT-063 | Given a request, signed in or not, or a missing login, then nobody is the system; a scope with someone signed in can't become it | P0 | api | [foundation tech § Acts](../../features/foundation/tech.md#acts) |
| ACT-064 | Given the system, then the clinic, the release and the feature are asked as for anyone; an act of a permission, of every staff member, of the owner or of the platform team is not its own | P0 | unit | [foundation tech § Acts](../../features/foundation/tech.md#acts) |
| ACT-065 | Given timed work has ended, then nothing after it is the system | P0 | api | [foundation tech § Acts](../../features/foundation/tech.md#acts) |
| ACT-066 | Given a word that brought another one, or a key of it, only because it needs it, when it is unticked, then that goes again, unless another ticked word has or needs it or it was ticked by hand; nothing stays half ticked that nobody touched | P1 | ui | [foundation tech § The role editor of a trial clinic](../../features/foundation/tech.md) |
| ACT-067 | Given a word that holds only keys another ticked word needs, just unticked or in a role saved earlier, then it stands empty and names that word, and a press gives it whole; it is half ticked only for a key nobody else needs; a word held whole is locked when all it has is needed, and in a role saved earlier it stays when the other one goes | P1 | ui | [foundation tech § The role editor of a trial clinic](../../features/foundation/tech.md) |
| ACT-068 | Given the application's own code, then only its background rounds and its timed work become the system | P0 | unit | [foundation tech § Acts](../../features/foundation/tech.md#acts) |
| ACT-069 | Given an act that opens patient data, when its access line went back with a part of the transaction, then it doesn't count: the act fails and nothing is saved; a line beside that part does | P0 | api | [foundation tech § Acts](../../features/foundation/tech.md#acts) |
| ACT-070 | Given a passing database error, when the command is tried again, then an access line saved or a limit asked for in the earlier try doesn't count | P0 | api | [foundation tech § Acts](../../features/foundation/tech.md#acts) |
| ACT-071 | Given an act that opens patient data and found nobody, then it is well with an access line without a patient, and fails without any | P0 | api | [foundation tech § Acts](../../features/foundation/tech.md#acts) |
| ACT-074 | Given the feature of staff and permissions, then it has three keys, "adds a staff member", "changes a staff member's job", "makes a job and edits its permissions", each with its text in both languages, of the kind that stops when closed, suggested for the Owner and the Manager alone | P0 | unit | [foundation tech](../../features/foundation/tech.md) |
| ACT-075 | Given a trial clinic's role editor, then the words of sold features stand after the six groups, under their feature's name, and count; an ordinary clinic's editor doesn't have them | P0 | ui | [foundation tech](../../features/foundation/tech.md) |
| ACT-076 | Given a permission that needs one nobody registered ("flies"), then it is refused, naming the module and what is missing | P0 | unit | [foundation tech](../../features/foundation/tech.md) |
| ACT-077 | Given a permission that doesn't say whether it reads medical content, then it is refused: there is no answer by default | P0 | unit | [foundation tech](../../features/foundation/tech.md) |
| ACT-078 | Given a sold feature without its sentence, its "without it", what stops, what stays, its closing sentence or its suggestion per job, or one that needs a feature nobody registered, then each is refused, naming the module and the gap | P0 | unit | [foundation tech](../../features/foundation/tech.md) |
| ACT-079 | Given every key of a sold feature that is registered, then nothing is refused; the three staff keys show staff, and none reads medical content | P0 | unit | [foundation tech](../../features/foundation/tech.md) |

## The check

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| ACT-040 | Given an act of one permission, asked by a person with it and by one without, then "yes" and "no, permission" | P0 | unit | [foundation tech § Acts](../../features/foundation/tech.md#acts) |
| ACT-041 | Given an act of one of several permissions, then any one of them gives "yes", none gives "no, permission" | P0 | unit | [foundation tech § Acts](../../features/foundation/tech.md#acts) |
| ACT-042 | Given an act of every staff member, then an active one without any role gets "yes" | P1 | unit | [foundation tech § Acts](../../features/foundation/tech.md#acts) |
| ACT-043 | Given an act of the owner as owner, then the Owner gets "yes"; someone who holds every permission without that role gets "no, permission" | P0 | unit | [foundation tech § Acts](../../features/foundation/tech.md#acts) |
| ACT-044 | Given an act of the platform team, then the super admin on the platform gets "yes" at both levels, with no question of release, and the owner of a trial clinic gets "no, permission" | P1 | unit | [foundation tech § Acts](../../features/foundation/tech.md#acts) |
| ACT-045 | Given "reads a visit", limited to one's own and lifted by "all doctors' visits", then: without the lifting key "yes, own only"; with it "yes"; with the lifting key alone "no, permission" | P0 | unit | [foundation tech § Acts](../../features/foundation/tech.md#acts) |
| ACT-046 | Given several reasons to refuse at once, then the answer names the first of clinic, account, release, feature, permission; tested for each neighbouring pair | P0 | unit | [foundation tech § Acts](../../features/foundation/tech.md#acts) |
| ACT-047 | Given an ordinary clinic, when its owner asks for an act, then "no, release", also for someone whose role got the key by SQL | P0 | api | [foundation tech § Acts](../../features/foundation/tech.md#acts) |
| ACT-048 | Given a trial clinic, then every feature counts as open and every part as released | P0 | unit | [foundation tech § Acts](../../features/foundation/tech.md#acts) |
| ACT-049 | Given the ready secretary of a trial clinic, then "books, moves and cancels" is "yes" and "writes the visit" is "no, permission"; when the first is taken from the role, then "no" to both on the next question | P0 | api | [foundation tech § Acts](../../features/foundation/tech.md#acts) |
| ACT-050 | Given a command with an act, sent by someone not allowed, over HTTP or from inside the application, then it isn't run, nothing is saved, and the answer is 403 with the code of the reason (`clinicSuspended`, `noAccess`, `notReleased`, `featureClosed`, `forbidden`); sent by someone allowed, it runs in each of these ways | P0 | api | [foundation tech § Acts](../../features/foundation/tech.md#acts) |
| ACT-051 | Given a command not allowed with an invalid body, then the refusal comes, not the validation errors | P1 | api | [foundation tech § Acts](../../features/foundation/tech.md#acts) |
| ACT-052 | Given the older endpoints, then each asks for the permission of before (what it answers with and without: the ACC and ISO cases) | P0 | api | [foundation tech § Acts](../../features/foundation/tech.md#acts), [access tech § API](../../features/access/tech.md#api) |
| ACT-053 | Given a closed sold feature, then an act that starts something new gets "no, feature"; one that reads the old or finishes what had begun, one of the owner as owner, and any of the base get "yes" | P0 | unit | [foundation tech § Acts](../../features/foundation/tech.md#acts) |
| ACT-054 | Given a caller in no clinic, or an act without its part of the screens, then "no, release" | P1 | unit | [foundation tech § Acts](../../features/foundation/tech.md#acts) |
| ACT-080 | Given an act that the platform team may do too, then the team gets "yes", as does whoever holds its key; the same act without that word stays closed to the team; the word gives nothing to a clinic's member without the key | P0 | unit | [foundation tech](../../features/foundation/tech.md) |
