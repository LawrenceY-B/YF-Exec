# Request: registration open and close dates for forms

> **Status: implemented** in YFExec-backend `9a001b6` and used by the frontend. The backend contract in
> `docs/form-builder-api.md` is now the source of truth.

**From:** the yf-exec frontend (staff area and public registration form)
**For:** YFExec-backend, building on `docs/form-builder-api.md`

## Why

Today a form only stops taking registrations when a staff member clicks **Close**. Staff want to set a deadline
("registration closes 20 December at 11:59pm") and, optionally, a time it opens, so registration starts and ends
on time without anyone having to be online.

## What to add

Two optional fields on each form document (`youthCampForms`), **not** inside `schema`:

| Field | Type | Meaning |
|---|---|---|
| `opensAt` | Date or `null` | Registration starts at this moment. `null` means as soon as the form is published. |
| `closesAt` | Date or `null` | Registration stops at this moment. `null` means it stays open until someone clicks Close. |

Store them in UTC and send them as ISO 8601 strings with a timezone (e.g. `"2026-12-20T23:59:00.000Z"`).

### Registration state (computed, never stored)

Add a computed `registrationState` to every form response, from `status`, `opensAt`, `closesAt` and the
current time:

| `registrationState` | When |
|---|---|
| `"draft"` | `status` is `draft` |
| `"scheduled"` | `status` is `published` and now < `opensAt` |
| `"open"` | `status` is `published`, and (`opensAt` is null or now ≥ `opensAt`), and (`closesAt` is null or now < `closesAt`) |
| `"ended"` | `status` is `published` and now ≥ `closesAt` |
| `"closed"` | `status` is `closed` |

`status` keeps its current meaning: it only changes when someone clicks Publish, Close or Unpublish. A form whose
deadline has passed stays `published` with `registrationState: "ended"`, so nothing needs a scheduled job, and
the publish-closes-other-forms rule is unchanged.

## Staff endpoints (`/api/v1/admin/forms`, edit roles)

### New: `PUT /:formId/:year/schedule`

Body:

```json
{ "opensAt": "2026-11-01T08:00:00.000Z", "closesAt": "2026-12-20T23:59:00.000Z", "version": 7 }
```

- Send `null` to clear either date. Both keys are required (send the current value to leave one unchanged).
- `version` works like `PUT /:formId/:year`: 409 with `currentVersion`, `updatedBy` and `updatedAt` if someone
  saved since. A successful change increments `version` and sets `updatedBy`.
- Validation (400 with `errors: [{ path, message }]`, paths `opensAt` / `closesAt`):
  - each value is a valid ISO date or `null`;
  - if both are set, `closesAt` is after `opensAt`;
  - `closesAt` can't be in the past, to prevent ending registration by accident. (Use Close to stop now.)
- Response: the full form, as `GET /:formId/:year`.
- Allowed for any status. Setting dates on a draft is how staff prepare next year's form before publishing it.

### Changes to existing responses

Add `opensAt`, `closesAt` and `registrationState` to:

- `GET /?formId=…` (each summary)
- `GET /:formId/:year`
- the `data` of `POST /:formId/:year/publish`, `/close`, `/unpublish` and `PUT /:formId/:year`

### Publishing with a past deadline

`POST /:formId/:year/publish` when `closesAt` is in the past: 400 with
`errors: [{ path: "closesAt", message: "The closing date has passed. Change or clear it before publishing." }]`.
This also covers reopening a closed form whose old deadline is still set.

## Public endpoints (`/api/camp`, no auth)

### `GET /get-questions/:year/camp-registration`

- `registrationState: "open"`: 200 as today, with `opensAt` and `closesAt` added to `data`. The form uses `closesAt`
  to show "Registration closes 20 December".
- `"scheduled"`: 404 with `responseCode: "A04"`, `reason: "not_open_yet"` and `opensAt`.
- `"ended"`: 404 with `responseCode: "A04"`, `reason: "ended"` and `closedAt` (the `closesAt` value).
- not published (draft, closed or missing): 404 as today, with `reason: "not_published"`.

The extra `reason` and dates on the 404 let the site say "Registration opens on 1 November" or "Registration closed
on 20 December" instead of a generic message. Existing clients that only check the status code keep working.

### `POST /submit`

Accept a registration only while `registrationState` is `"open"`, judged by the server's clock when the request
arrives. Otherwise return the same 404 body as `get-questions` (`reason`, plus `opensAt` or `closedAt`).

## Templates and copying

- `POST /` (create) starts with `opensAt` and `closesAt` set to `null`, including when copying a previous year:
  last year's dates would always be in the past.
- `save-as-template` doesn't include the dates.

## Docs and tests

- Update `docs/form-builder-api.md`: the two fields, `registrationState`, the schedule endpoint, the new 404 bodies.
- Tests for: each `registrationState` at the boundaries (exactly at `opensAt` and `closesAt`), submit rejected after
  `closesAt`, schedule validation (order, past `closesAt`, bad dates), 409 on a stale `version`, publishing with a
  past `closesAt`, and copying a form clears its dates.

## Optional, for later: camp dates

To list camp under "Upcoming events" with its dates (and use them in emails), add `eventStartsOn` and `eventEndsOn`
(`YYYY-MM-DD`, both optional) to the same document, set through the same schedule endpoint and returned in the same
places, including the public `get-questions` data. Not needed for the closing-date feature.
