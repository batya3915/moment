# Yandex Cloud Function

This directory contains the backend source for the Moment HTTP function. Upload
the contents of `backend/` as the function source, use `index.handler` as the
entry point, and select a Node.js 18+ runtime.

## Required environment variables

- `KV_BUCKET`, `KV_ACCESS_KEY`, `KV_SECRET_KEY`
- `YOOKASSA_SHOP_ID`, `YOOKASSA_SECRET_KEY`
- `TG_BOT_TOKEN`, `TG_WEBHOOK_SECRET` when Telegram Stars payments are enabled

Optional configuration:

- `YOOKASSA_PRICE_RUB` (default `149`)
- `STARS_PRICE` (default `100`)
- `KV_ENDPOINT`, `KV_REGION`, `RETURN_URL`

Set `TG_WEBHOOK_SECRET` to a new random value in the function's environment, then
configure the Telegram webhook with the same value as Telegram's
`secret_token`. Do not put bot tokens, YooKassa keys, or storage credentials in
the frontend or commit them to the repository.

The function keeps payment and secret records in Object Storage. PRO status is
written only after YooKassa confirms a successful payment belonging to the
account that created it, or after a Telegram webhook with a valid secret reports
a matching Stars payment.

The browser stores a random anonymous account ID for web payments. Treat it as a
bearer identifier; clearing browser storage loses access to that account. The
static frontend still runs locally, so this protects server-backed actions and
the authoritative payment state, not against a user modifying their own browser
to change local UI behavior.

## Local checks

Run the backend regression tests with:

```sh
node --test backend/index.test.js
```
