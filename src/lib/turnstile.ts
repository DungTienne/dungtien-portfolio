/** Server-side verification of a Cloudflare Turnstile token. */
export const TURNSTILE_VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
const TIMEOUT_MS = 8000;

/**
 * - `passed`: Cloudflare accepted the token.
 * - `rejected`: the token is invalid, expired or already used (visitor-side problem).
 * - `unavailable`: could not get an answer (network, HTTP error, bad secret); our side.
 */
export type TurnstileResult = 'passed' | 'rejected' | 'unavailable';

export interface VerifyTurnstileOptions {
  token: string;
  secret: string;
  /** The visitor's IP (`CF-Connecting-IP`); optional extra signal for Cloudflare. */
  remoteIp?: string | null;
  fetchImpl?: typeof fetch;
  /**
   * The hostname the widget must have been solved on. When set, a successful check whose response
   * `hostname` differs (or is missing) is `rejected`, so a token minted on another site is useless.
   */
  expectedHostname?: string;
}

/** Cloudflare error codes that mean our secret or request is wrong, not that the visitor failed. */
const CONFIG_ERRORS = new Set(['missing-input-secret', 'invalid-input-secret', 'bad-request']);

export async function verifyTurnstile({
  token,
  secret,
  remoteIp,
  fetchImpl = fetch,
  expectedHostname,
}: VerifyTurnstileOptions): Promise<TurnstileResult> {
  const body: Record<string, string> = { secret, response: token };
  if (remoteIp) body.remoteip = remoteIp;
  try {
    const response = await fetchImpl(TURNSTILE_VERIFY_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) return 'unavailable';
    const result: unknown = await response.json();
    if (typeof result !== 'object' || result === null) return 'unavailable';
    if (Reflect.get(result, 'success') === true) {
      if (expectedHostname === undefined) return 'passed';
      return Reflect.get(result, 'hostname') === expectedHostname ? 'passed' : 'rejected';
    }
    const codes: unknown = Reflect.get(result, 'error-codes');
    if (Array.isArray(codes) && codes.some((code) => CONFIG_ERRORS.has(String(code)))) {
      return 'unavailable';
    }
    return 'rejected';
  } catch {
    return 'unavailable';
  }
}
