'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');

process.env.KV_BUCKET = 'test-bucket';
process.env.KV_ACCESS_KEY = 'test-access';
process.env.KV_SECRET_KEY = 'test-secret';
process.env.YOOKASSA_SHOP_ID = 'test-shop';
process.env.YOOKASSA_SECRET_KEY = 'test-yookassa-secret';
process.env.YOOKASSA_PRICE_RUB = '149';
process.env.TG_BOT_TOKEN = 'test-telegram-token';
process.env.TG_WEBHOOK_SECRET = 'test-webhook-secret';
process.env.STARS_PRICE = '100';
process.env.RESEND_API_KEY = 'test-resend-key';
process.env.AUTH_FROM_EMAIL = 'Moment <login@example.test>';
process.env.SESSION_SECRET = 'test-session-secret';

const { handler } = require('./index');
const objects = new Map();
let createdPayment;
let requestedYooKassaAmount;
let verifiedYooKassaAmount;
let sentEmailCode;

global.fetch = async (input, options = {}) => {
  const url = new URL(input);
  if (url.hostname === 'api.resend.com' && url.pathname === '/emails') {
    const request = JSON.parse(options.body);
    sentEmailCode = request.text.match(/Код входа: (\d{8})/)[1];
    return new Response(JSON.stringify({ id: 'email-123' }), { status: 200 });
  }
  if (url.hostname === 'storage.yandexcloud.net') {
    const key = url.pathname.split('/').slice(2).join('/');
    if (options.method === 'PUT') {
      objects.set(key, options.body);
      return new Response('', { status: 200 });
    }
    if (!objects.has(key)) return new Response('', { status: 404 });
    return new Response(objects.get(key), { status: 200 });
  }
  if (url.hostname === 'api.yookassa.ru' && url.pathname === '/v3/payments' && options.method === 'POST') {
    const request = JSON.parse(options.body);
    requestedYooKassaAmount = request.amount;
    createdPayment = {
      id: 'payment-123',
      metadata: request.metadata,
      confirmation: { confirmation_url: 'https://pay.example/confirm' }
    };
    return new Response(JSON.stringify(createdPayment), { status: 200 });
  }
  if (url.hostname === 'api.yookassa.ru' && url.pathname === '/v3/payments/payment-123') {
    return new Response(JSON.stringify({
      ...createdPayment,
      status: 'succeeded',
      amount: { value: verifiedYooKassaAmount, currency: 'RUB' }
    }), { status: 200 });
  }
  if (url.hostname === 'api.telegram.org') {
    return new Response(JSON.stringify({ ok: true, result: true }), { status: 200 });
  }
  throw new Error('Unexpected mocked request: ' + url.href);
};

function request(action, { method = 'POST', body = {}, query = {}, headers = {} } = {}) {
  return handler({
    httpMethod: method,
    headers,
    requestContext: { identity: { sourceIp: '127.0.0.1' } },
    queryStringParameters: { action, ...query },
    body: JSON.stringify(body)
  });
}

async function body(response) {
  return JSON.parse(response.body);
}

function telegramInitData(user) {
  const params = new URLSearchParams({
    auth_date: String(Math.floor(Date.now() / 1000)),
    user: JSON.stringify(user)
  });
  const checkString = Array.from(params.entries()).map(([key, value]) => key + '=' + value).sort().join('\n');
  const secret = crypto.createHmac('sha256', 'WebAppData').update(process.env.TG_BOT_TOKEN).digest();
  params.set('hash', crypto.createHmac('sha256', secret).update(checkString).digest('hex'));
  return params.toString();
}

function sessionHeaders(userId, email) {
  const token = crypto.randomBytes(32).toString('base64url');
  const hash = crypto.createHash('sha256').update(token).digest('hex');
  objects.set('sessions/' + hash, JSON.stringify({
    userId,
    email,
    expiresAt: Date.now() + 86400000
  }));
  return { Authorization: 'Bearer ' + token };
}

test.beforeEach(() => {
  objects.clear();
  createdPayment = null;
  requestedYooKassaAmount = null;
  verifiedYooKassaAmount = '149.00';
  sentEmailCode = null;
});

test('email login restores the same account on a different device', async () => {
  const email = 'person@example.test';
  const originalId = 'acct_' + '1'.repeat(48);
  const firstRequest = await request('auth-request', {
    body: { email, userId: originalId }
  });
  assert.equal(firstRequest.statusCode, 200);
  assert.match(sentEmailCode, /^\d{8}$/);

  const firstLogin = await request('auth-verify', {
    body: { email, code: sentEmailCode, userId: originalId }
  });
  const firstSession = await body(firstLogin);
  assert.equal(firstSession.userId, originalId);

  const digest = require('node:crypto').createHash('sha256').update(email).digest('hex');
  const limit = JSON.parse(objects.get('auth-rate/' + digest));
  limit.lastSentAt = Date.now() - 61000;
  objects.set('auth-rate/' + digest, JSON.stringify(limit));

  const otherDeviceId = 'acct_' + '2'.repeat(48);
  const secondRequest = await request('auth-request', {
    body: { email, userId: otherDeviceId }
  });
  assert.equal(secondRequest.statusCode, 200);
  const secondLogin = await request('auth-verify', {
    body: { email, code: sentEmailCode, userId: otherDeviceId }
  });
  const secondSession = await body(secondLogin);
  assert.equal(secondSession.userId, originalId);
  assert.notEqual(secondSession.sessionToken, firstSession.sessionToken);

  const status = await request('check-status', {
    headers: { Authorization: 'Bearer ' + secondSession.sessionToken },
    body: { userId: originalId }
  });
  assert.equal(status.statusCode, 200);

  const payment = await request('create-payment', {
    headers: { Authorization: 'Bearer ' + secondSession.sessionToken },
    body: { userId: originalId }
  });
  assert.equal(payment.statusCode, 200);

  const unsigned = await request('check-status', { body: { userId: originalId } });
  assert.equal(unsigned.statusCode, 401);
});

test('limits email code retries and repeat requests', async () => {
  const email = 'limited@example.test';
  const userId = 'acct_' + '3'.repeat(48);
  const sent = await request('auth-request', { body: { email, userId } });
  assert.equal(sent.statusCode, 200);

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const invalid = await request('auth-verify', {
      body: { email, code: '00000000', userId }
    });
    assert.equal(invalid.statusCode, 400);
  }
  const blocked = await request('auth-verify', {
    body: { email, code: sentEmailCode, userId }
  });
  assert.equal(blocked.statusCode, 429);

  const repeated = await request('auth-request', { body: { email, userId } });
  assert.equal(repeated.statusCode, 429);
});

test('requires a valid account id and uses the server configured payment amount', async () => {
  const invalid = await request('create-payment', { body: { userId: 'somebody', amount: 1 } });
  assert.equal(invalid.statusCode, 401);
  const numericId = await request('create-payment', { body: { userId: '123456789' } });
  assert.equal(numericId.statusCode, 401);

  const accountId = 'acct_' + 'a'.repeat(48);
  const result = await request('create-payment', {
    body: { userId: accountId, amount: 1 },
    headers: sessionHeaders(accountId, 'payer@example.test')
  });
  assert.equal(result.statusCode, 200);
  assert.deepEqual(requestedYooKassaAmount, { value: '149.00', currency: 'RUB' });
  assert.equal((await body(result)).paymentId, 'payment-123');
});

test('does not allow numeric Telegram IDs to authenticate web requests', async () => {
  const status = await request('check-status', { body: { userId: '123456789' } });
  assert.equal(status.statusCode, 401);
  const secret = await request('save-secret', {
    body: { userId: '123456789', data: { n: 'Name', t: 'Greeting', s: 0, d: 5 } }
  });
  assert.equal(secret.statusCode, 401);
});

test('payment status is only granted to the account that owns a verified payment', async () => {
  const accountId = 'acct_' + 'b'.repeat(48);
  const headers = sessionHeaders(accountId, 'payer@example.test');
  const created = await request('create-payment', { body: { userId: accountId }, headers });
  assert.equal(created.statusCode, 200);

  const otherAccountId = 'acct_' + 'c'.repeat(48);
  const otherHeaders = sessionHeaders(otherAccountId, 'other@example.test');
  const wrongOwner = await request('check-payment', {
    query: { paymentId: 'payment-123' },
    headers: otherHeaders
  });
  assert.equal((await body(wrongOwner)).paid, false);

  const verified = await request('check-payment', {
    query: { paymentId: 'payment-123' },
    headers
  });
  assert.equal(verified.statusCode, 200, verified.body);
  assert.equal((await body(verified)).paid, true, verified.body);

  const status = await request('check-status', { body: { userId: accountId }, headers });
  assert.equal((await body(status)).paid, true);
});

test('does not grant PRO when YooKassa confirms a different amount', async () => {
  const accountId = 'acct_' + 'f'.repeat(48);
  await request('create-payment', { body: { userId: accountId } });
  verifiedYooKassaAmount = '1.00';
  const result = await request('check-payment', {
    query: { paymentId: 'payment-123', userId: accountId }
  });
  assert.equal((await body(result)).paid, false);
  const status = await request('check-status', { body: { userId: accountId } });
  assert.equal((await body(status)).paid, false);
});

test('server enforces free and premium secret limits', async () => {
  const accountId = 'acct_' + 'd'.repeat(48);
  const freeSecret = { n: 'Name', t: 'Greeting', s: 0, d: 5 };
  const first = await request('save-secret', { body: { userId: accountId, data: freeSecret } });
  assert.equal(first.statusCode, 200);

  const second = await request('save-secret', { body: { userId: accountId, data: freeSecret } });
  assert.equal(second.statusCode, 403);

  const premiumAccount = 'acct_' + 'e'.repeat(48);
  const premiumSecret = { ...freeSecret, d: 30, a: 'wave' };
  const rejected = await request('save-secret', {
    body: { userId: premiumAccount, data: premiumSecret }
  });
  assert.equal(rejected.statusCode, 403);

  const { token } = await body(first);
  const loaded = await request('get-secret', { method: 'GET', query: { token } });
  const locked = await body(loaded);
  assert.equal(locked.locked, true);
  assert.equal(locked.data.t, undefined);
  assert.ok(locked.unlockAt > Date.now());

  const stored = JSON.parse(objects.get('secrets/' + token));
  stored.unlockAt = Date.now() - 1;
  objects.set('secrets/' + token, JSON.stringify(stored));
  const unlocked = await request('get-secret', { method: 'GET', query: { token } });
  assert.deepEqual((await body(unlocked)).data, freeSecret);
});

test('ignores Telegram webhook updates without the configured secret header', async () => {
  const response = await handler({
    httpMethod: 'POST',
    headers: {},
    body: JSON.stringify({ update_id: 1, message: {} })
  });
  assert.equal(response.statusCode, 401);
});

test('accepts a verified Telegram Stars payment update', async () => {
  const accountId = '123456789';
  const update = {
    update_id: 2,
    message: {
      from: { id: Number(accountId) },
      chat: { id: Number(accountId) },
      successful_payment: {
        invoice_payload: JSON.stringify({ uid: accountId, kind: 'pro' }),
        currency: 'XTR',
        total_amount: 100,
        telegram_payment_charge_id: 'charge-123'
      }
    }
  };
  const response = await handler({
    httpMethod: 'POST',
    headers: { 'X-Telegram-Bot-Api-Secret-Token': 'test-webhook-secret' },
    body: JSON.stringify(update)
  });
  assert.equal(response.statusCode, 200);

  const status = await request('check-status', {
    body: { initData: telegramInitData({ id: Number(accountId), first_name: 'Test' }) }
  });
  assert.equal((await body(status)).paid, true);
});
