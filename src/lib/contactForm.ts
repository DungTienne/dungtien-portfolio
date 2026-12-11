/** Pure helpers behind the ContactForm island; free of DOM/React imports so Vitest can run them. */
import type { UiKey } from '../i18n/utils';
import {
  isContactField,
  isFieldErrorCode,
  type ContactField,
  type FieldErrorCode,
  type FieldErrors,
} from './contactSchema';
import type { ContactBrief } from './pipeline';

export type Translate = (key: UiKey, params?: Record<string, string | number>) => string;

/** The fields that have an input on screen, in tab order (used to focus the first invalid one). */
export const FORM_FIELD_ORDER = ['name', 'email', 'message'] as const;
export type FormField = (typeof FORM_FIELD_ORDER)[number];

/** Which message explains a field error; `invalid` falls back to the field's general message. */
export function fieldErrorKey(field: FormField, code: FieldErrorCode): UiKey {
  switch (field) {
    case 'name':
      return code === 'required' ? 'contact.err.name.required' : 'contact.err.name.length';
    case 'email':
      return code === 'required' ? 'contact.err.email.required' : 'contact.err.email.invalid';
    case 'message':
      if (code === 'short') return 'contact.err.message.short';
      if (code === 'long') return 'contact.err.message.long';
      return 'contact.err.message.required';
  }
}

export function isFormField(field: ContactField): field is FormField {
  return FORM_FIELD_ORDER.some((name) => name === field);
}

/** The first field on screen that has an error, so the form can move focus there. */
export function firstInvalidField(errors: FieldErrors): FormField | null {
  return FORM_FIELD_ORDER.find((field) => errors[field] !== undefined) ?? null;
}

/** Reads `error.fields` from an API response; anything unexpected is ignored. */
export function parseServerFieldErrors(payload: unknown): FieldErrors {
  if (typeof payload !== 'object' || payload === null) return {};
  const error: unknown = Reflect.get(payload, 'error');
  if (typeof error !== 'object' || error === null) return {};
  const fields: unknown = Reflect.get(error, 'fields');
  if (typeof fields !== 'object' || fields === null) return {};
  const result: FieldErrors = {};
  for (const [key, value] of Object.entries(fields)) {
    if (isContactField(key) && typeof value === 'string' && isFieldErrorCode(value)) {
      result[key] = value;
    }
  }
  return result;
}

/** Reads `error.code` from an API response, or null when there is none. */
export function parseServerErrorCode(payload: unknown): string | null {
  if (typeof payload !== 'object' || payload === null) return null;
  const error: unknown = Reflect.get(payload, 'error');
  if (typeof error !== 'object' || error === null) return null;
  const code: unknown = Reflect.get(error, 'code');
  return typeof code === 'string' ? code : null;
}

/**
 * The message pre-filled from a service-pipeline brief ("Service: X · Scale: Y\n"), or null when
 * the brief names a service or scale that no longer exists.
 */
export function buildBriefMessage(
  brief: ContactBrief,
  services: readonly { id: string; name: string }[],
  scales: readonly { id: string; label: string }[],
  t: Translate,
): string | null {
  const service = services.find((item) => item.id === brief.service);
  const scale = scales.find((item) => item.id === brief.scale);
  if (!service || !scale) return null;
  return t('contact.briefTemplate', { service: service.name, scale: scale.label });
}
