'use strict';

const crypto = require('crypto');

const ENV = {
  TG_TOKEN: process.env.TG_BOT_TOKEN || process.env.BOT_TOKEN || '',
  TG_WEBHOOK_SECRET: process.env.TG_WEBHOOK_SECRET || '',
  KV_BUCKET: process.env.KV_BUCKET || '',
  KV_KEY: process.env.KV_ACCESS_KEY || '',
  KV_SECRET: process.env.KV_SECRET_KEY || '',
  KV_HOST: process.env.KV_ENDPOINT || 'storage.yandexcloud.net',
  KV_REGION: process.env.KV_REGION || 'ru-central1',
  YK_SHOP: process.env.YOOKASSA_SHOP_ID || process.env.SHOP_ID || process.env.SHOPID || '',
  YK_SECRET: process.env.YOOKASSA_SECRET_KEY || process.env.SECRET_KEY || process.env.SHOP_SECRET || '',
  YK_PRICE_RUB: Number(process.env.YOOKASSA_PRICE_RUB || '149'),
  RESEND_API_KEY: process.env.RESEND_API_KEY || '',
  AUTH_FROM_EMAIL: process.env.AUTH_FROM_EMAIL || '',
  SESSION_SECRET: process.env.SESSION_SECRET || '',
  RETURN_URL: process.env.RETURN_URL || 'https://batya3915.github.io/moment/',
  STARS_PRICE: Number(process.env.STARS_PRICE || '100')
};

const hasKV = () => !!(ENV.KV_BUCKET && ENV.KV_KEY && ENV.KV_SECRET);
const envReport = () => ({
  tg: !!ENV.TG_TOKEN,
  tgWebhook: !!ENV.TG_WEBHOOK_SECRET,
  kv: hasKV(),
  yk: !!(ENV.YK_SHOP && ENV.YK_SECRET),
  emailAuth: !!(ENV.RESEND_API_KEY && ENV.AUTH_FROM_EMAIL && ENV.SESSION_SECRET),
  stars: ENV.STARS_PRICE
});

function resp(statusCode, body) {
  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Telegram-Bot-Api-Secret-Token',
      'Access-Control-Allow-Methods': 'GET,POST,OPTIONS'
    },
    body: JSON.stringify(body)
  };
}

function sha(value) {
  return crypto.createHash('sha256').update(value, 'utf8').digest('hex');
}

function hmac(key, message) {
  return crypto.createHmac('sha256', key).update(message, 'utf8').digest();
}

function safeEqualHex(left, right) {
  if (!/^[\da-f]{64}$/i.test(left || '') || !/^[\da-f]{64}$/i.test(right || '')) return false;
  return crypto.timingSafeEqual(Buffer.from(left, 'hex'), Buffer.from(right, 'hex'));
}

function validateUserId(value) {
  if (typeof value !== 'string' || value.length > 100) return null;
  if (/^acct_[\da-f]{48}$/i.test(value)) return value;
  return null;
}

function requireKV() {
  if (!hasKV()) throw new Error('KV storage is not configured');
}

async function kvReq(method, key, body) {
  requireKV();
  const date = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const stamp = date.slice(0, 8);
  const path = '/' + encodeURIComponent(ENV.KV_BUCKET) + '/' + key.split('/').map(encodeURIComponent).join('/');
  const hash = sha(body || '');
  const signedHeaders = 'host;x-amz-content-sha256;x-amz-date';
  const canonicalHeaders = 'host:' + ENV.KV_HOST + '\nx-amz-content-sha256:' + hash + '\nx-amz-date:' + date + '\n';
  const canonical = method + '\n' + path + '\n\n' + canonicalHeaders + '\n' + signedHeaders + '\n' + hash;
  const scope = stamp + '/' + ENV.KV_REGION + '/s3/aws4_request';
  const stringToSign = 'AWS4-HMAC-SHA256\n' + date + '\n' + scope + '\n' + sha(canonical);
  const signingKey = hmac(hmac(hmac(hmac('AWS4' + ENV.KV_SECRET, stamp), ENV.KV_REGION), 's3'), 'aws4_request');
  const signature = crypto.createHmac('sha256', signingKey).update(stringToSign, 'utf8').digest('hex');
  const authorization = 'AWS4-HMAC-SHA256 Credential=' + ENV.KV_KEY + '/' + scope +
    ', SignedHeaders=' + signedHeaders + ', Signature=' + signature;
  return fetch('https://' + ENV.KV_HOST + path, {
    method,
    headers: {
      'x-amz-date': date,
      'x-amz-content-sha256': hash,
      Authorization: authorization
    },
    body: body || undefined
  });
}

async function kvGet(key) {
  const response = await kvReq('GET', key);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error('KV read failed');
  return response.json();
}

async function kvPut(key, value) {
  const response = await kvReq('PUT', key, JSON.stringify(value));
  if (!response.ok) throw new Error('KV write failed');
}

async function kvDelete(key) {
  const response = await kvReq('DELETE', key);
  if (!response.ok && response.status !== 404) throw new Error('KV delete failed');
}

function emailKey(email) {
  return sha(email.trim().toLowerCase());
}

function sessionHash(token) {
  return crypto.createHash('sha256').update(token, 'utf8').digest('hex');
}

async function authenticatedUser(event, body, query) {
  const authorization = header(event, 'Authorization');
  if (authorization) {
    const match = /^Bearer ([A-Za-z0-9_-]{40,100})$/.exec(authorization);
    if (!match) return { error: 401 };
    const session = await kvGet('sessions/' + sessionHash(match[1]));
    if (!session || session.expiresAt <= Date.now()) return { error: 401 };
    const requestedUserId = body.userId || query.userId;
    if (requestedUserId && requestedUserId !== session.userId) return { error: 403 };
    return { userId: session.userId, email: session.email, sessionToken: match[1] };
  }

  const userId = validateUserId(body.userId || query.userId);
  if (!userId) return { error: 401 };
  if (await kvGet('users/' + userId)) return { error: 401 };
  return { userId, email: null, sessionToken: null };
}

async function sendLoginCode(email, code) {
  if (!ENV.RESEND_API_KEY || !ENV.AUTH_FROM_EMAIL) {
    throw new Error('Email authentication is not configured');
  }
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + ENV.RESEND_API_KEY,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      from: ENV.AUTH_FROM_EMAIL,
      to: [email],
      subject: 'Код входа в Момент',
      text: 'Код входа: ' + code + '\n\nКод действует 10 минут. Если вы не запрашивали вход, проигнорируйте это письмо.'
    })
  });
  if (!response.ok) throw new Error('Email delivery failed');
}

async function issueSession(userId, email) {
  const token = crypto.randomBytes(32).toString('base64url');
  const expiresAt = Date.now() + 30 * 86400000;
  await kvPut('sessions/' + sessionHash(token), { userId, email, expiresAt });
  return { sessionToken: token, userId, email, expiresAt };
}

function tgUser(initData) {
  try {
    const params = new URLSearchParams(initData || '');
    const suppliedHash = params.get('hash');
    if (!suppliedHash || !ENV.TG_TOKEN) return null;

    const pairs = [];
    params.forEach((value, key) => {
      if (key !== 'hash') pairs.push(key + '=' + value);
    });
    pairs.sort();
    const secret = crypto.createHmac('sha256', 'WebAppData').update(ENV.TG_TOKEN).digest();
    const expectedHash = crypto.createHmac('sha256', secret).update(pairs.join('\n')).digest('hex');
    if (!safeEqualHex(suppliedHash, expectedHash)) return null;

    const authDate = Number(params.get('auth_date'));
    const now = Math.floor(Date.now() / 1000);
    if (!Number.isInteger(authDate) || authDate > now + 60 || now - authDate > 86400) return null;
    const user = JSON.parse(params.get('user') || 'null');
    return user && user.id ? user : null;
  } catch (error) {
    return null;
  }
}

function validPrice(value, expected) {
  const amount = value && Number(value.value);
  return Number.isFinite(amount) && amount === expected;
}

async function ykCreate(userId) {
  if (!ENV.YK_SHOP || !ENV.YK_SECRET) throw new Error('YooKassa is not configured');
  if (!Number.isFinite(ENV.YK_PRICE_RUB) || ENV.YK_PRICE_RUB <= 0) throw new Error('Invalid YooKassa price');
  const idempotenceKey = crypto.randomUUID();
  const authorization = 'Basic ' + Buffer.from(ENV.YK_SHOP + ':' + ENV.YK_SECRET).toString('base64');
  const response = await fetch('https://api.yookassa.ru/v3/payments', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Idempotence-Key': idempotenceKey,
      Authorization: authorization
    },
    body: JSON.stringify({
      amount: { value: ENV.YK_PRICE_RUB.toFixed(2), currency: 'RUB' },
      capture: true,
      confirmation: { type: 'redirect', return_url: ENV.RETURN_URL },
      metadata: { userId },
      description: 'PRO Момент'
    })
  });
  if (!response.ok) throw new Error('YooKassa payment creation failed');
  const payment = await response.json();
  if (!payment.id || !payment.confirmation || !payment.confirmation.confirmation_url) {
    throw new Error('YooKassa returned an invalid payment');
  }
  await kvPut('payments/' + payment.id, { userId, status: 'pending', createdAt: Date.now() });
  return { paymentId: payment.id, confirmationUrl: payment.confirmation.confirmation_url };
}

async function ykCheck(paymentId, userId) {
  const mapping = await kvGet('payments/' + paymentId);
  if (!mapping || mapping.userId !== userId) return false;
  if (!ENV.YK_SHOP || !ENV.YK_SECRET) throw new Error('YooKassa is not configured');
  const authorization = 'Basic ' + Buffer.from(ENV.YK_SHOP + ':' + ENV.YK_SECRET).toString('base64');
  const response = await fetch('https://api.yookassa.ru/v3/payments/' + encodeURIComponent(paymentId), {
    headers: { Authorization: authorization }
  });
  if (!response.ok) throw new Error('YooKassa payment check failed');
  const payment = await response.json();
  const verified = payment.status === 'succeeded' &&
    payment.metadata && payment.metadata.userId === userId &&
    payment.amount && payment.amount.currency === 'RUB' &&
    validPrice(payment.amount, ENV.YK_PRICE_RUB);
  if (verified) {
    await kvPut('paid/' + userId, { paid: true, provider: 'yookassa', paymentId, ts: Date.now() });
    await kvPut('payments/' + paymentId, { userId, status: 'succeeded', updatedAt: Date.now() });
  }
  return verified;
}

async function tgCall(method, payload) {
  if (!ENV.TG_TOKEN) throw new Error('Telegram bot is not configured');
  const response = await fetch('https://api.telegram.org/bot' + ENV.TG_TOKEN + '/' + method, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload || {})
  });
  if (!response.ok) throw new Error('Telegram API request failed');
  const result = await response.json();
  if (!result.ok) throw new Error('Telegram API rejected the request');
  return result;
}

async function tgInvoice(userId) {
  if (!Number.isInteger(ENV.STARS_PRICE) || ENV.STARS_PRICE <= 0) {
    throw new Error('Invalid Telegram Stars price');
  }
  const result = await tgCall('createInvoiceLink', {
    title: 'PRO Момент',
    description: 'PRO-функции и безлимит секретных открыток',
    payload: JSON.stringify({ uid: userId, kind: 'pro' }),
    provider_token: '',
    currency: 'XTR',
    prices: [{ label: 'PRO Момент', amount: ENV.STARS_PRICE }]
  });
  return result.result;
}

async function handleUpdate(update) {
  if (update.pre_checkout_query) {
    const query = update.pre_checkout_query;
    let payload;
    try {
      payload = JSON.parse(query.invoice_payload || '{}');
    } catch (error) {
      payload = {};
    }
    const valid = payload.kind === 'pro' &&
      /^\d{1,20}$/.test(String(payload.uid || '')) &&
      String(payload.uid) === String(query.from.id) &&
      query.currency === 'XTR' &&
      query.total_amount === ENV.STARS_PRICE;
    await tgCall('answerPreCheckoutQuery', {
      pre_checkout_query_id: query.id,
      ok: valid,
      error_message: valid ? undefined : 'Invalid invoice'
    });
    return;
  }
  const message = update.message;
  if (!message) return;
  const command = message.text || '';
  const telegramId = String(message.from && message.from.id || '');
  if (command === '/start') {
    await tgCall('sendMessage', {
      chat_id: message.chat.id,
      text: 'Привет! Открой мини-приложение кнопкой меню. Первая секретная открытка — бесплатно.'
    });
    return;
  }
  if (command === '/paysupport') {
    const record = telegramId ? await kvGet('paid/' + telegramId) : null;
    await tgCall('sendMessage', {
      chat_id: message.chat.id,
      text: record
        ? 'Твоя оплата: ' + record.stars + ' Stars, чек ' + record.charge + '. Опиши проблему — при необходимости оформим возврат.'
        : 'Опиши, что случилось с оплатой: дата, сумма, что не открылось.'
    });
    return;
  }
  if (command === '/refund') {
    const record = telegramId ? await kvGet('paid/' + telegramId) : null;
    if (!record || !record.charge) {
      await tgCall('sendMessage', {
        chat_id: message.chat.id,
        text: 'Не нашёл оплату для возврата. Напиши /paysupport — разберёмся.'
      });
      return;
    }
    try {
      await tgCall('refundStarPayment', {
        user_id: message.from.id,
        telegram_payment_charge_id: record.charge
      });
      await kvPut('paid/' + telegramId, { paid: false, refunded: true, ts: Date.now() });
      await tgCall('sendMessage', {
        chat_id: message.chat.id,
        text: 'Возврат выполнен, Stars вернулись на баланс.'
      });
    } catch (error) {
      await tgCall('sendMessage', {
        chat_id: message.chat.id,
        text: 'Возврат не прошёл автоматически. Напиши /paysupport — разберёмся.'
      });
    }
    return;
  }
  if (!message.successful_payment) return;
  const payment = message.successful_payment;
  let payload;
  try {
    payload = JSON.parse(payment.invoice_payload || '{}');
  } catch (error) {
    payload = {};
  }
  const userId = String(message.from && message.from.id || '');
  if (payload.kind !== 'pro' || String(payload.uid) !== userId ||
      payment.currency !== 'XTR' || payment.total_amount !== ENV.STARS_PRICE ||
      !payment.telegram_payment_charge_id) {
    throw new Error('Invalid Telegram Stars payment update');
  }
  await kvPut('paid/' + userId, {
    paid: true,
    provider: 'telegram-stars',
    stars: payment.total_amount,
    charge: payment.telegram_payment_charge_id,
    ts: Date.now()
  });
  await tgCall('sendMessage', {
    chat_id: message.chat.id,
    text: '⭐ Оплата получена, PRO открыт. Спасибо!'
  });
}

function bodyOf(event) {
  let body = event && event.body;
  if (!body) return null;
  if (event.isBase64Encoded) {
    try {
      body = Buffer.from(body, 'base64').toString('utf8');
    } catch (error) {
      return null;
    }
  }
  try {
    return JSON.parse(body);
  } catch (error) {
    return null;
  }
}

function header(event, name) {
  const headers = event && event.headers || {};
  const key = Object.keys(headers).find((candidate) => candidate.toLowerCase() === name.toLowerCase());
  return key ? headers[key] : '';
}



async function handler(event) {
  if (event && event.httpMethod === 'OPTIONS') return resp(204, {});
  const query = event && event.queryStringParameters || {};
  const body = bodyOf(event) || {};

  if (body.update_id !== undefined) {
    if (!ENV.TG_WEBHOOK_SECRET) return resp(503, { error: 'Telegram webhook secret is not configured' });
    if (header(event, 'X-Telegram-Bot-Api-Secret-Token') !== ENV.TG_WEBHOOK_SECRET) {
      return resp(401, { error: 'Unauthorized webhook' });
    }
    try {
      await handleUpdate(body);
      return resp(200, { ok: true });
    } catch (error) {
      return resp(400, { error: 'Invalid or unprocessed Telegram update' });
    }
  }

  const action = query.action || body.action || '';
  if (action === 'ping') return resp(200, { ok: true, env: envReport() });

  try {
    if (action === 'auth-request') {
      const email = String(body.email || '').trim().toLowerCase();
      const userId = validateUserId(body.userId);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 || !userId) {
        return resp(400, { error: 'Укажи корректный email' });
      }
      if (!ENV.SESSION_SECRET) throw new Error('Email authentication is not configured');

      const digest = emailKey(email);
      const rateKey = 'auth-rate/' + digest;
      const previous = await kvGet(rateKey);
      const now = Date.now();
      const sourceIp = event && event.requestContext && event.requestContext.identity &&
        event.requestContext.identity.sourceIp;
      if (sourceIp) {
        const ipKey = 'auth-ip-rate/' + sha(sourceIp);
        const ipRate = await kvGet(ipKey);
        if (ipRate && now - ipRate.windowStart < 3600000 && ipRate.count >= 10) {
          return resp(429, { error: 'Слишком много запросов с этого устройства. Попробуй позже' });
        }
        await kvPut(ipKey, {
          windowStart: ipRate && now - ipRate.windowStart < 3600000 ? ipRate.windowStart : now,
          count: ipRate && now - ipRate.windowStart < 3600000 ? ipRate.count + 1 : 1
        });
      }
      if (previous && now - previous.lastSentAt < 60000) {
        return resp(429, { error: 'Подожди минуту перед повторным запросом' });
      }
      if (previous && now - previous.windowStart < 3600000 && previous.count >= 5) {
        return resp(429, { error: 'Достигнут лимит запросов. Попробуй позже' });
      }

      const code = String(crypto.randomInt(10000000, 100000000));
      const challenge = {
        email,
        userId,
        codeHash: hmac(ENV.SESSION_SECRET, digest + ':' + code).toString('hex'),
        attempts: 0,
        expiresAt: now + 10 * 60000
      };
      await kvPut('auth-challenges/' + digest, challenge);
      await kvPut(rateKey, {
        windowStart: previous && now - previous.windowStart < 3600000 ? previous.windowStart : now,
        count: previous && now - previous.windowStart < 3600000 ? previous.count + 1 : 1,
        lastSentAt: now
      });
      try {
        await sendLoginCode(email, code);
      } catch (error) {
        await kvDelete('auth-challenges/' + digest);
        throw error;
      }
      return resp(200, { ok: true });
    }

    if (action === 'auth-verify') {
      const email = String(body.email || '').trim().toLowerCase();
      const code = String(body.code || '').trim();
      const candidateUserId = validateUserId(body.userId);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 ||
          !/^\d{8}$/.test(code) || !candidateUserId) {
        return resp(400, { error: 'Проверь email и код' });
      }
      if (!ENV.SESSION_SECRET) throw new Error('Email authentication is not configured');

      const digest = emailKey(email);
      const challenge = await kvGet('auth-challenges/' + digest);
      if (!challenge || challenge.expiresAt <= Date.now()) {
        return resp(400, { error: 'Код истёк. Запроси новый' });
      }
      if (challenge.attempts >= 5) {
        await kvDelete('auth-challenges/' + digest);
        return resp(429, { error: 'Слишком много попыток. Запроси новый код' });
      }
      const codeHash = hmac(ENV.SESSION_SECRET, digest + ':' + code).toString('hex');
      if (!safeEqualHex(challenge.codeHash, codeHash)) {
        challenge.attempts += 1;
        await kvPut('auth-challenges/' + digest, challenge);
        return resp(400, { error: 'Неверный код' });
      }

      const existing = await kvGet('email-index/' + digest);
      const userId = existing ? existing.userId : challenge.userId;
      const linkedEmail = await kvGet('users/' + userId);
      if (linkedEmail && linkedEmail.email !== email) {
        await kvDelete('auth-challenges/' + digest);
        return resp(409, { error: 'Этот аккаунт уже связан с другим email' });
      }
      await kvPut('email-index/' + digest, { userId, email });
      await kvPut('users/' + userId, { email, linkedAt: linkedEmail ? linkedEmail.linkedAt : Date.now() });
      await kvDelete('auth-challenges/' + digest);
      return resp(200, await issueSession(userId, email));
    }

    if (action === 'auth-status') {
      const authorization = header(event, 'Authorization');
      const match = /^Bearer ([A-Za-z0-9_-]{40,100})$/.exec(authorization || '');
      if (!match) return resp(401, { error: 'Войди в аккаунт' });
      const session = await kvGet('sessions/' + sessionHash(match[1]));
      if (!session || session.expiresAt <= Date.now()) return resp(401, { error: 'Сессия истекла' });
      return resp(200, { userId: session.userId, email: session.email, expiresAt: session.expiresAt });
    }

    if (action === 'auth-logout') {
      const authorization = header(event, 'Authorization');
      const match = /^Bearer ([A-Za-z0-9_-]{40,100})$/.exec(authorization || '');
      if (!match) return resp(401, { error: 'Войди в аккаунт' });
      await kvDelete('sessions/' + sessionHash(match[1]));
      return resp(200, { ok: true });
    }

    if (action === 'create-payment') {
      const account = await authenticatedUser(event, body, query);
      if (account.error) return resp(account.error, { error: 'Войди в аккаунт для оплаты' });
      if (!account.email) return resp(401, { error: 'Подтверди email перед оплатой' });
      const userId = account.userId;
      return resp(200, await ykCreate(userId));
    }

    if (action === 'check-payment') {
      const paymentId = String(query.paymentId || body.paymentId || '');
      const account = await authenticatedUser(event, body, query);
      if (account.error) return resp(account.error, { paid: false, error: 'Войди в аккаунт' });
      const userId = account.userId;
      if (!/^[A-Za-z0-9_-]{1,100}$/.test(paymentId) || !userId) {
        return resp(400, { paid: false, error: 'Invalid payment details' });
      }
      const paid = await ykCheck(paymentId, userId);
      return resp(200, { paid, status: paid ? 'succeeded' : 'pending' });
    }

    if (action === 'check-status') {
      const initData = body.initData || query.initData || '';
      const telegramUser = initData ? tgUser(initData) : null;
      const account = initData
        ? { userId: telegramUser ? String(telegramUser.id) : null, error: telegramUser ? null : 401 }
        : await authenticatedUser(event, body, query);
      if (account.error || !account.userId) return resp(account.error || 401, { error: 'Войди в аккаунт' });
      const userId = account.userId;
      const paid = await kvGet('paid/' + userId);
      const free = await kvGet('free/' + userId);
      return resp(200, { paid: !!(paid && paid.paid), freeUsed: !!free });
    }

    if (action === 'save-secret') {
      const initData = body.initData || query.initData || '';
      const telegramUser = initData ? tgUser(initData) : null;
      const account = initData
        ? { userId: telegramUser ? String(telegramUser.id) : null, error: telegramUser ? null : 401 }
        : await authenticatedUser(event, body, query);
      if (account.error || !account.userId) return resp(account.error || 401, { error: 'Войди в аккаунт' });
      const userId = account.userId;
      const data = body.data;
      if (!data || typeof data.n !== 'string' || typeof data.t !== 'string' ||
          data.n.length > 60 || data.t.length > 600 ||
          !Number.isInteger(data.s) || data.s < 0 || data.s > 7 ||
          !['timer', 'date', undefined].includes(data.m) ||
          (data.m === 'date' && (!Number.isFinite(data.at) || data.at <= 0)) ||
          ![undefined, 'none', 'typewriter', 'wave', 'fade'].includes(data.a) ||
          ![undefined, 'none', 'confetti', 'stars', 'hearts'].includes(data.e) ||
          ![undefined, 'none', 'soft', 'festive', 'classic'].includes(data.mu) ||
          (data.m !== 'date' && (!Number.isInteger(data.d) || data.d < 3 || data.d > 3600))) {
        return resp(400, { error: 'Invalid secret payload' });
      }
      const paid = await kvGet('paid/' + userId);
      const isPaid = !!(paid && paid.paid);
      if (!isPaid) {
        const free = await kvGet('free/' + userId);
        if (free) return resp(403, { error: 'Free secret already used' });
        const validTimer = data.m !== 'date' && Number.isInteger(data.d) && data.d > 0 && data.d <= 5;
        const validDate = data.m === 'date' && Number.isFinite(data.at) &&
          data.at > Date.now() && data.at - Date.now() <= 86400000;
        const validFreeAnimation = !data.a || data.a === 'none' || data.a === 'typewriter';
        const validFreeEffect = !data.e || data.e === 'none' || data.e === 'confetti';
        if ((!validTimer && !validDate) || !validFreeAnimation || !validFreeEffect) {
          return resp(403, { error: 'PRO features require an active entitlement' });
        }
      }
      const token = crypto.randomBytes(24).toString('base64url');
      await kvPut('secrets/' + token, {
        data,
        owner: userId,
        unlockAt: data.m === 'date' ? data.at : null,
        expiresAt: Date.now() + 90 * 86400000
      });
      if (!isPaid) await kvPut('free/' + userId, { ts: Date.now() });
      return resp(200, { token });
    }

    if (action === 'get-secret') {
      const token = String(query.token || body.token || '');
      if (!/^[\w-]{1,128}$/.test(token)) return resp(400, { error: 'Invalid secret token' });
      const secret = await kvGet('secrets/' + token);
      if (!secret || (secret.expiresAt && secret.expiresAt <= Date.now())) {
        return resp(404, { error: 'Secret not found' });
      }
      if (!secret.unlockAt) {
        secret.unlockAt = secret.data.m === 'date' && Number.isFinite(secret.data.at)
          ? secret.data.at
          : Date.now() + Math.max(3, Number(secret.data.d) || 5) * 1000;
        await kvPut('secrets/' + token, secret);
      }
      if (secret.unlockAt > Date.now()) {
        return resp(200, {
          locked: true,
          unlockAt: secret.unlockAt,
          data: {
            m: secret.data.m || 'timer',
            d: secret.data.d,
            at: secret.data.at,
            s: secret.data.s || 0
          }
        });
      }
      return resp(200, { data: secret.data });
    }

    if (action === 'stars-invoice' || action === 'tg-invoice') {
      const user = tgUser(body.initData || query.initData || '');
      if (!user) return resp(401, { error: 'Telegram authentication failed' });
      const invoiceLink = await tgInvoice(String(user.id));
      return resp(200, { invoiceLink });
    }

    if (action === 'stars-check' || action === 'tg-check') {
      const user = tgUser(body.initData || query.initData || '');
      if (!user) return resp(401, { error: 'Telegram authentication failed' });
      const paid = await kvGet('paid/' + user.id);
      const free = await kvGet('free/' + user.id);
      return resp(200, { paid: !!(paid && paid.paid), freeUsed: !!free });
    }

    if (action === 'tg-markfree') {
      const user = tgUser(body.initData || query.initData || '');
      if (!user) return resp(401, { error: 'Telegram authentication failed' });
      await kvPut('free/' + user.id, { ts: Date.now() });
      return resp(200, { ok: true });
    }

    return resp(404, { error: 'unknown action' });
  } catch (error) {
      const unavailable = /not configured|KV (read|write) failed|YooKassa .* failed/i.test(error.message);
    return resp(unavailable ? 503 : 500, { error: unavailable ? 'Service temporarily unavailable' : 'Request failed' });
  }
}

module.exports = { handler };
