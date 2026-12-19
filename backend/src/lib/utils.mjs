import crypto from 'node:crypto';

export function json(statusCode, body) {
  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGIN || '*',
      'Access-Control-Allow-Headers': 'Content-Type,Authorization',
      'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS'
    },
    body: JSON.stringify(body)
  };
}

export function ok(body = {}) { return json(200, body); }
export function created(body = {}) { return json(201, body); }

export function badRequest(message) { return json(400, { message }); }
export function unauthorized(message = 'Unauthorized') { return json(401, { message }); }
export function forbidden(message = 'Forbidden') { return json(403, { message }); }
export function notFound(message = 'Not found') { return json(404, { message }); }
export function conflict(message) { return json(409, { message }); }
export function serverError(message = 'Something went wrong') { return json(500, { message }); }

export function parseBody(event) {
  if (!event.body) return {};
  try {
    return JSON.parse(event.body);
  } catch {
    throw Object.assign(new Error('Invalid JSON body'), { statusCode: 400 });
  }
}

export function getAuth(event) {
  // API Gateway JWT authorizer (HTTP API) puts claims in requestContext.authorizer.jwt.claims
  const claims = event.requestContext?.authorizer?.jwt?.claims
    || event.requestContext?.authorizer?.claims; // REST API fallback
  if (!claims || !claims.sub) return null;
  return {
    userId: claims.sub,
    email: (claims.email || '').toLowerCase(),
    name: claims.name || claims['cognito:username'] || (claims.email ? claims.email.split('@')[0] : 'User')
  };
}

export function requireAuth(event) {
  const auth = getAuth(event);
  if (!auth) {
    const err = new Error('Authentication required');
    err.statusCode = 401;
    throw err;
  }
  return auth;
}

export function makeId(prefix = '') {
  return prefix + crypto.randomUUID();
}

export function makeInviteCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = 'SANTA-';
  for (let i = 0; i < 4; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

export function nowIso() {
  return new Date().toISOString();
}

export function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

export function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function pick(obj, keys) {
  const out = {};
  for (const k of keys) if (obj[k] !== undefined) out[k] = obj[k];
  return out;
}
