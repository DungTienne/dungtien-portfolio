import { describe, expect, it } from 'vitest';
import { parseContact, validateContactFields } from './contactSchema';

const valid = {
  name: 'Nguyễn Văn A',
  email: 'a@example.com',
  need: 'hire',
  message: 'Mình cần làm một landing page.',
  lang: 'vi',
  turnstileToken: 'token',
  website: '',
};

describe('parseContact', () => {
  it('accepts a valid body and trims text', () => {
    const result = parseContact({
      ...valid,
      name: '  Nguyễn Văn A  ',
      email: ' a@example.com ',
      message: '  Mình cần làm một landing page.  ',
    });
    expect(result).toEqual({
      ok: true,
      data: { ...valid },
    });
  });

  it('allows a missing honeypot field', () => {
    const rest = Object.fromEntries(Object.entries(valid).filter(([key]) => key !== 'website'));
    expect(parseContact(rest).ok).toBe(true);
  });

  it('reports required for empty or whitespace-only fields', () => {
    const result = parseContact({ ...valid, name: '   ', email: '', message: '' });
    expect(result).toEqual({
      ok: false,
      fields: { name: 'required', email: 'required', message: 'required' },
    });
  });

  it('enforces length limits', () => {
    expect(parseContact({ ...valid, name: 'A' })).toEqual({
      ok: false,
      fields: { name: 'short' },
    });
    expect(parseContact({ ...valid, name: 'A'.repeat(81) })).toEqual({
      ok: false,
      fields: { name: 'long' },
    });
    expect(parseContact({ ...valid, message: 'too short' })).toEqual({
      ok: false,
      fields: { message: 'short' },
    });
    expect(parseContact({ ...valid, message: 'x'.repeat(4001) })).toEqual({
      ok: false,
      fields: { message: 'long' },
    });
    expect(parseContact({ ...valid, message: 'x'.repeat(4000) }).ok).toBe(true);
  });

  it('rejects malformed emails and over-long emails', () => {
    expect(parseContact({ ...valid, email: 'ban@congty' })).toEqual({
      ok: false,
      fields: { email: 'invalid' },
    });
    expect(parseContact({ ...valid, email: `${'a'.repeat(250)}@example.com` })).toEqual({
      ok: false,
      fields: { email: 'long' },
    });
  });

  it('rejects an unknown need or lang', () => {
    expect(parseContact({ ...valid, need: 'spam' })).toEqual({
      ok: false,
      fields: { need: 'invalid' },
    });
    expect(parseContact({ ...valid, lang: 'fr' })).toEqual({
      ok: false,
      fields: { lang: 'invalid' },
    });
  });

  it('requires a Turnstile token', () => {
    expect(parseContact({ ...valid, turnstileToken: '' })).toEqual({
      ok: false,
      fields: { turnstileToken: 'required' },
    });
  });

  it('rejects non-objects and wrong types without throwing', () => {
    expect(parseContact(null).ok).toBe(false);
    expect(parseContact('text').ok).toBe(false);
    const result = parseContact({ ...valid, name: 42 });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.fields.name).toBe('invalid');
  });
});

describe('validateContactFields', () => {
  it('returns no errors for valid fields, without needing lang or a token', () => {
    expect(
      validateContactFields({
        name: valid.name,
        email: valid.email,
        need: valid.need,
        message: valid.message,
      }),
    ).toEqual({});
  });

  it('returns one code per invalid field', () => {
    expect(validateContactFields({ name: '', email: 'x', need: 'hire', message: 'short' })).toEqual(
      { name: 'required', email: 'invalid', message: 'short' },
    );
  });
});
