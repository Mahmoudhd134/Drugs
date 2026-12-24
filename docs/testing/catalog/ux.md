# UX — Cross-cutting UI

Sources: [tech overview § Frontend](../../tech/overview.md#app-shell), [shared components](../../tech/overview.md#shared-components-componentscommon),
[business overview § قواعد عامة](../../business/overview.md#قواعد-عامة), [M1.6 § D3](../../design/m1.6-test-foundation.md#d3-test-stack-and-layout)

## Phone width and layout

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| UX-001 | Given a 375 px wide phone, when visiting the prescription, drugs, protocols list and protocol editor pages (Arabic and English), then there is no horizontal page scroll | P0 | e2e | [M1.6 § D3](../../design/m1.6-test-foundation.md#d3-test-stack-and-layout) |
| UX-002 | Given 375 px, when opening the drug dialog, protocol line dialog and prescription line dialog, then they are full-screen, only the content scrolls, and Save/Cancel stay visible | P0 | e2e | [tech overview § Shared components](../../tech/overview.md#shared-components-componentscommon) |
| UX-003 | Given 375 px and a taper of 10 steps, then each step wraps onto 2–3 lines with a divider between steps, step 1's dose field is hidden, and nothing overflows | P1 | e2e | [tapering tech § Frontend](../../features/tapering/tech.md#frontend-srcfeaturesdosing) |
| UX-004 | Given 375 px, then the prescription columns stack (catalog above, selected lines below) and «نسخ» / «تعديل ونسخ» (and «طباعة» between them when the clinic has a template: TPL-305) are full-width stacked buttons | P1 | e2e | [rx tech § Page](../../features/prescription/tech.md#page--components) |
| UX-005 | Given 375 px, then the conflict dialog shows «الحالي» and «من البروتوكول» stacked, and the eye dialog's three buttons fit | P1 | e2e | [rx tech § Page](../../features/prescription/tech.md#page--components) |
| UX-006 | Given 375 px, then the protocol-line chips («جرعة خاصة بالبروتوكول», «العين تُحدد عند إضافة البروتوكول») wrap instead of being cut | P2 | e2e | [protocols tech § Frontend](../../features/protocols/tech.md#frontend-srcfeaturesprotocols) |
| UX-007 | Given 375 px, then the drugs table pagination hides the rows-per-page choice and fits | P2 | e2e | [tech overview § Shared components](../../tech/overview.md#shared-components-componentscommon) |
| UX-008 | Given 375 px, then the menu button (tooltip «فتح القائمة») opens the navigation drawer, and choosing an entry closes it | P1 | e2e | [tech overview § App shell](../../tech/overview.md#app-shell) |
| UX-009 | Given a very long unbroken drug or protocol name (256 characters), then lists (incl. the protocols list's cards: the protocol name and its drug names), lines, dialogs and confirmations wrap it without widening the page, never cut it | P1 | e2e | [tech overview § Shared components](../../tech/overview.md#shared-components-componentscommon), [protocols tech § Frontend](../../features/protocols/tech.md#frontend-srcfeaturesprotocols) |
| UX-010 | Given the Edit & copy editor on a phone, then it is full-screen and the editor height fits the screen | P2 | e2e | [rx tech § Page](../../features/prescription/tech.md#page--components) |
| UX-011 | Given a real phone (touch), when adding a protocol, editing a line, dragging to reorder and copying, then everything works by touch | P1 | manual | [M1.6 § D7](../../design/m1.6-test-foundation.md#d7-what-stays-manual) |

## Tooltips and ⓘ

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| UX-012 | Given every icon-only button in these areas (✎, ⊕, ✕, delete, search clear «مسح», remove step, menu), then it has a tooltip and an accessible name in the UI language | P1 | ui | [tech overview § Code conventions](../../tech/overview.md#code-conventions) |
| UX-013 | Given an ⓘ icon, when hovering, focusing it with Tab, or tapping it on a phone, then its explanation shows (after a tap it stays ~5 s, then hides) | P1 | ui+e2e | [business overview § قواعد عامة](../../business/overview.md#قواعد-عامة), [tech overview § Shared components](../../tech/overview.md#shared-components-componentscommon) |
| UX-014 | Given the «نسخ» and «تعديل ونسخ» buttons with lines (and «طباعة» when the clinic has a template), when hovering, then «نسخ الروشتة كما هي. اللصق في Word يحتفظ بالتنسيق.» / «تعديل النص أولًا (عريض، قوائم، محاذاة) ثم نسخه.» (and «اطبع بمقياس 100% دون «ملاءمة للصفحة».»); when disabled (empty list), no tooltip | P2 | ui | [rx tech § Page](../../features/prescription/tech.md#page--components), [tapering tech § Frontend](../../features/tapering/tech.md#frontend-srcfeaturesdosing) |
| UX-015 | Given the generator's fields, when hovering, then «عدد المرات في اليوم في المرحلة الأولى», «عدد المرات التي تقل في كل مرحلة», «عدد المرات في اليوم في المرحلة الأخيرة», «المدة التي تستمر فيها كل مرحلة» | P2 | ui | [tapering tech § Frontend](../../features/tapering/tech.md#frontend-srcfeaturesdosing) |

## Confirmations, focus and keyboard

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| UX-016 | Given a delete confirmation (drug, protocol) or the discard question, when it opens, then the focus is on «إلغاء» and pressing Enter does not delete | P0 | e2e | [tech overview § Shared components](../../tech/overview.md#shared-components-componentscommon) |
| UX-017 | Given any confirmation, when pressing Esc, then it closes as cancel | P1 | ui | [tech overview § Shared components](../../tech/overview.md#shared-components-componentscommon) |
| UX-018 | Given a search list (protocol picker), when pressing ↓ past the last result or ↑ before the first, then the highlight stays on the edge; the highlighted row scrolls into view; the drug tree is no longer a search list: its ↓/↑ stop at its first and last rows the same way (its keys: CAT-103) | P2 | ui | [tech overview § Shared components](../../tech/overview.md#shared-components-componentscommon), [design D9](../../design/m1.7-shared-catalog.md#d9-frontend) |
| UX-019 | Given a search list (protocol picker) with text typed, when pressing Esc, then the search is cleared; when the search changes, the highlight returns to the first result; in the drug tree, Esc in the search box clears it, and Esc or ← (→ in Arabic) on an open node closes that node (CAT-106, CAT-103) | P2 | ui | [tech overview § Shared components](../../tech/overview.md#shared-components-componentscommon), [design D9](../../design/m1.7-shared-catalog.md#d9-frontend) |
| UX-020 | Given the drugs table, when tabbing to a row and pressing Enter or Space, then the drug opens: an own row edits (or shows the details for a viewer), a shared row opens the read-only details for users with `drugs.details` | P1 | e2e | [drugs tech § Frontend](../../features/drugs/tech.md#frontend-srcfeaturesdrugs), [design D9](../../design/m1.7-shared-catalog.md#d9-frontend) |
| UX-021 | Given a sortable list (protocol lines, prescription lines), when focusing a drag handle and using Space + arrow keys, then the line moves | P1 | e2e | [tech overview § Shared components](../../tech/overview.md#shared-components-componentscommon) |
| UX-022 | Given the drug dialog, when pressing Enter in the name field, then the form is submitted (same rules as Save) | P2 | ui | [tech overview § Shared components](../../tech/overview.md#shared-components-componentscommon) |
| UX-023 | Given any dialog of these areas, when pressing Esc, then it closes without saving | P2 | ui | [tech overview § Shared components](../../tech/overview.md#shared-components-componentscommon) |

## Double clicks (single flight)

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| UX-024 | Given the new-drug dialog, when double-clicking Save (or pressing Enter twice fast), then exactly one drug is created | P0 | e2e | [tech overview § Shared components](../../tech/overview.md#shared-components-componentscommon) |
| UX-025 | Given a new protocol, when double-clicking Save, then exactly one protocol is created | P0 | e2e | [tech overview § Shared components](../../tech/overview.md#shared-components-componentscommon) |
| UX-026 | Given `useSingleFlight`, when `once(action)` is called while the previous call runs, then the second call is ignored and resolves to undefined; after the first finishes (or throws), a new call runs | P1 | unit | [tech overview § Shared components](../../tech/overview.md#shared-components-componentscommon) |
| UX-027 | Given a search list (protocol picker), when an item is double-clicked, then it is selected once (the second click of a burst, `event.detail > 1`, is ignored); keyboard Enter (`detail` 0) still selects; the drug tree's double click is RX-012 / GRP-054 | P1 | ui | [tech overview § Shared components](../../tech/overview.md#shared-components-componentscommon) |
| UX-028 | Given a delete confirmation, when double-clicking «حذف», then one DELETE request is sent and no error toast appears | P2 | e2e | [tech overview § Shared components](../../tech/overview.md#shared-components-componentscommon) |
| UX-040 | Given a create/edit dialog saving through `useDialogSave` in a `FormDialog` (drug, role, staff, Rename clinic), when its save is in flight, then Esc and a click outside don't close it (the typed values kept); when the save succeeds (also a 404 that closes it), then the form stays locked until the dialog has closed (Save disabled; a second click, Enter or submit sends nothing); when it fails (invalid input or an API error), then it unlocks at once (Esc closes it again) and saving again sends the request | P1 | unit+ui | [tech overview § Shared components](../../tech/overview.md#shared-components-componentscommon) |
| UX-041 | Given a dialog whose form is keyed by `useOpeningKey`, when it is opened again (also right after closing, during the closing animation), then a new form mounts (from the given entity, or empty); while it stays open the form is kept | P2 | unit | [tech overview § Shared components](../../tech/overview.md#shared-components-componentscommon) |
| UX-042 | Given every new icon button (open/close a node, «تعطيل الدواء» / «تفعيل الدواء», delete category), then a tooltip and an `aria-label` in both languages | P2 | ui | UX |
| UX-043 | Given a real phone (Arabic, 375 px): the read-only details, the admin dialogs and the tree, then nothing overflows, dialogs are full screen like the drug dialog, and the keyboard never hides Save | P2 | manual | UX |
| UX-044 | Given each new dialog (own drug with the category fields, admin shared drug, category, subcategory) saving with the request held, then Esc, a backdrop click and «إلغاء» do nothing until the answer (ADM-292's rule, UX-040), a second Save click sends nothing (one request), and after a successful save, reopening it (also during the closing animation) starts from the given row, empty for a new one (BUG-586/588 rules, UX-041) | P1 | ui | [design D9](../../design/m1.7-shared-catalog.md#d9-frontend) |
| UX-046 | 👁 Given a 256-character unbroken own drug name and a 100-character unbroken category name, then the tree row (with its chips), the drugs table, the read-only details, a protocol card with «معطّل من الإدارة: N», the admin lists and dialogs, and the delete confirmations wrap them without widening the page at 1280 and 375 px, never cut with "…" (UX-009's rule) | P1 | e2e | [design D9](../../design/m1.7-shared-catalog.md#d9-frontend) |

## Load errors and app updates

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| UX-029 | Given a new version deployed while the app is open, when opening a page whose chunk no longer exists, then the app reloads itself once and the page opens | P0 | e2e | [tech overview § Browser storage](../../tech/overview.md#browser-storage) |
| UX-030 | Given a chunk reload happened less than 30 s ago (`sessionStorage["clinichub:chunkReloadAt"]`), when another chunk fails, then no second reload; the page shows «تعذّر تحميل هذه الصفحة.» / «تحقّق من الاتصال، ثم أعد تحميل الصفحة.» with «إعادة التحميل» | P1 | ui | [tech overview § App shell](../../tech/overview.md#app-shell) |
| UX-031 | Given the server unreachable, when a page's chunk fails, then no automatic reload; the "couldn't load" state shows and «إعادة التحميل» reloads | P1 | ui | [tech overview § App shell](../../tech/overview.md#app-shell) |
| UX-032 | Given `sessionStorage` unavailable, when a chunk fails, then the app never reloads by itself and shows the "couldn't load" state | P2 | unit | [tech overview § Browser storage](../../tech/overview.md#browser-storage) |
| UX-033 | Given the "couldn't load" state on one page, when navigating to another page, then that page loads normally (boundary reset) | P2 | ui | [tech overview § Shared components](../../tech/overview.md#shared-components-componentscommon) |
| UX-034 | Given a page crashing while rendering, then the "couldn't load" state shows instead of a blank app | P1 | ui | [tech overview § App shell](../../tech/overview.md#app-shell) |
| UX-035 | Given a list or picker loading, then a progress indicator shows; while refetching with a new search, the previous results stay with a thin progress bar; in the drug tree, a new search keeps the old tree with the thin progress bar until the new answer, then replaces it with everything closed (CAT-101) | P2 | ui | [tech overview § Data fetching](../../tech/overview.md#data-fetching), [design D7](../../design/m1.7-shared-catalog.md#d7-search-and-the-tree) |
| UX-036 | Given every page of these areas visited in e2e (the drug tree, the read-only details, `/admin/drugs`, `/admin/categories`, the print template designer and the print pop-up included), then no console errors and no serious/critical axe-core violations | P1 | e2e | [M1.6 § D3](../../design/m1.6-test-foundation.md#d3-test-stack-and-layout) |
| UX-037 | Given the app served over the real HTTPS deployment, when copying a prescription, then the async Clipboard API is used and Word keeps the formatting | P1 | manual | [M1.6 § D7](../../design/m1.6-test-foundation.md#d7-what-stays-manual) |

## Toasts

| ID | Case | P | Level | Source |
|---|---|---|---|---|
| UX-038 | Given a toast showing (e.g. «تم حذف الدواء» after a delete), when clicking its × icon button (tooltip and accessible name «إغلاق» / "Close"), then that toast closes at once, before its own time, and other toasts stay and still close by themselves in their time (also after a tap on a touch phone) | P1 | ui+e2e | [business overview § قواعد عامة](../../business/overview.md#قواعد-عامة), [tech overview § App shell](../../tech/overview.md#app-shell) |
| UX-039 | Given a toast on a touch phone (375 px), when swiping it sideways, then it closes | P2 | e2e | [business overview § قواعد عامة](../../business/overview.md#قواعد-عامة), [tech overview § App shell](../../tech/overview.md#app-shell) |
| UX-045 | Given the new toasts (the ⚠ toast «أُضيف رغم تعطيله من الإدارة: N», «تم تعطيل الدواء», «تم تفعيل الدواء», the category toasts), then each has the × «إغلاق» / "Close" button that closes it at once, other toasts staying (UX-038's rule) | P2 | ui | [design D9](../../design/m1.7-shared-catalog.md#d9-frontend) |
| UX-048 | Given a build, then `THIRD-PARTY-NOTICES.txt` lies beside `index.html` with the licence of each package and font in it, once, and of nothing else | P1 | unit+e2e | [overview, tools/notices](../../tech/overview.md) |
| UX-049 | Given a package or a font without a licence text, then the build stops and names all of them | P1 | unit | [overview, tools/notices](../../tech/overview.md) |
