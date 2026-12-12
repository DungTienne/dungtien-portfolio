/**
 * Logic of `POST /api/contact`, kept out of `src/pages/api/contact.ts` so Vitest can run it with a
 * mocked `fetch` and Resend client (the route itself needs workerd for `cloudflare:workers`).
 */
import { buildContactEmail } from './contactEmail';
import { parseContact, type FieldErrors } from './contactSchema';
import { verifyTurnstile } from './turnstile';

export const MAX_BODY_BYTES = 16 * 1024;

export type ContactErrorCode =
  | 'VALIDATION_ERROR'
  | 'CAPTCHA_FAILED'
  | 'FORBIDDEN'
  | 'METHOD_NOT_ALLOWED'
  | 'SEND_FAILED'
  | 'INTERNAL_ERROR';

/** Cloudflare's documented always-pass Turnstile secret; its dummy response hostname is not ours. */
export const TURNSTILE_TEST_SECRET_PASS = '1x0000000000000000000000000000000AA';

/** The bindings the endpoint reads; every one can be missing in a half-configured environment. */
export interface ContactEnv {
  TURNSTILE_SECRET_KEY?: string;
  RESEND_API_KEY?: string;
  CONTACT_TO_EMAIL?: string;
  CONTACT_FROM_EMAIL?: string;
}

export interface SendEmailPayload {
  from: string;
  to: string;
  replyTo: string;
  subject: string;
  text: string;
}

/** The slice of the Resend client the handler uses (the SDK returns `{ error }` instead of throwing). */
export interface EmailClient {
  emails: {
    send(payload: SendEmailPayload): Promise<{ error: { name?: string } | null }>;
  };
}

export interface ContactDeps {
  fetch: typeof fetch;
  createEmailClient(apiKey: string): EmailClient;
}

/** Picks the known string bindings out of the Worker `env`, ignoring everything else. */
export function readContactEnv(raw: object): ContactEnv {
  const read = (key: keyof ContactEnv): string | undefined => {
    const value: unknown = Reflect.get(raw, key);
    return typeof value === 'string' && value.trim() ? value.trim() : undefined;
  };
  return {
    TURNSTILE_SECRET_KEY: read('TURNSTILE_SECRET_KEY'),
    RESEND_API_KEY: read('RESEND_API_KEY'),
    CONTACT_TO_EMAIL: read('CONTACT_TO_EMAIL'),
    CONTACT_FROM_EMAIL: read('CONTACT_FROM_EMAIL'),
  };
}

// `_headers` does not apply to responses the Worker builds, so the API sets its own security headers.
const JSON_HEADERS = {
  'content-type': 'application/json',
  'cache-control': 'no-store',
  'x-content-type-options': 'nosniff',
  'content-security-policy': "default-src 'none'; frame-ancestors 'none'",
  'referrer-policy': 'no-referrer',
  'cross-origin-resource-policy': 'same-origin',
};

function json(body: unknown, status: number, extraHeaders?: Record<string, string>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...JSON_HEADERS, ...extraHeaders },
  });
}

/** Logs only the code and status, never the visitor's name, email or message (conventions 5). */
function fail(
  code: ContactErrorCode,
  status: number,
  extra?: { fields?: FieldErrors; headers?: Record<string, string>; reason?: string },
): Response {
  console.error('[contact] request failed', {
    code,
    status,
    ...(extra?.reason ? { reason: extra.reason } : {}),
  });
  const error = extra?.fields ? { code, fields: extra.fields } : { code };
  return json({ ok: false, error }, status, extra?.headers);
}

function byteLength(text: string): number {
  return new TextEncoder().encode(text).length;
}

/**
 * Blocks requests that a browser marks as cross-site, or that name another origin. Requests with
 * neither header (curl, server-to-server) pass: they are no CSRF risk and Turnstile still guards them.
 */
function isCrossOrigin(request: Request): boolean {
  if (request.headers.get('sec-fetch-site') === 'cross-site') return true;
  const origin = request.headers.get('origin');
  return origin !== null && origin !== new URL(request.url).origin;
}

async function readJsonBody(request: Request): Promise<{ ok: true; value: unknown } | Response> {
  const declared = Number(request.headers.get('content-length'));
  if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) {
    return fail('VALIDATION_ERROR', 413, { reason: 'body too large' });
  }
  const raw = await request.text();
  if (byteLength(raw) > MAX_BODY_BYTES) {
    return fail('VALIDATION_ERROR', 413, { reason: 'body too large' });
  }
  try {
    return { ok: true, value: JSON.parse(raw) };
  } catch {
    return fail('VALIDATION_ERROR', 400, { reason: 'invalid json' });
  }
}

export async function handleContact(
  request: Request,
  env: ContactEnv,
  deps: ContactDeps,
): Promise<Response> {
  try {
    if (request.method !== 'POST') {
      return fail('METHOD_NOT_ALLOWED', 405, { headers: { allow: 'POST' } });
    }
    if (isCrossOrigin(request)) return fail('FORBIDDEN', 403, { reason: 'cross-origin request' });
    const contentType = request.headers.get('content-type') ?? '';
    if (!contentType.toLowerCase().includes('application/json')) {
      return fail('VALIDATION_ERROR', 400, { reason: 'content type' });
    }

    const body = await readJsonBody(request);
    if (body instanceof Response) return body;

    const parsed = parseContact(body.value);
    if (!parsed.ok) return fail('VALIDATION_ERROR', 400, { fields: parsed.fields });
    const data = parsed.data;

    // Bots fill every input. Pretend it worked so they do not learn the field is a trap.
    if (data.website?.trim()) {
      console.info('[contact] honeypot filled, dropped');
      return json({ ok: true }, 200);
    }

    if (!env.TURNSTILE_SECRET_KEY) {
      return fail('INTERNAL_ERROR', 500, { reason: 'missing TURNSTILE_SECRET_KEY' });
    }
    const captcha = await verifyTurnstile({
      token: data.turnstileToken,
      secret: env.TURNSTILE_SECRET_KEY,
      remoteIp: request.headers.get('cf-connecting-ip'),
      fetchImpl: deps.fetch,
      // The always-pass test secret answers with a dummy hostname, so skip the check for it only.
      expectedHostname:
        env.TURNSTILE_SECRET_KEY === TURNSTILE_TEST_SECRET_PASS
          ? undefined
          : new URL(request.url).hostname,
    });
    if (captcha === 'rejected') return fail('CAPTCHA_FAILED', 403);
    if (captcha === 'unavailable') {
      return fail('INTERNAL_ERROR', 500, { reason: 'turnstile unavailable' });
    }

    // Dashboard values are pasted by hand: ignore stray spaces/newlines around them.
    const apiKey = env.RESEND_API_KEY?.trim();
    const to = env.CONTACT_TO_EMAIL?.trim();
    const from = env.CONTACT_FROM_EMAIL?.trim();
    if (!apiKey || !to || !from) {
      const missing = Object.entries({
        RESEND_API_KEY: apiKey,
        CONTACT_TO_EMAIL: to,
        CONTACT_FROM_EMAIL: from,
      })
        .filter(([, value]) => !value)
        .map(([name]) => name);
      return fail('SEND_FAILED', 502, {
        reason: `missing email configuration: ${missing.join(', ')}`,
      });
    }
    const { subject, text } = buildContactEmail(data);
    let sendError: { name?: string; message?: string } | null;
    try {
      ({ error: sendError } = await deps
        .createEmailClient(apiKey)
        .emails.send({ from, to, replyTo: data.email, subject, text }));
    } catch (error) {
      return fail('SEND_FAILED', 502, {
        reason: `send threw ${error instanceof Error ? error.name : 'unknown'}`,
      });
    }
    if (sendError) {
      // Resend's message names the problem (invalid key, unverified domain) and carries no visitor data.
      const detail = sendError.message ? `: ${sendError.message.slice(0, 200)}` : '';
      return fail('SEND_FAILED', 502, { reason: `resend ${sendError.name ?? 'error'}${detail}` });
    }
    return json({ ok: true }, 200);
  } catch (error) {
    return fail('INTERNAL_ERROR', 500, {
      reason: error instanceof Error ? error.name : 'unknown',
    });
  }
}
