---
name: clinic-ui
description: How every ClinicHub screen is laid out, worded, coloured and behaves, Arabic first. Use when building, changing or reviewing any page, panel, window or component of the clinic app or the platform side. Rules use names; exact values live in ClinicHub.Web/src/ui/theme/.
---

# Clinic UI

A clinic tool people live in for up to ten hours, with a phone ringing and a person standing in front of them. Three ideas decide everything:

1. **What is done often is in plain sight and takes one press.**
2. **What is dangerous or hard to undo takes longer, in proportion.**
3. **After eight hours it still feels calm:** nothing moves, glows or shouts unless a person must act.

## Order of authority

The feature's document, then these rules, then the values files, then your own judgement. If the document and a rule disagree, do what the document says and report it (see "When a rule is missing").

## The rules that catch most mistakes

1. Before drawing, list the page's actions by how often they happen. For each patient: one press, always visible, same place on every line. Rare: behind «خيارات أكثر». ([actions](reference/actions.md))
2. One filled button in the page: the next step. It names what it does and to whom: «أوقف دخول منى», never «موافق».
3. A step of today's work that one press takes back? Do it at once and offer the way back. Does it change how others work, end something, or can't it be taken back? One window that says what will happen. ([actions](reference/actions.md))
4. Nothing says "saved" or "done" before the server answers. If the answer never came, say that we don't know.
5. Nothing a person typed is ever lost, whatever fails.
6. What a person can't use is not there: no grey button, no lock, no "coming soon".
7. Every state is a word, with colour or an icon helping it. Meaning colours keep their one meaning. ([look](reference/look.md))
8. The answer to a press appears where the eye is: on the screen, at any scroll, over any panel, with its way back.
9. An important alert about a patient is always fully readable where a decision is made, and never replaced by silence while it loads or fails.
10. Every value comes from a [name](../../../ClinicHub.Web/src/ui/theme/names.md). No colour, size, radius, font or shadow is written in a page.
11. Build every state, both languages, phone and computer, day and night. A page with only the happy case is not finished. ([states](reference/states.md))

## Building a page

1. Read the feature's document or the task. Write down: who uses it, on which device, in what situation, which actions and how often each. If frequency isn't given, assume it and write the assumption down.
2. Decide the kind of page: list, record, form, settings, or a window. Read that part of [pages](reference/pages.md) and its [actions](reference/actions.md) and [states](reference/states.md). For the controls read [parts](reference/parts.md).
3. The page stands in the app's one Frame, inside a `UiRoot`; it builds neither. Build it from the parts in `ClinicHub.Web/src/ui` ([their contract](../ui-parts.md)): the root brings the values, day and night. What each name is for: [names](../../../ClinicHub.Web/src/ui/theme/names.md).
4. Write the real words first, from the feature's document, then lay them out. [words](reference/words.md)
5. Build the working day's content, then the longest, the empty, the failing.
6. Check with [checks](reference/checks.md): run the scripts, look at every picture, do the task with the keyboard alone. Fix what fails, run again.
7. Report: what you built, the assumptions, the gaps, what you did not check.

| Read | When |
|---|---|
| [actions](reference/actions.md) | always |
| [pages](reference/pages.md) | always: the frame, and the part for your kind of page |
| [states](reference/states.md) | always |
| [look](reference/look.md) | always, before the first style |
| [parts](reference/parts.md) | when you place a control, a line, a mark or a window |
| [words](reference/words.md) | when you write or change any text |
| [access](reference/access.md) | when you write markup: keyboard, screen reader, right to left |
| [build decisions](reference/build-decisions.md) | when you write the feature's test cases |
| [checks](reference/checks.md) | before you say it is done |
| [themes](../../../ClinicHub.Web/src/ui/theme/README.md) | only when working on themes themselves |

The parts are our own copies of shadcn/ui on Base UI, styled through these names with Tailwind. Pages made before them keep their look until they are rebuilt.

## When a rule is missing

Don't invent a new colour, part or pattern. Use the nearest existing rule, keep it plain, and add a line to the report under "Gaps":

`Gap · where · what I needed to know · what I did and which rule I leaned on`

The same for a rule that disagrees with the feature's document or with another rule, and for one you could not follow. The fix goes into these files, so that the next page gets it right.
