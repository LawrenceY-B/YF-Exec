# Request: exec sign-up with approval

**From:** the yf-exec frontend
**For:** YFExec-backend

The frontend now has an exec sign-up flow: `/admin/sign-up` → verification email → `/admin/verify` →
"waiting for approval" → a super admin approves on `/admin/users`. Registration, verification, the users list
and role changes already exist. These changes make the flow work end to end.

## 1. Verification link opens the frontend (required)

The verification email links to the API (`/api/v1/admin/auth/verify?…`), so people see raw JSON.

- Add a `FRONTEND_URL` env var (production: `https://lic-youth.vercel.app`; add it to `render.yaml`).
- `verificationUrl(token, userid)` returns `${FRONTEND_URL}/admin/verify?token=…&userid=…`.
  Keep the current API URL as the fallback when `FRONTEND_URL` isn't set.
- The frontend page calls the existing `GET /api/v1/admin/auth/verify?token=…&userid=…` and shows the result.

## 2. Consistent verify responses (small)

`GET /verify` for an already-verified account returns **400** with `success: true`. Please return
**200** with `{ success: true, message: "User Already Verified", data: { alreadyVerified: true } }`
(and `alreadyVerified: false` on a fresh verification). Errors stay 400 with `success: false`.

## 3. Unverified accounts can't request sign-in codes (small)

`POST /signin-email` and `POST /signin-phone` send codes to unverified accounts. Return **400** with
`{ success: false, reason: "not_verified", message: "Verify your email first. We've sent you a new link." }`
and send a fresh verification email at the same time, so someone who lost the first email can recover.

## 4. Sign-up date in the users list (small)

`GET /getusers` selects `name email phone user_id role isVerified`. Please also return `createdAt`
(add `timestamps: true` to the user schema if it isn't there; existing users can have it missing) so
the approval list can show "signed up 2 days ago" and put the newest requests first.

## Optional

- Email the super admin(s) when a newly verified account is waiting for approval.
- Email the person when they're approved ("You now have exec access. Sign in at …/admin/sign-in").

## Docs and tests

Document `FRONTEND_URL`, the verify response, and the `not_verified` sign-in error in the auth docs, with tests for
each.
