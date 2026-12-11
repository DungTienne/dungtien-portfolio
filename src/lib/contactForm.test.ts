import { describe, expect, it } from 'vitest';
import { useTranslations } from '../i18n/utils';
import {
  buildBriefMessage,
  fieldErrorKey,
  firstInvalidField,
  isFormField,
  parseServerErrorCode,
  parseServerFieldErrors,
} from './contactForm';

const services = [
  { id: 'web', name: 'Web & App' },
  { id: 'db', name: 'Database & SQL' },
];
const scales = [
  { id: 's', label: 'Nhỏ' },
  { id: 'm', label: 'Vừa' },
];

describe('fieldErrorKey', () => {
  it('maps each field and code to a message key', () => {
    expect(fieldErrorKey('name', 'required')).toBe('contact.err.name.required');
    expect(fieldErrorKey('name', 'short')).toBe('contact.err.name.length');
    expect(fieldErrorKey('name', 'long')).toBe('contact.err.name.length');
    expect(fieldErrorKey('email', 'required')).toBe('contact.err.email.required');
    expect(fieldErrorKey('email', 'invalid')).toBe('contact.err.email.invalid');
    expect(fieldErrorKey('email', 'long')).toBe('contact.err.email.invalid');
    expect(fieldErrorKey('message', 'required')).toBe('contact.err.message.required');
    expect(fieldErrorKey('message', 'short')).toBe('contact.err.message.short');
    expect(fieldErrorKey('message', 'long')).toBe('contact.err.message.long');
  });

  it('has a real translation in both languages', () => {
    for (const lang of ['vi', 'en'] as const) {
      const t = useTranslations(lang);
      expect(t(fieldErrorKey('email', 'invalid'))).not.toBe('');
    }
  });
});

describe('firstInvalidField / isFormField', () => {
  it('returns the first field in on-screen order', () => {
    expect(firstInvalidField({ message: 'short', email: 'invalid' })).toBe('email');
    expect(firstInvalidField({ name: 'required', message: 'short' })).toBe('name');
    expect(firstInvalidField({})).toBeNull();
    expect(firstInvalidField({ turnstileToken: 'required' })).toBeNull();
  });

  it('recognises fields that have an input', () => {
    expect(isFormField('email')).toBe(true);
    expect(isFormField('turnstileToken')).toBe(false);
  });
});

describe('parseServerFieldErrors / parseServerErrorCode', () => {
  const payload = {
    ok: false,
    error: { code: 'VALIDATION_ERROR', fields: { email: 'invalid', bogus: 'invalid', name: 'x' } },
  };

  it('keeps known fields with known codes only', () => {
    expect(parseServerFieldErrors(payload)).toEqual({ email: 'invalid' });
  });

  it('tolerates anything else', () => {
    expect(parseServerFieldErrors(null)).toEqual({});
    expect(parseServerFieldErrors({ error: 'x' })).toEqual({});
    expect(parseServerFieldErrors({ error: { fields: 3 } })).toEqual({});
  });

  it('reads the error code', () => {
    expect(parseServerErrorCode(payload)).toBe('VALIDATION_ERROR');
    expect(parseServerErrorCode({ ok: true })).toBeNull();
    expect(parseServerErrorCode(undefined)).toBeNull();
  });
});

describe('buildBriefMessage', () => {
  it('writes the service and scale in the page language', () => {
    expect(
      buildBriefMessage({ service: 'web', scale: 'm' }, services, scales, useTranslations('vi')),
    ).toBe('Dịch vụ: Web & App · Quy mô: Vừa\n');
    expect(
      buildBriefMessage(
        { service: 'db', scale: 's' },
        services,
        [{ id: 's', label: 'Small' }],
        useTranslations('en'),
      ),
    ).toBe('Service: Database & SQL · Scale: Small\n');
  });

  it('returns null for an unknown service or scale', () => {
    const t = useTranslations('vi');
    expect(buildBriefMessage({ service: 'nope', scale: 'm' }, services, scales, t)).toBeNull();
    expect(buildBriefMessage({ service: 'web', scale: 'xl' }, services, scales, t)).toBeNull();
  });
});
