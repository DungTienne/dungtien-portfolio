import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  MAX_BODY_BYTES,
  TURNSTILE_TEST_SECRET_PASS,
  handleContact,
  readContactEnv,
  type ContactDeps,
  type ContactEnv,
  type EmailClient,
  type SendEmailPayload,
} from './contactHandler';

const env: ContactEnv = {
  TURNSTILE_SECRET_KEY: 'secret',
  RESEND_API_KEY: 'resend-key',
  CONTACT_TO_EMAIL: 'owner@example.com',
  CONTACT_FROM_EMAIL: 'no-reply@example.com',
};

const body = {
  name: 'Nguyễn Văn A',
  email: 'a@example.com',
  need: 'hire',
  message: 'Mình cần làm một landing page.',
  lang: 'vi',
  turnstileToken: 'token',
  website: '',
};

interface Mocks {
  deps: ContactDeps;
  fetch: ReturnType<typeof vi.fn>;
  send: ReturnType<typeof vi.fn>;
  createEmailClient: ReturnType<typeof vi.fn>;
}

function mocks(options?: {
  turnstile?: unknown;
  sendResult?: { error: { name?: string; message?: string } | null };
}): Mocks {
  const fetchMock = vi.fn(
    async () =>
      new Response(
        JSON.stringify(options?.turnstile ?? { success: true, hostname: 'example.com' }),
      ),
  );
  const send = vi.fn<EmailClient['emails']['send']>(
    async () => options?.sendResult ?? { error: null },
  );
  const client: EmailClient = { emails: { send } };
  const createEmailClient = vi.fn(() => client);
  return {
    deps: { fetch: fetchMock as unknown as typeof fetch, createEmailClient },
    fetch: fetchMock,
    send,
    createEmailClient,
  };
}

function post(payload: unknown, headers?: Record<string, string>): Request {
  return new Request('https://example.com/api/contact', {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: typeof payload === 'string' ? payload : JSON.stringify(payload),
  });
}

async function read(response: Response): Promise<unknown> {
  return response.json();
}

describe('handleContact', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;
  let infoSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    infoSpy = vi.spyOn(console, 'info').mockImplementation(() => undefined);
  });
  afterEach(() => vi.restoreAllMocks());

  it('200: verifies Turnstile and sends the email with reply-to set to the visitor', async () => {
    const m = mocks();
    const response = await handleContact(
      post(body, { 'cf-connecting-ip': '9.9.9.9' }),
      env,
      m.deps,
    );
    expect(response.status).toBe(200);
    expect(await read(response)).toEqual({ ok: true });
    expect(m.createEmailClient).toHaveBeenCalledWith('resend-key');
    expect(m.send).toHaveBeenCalledTimes(1);
    const payload = m.send.mock.calls[0]?.[0] as SendEmailPayload;
    expect(payload).toMatchObject({
      from: 'no-reply@example.com',
      to: 'owner@example.com',
      replyTo: 'a@example.com',
    });
    expect(payload.subject).toContain('Thuê làm dự án');
    expect(payload.text).toContain('Mình cần làm một landing page.');
    const verifyInit = (m.fetch.mock.calls[0] as unknown as [string, RequestInit])[1];
    expect(JSON.parse(String(verifyInit.body))).toMatchObject({
      response: 'token',
      remoteip: '9.9.9.9',
    });
  });

  it('405: any method other than POST, with an Allow header', async () => {
    const m = mocks();
    for (const method of ['GET', 'PUT', 'DELETE']) {
      const response = await handleContact(
        new Request('https://example.com/api/contact', { method }),
        env,
        m.deps,
      );
      expect(response.status).toBe(405);
      expect(response.headers.get('allow')).toBe('POST');
      expect(await read(response)).toEqual({
        ok: false,
        error: { code: 'METHOD_NOT_ALLOWED' },
      });
    }
    expect(m.send).not.toHaveBeenCalled();
  });

  it('400: body that is not JSON content', async () => {
    const m = mocks();
    const wrongType = new Request('https://example.com/api/contact', {
      method: 'POST',
      headers: { 'content-type': 'text/plain' },
      body: JSON.stringify(body),
    });
    const response = await handleContact(wrongType, env, m.deps);
    expect(response.status).toBe(400);
    expect(await read(response)).toEqual({ ok: false, error: { code: 'VALIDATION_ERROR' } });
  });

  it('400: malformed JSON', async () => {
    const response = await handleContact(post('{not json'), env, mocks().deps);
    expect(response.status).toBe(400);
    expect(await read(response)).toEqual({ ok: false, error: { code: 'VALIDATION_ERROR' } });
  });

  it('400: schema errors come back as field codes and nothing is verified or sent', async () => {
    const m = mocks();
    const response = await handleContact(
      post({ ...body, email: 'ban@congty', message: '' }),
      env,
      m.deps,
    );
    expect(response.status).toBe(400);
    expect(await read(response)).toEqual({
      ok: false,
      error: { code: 'VALIDATION_ERROR', fields: { email: 'invalid', message: 'required' } },
    });
    expect(m.fetch).not.toHaveBeenCalled();
    expect(m.send).not.toHaveBeenCalled();
  });

  it('413 (VALIDATION_ERROR): declared or actual body above 16 KB', async () => {
    const m = mocks();
    const declared = await handleContact(
      post(body, { 'content-length': String(MAX_BODY_BYTES + 1) }),
      env,
      m.deps,
    );
    expect(declared.status).toBe(413);
    expect(await read(declared)).toEqual({ ok: false, error: { code: 'VALIDATION_ERROR' } });

    const actual = await handleContact(
      post({ ...body, message: 'x'.repeat(MAX_BODY_BYTES) }),
      env,
      m.deps,
    );
    expect(actual.status).toBe(413);
    expect(m.send).not.toHaveBeenCalled();
  });

  it('200 (fake): a filled honeypot is dropped without Turnstile or email', async () => {
    const m = mocks();
    const response = await handleContact(post({ ...body, website: 'http://spam' }), env, m.deps);
    expect(response.status).toBe(200);
    expect(await read(response)).toEqual({ ok: true });
    expect(m.fetch).not.toHaveBeenCalled();
    expect(m.send).not.toHaveBeenCalled();
    expect(infoSpy).toHaveBeenCalled();
  });

  it('403: Turnstile rejects the token', async () => {
    const m = mocks({ turnstile: { success: false, 'error-codes': ['invalid-input-response'] } });
    const response = await handleContact(post(body), env, m.deps);
    expect(response.status).toBe(403);
    expect(await read(response)).toEqual({ ok: false, error: { code: 'CAPTCHA_FAILED' } });
    expect(m.send).not.toHaveBeenCalled();
  });

  it('403: Turnstile passes but for a different hostname', async () => {
    const m = mocks({ turnstile: { success: true, hostname: 'evil.example' } });
    const response = await handleContact(post(body), env, m.deps);
    expect(response.status).toBe(403);
    expect(await read(response)).toEqual({ ok: false, error: { code: 'CAPTCHA_FAILED' } });
    expect(m.send).not.toHaveBeenCalled();
  });

  it('skips the hostname check for the always-pass test secret only', async () => {
    const testEnv = { ...env, TURNSTILE_SECRET_KEY: TURNSTILE_TEST_SECRET_PASS };
    const dummy = mocks({ turnstile: { success: true, hostname: 'dummy-hostname' } });
    expect((await handleContact(post(body), testEnv, dummy.deps)).status).toBe(200);
    const other = mocks({ turnstile: { success: true, hostname: 'dummy-hostname' } });
    expect((await handleContact(post(body), env, other.deps)).status).toBe(403);
  });

  describe('cross-origin guard', () => {
    it('403 FORBIDDEN: Sec-Fetch-Site is cross-site', async () => {
      const m = mocks();
      const response = await handleContact(
        post(body, { 'sec-fetch-site': 'cross-site' }),
        env,
        m.deps,
      );
      expect(response.status).toBe(403);
      expect(await read(response)).toEqual({ ok: false, error: { code: 'FORBIDDEN' } });
      expect(m.fetch).not.toHaveBeenCalled();
      expect(m.send).not.toHaveBeenCalled();
    });

    it('403 FORBIDDEN: Origin differs from the request origin, even with a bad body', async () => {
      const m = mocks();
      for (const origin of ['https://evil.example', 'http://example.com', 'null']) {
        const response = await handleContact(post('{not json', { origin }), env, m.deps);
        expect(response.status).toBe(403);
        expect(await read(response)).toEqual({ ok: false, error: { code: 'FORBIDDEN' } });
      }
      expect(m.send).not.toHaveBeenCalled();
    });

    it('allows same-origin, same-site and header-less requests', async () => {
      const cases: Record<string, string>[] = [
        { origin: 'https://example.com', 'sec-fetch-site': 'same-origin' },
        { 'sec-fetch-site': 'same-site' },
        { 'sec-fetch-site': 'none' },
        {},
      ];
      for (const headers of cases) {
        const m = mocks();
        const response = await handleContact(post(body, headers), env, m.deps);
        expect(response.status).toBe(200);
      }
    });
  });

  it('sets security headers on success and error JSON responses', async () => {
    const m = mocks();
    const responses = [
      await handleContact(post(body), env, m.deps),
      await handleContact(post('{not json'), env, m.deps),
      await handleContact(post(body, { origin: 'https://evil.example' }), env, m.deps),
      await handleContact(new Request('https://example.com/api/contact'), env, m.deps),
    ];
    for (const response of responses) {
      expect(response.headers.get('content-type')).toBe('application/json');
      expect(response.headers.get('cache-control')).toBe('no-store');
      expect(response.headers.get('x-content-type-options')).toBe('nosniff');
      expect(response.headers.get('content-security-policy')).toBe(
        "default-src 'none'; frame-ancestors 'none'",
      );
      expect(response.headers.get('referrer-policy')).toBe('no-referrer');
      expect(response.headers.get('cross-origin-resource-policy')).toBe('same-origin');
    }
  });

  it('500: Turnstile cannot be reached or the secret is missing', async () => {
    const down = mocks();
    down.fetch.mockRejectedValue(new TypeError('network'));
    const unreachable = await handleContact(post(body), env, down.deps);
    expect(unreachable.status).toBe(500);
    expect(await read(unreachable)).toEqual({ ok: false, error: { code: 'INTERNAL_ERROR' } });

    const noSecret = await handleContact(
      post(body),
      { ...env, TURNSTILE_SECRET_KEY: undefined },
      mocks().deps,
    );
    expect(noSecret.status).toBe(500);
  });

  it('trims stray whitespace around pasted dashboard values', async () => {
    const m = mocks();
    const padded: ContactEnv = {
      ...env,
      RESEND_API_KEY: ' resend-key\n',
      CONTACT_TO_EMAIL: 'owner@example.com ',
      CONTACT_FROM_EMAIL: '\tno-reply@example.com',
    };
    const response = await handleContact(post(body), padded, m.deps);
    expect(response.status).toBe(200);
    expect(m.createEmailClient).toHaveBeenCalledWith('resend-key');
    expect(m.send.mock.calls[0]?.[0]).toMatchObject({
      from: 'no-reply@example.com',
      to: 'owner@example.com',
    });
  });

  it('logs the Resend error message so the cause is visible in Workers Logs', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const m = mocks({
      sendResult: { error: { name: 'validation_error', message: 'API key is invalid' } },
    });
    await handleContact(post(body), env, m.deps);
    expect(log).toHaveBeenCalledWith(
      '[contact] request failed',
      expect.objectContaining({ reason: 'resend validation_error: API key is invalid' }),
    );
    log.mockRestore();
  });

  it('502: Resend returns an error', async () => {
    const m = mocks({ sendResult: { error: { name: 'validation_error' } } });
    const response = await handleContact(post(body), env, m.deps);
    expect(response.status).toBe(502);
    expect(await read(response)).toEqual({ ok: false, error: { code: 'SEND_FAILED' } });
  });

  it('502: the Resend client throws', async () => {
    const m = mocks();
    m.send.mockRejectedValue(new TypeError('fetch failed'));
    const response = await handleContact(post(body), env, m.deps);
    expect(response.status).toBe(502);
  });

  it('502: email configuration is missing', async () => {
    for (const key of ['RESEND_API_KEY', 'CONTACT_TO_EMAIL', 'CONTACT_FROM_EMAIL'] as const) {
      const m = mocks();
      const response = await handleContact(post(body), { ...env, [key]: undefined }, m.deps);
      expect(response.status).toBe(502);
      expect(await read(response)).toEqual({ ok: false, error: { code: 'SEND_FAILED' } });
      expect(m.send).not.toHaveBeenCalled();
    }
  });

  it('500: an unexpected error is caught, never thrown', async () => {
    const m = mocks();
    const request = post(body);
    request.text = () => Promise.reject(new Error('stream broke'));
    const response = await handleContact(request, env, m.deps);
    expect(response.status).toBe(500);
    expect(await read(response)).toEqual({ ok: false, error: { code: 'INTERNAL_ERROR' } });
  });

  it('never logs personal data or secrets', async () => {
    const m = mocks({ sendResult: { error: { name: 'application_error' } } });
    await handleContact(post(body), env, m.deps);
    await handleContact(post({ ...body, email: 'bad' }), env, m.deps);
    const logged = JSON.stringify([...errorSpy.mock.calls, ...infoSpy.mock.calls]);
    expect(errorSpy).toHaveBeenCalled();
    for (const secret of ['a@example.com', 'Nguyễn Văn A', 'landing page', 'resend-key', 'token']) {
      expect(logged).not.toContain(secret);
    }
  });
});

describe('readContactEnv', () => {
  it('keeps trimmed non-empty strings and drops everything else', () => {
    expect(
      readContactEnv({
        TURNSTILE_SECRET_KEY: ' s ',
        RESEND_API_KEY: '',
        CONTACT_TO_EMAIL: 42,
        OTHER: 'ignored',
      }),
    ).toEqual({
      TURNSTILE_SECRET_KEY: 's',
      RESEND_API_KEY: undefined,
      CONTACT_TO_EMAIL: undefined,
      CONTACT_FROM_EMAIL: undefined,
    });
  });
});
