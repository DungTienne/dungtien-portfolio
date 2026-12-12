import { describe, expect, it } from 'vitest';
import { buildContactEmail, singleLine } from './contactEmail';

const data = {
  name: 'Nguyễn Văn A',
  email: 'a@example.com',
  need: 'hire' as const,
  message: 'Dòng một.\nDòng hai <b>không phải HTML</b>.',
  lang: 'vi' as const,
};

describe('singleLine', () => {
  it('replaces line breaks and control characters with a space', () => {
    expect(singleLine('a\r\nBcc: x@evil.com')).toBe('a Bcc: x@evil.com');
    expect(singleLine('  a\u0000b\u2028c  ')).toBe('a b c');
  });

  it('strips bidi controls and zero-width characters', () => {
    expect(singleLine('a\u202Eb\u2066c\u2069d')).toBe('a b c d');
    expect(singleLine('a\u200Bb\u200Fc\uFEFFd')).toBe('a b c d');
  });
});

describe('buildContactEmail', () => {
  it('builds the subject from the need and the name', () => {
    expect(buildContactEmail(data).subject).toBe('[Portfolio] Thuê làm dự án – Nguyễn Văn A');
    expect(buildContactEmail({ ...data, need: 'software' }).subject).toContain('Hỏi về phần mềm');
    expect(buildContactEmail({ ...data, need: 'other' }).subject).toContain('Khác');
  });

  it('lists the visitor details and keeps the message verbatim as plain text', () => {
    const { text } = buildContactEmail(data);
    expect(text).toContain('Tên: Nguyễn Văn A');
    expect(text).toContain('Email: a@example.com');
    expect(text).toContain('Nhu cầu: Thuê làm dự án');
    expect(text).toContain('Ngôn ngữ trang: vi');
    expect(text).toContain('Dòng một.\nDòng hai <b>không phải HTML</b>.');
  });

  it('keeps header injection out of the subject', () => {
    const { subject } = buildContactEmail({ ...data, name: 'Evil\r\nBcc: x@evil.com' });
    expect(subject).not.toMatch(/[\r\n]/);
  });

  it('keeps bidi overrides out of the name in the subject and body', () => {
    const { subject, text } = buildContactEmail({ ...data, name: 'exe\u202Efdp.txt' });
    expect(subject).not.toContain('\u202E');
    expect(text).not.toContain('\u202E');
    expect(subject).toBe('[Portfolio] Thuê làm dự án – exe fdp.txt');
  });

  it('shortens very long names in the subject only', () => {
    const name = 'N'.repeat(80);
    const { subject, text } = buildContactEmail({ ...data, name });
    expect(subject.endsWith('…')).toBe(true);
    expect(subject.length).toBeLessThan(100);
    expect(text).toContain(name);
  });
});
