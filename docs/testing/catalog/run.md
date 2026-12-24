# RUN — The self-check, and what the browser is told of the copy

Source: [operations tech](../../features/operations/tech.md), [operations business](../../features/operations/business.md).

## The strip of a trial copy

"The strip" is «نسخة تجربة. لا تكتب فيها بيانات مريض حقيقي.» (en "Trial copy. Don't enter real patient data."). A page that isn't there is an unknown address, which opens the home page, or a clinic that doesn't exist.

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| RUN-020 | Given a trial copy, then the strip is at the top of sign-in, clinic choice, every page of the clinic, the platform, "no permission" and a page that isn't there | P0 | e2e | [operations tech § The strip](../../features/operations/tech.md#the-strip) |
| RUN-021 | Given the strip, then nothing closes it: no button, no key, not a reload or a change of clinic | P0 | ui | [operations tech § The strip](../../features/operations/tech.md#the-strip) |
| RUN-022 | Given a trial copy, when a prescription, a print template's test page or the page itself is printed, then the strip isn't on the paper and the paper is the same as a real copy's | P0 | e2e | [operations tech § The strip](../../features/operations/tech.md#the-strip) |
| RUN-023 | Given 320, 390, 768 and 1366 px, in Arabic and English, scrolled to the top or to the end, also with a window, a menu, a long list, the drawer, the editor or a toast open, then the whole sentence shows, the strip covers no button or field, and nothing covers it | P0 | e2e | [operations tech § The strip](../../features/operations/tech.md#the-strip) |
| RUN-024 | Given a real copy, then no page has the strip or an empty place for it, and nothing moves when the answer comes | P0 | e2e | [operations business «سيناريوهات الاستخدام»](../../features/operations/business.md) |
| RUN-026 | Given the answer of `GET /deployment` is late or fails, then there is no strip and no message, and sign-in works; a late answer shows the strip and loses nothing typed | P1 | ui | [operations tech § The strip](../../features/operations/tech.md#the-strip) |
| RUN-027 | Given a screen reader, then the strip is one part of the page of its own, announced by nothing and not a new one at each page or change of clinic; axe finds nothing | P1 | ui+e2e | [operations tech § The strip](../../features/operations/tech.md#the-strip) |
| RUN-028 | Given an ordinary and a trial clinic, then both have the strip in a trial copy and neither has it in a real copy: it follows the deployment, not the clinic | P0 | e2e | [operations tech § The strip](../../features/operations/tech.md#the-strip) |
| RUN-029 | Given a visit, then the browser asks `GET /deployment` once: not again at another page, a change of clinic or of language | P1 | ui | [operations tech § The strip](../../features/operations/tech.md#the-strip) |
