/** Shared by the ContactForm island (field validation) and `/api/contact` (full request body). */
import { z } from 'astro/zod';

// Zod probes `new Function()` to JIT-compile object schemas; the CSP blocks eval (and logs a
// violation for the probe), and four small fields gain nothing from JIT anyway.
z.config({ jitless: true });

export const CONTACT_NEEDS = ['hire', 'software', 'other'] as const;
export type ContactNeed = (typeof CONTACT_NEEDS)[number];

export const CONTACT_LANGS = ['vi', 'en'] as const;

export const NAME_MIN = 2;
export const NAME_MAX = 80;
export const EMAIL_MAX = 254;
export const MESSAGE_MIN = 10;
export const MESSAGE_MAX = 4000;
export const TOKEN_MAX = 2048;

/** Machine-readable reason for one invalid field; the client maps it to a localised message. */
export type FieldErrorCode = 'required' | 'short' | 'long' | 'invalid';
export type ContactField = 'name' | 'email' | 'need' | 'message' | 'turnstileToken' | 'lang';
export type FieldErrors = Partial<Record<ContactField, FieldErrorCode>>;

// Checks run in order and the first issue per field wins, so an empty value reports `required`.
const text = (min: number, max: number) =>
  z.string().trim().min(1, 'required').min(min, 'short').max(max, 'long');

/** The fields a visitor types; the client validates these before it has a Turnstile token. */
export const contactFieldsSchema = z.object({
  name: text(NAME_MIN, NAME_MAX),
  email: z
    .string()
    .trim()
    .min(1, 'required')
    .max(EMAIL_MAX, 'long')
    .regex(z.regexes.email, 'invalid'),
  need: z.enum(CONTACT_NEEDS, 'invalid'),
  message: text(MESSAGE_MIN, MESSAGE_MAX),
});

/** The whole request body of `POST /api/contact`. `website` is the honeypot. */
export const contactSchema = contactFieldsSchema.extend({
  lang: z.enum(CONTACT_LANGS, 'invalid'),
  turnstileToken: z.string().min(1, 'required').max(TOKEN_MAX, 'long'),
  website: z.string().optional(),
});

export type ContactFields = z.infer<typeof contactFieldsSchema>;
export type ContactInput = z.infer<typeof contactSchema>;

const FIELD_NAMES: readonly string[] = [
  'name',
  'email',
  'need',
  'message',
  'turnstileToken',
  'lang',
];
const ERROR_CODES: readonly string[] = ['required', 'short', 'long', 'invalid'];

export function isContactField(value: unknown): value is ContactField {
  return typeof value === 'string' && FIELD_NAMES.includes(value);
}

export function isFieldErrorCode(value: string): value is FieldErrorCode {
  return ERROR_CODES.includes(value);
}

/** Collapses Zod issues into `{ field: code }`, keeping the first issue of each field. */
export function toFieldErrors(issues: readonly z.core.$ZodIssue[]): FieldErrors {
  const errors: FieldErrors = {};
  for (const issue of issues) {
    const field = issue.path[0];
    if (!isContactField(field) || errors[field]) continue;
    errors[field] = isFieldErrorCode(issue.message) ? issue.message : 'invalid';
  }
  return errors;
}

export type ContactParseResult =
  { ok: true; data: ContactInput } | { ok: false; fields: FieldErrors };

export function parseContact(input: unknown): ContactParseResult {
  const result = contactSchema.safeParse(input);
  if (result.success) return { ok: true, data: result.data };
  return { ok: false, fields: toFieldErrors(result.error.issues) };
}

/** Client-side check of the typed fields only; returns `{}` when everything is fine. */
export function validateContactFields(input: unknown): FieldErrors {
  const result = contactFieldsSchema.safeParse(input);
  return result.success ? {} : toFieldErrors(result.error.issues);
}
