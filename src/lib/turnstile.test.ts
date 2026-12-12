import { describe, expect, it, vi } from 'vitest';
import { TURNSTILE_VERIFY_URL, verifyTurnstile } from './turnstile';

function reply(body: unknown, init?: ResponseInit): typeof fetch {
  return vi.fn(async () => new Response(JSON.stringify(body), init)) as unknown as typeof fetch;
}

describe('verifyTurnstile', () => {
  it('posts the secret, token and visitor IP to siteverify', async () => {
    const fetchImpl = reply({ success: true });
    await verifyTurnstile({ token: 'tok', secret: 'sec', remoteIp: '1.2.3.4', fetchImpl });
    const [url, init] = vi.mocked(fetchImpl).mock.calls[0] ?? [];
    expect(url).toBe(TURNSTILE_VERIFY_URL);
    expect(init?.method).toBe('POST');
    expect(JSON.parse(String(init?.body))).toEqual({
      secret: 'sec',
      response: 'tok',
      remoteip: '1.2.3.4',
    });
  });

  it('omits remoteip when the IP is unknown', async () => {
    const fetchImpl = reply({ success: true });
    await verifyTurnstile({ token: 'tok', secret: 'sec', remoteIp: null, fetchImpl });
    const init = vi.mocked(fetchImpl).mock.calls[0]?.[1];
    expect(JSON.parse(String(init?.body))).toEqual({ secret: 'sec', response: 'tok' });
  });

  it('passes when Cloudflare says success', async () => {
    const result = await verifyTurnstile({
      token: 't',
      secret: 's',
      fetchImpl: reply({ success: true }),
    });
    expect(result).toBe('passed');
  });

  it('rejects an invalid, expired or reused token', async () => {
    for (const code of ['invalid-input-response', 'timeout-or-duplicate']) {
      const result = await verifyTurnstile({
        token: 't',
        secret: 's',
        fetchImpl: reply({ success: false, 'error-codes': [code] }),
      });
      expect(result).toBe('rejected');
    }
  });

  it('reports unavailable when our secret is wrong', async () => {
    const result = await verifyTurnstile({
      token: 't',
      secret: 's',
      fetchImpl: reply({ success: false, 'error-codes': ['invalid-input-secret'] }),
    });
    expect(result).toBe('unavailable');
  });

  it('reports unavailable on HTTP errors, odd bodies and network failures', async () => {
    expect(
      await verifyTurnstile({
        token: 't',
        secret: 's',
        fetchImpl: reply({}, { status: 500 }),
      }),
    ).toBe('unavailable');
    expect(await verifyTurnstile({ token: 't', secret: 's', fetchImpl: reply('nope') })).toBe(
      'unavailable',
    );
    const broken = vi.fn(async () => {
      throw new TypeError('network');
    }) as unknown as typeof fetch;
    expect(await verifyTurnstile({ token: 't', secret: 's', fetchImpl: broken })).toBe(
      'unavailable',
    );
  });

  describe('expectedHostname', () => {
    it('passes when the response hostname matches', async () => {
      const result = await verifyTurnstile({
        token: 't',
        secret: 's',
        expectedHostname: 'dungtienne.id.vn',
        fetchImpl: reply({ success: true, hostname: 'dungtienne.id.vn' }),
      });
      expect(result).toBe('passed');
    });

    it('rejects a token solved on another hostname, or with no hostname at all', async () => {
      for (const body of [{ success: true, hostname: 'evil.example' }, { success: true }]) {
        const result = await verifyTurnstile({
          token: 't',
          secret: 's',
          expectedHostname: 'dungtienne.id.vn',
          fetchImpl: reply(body),
        });
        expect(result).toBe('rejected');
      }
    });

    it('skips the check when no hostname is expected', async () => {
      const result = await verifyTurnstile({
        token: 't',
        secret: 's',
        fetchImpl: reply({ success: true, hostname: 'anything.example' }),
      });
      expect(result).toBe('passed');
    });
  });
});
