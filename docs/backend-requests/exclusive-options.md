# Request: exclusive options on choice questions

**From:** the yf-exec frontend
**For:** YFExec-backend, building on `docs/form-builder-api.md` and `docs/camp-docs-api.md`

## Why

On the camp form, "On what days will you be available?" offers "All the days" plus each day. People can tick
"All the days" and a specific day together, which is contradictory and skews attendance sheets and room counts.
The same problem applies to answers like "None of the above" or "No allergies". The frontend now stops people
picking these together, but the server must enforce it too.

## Form structure

Add one optional property to fields of type `checkbox` and `multiselect`:

```jsonc
{
  "id": "availability",
  "type": "multiselect",
  "options": ["All the days", "Thu 7 Jan", "Fri 8 Jan", "Sat 9 Jan"],
  "exclusiveOptions": ["All the days"]
}
```

`exclusiveOptions`: options that must be the only answer when chosen.

### Saving a form (`PUT /:formId/:year`, `POST /validate`, create, templates)

- Keep `exclusiveOptions` (today unknown properties are dropped on save).
- Only allowed on `checkbox` and `multiselect`; drop it on other types.
- Each entry must exactly match one of the field's `options`. Otherwise return 400 with
  `errors: [{ path: "sections.S.fields.F.exclusiveOptions", message: "\"X\" isn't one of this question's options" }]`.
- No duplicates; an empty array is the same as leaving it out.
- `GET /meta`: list it among the field properties so the builder can rely on it.
- Templates and `copyFromYear` copy it like any other field property.
- Not a breaking change after registrations exist (it can be added, changed or removed at any time).

### Public form (`GET /api/camp/get-questions/...`)

Return `exclusiveOptions` on each field that has it, so the form can apply it.

## Submissions (`POST /api/camp/submit`)

For each `checkbox` / `multiselect` answer: if it contains an exclusive option and has more than one entry, reject with
**400** and `errors: [{ path: "<field id>", message: "\"All the days\" can't be combined with other answers" }]`
(using the option's text). Existing registrations are unaffected.

## Camp documents (`/api/camp/:year/docs`)

`campDays` currently drops availability options whose text mentions "all". Use `exclusiveOptions` instead:

- When the days come from the availability options (`daysSource: "availability"`), exclude the field's exclusive
  options from the day columns (fall back to the current text match only if `exclusiveOptions` is absent).
- In the attendance sheets, someone who chose an exclusive option on the availability question is **expected on
  every day**, whatever the days source is.

## Docs and tests

Update `docs/form-builder-api.md` (field properties, the submit error) and `docs/camp-docs-api.md` (days and
attendance). Tests: save keeps / validates `exclusiveOptions`; submit rejects exclusive + other; submit accepts the
exclusive option alone; attendance marks "All the days" as expected every day; renaming the option still works.
