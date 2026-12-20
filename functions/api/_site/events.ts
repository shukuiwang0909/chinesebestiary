// Pages Function for POST /api/_site/events.
// Stores one browser event in the Worker's D1 shipsite_events table.

interface D1PreparedStatementLike {
  bind(...values: unknown[]): D1PreparedStatementLike;
  run(): Promise<unknown>;
}

interface D1DatabaseLike {
  prepare(query: string): D1PreparedStatementLike;
}

interface PagesContext {
  request: Request;
  env?: Record<string, unknown>;
}

const EVENT_NAME_PATTERN = /^[a-z][a-z0-9_]{1,39}$/;
const RESERVED_EVENT_NAMES = new Set([
  'purchase',
  'refund',
  'checkout_started',
  'checkout_completed',
]);

const MAX_BODY_LENGTH = 64 * 1024;
const MAX_PATH_LENGTH = 2048;
const MAX_SID_LENGTH = 128;
const MAX_PROPS_LENGTH = 4096;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isD1Database(value: unknown): value is D1DatabaseLike {
  return isRecord(value) && typeof value.prepare === 'function';
}

function resolveDatabase(env: Record<string, unknown> | undefined): D1DatabaseLike | undefined {
  if (!env) return undefined;

  const direct = env.DB;
  if (isD1Database(direct)) return direct;

  for (const value of Object.values(env)) {
    if (isD1Database(value)) return value;
  }

  return undefined;
}

function jsonResponse(
  body: Record<string, unknown>,
  status: number,
  extraHeaders?: Record<string, string>,
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      ...extraHeaders,
    },
  });
}

function badRequest(message: string): Response {
  return jsonResponse({ error: message }, 400);
}

function serverError(message: string): Response {
  return jsonResponse({ error: message }, 500);
}

function methodNotAllowed(): Response {
  return jsonResponse({ error: 'method not allowed' }, 405, { allow: 'POST' });
}

function generateEventId(): string {
  const bytes = new Uint8Array(8);
  const cryptoObj = (globalThis as {
    crypto?: { getRandomValues?: (array: Uint8Array) => Uint8Array };
  }).crypto;

  if (cryptoObj && typeof cryptoObj.getRandomValues === 'function') {
    cryptoObj.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }

  let hex = '';
  for (const byte of bytes) {
    hex += byte.toString(16).padStart(2, '0');
  }
  return `evt_${hex}`;
}

export async function onRequestPost(context: PagesContext): Promise<Response> {
  try {
    const request = context?.request;
    if (!request || typeof request.text !== 'function') {
      return badRequest('invalid request');
    }

    const rawBody = await request.text();
    if (!rawBody || rawBody.length > MAX_BODY_LENGTH) {
      return badRequest('invalid body');
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(rawBody);
    } catch {
      return badRequest('invalid JSON');
    }

    if (!isRecord(parsed)) {
      return badRequest('invalid body');
    }

    const name = parsed.name;
    if (typeof name !== 'string' || !EVENT_NAME_PATTERN.test(name)) {
      return badRequest('invalid name');
    }
    if (RESERVED_EVENT_NAMES.has(name)) {
      return badRequest('reserved event name');
    }

    const path = parsed.path;
    if (typeof path !== 'string' || path.length === 0 || path.length > MAX_PATH_LENGTH) {
      return badRequest('invalid path');
    }

    let props: Record<string, unknown> = {};
    if (parsed.props !== undefined && parsed.props !== null) {
      if (!isRecord(parsed.props)) {
        return badRequest('invalid props');
      }
      props = parsed.props;
    }

    let propsJson: string;
    try {
      propsJson = JSON.stringify(props);
    } catch {
      return badRequest('invalid props');
    }
    if (typeof propsJson !== 'string' || propsJson.length > MAX_PROPS_LENGTH) {
      return badRequest('invalid props');
    }

    let sid = '';
    if (parsed.sid !== undefined && parsed.sid !== null) {
      if (typeof parsed.sid !== 'string' || parsed.sid.length > MAX_SID_LENGTH) {
        return badRequest('invalid sid');
      }
      sid = parsed.sid;
    }

    const id = generateEventId();
    const occurredAt = new Date().toISOString();

    const db = resolveDatabase(context?.env);
    if (db) {
      try {
        await db
          .prepare(
            'INSERT INTO shipsite_events (id, name, path, props, occurred_at, sid) VALUES (?, ?, ?, ?, ?, ?)',
          )
          .bind(id, name, path, propsJson, occurredAt, sid)
          .run();

        return jsonResponse({ ok: true, id }, 200);
      } catch {
        // Event storage is best-effort; keep the endpoint answering without D1.
      }
    }

    return jsonResponse({ ok: true, id, stored: false }, 200);
  } catch {
    return serverError('unable to store event');
  }
}

export async function onRequest(context: PagesContext): Promise<Response> {
  if (context?.request?.method === 'POST') {
    return onRequestPost(context);
  }
  return methodNotAllowed();
}
