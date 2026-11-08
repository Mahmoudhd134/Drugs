# Dynamic forms feature 4 (images): contract

Status: T0 phase A: the rules, the routes and the test-case draft. The compiled contract and the work split come in phase B, after the backend is merged and feature 2's contract is committed. The rules add precision to [the design](dynamic-forms.md) § 7. Business rules: [business (Arabic)](../features/dynamic-forms/business.md).

**Waiting on the user:** § 4 (Duplicate) and § 5 (deleting a form) are the two questions § 7 of the design left to this T0, written as recommended and marked *proposed*. Their cases are FRM-870 to 889, FRM-890 to 894, FRM-945 to 949 and any later row whose Source names § 4, § 5 or a Q or X rule. A different choice changes only those. If § 4 is approved, it replaces the design's "Duplicate is a POST from the screen" (§ 4.3) and "reads the form, then creates a copy" (§ 5.1), and those two sentences are updated with it.

## 1. API

Base `/api/v1/admin/forms/{formId:int}/images`, policy `PlatformAdmin`, no permission keys, no `[AdminClinic]`. A new controller beside `AdminFormsController`. The routes have the shape `attachmentRequests(base)` calls, like `AdminPaperImageController`.

| # | Method | Route | Answer |
|---|---|---|---|
| R1 | GET | `/rules` | `AttachmentRulesDto`: the `forms` module's limit and extensions |
| R2 | GET | `/` | `AttachmentDto[]`, the form's live files, newest first (the service's order) |
| R3 | POST | `/`, `[AttachmentUpload(AttachmentModules.Forms)]`, multipart field `file` | 200 `AttachmentDto`. Always adds a row: a form has many images, so unlike the paper image nothing is replaced |
| R4 | GET | `/{attachmentId:guid}` | The file through `ToFile()`: `attachment`, `nosniff`, `no-store` |

| # | Rule |
|---|---|
| A1 | **No `PUT` and no `DELETE` under `/images`.** The definition is only changed by Save, so a replace or delete taking effect at once would break the saved definition if the user then leaves without saving, and an older version of a used form still points at the old file. "Change" and "Remove" in the builder only change the draft (§ 6) |
| A2 | Every route looks the form up first: a missing or soft-deleted form answers 404 `notFound`, on all four routes. Nothing is written |
| A3 | Order on `POST`: authorization, then the upload filter, then the handler (form lookup), then the service's checks. The filter refuses only a body above the limit plus 64 KB of framing (`attachmentTooLarge`) or one that isn't valid multipart (`invalidRequest`), so such a body sent to a missing form answers 400. A file just over the limit reaches the handler and a missing form answers 404. Either way nothing is written |
| A4 | No token: 401 `unauthorized`. A clinic token: 403 on every route, before the body is read |
| A5 | `formId` that isn't an int and `attachmentId` that isn't a GUID don't match a route: 404 `notFound` |
| A6 | A file of another form, of another module (a paper image) or already marked deleted answers 404 `notFound`: the service matches module and `RefId` |
| A7 | A row whose bytes are gone answers 404 `notFound` and logs by the attachment's ID (the service's behavior) |
| A8 | Uploading never touches the form: `updatedAt`, `activeVersionNumber` and the definition stay until a Save |

## 2. Files

| # | Rule |
|---|---|
| F1 | `AttachmentModules.Forms = "forms"`, added to `All`. Config `Attachments:Modules:forms`: `MaxFileSizeMb` 5, `AllowedTypes` `png,jpeg,webp` (types every browser's `<img>` shows; a value the user can change in config) |
| F2 | Owner: `new AttachmentOwner("forms", formId)`, the ID in invariant digits |
| F3 | The upload handler writes inside `IClinicScope.UseSharedCatalog()`: `ClinicId` null, `StorageKey` `platform/<id>`, `CreatedByUserId` the super admin |
| F4 | No count limit per form (the backend has none; the module is super admin only). No file is ever removed from disk, as in attachments |
| F5 | A file uploaded and then not saved into the definition stays as an unreferenced row. Accepted: nothing can reach it from a screen, and attachments has no purge job |

## 3. In the definition

| # | Rule |
|---|---|
| D1 | A reference is the attachment's ID as the API gave it (lower-case, `D` format, 36 characters). The definition never holds a file, a `data:` URL or a `blob:` URL |
| D2 | Image element: `kind: "element"`, `type: "image"`, `slots: []`, `config: { attachmentId: string \| null, alt: string, width: number, align: "start" \| "center" \| "end" }`, default `{ null, "", 100, "center" }`. `width` is a percent of the available width, kept between 5 and 100 |
| D3 | Image upload field: `kind: "field"`, `type: "imageUpload"`, automatic names `imageUpload_1`… `toSchema` gives `{ type: "object", properties: { fileName: { type: "string" }, sizeBytes: { type: "number" } } }`. An empty field has no value and no key in Check's result. A default `{}` from the form library must not satisfy `required`: the field's own check tests for `fileName` and reports on the field's path |
| D4 | Drawing's custom background: feature 3's `config.background` gains the value `"custom"`, with `config.customAttachmentId: string \| null`. Exact names are fixed in phase B against feature 3's control |
| D5 | An ID that isn't exactly D1's form (lower-case, `D` format), from a hand-written definition or from an expression on `config.*`, is never requested and can't reach a URL: the "image unavailable" state shows, with no Retry. An upper-case or `N`-format GUID counts as not D1's form, because § 4's replacement is ordinal |
| D6 | A definition isn't validated by the server (design D4), so the Image element and the background read their `config` defensively: a missing `config`, a `width` that isn't a number and an unknown `align` fall back to D2's defaults, with no crash |
| D7 | "Hide on phone or desktop" (design § 5.4, Content elements only): offered on the Image element, not on the Image upload field, which is a field |

## 4. Duplicate (*proposed*, for the user)

Reads match module and `RefId`, so a copied definition's IDs answer 404 under the new form. One server route does the whole copy:

`POST /api/v1/admin/forms/{id:int}/duplicate`, body `{ name }`, policy `PlatformAdmin` → 201, `Location` of the new form, `FormDetails` with version 1 active.

| # | Rule |
|---|---|
| Q1 | One transaction. The source's active definition is the copy's base; the source's rows and files aren't changed and its `updatedAt` doesn't move |
| Q2 | `name`: `ValidName()`, as `POST /`. The screen builds it from `forms.copyName` (cut to 256), as today. A blank name answers 400 `nameRequired` |
| Q3 | Files copied: the source's live rows whose ID's text appears in the active definition's text. A live file the definition doesn't mention (F5) isn't copied |
| Q4 | Each copy is a new row and a new file: a new ID and key, the same original name, type and size, `RefId` the new form, `CreatedByUserId` the current user. It goes through a new `IAttachmentService.CopyAsync(from, id, to)`, which streams the bytes and doesn't re-check the module's rules: a file accepted once stays copyable if the config later narrows |
| Q5 | In the new definition each old ID's text is replaced by the new one, everywhere it occurs. **The definition is treated as text, not walked (D4 of the design):** the server knows no control's shape, so feature 3's and later controls need nothing. An ID and its replacement have the same length, so the size limit can't be crossed. The new form's ID comes from the database, so the handler saves the form first and then the copies and the replaced text, in the one transaction (the first version is written once its text is known; the deferred foreign key allows it) |
| Q6 | A reference with no live row in the source (another form's ID, a deleted row) stays as it was and shows "image unavailable", as it did in the source |
| Q7 | A live row whose bytes are gone isn't copied, its reference stays, the duplicate still succeeds and the service logs it |
| Q8 | A write failure answers 500 `unexpected`: no form, no row; files already written are removed by the service's post-commit cleanup |
| Q9 | Missing or deleted source: 404 `notFound`. Invalid body and missing id: 400 (validation first). No token 401, clinic token 403 before the body is read |
| Q10 | A definition the build can't read (no `nodes`, `schemaVersion` 99) duplicates too: nothing in it is read, and only Q5's IDs change |
| Q11 | The screen's Duplicate calls this route once, with no prior read. `POST /` stays as it is, so feature 1's route isn't changed. A stale row answers `notFound` and refreshes the list, as designed |

## 5. Deleting a form (*proposed*, for the user)

| # | Rule |
|---|---|
| X1 | `DeleteForm`, in its one transaction and inside `UseSharedCatalog()`, calls `IAttachmentService.DeleteAllAsync` for the form's owner after `Form.Delete(now)`: every live row gets `DeletedAt` and `DeletedByUserId`. Bytes stay on disk (attachments never removes them). `DeleteAllAsync` doesn't save when there are no rows, so the handler saves the form itself |
| X2 | Copies are separate rows of their own form, so deleting a source leaves its duplicates' images working, and the reverse |
| X3 | A later restore (out of scope) can unmark the rows with `DeletedAt` at or after the form's, because the form is marked first |

## 6. Builder (Image element and custom background)

| # | Rule |
|---|---|
| B1 | Palette category **Images**, last in the order, closed by default, holding **Image** and **Image upload**. The custom drawing background isn't a palette item: it is a choice in the drawing control's Properties |
| B2 | **A form with no ID yet** (`/admin/forms/new`): Properties shows `forms.images.saveFirst` («احفظ النموذج أولًا ثم أضف الصورة.») instead of the picker. The element can still be placed. After the first Save the picker appears without a reload, and what was dragged in stays |
| B3 | Upload is part 2's components on an adapter over § 1, one file per node (`multiple: false`), with their progress, Cancel, Retry and client check against `/rules` |
| B4 | A successful upload sets the node's ID in the draft, which marks the draft dirty, so the unsaved-changes guard applies. The hook has no upload callback, so the adapter wraps `upload`: it is built once per form and node, targets the node by its ID, and does nothing if the node is gone. A Save in flight when the upload ends leaves the draft dirty with the new ID |
| B5 | **Change** uploads a new file and points the node at it. **Remove** sets the ID to null. Neither calls anything but the upload; the adapter has no server `delete` or `replace` (A1) |
| B6 | Empty Image element: a placeholder card in the builder («لا توجد صورة»), nothing in Preview and no empty gap |
| B7 | Moving, selecting or re-rendering a node shows the picture with no new request (P1) |
| B8 | Elements never enter the data: an Image element has no key in Check's result |
| B9 | An upload in progress is aborted when its Properties panel unmounts (another node selected, the node deleted, the page left), as part 2 does. The server may already have stored it (F5) |
| B10 | A form deleted elsewhere: the upload answers `notFound`, shown on the row in part 2's usual way (`errors.notFound`), and the draft isn't changed. `/rules` and the list answering 404 on opening reload the form's details through the adapter's `container`, so the page says the form is gone |
| B11 | Each node's picker is its own component instance (`key` by node ID), so a failed row or a selection never moves to another node |

## 7. Showing an image

| # | Rule |
|---|---|
| P1 | `<img>` can't send the token, so the bytes come through `adapter.download` as an object URL, held in **a per-screen store** in the renderer's context, keyed by attachment ID. One request per ID per opened screen, however many nodes or tabs show it, and a node moved between slots or re-rendered asks for nothing. Never in the query cache. A read that a newer ID has superseded is aborted, and only the latest shows |
| P2 | `usePaperImageUrl` stays as it is for print templates: it fetches per instance, which is right for their one picture. The store is the forms' own. No toast on a failure: a form may hold several images and a toast each is noise |
| P3 | Loading: a placeholder of fixed height with no text jump. Failed (404, network, or the browser can't decode it): `forms.images.unavailable` («تعذر عرض الصورة.») with Retry, in the builder and in Preview, and the form keeps working. Retry clears the failure, makes one request, and every node on that ID recovers |
| P4 | Object URLs live until the screen unmounts, so a picture moved or shown again never re-fetches. Only Retry or a decode failure replaces one. A read in flight at unmount is aborted and creates no URL |
| P5 | Element's `alt` is the `<img alt>` as typed, empty when empty (decorative). `align` uses logical start and end, so it follows the form's direction (D18), not the UI's |
| P6 | On a phone and at every device width the image scales within its width and never overflows |
| P7 | A form's images need the form's ID, given to the renderer through its context. With none (an unsaved draft) nothing is requested, and any ID shows the unavailable state, with no Retry |

## 8. Image upload field in Preview (D10)

| # | Rule |
|---|---|
| U1 | **Preview makes no request at all** for this field: no upload and no `/rules`. It works the same on an unsaved draft |
| U2 | The button opens a file picker with `accept="image/*"` (a phone offers the camera). There's no size or extension check, since nothing is uploaded: the check is that the browser can decode it. A file it can't decode shows `forms.images.cantRead` («لا يمكن عرض هذا الملف كصورة.») inline, its URL is revoked, and the value stays as it was: empty, or the earlier photo |
| U3 | A picked photo shows as a thumbnail with its name (`displayName`, `dir="auto"`) and its size, and a Remove button |
| U4 | The value is `{ fileName, sizeBytes }`. The bytes and the object URL are never in the data, the definition or a cache; they live in a store owned by Preview, keyed by the field's name. A photo whose name is no longer in the draft (the field deleted or renamed) is dropped and revoked, so a re-added name starts empty. Picking a photo never marks the draft dirty |
| U5 | Picking another file replaces the photo and revokes the old URL. Remove and Preview's Clear empty the value and revoke the URL. So does leaving the page |
| U6 | Required and empty: Check shows `forms.validation.required`. With a photo: Check's result shows `{ fileName, sizeBytes }` read only, no bytes |
| U7 | A field hidden by an expression is out of the data, like any field. Its photo stays in the store and comes back when the field is shown again (design § 5.6) |
| U8 | `disabled` disables the button and Remove. In the builder the field shows its disabled look only |
| U9 | This field doesn't use part 2's `AttachmentPicker`, whose Upload and queue have nothing to do here. It reuses `displayName` and `formatFileSize`. When a fill screen exists it will add the upload |

## 9. Custom drawing background (built last, on feature 3's control)

| # | Rule |
|---|---|
| G1 | The drawing's Properties offer **Custom** in the background list, with the same picker and the same rules as the Image element (B2 to B5, B10) |
| G2 | The picture sits behind the strokes, scaled to fit within the drawing's area (`contain`). Choosing Custom doesn't change the aspect ratio, which stays the author's |
| G3 | Custom with no image, or an image that failed: a blank background, with `forms.images.unavailable` only when an image was expected. Drawing still works and strokes stay |
| G4 | Strokes are the value; the background is never part of it |
| G5 | Moving between Custom and a built-in background keeps `customAttachmentId` in the draft |

## 10. Test cases (area `forms`, `FRM-850` to `FRM-999`)

Draft for phase B: the writers copy the rows into the catalog. Levels: `unit`, `api`, `ui` (Vitest + MSW), `e2e`. Every test is tagged with the area and the case ID.

### Routes and files

| ID | Level | Case | P | Source |
|---|---|---|---|---|
| FRM-850 | api | Given a form, when the super admin POSTs a PNG, then 200 and an `AttachmentDto`, and its row has `ClinicId` null, `Module` `forms`, `RefId` the form's ID, `StorageKey` `platform/<id>`, `CreatedByUserId` the super admin | P0 | R3, F2, F3 |
| FRM-851 | api | Given an uploaded file, when GET `/{id}`, then the same bytes, its content type, `Content-Disposition: attachment`, `nosniff` and `no-store` | P0 | R4 |
| FRM-852 | api | Given two files in form A and one in form B, when listing A, then A's two, newest first | P0 | R2 |
| FRM-853 | api | Given a form with no file, when listing, then an empty array | P1 | R2 |
| FRM-854 | api | Given the config, when GET `/rules`, then 5 MB and `.png`, `.jpg`, `.jpeg`, `.webp` | P0 | R1, F1 |
| FRM-855 | api | Given a file of form A, when GET it under form B, then 404 `notFound` | P0 | A6 |
| FRM-856 | api | Given a platform attachment of another module whose `RefId` is the form's ID, when GET it under the form, then 404 `notFound` | P0 | A6 |
| FRM-857 | api | Given a missing or a deleted form, when each of the four routes is called, then 404 `notFound` and no row or file is written | P0 | A2 |
| FRM-858 | api | Given no token, when each of the four routes is called, then 401; given a clinic token, even with a malformed body, then 403 | P0 | A4 |
| FRM-859 | api | Given `PUT` or `DELETE` on `/{guid}`, when called as the super admin, then 405 `methodNotAllowed` | P0 | A1 |
| FRM-860 | api | Given an uploaded file, then the form's `updatedAt`, `activeVersionNumber` and definition are unchanged | P0 | A8 |
| FRM-861 | api | Given two uploads in a form, then two live rows (no replace) | P1 | R3 |
| FRM-862 | api | Given a `.gif`, `.pdf` or `.svg`, or a `.png` holding JPEG bytes, when POST, then 400 `attachmentTypeNotAllowed` and no row | P1 | F1 |
| FRM-863 | api | Given exactly 5 MB, then accepted; 5 MB and one byte, then 400 `attachmentTooLarge` | P1 | F1 |
| FRM-864 | api | Given a zero-byte file or no file part, when POST, then 400 `attachmentEmpty` | P2 | R3 |
| FRM-865 | api | Given a body over the limit plus 64 KB and a missing form, when POST, then 400 `attachmentTooLarge`; given a file one byte over the limit and a missing form, then 404; and nothing is written | P2 | A3 |
| FRM-866 | api | Given form id `abc` or `2147483648`, or an attachment id that isn't a GUID, then 404 `notFound` | P2 | A5 |
| FRM-867 | api | Given a file with an Arabic name, when downloaded, then `filename*` carries the name | P2 | R4 |
| FRM-868 | api | Given a row whose bytes are gone, when GET, then 404 `notFound` | P2 | A7 |
| FRM-869 | unit | `AttachmentModules.All` holds `forms`, and the base appsettings' `forms` entry passes the settings validation | P1 | F1 |

### Duplicate

| ID | Level | Case | P | Source |
|---|---|---|---|---|
| FRM-870 | api | Given a form with no image, when duplicate, then 201, `Location`, version 1 active, the given name, the same definition and a separate form | P0 | § 4 |
| FRM-871 | api | Given a form referencing two images, when duplicate, then two new rows under the new form, with new IDs, and the new definition holds the new IDs and neither old one | P0 | Q3, Q4, Q5 |
| FRM-872 | api | Given FRM-871, when each new image is read under the new form, then the source's bytes; and the old IDs under the new form answer 404 | P0 | Q4 |
| FRM-873 | api | Given FRM-871, then the source's definition, rows, files and `updatedAt` are unchanged | P0 | Q1 |
| FRM-874 | api | Given a live file the definition doesn't mention, when duplicate, then it isn't copied | P0 | Q3 |
| FRM-875 | api | Given one ID in two places of the definition, when duplicate, then one copy and both replaced | P1 | Q5 |
| FRM-876 | api | Given the ID inside an expression's text or in a custom key, when duplicate, then it's replaced too | P1 | Q5 |
| FRM-877 | api | Given a reference to another form's file or to a deleted row, when duplicate, then the text stays and nothing is copied | P1 | Q6 |
| FRM-878 | api | Given a live row whose bytes are gone, when duplicate, then 201, the others are copied and that reference stays | P1 | Q7 |
| FRM-879 | api | Given the provider failing on the second copy, when duplicate, then 500 `unexpected`, no form, no version, no attachment row, and the first copy's file is removed | P0 | Q8 |
| FRM-880 | api | Given a missing or deleted source, then 404 `notFound` and nothing is written | P0 | Q9 |
| FRM-881 | api | Given a blank, control-character or 257-character name, then the usual name error; a blank name with a missing id answers 400 | P1 | Q2, Q9 |
| FRM-882 | api | Given no token 401; given a clinic token, with a malformed body too, then 403 | P0 | Q9 |
| FRM-883 | api | Given `schemaVersion` 99 or `{}`, when duplicate, then 201 and as it was; given `schemaVersion` 99 holding an image's ID, then the image is copied and the ID replaced | P1 | Q10 |
| FRM-884 | api | Given a form on versions 1 and 2 (2 active), when duplicate, then version 2's text is the copy's version 1, and only the images version 2 mentions are copied | P1 | Q1, Q3 |
| FRM-885 | api | Given a copy, then its row keeps the name, type and size, has `CreatedByUserId` the current user, the clock's `CreatedAt`, and `DeletedAt` null | P1 | Q4 |
| FRM-886 | api | Given a definition of exactly the size limit holding an image, when duplicate, then 201 | P2 | Q5 |
| FRM-887 | unit | `CopyAsync`: no clinic outside the shared block throws; another owner's or a deleted row answers `notFound`; missing bytes answer `notFound` and log; the module's rules are not re-checked; the cleanup is queued; the key is `platform/` or `clinics/<id>/` | P0 | Q4 |
| FRM-888 | unit | The ID replacement: every occurrence, ordinal, other text untouched, an ID not in the map left alone | P0 | Q5 |
| FRM-889 | api | Given a copy of a copy, then each has its own files, and a file of one answers 404 under another | P2 | Q4 |

### Deleting a form

| ID | Level | Case | P | Source |
|---|---|---|---|---|
| FRM-890 | api | Given a form with images, when DELETE, then 204, the form is deleted, each row has `DeletedAt` at or after the form's and `DeletedByUserId`, and the bytes remain on disk | P0 | X1, X3 |
| FRM-891 | api | Given a form and its duplicate, when the source is deleted, then the duplicate's images still open; and the reverse | P0 | X2 |
| FRM-892 | api | Given a form with no image, when DELETE, then 204 and the form is deleted in the database | P0 | X1 |
| FRM-893 | api | Given the attachments step failing, when DELETE, then 500 and the form isn't deleted (one transaction) | P1 | X1 |
| FRM-894 | api | Given a form deleted twice, then the second answers 404 and the rows' `DeletedAt` doesn't move; another form's rows are untouched | P1 | X1 |

### Image element

| ID | Level | Case | P | Source |
|---|---|---|---|---|
| FRM-895 | ui | Given the builder, then the Images category is listed last and closed, and opening it shows Image and Image upload | P0 | B1 |
| FRM-896 | ui | Given the palette search `صورة`, then the Images category opens with its items | P1 | B1 |
| FRM-897 | ui | Given a saved form, when Image is added by Enter on the palette, then a placeholder card shows and Properties offers the picker | P0 | B1, B6 |
| FRM-898 | ui | Given a new unsaved form with an Image selected, then Properties shows the save-first message and no picker | P0 | B2 |
| FRM-899 | ui | Given FRM-898, when the first Save succeeds, then the picker appears with no reload and the element stays | P0 | B2 |
| FRM-900 | ui | Given a saved form and a selected Image, when a PNG is uploaded, then the picture shows, the draft holds the ID and is dirty, and Save's PUT body has that ID | P0 | B3, B4 |
| FRM-901 | ui | Given FRM-900, then the saved definition contains no `data:` or `blob:` text | P0 | D1 |
| FRM-902 | ui | Given an Image with a file, when Change uploads another, then the draft holds the new ID, the new picture shows, the old object URL stays until the screen unmounts, and no `PUT` or `DELETE` reached `/images` | P0 | B5, A1, P4 |
| FRM-903 | ui | Given an Image with a file, when Remove, then the ID is null, the placeholder shows, and after Remove no request reached `/images` | P0 | B5, A1 |
| FRM-904 | ui | Given an upload and no Save, when leaving, then the guard asks | P1 | B4 |
| FRM-905 | ui | Given a saved form with an Image, when reopened, then its bytes are fetched once and the picture shows | P0 | P1 |
| FRM-906 | ui | Given Preview, then the picture shows with no builder look, and an empty Image renders no element at all | P0 | B6, D10 |
| FRM-907 | ui | Given an Image in Preview, when Check runs, then the result has no key for it | P1 | B8 |
| FRM-908 | ui | Given a file answering 404, then the unavailable state with Retry shows in the builder and in Preview, no toast, and the form works | P0 | P3 |
| FRM-909 | ui | Given a failed read, when Retry succeeds, then the picture shows | P1 | P3 |
| FRM-910 | ui | Given bytes the browser can't decode, then the unavailable state shows | P2 | P3 |
| FRM-911 | ui | Given `attachmentId` not GUID-shaped, in config or from an expression, then no request and the unavailable state | P1 | D5 |
| FRM-912 | ui | Given two Images with one ID, then one request; given a node moved, then no new request | P1 | P1, B7 |
| FRM-913 | ui | Given a shown picture, when the screen unmounts, then its object URL is revoked | P1 | P4 |
| FRM-914 | ui | Given `alt`, `width` and `align`, then the `<img>` has the `alt` and width; `width` is clamped to 5 and 100; `end` in an RTL form sits on the left, and in an LTR form under the Arabic UI on the right | P1 | D2, P5 |
| FRM-915 | ui | Given a `.gif` or a file over the limit, then part 2's message shows and no upload is sent | P1 | B3, F1 |
| FRM-916 | ui | Given an upload failing, then the row shows the reason and Retry, and the draft isn't changed | P1 | B3 |
| FRM-917 | ui | Given an upload answering 404 (form deleted elsewhere), then `errors.notFound` shows on the row and the draft isn't changed | P1 | B10 |
| FRM-918 | ui | Given an upload in progress, when another node is selected, then it's aborted, with no error, and the draft isn't changed | P1 | B9 |
| FRM-919 | ui | Given `hidden` bound to an expression, then the picture hides, and `config.alt` from an expression applies | P2 | § 5.6 |

### Image upload field

| ID | Level | Case | P | Source |
|---|---|---|---|---|
| FRM-920 | ui | Given Image upload added, then a field named `imageUpload_1`, with the properties a field has | P0 | D3 |
| FRM-921 | ui | Given Preview, when a photo is picked, then its thumbnail, name and size show, and no request was made at all | P0 | U1, U3 |
| FRM-922 | ui | Given an unsaved draft, when a photo is picked in Preview, then it works the same | P0 | U1 |
| FRM-923 | ui | Given a required empty field, when Check, then the translated required error | P0 | U6 |
| FRM-924 | ui | Given a picked photo, when Check, then the result shows `{ fileName, sizeBytes }` and no `blob:` or bytes | P0 | U4, U6 |
| FRM-925 | ui | Given a picked photo, when Remove, then the value is gone, the URL revoked and the required error returns on Check | P1 | U5 |
| FRM-926 | ui | Given a picked photo, when Clear, then it's gone and the URL revoked | P1 | U5 |
| FRM-927 | ui | Given a picked photo, when another is picked, then it replaces it and the old URL is revoked | P1 | U5 |
| FRM-928 | ui | Given a file that can't be decoded, then the cantRead message, an empty value, and its object URL revoked | P1 | U2 |
| FRM-929 | ui | Given the same file picked after Remove, then it's picked again | P2 | U5 |
| FRM-930 | ui | Given `hidden` true, then it's out of Check's result; shown again, the photo and value return | P1 | U7 |
| FRM-931 | ui | Given `disabled`, then the button and Remove are disabled | P1 | U8 |
| FRM-932 | ui | Given a name with a bidi override or a long Arabic name, then controls are stripped, `dir="auto"` is set, and it wraps | P1 | U3 |
| FRM-933 | ui | Given the screen unmounting with a photo, then its URL is revoked | P1 | U5 |
| FRM-934 | ui | Given the keyboard only, then the button is reachable and named, and Remove too | P1 | U3 |

### Custom drawing background

| ID | Level | Case | P | Source |
|---|---|---|---|---|
| FRM-935 | ui | Given a saved form's drawing, when Custom is chosen and a file uploaded, then the draft holds the ID and the picture shows behind the strokes | P0 | G1, G2 |
| FRM-936 | ui | Given an unsaved form, when Custom is chosen, then the save-first message and no picker | P1 | G1, B2 |
| FRM-937 | ui | Given Custom and no image, then a blank background with no message, and drawing works | P1 | G3 |
| FRM-938 | ui | Given a background that fails, then the unavailable text, a blank background, and drawing works with strokes kept | P1 | G3 |
| FRM-939 | ui | Given strokes drawn, when Check, then the value holds strokes only | P1 | G4 |
| FRM-940 | ui | Given a built-in background with a chosen aspect, when Custom, then the aspect stays | P2 | G2 |
| FRM-941 | ui | Given Custom with an ID, when moving to a built-in and back, then the ID and picture return | P2 | G5 |
| FRM-942 | ui | Given Change and Remove on a background, then only the draft changes and no `PUT` or `DELETE` reached `/images` | P1 | G1, B5 |

### Duplicate on the list

| ID | Level | Case | P | Source |
|---|---|---|---|---|
| FRM-945 | ui | Given the list, when Duplicate, then one `POST /{id}/duplicate` with `forms.copyName`, no prior read of the form, and the list refreshes | P0 | Q11 |
| FRM-946 | ui | Given a long name, then the name sent is cut to 256 characters | P1 | Q2 |
| FRM-947 | ui | Given a 404, then the not-found message and the list refreshes | P1 | Q11 |
| FRM-948 | ui | Given a double click, then one request | P1 | Q11 |
| FRM-949 | ui | Given a 500, then the error toast and the list is unchanged | P2 | Q8 |

### Real browser

| ID | Level | Case | P | Source |
|---|---|---|---|---|
| FRM-950 | e2e | Given a saved form, when the super admin adds an Image, uploads a PNG wider than 390 px, saves and reloads, then the picture shows in the builder and in Preview, in Arabic and in English; and at phone width Preview shows it with no horizontal scroll | P0 | Done when, B3, P1, P6 |
| FRM-951 | e2e | Given FRM-950's form, when duplicated and then the source deleted, then the copy's picture still shows | P0 | § 4, X2 |
| FRM-952 | e2e | Given Preview at phone width, when a photo is picked for Image upload and Check is pressed, then the thumbnail and the data show and no network request reached the API for it | P1 | § 8 |
| FRM-953 | e2e | Given a drawing with a custom background, when saved, reloaded and drawn on, then the picture is behind the strokes | P1 | § 9 |
| FRM-954 | e2e | Given a new form with an Image, then the save-first message, and after Save the picker | P1 | B2 |

### Edge cases of T0

| ID | Level | Case | P | Source |
|---|---|---|---|---|
| FRM-960 | ui | Given a read in flight, then a fixed-height placeholder and no text | P2 | P3 |
| FRM-961 | ui | Given an unsaved draft with an expression giving a valid ID, then no `/images` request and the unavailable state with no Retry | P1 | P7 |
| FRM-962 | ui | Given an Image or background with `config` null, `width` `"abc"` or `align` `"left"`, then the defaults and no crash; given an ID of `42`, `""`, upper-case or `../../users`, then no request and the unavailable state with no Retry | P0 | D5, D6 |
| FRM-963 | ui | Given an expression switching the ID while a read runs, then the old read is aborted and only the latest shows | P1 | P1 |
| FRM-964 | ui | Given an unmount during a read, then it's aborted and no object URL is created | P1 | P4 |
| FRM-965 | ui | Given an upload not yet saved, when opening Preview, returning and saving, then the picture shows with no new read | P1 | P1, B7 |
| FRM-966 | ui | Given two nodes on one failed ID, when Retry on one, then one request and both recover | P2 | P1, P3 |
| FRM-967 | ui | Given Image A with a failed upload row, when B is selected, then B's picker is empty | P1 | B11 |
| FRM-968 | ui | Given a Save in flight, when an upload ends, then the ID stays in the draft and the draft is dirty | P1 | B4 |
| FRM-969 | ui | Given `/rules` answering 404 on opening, then picking is off, the form's details reload, and the draft is unchanged | P2 | B10 |
| FRM-970 | ui | Given a clean form, when a photo is picked in Preview and the page left, then no guard asks | P1 | U4 |
| FRM-971 | ui | Given a photo, when a file that can't be decoded is picked, then the photo and value stay and the message shows | P1 | U2 |
| FRM-972 | ui | Given A decoding, when B is picked or the screen unmounts, then A never shows and its URL is revoked | P1 | U5 |
| FRM-973 | ui | Given a photo, when going to Builder and back, then photo and value stay together | P1 | U4 |
| FRM-974 | ui | Given a photo, when the field is deleted and re-added with its name, then no old photo shows and the old URL is revoked | P1 | U4 |
| FRM-975 | ui | Given an expression writing the field's value, then no thumbnail and no crash | P2 | U4 |
| FRM-976 | ui | Given an optional empty field, when Check, then the result has no key for it; given required and empty, a default `{}` doesn't pass | P1 | D3 |
| FRM-977 | ui | Given a required error or Remove, then focus reaches the pick button | P2 | U6, design § 5.4 |
| FRM-978 | api | Given a used form, when Save swaps an image's ID, then version 2 holds the new ID and version 1 the old, and both files open | P1 | A1, design § 4.2 |
| FRM-979 | ui | Given Style, then hide on phone or desktop is offered on Image and not on Image upload | P1 | D7 |
| FRM-980 | ui | Given a name whose 256th unit splits an emoji, when Duplicate, then the whole emoji is cut | P2 | Q2 |

## 11. Existing cases this feature changes

| Case | Change |
|---|---|
| FRM-135 | "Only the five routes exist under `/admin/forms`" becomes the five, `POST /{id}/duplicate` (§ 4) and the four image routes |
| FRM-138 | Still true as a POST of a definition under another name, but no longer what Duplicate does (§ 4): re-source it to A3 |
| FRM-090, 092, 093, 169 | Their text stands; the DELETE path now includes attachments (§ 5), so they must stay green through it |
| Feature 2's Duplicate cases | Their IDs are known once its contract is committed: reading the form and POSTing are replaced by FRM-945 (§ 4) |
| Features 2's and 3's palette cases | Any case listing the categories gains Images |
