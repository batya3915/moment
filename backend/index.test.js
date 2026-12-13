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

const { handler } = require('./index');
const objects = new Map();
let createdPayment;
let requestedYooKassaAmount;
let verifiedYooKassaAmount;

global.fetch = async (input, options = {}) => {
  const url = new URL(input);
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

test.beforeEach(() => {
  objects.clear();
  createdPayment = null;
  requestedYooKassaAmount = null;
  verifiedYooKassaAmount = '149.00';
});

test('requires a valid account id and uses the server configured payment amount', async () => {
  const invalid = await request('create-payment', { body: { userId: 'somebody', amount: 1 } });
  assert.equal(invalid.statusCode, 400);
  const numericId = await request('create-payment', { body: { userId: '123456789' } });
  assert.equal(numericId.statusCode, 400);

  const accountId = 'acct_' + 'a'.repeat(48);
  const result = await request('create-payment', { body: { userId: accountId, amount: 1 } });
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
  await request('create-payment', { body: { userId: accountId } });

  const wrongOwner = await request('check-payment', {
    query: { paymentId: 'payment-123', userId: 'acct_' + 'c'.repeat(48) }
  });
  assert.equal((await body(wrongOwner)).paid, false);

  const verified = await request('check-payment', {
    query: { paymentId: 'payment-123', userId: accountId }
  });
  assert.equal((await body(verified)).paid, true);

  const status = await request('check-status', { body: { userId: accountId } });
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
