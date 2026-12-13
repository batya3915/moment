# Yandex Cloud Function

This directory contains the backend source for the Moment HTTP function. Upload
the contents of `backend/` as the function source, use `index.handler` as the
entry point, and select a Node.js 18+ runtime.

## Required environment variables

- `KV_BUCKET`, `KV_ACCESS_KEY`, `KV_SECRET_KEY`
- `YOOKASSA_SHOP_ID`, `YOOKASSA_SECRET_KEY`
- `RESEND_API_KEY`, `AUTH_FROM_EMAIL`, `SESSION_SECRET` for email sign-in

Optional configuration:

- `YOOKASSA_PRICE_RUB` (default `149`)
- `TG_BOT_TOKEN`, `TG_WEBHOOK_SECRET`, `STARS_PRICE` only when Telegram Stars payments are enabled
- `KV_ENDPOINT`, `KV_REGION`, `RETURN_URL`

Verify the sender domain/address in Resend and use it as `AUTH_FROM_EMAIL`.
Generate a long random `SESSION_SECRET`. Do not put API keys, session secrets,
YooKassa keys, or storage credentials in the frontend or commit them to the
repository.

Email codes expire after 10 minutes and are limited to five verification
attempts. Sending is rate-limited per email and source IP. Successful sign-in
creates a 30-day server-side session. If browser storage is cleared, users can
sign in again with the same verified email to recover their account on another
device.

The function keeps account, session, payment, and secret records in Object
Storage. PRO status is written only after YooKassa confirms a successful
payment belonging to the account that created it, or after a Telegram webhook
with a valid secret reports a matching Stars payment.

Before users link an email, their guest account is identified by a random
browser-generated ID; clearing browser storage can lose access to that guest
account. Encourage users to link their email before purchase. The static
frontend can still be modified locally, so this protects server-backed actions
and authoritative entitlements, not cosmetic UI changes in a user's browser.

## Email provider setup

1. Create a Resend account and verify the sender domain.
2. Create an API key with permission to send email.
3. Configure `RESEND_API_KEY`, `AUTH_FROM_EMAIL`, and `SESSION_SECRET` in the
   Yandex Cloud Function environment.
4. Publish a new function version and test requesting and verifying a code.

## Local checks

Run the backend regression tests with:

```sh
node --test backend/index.test.js
```
