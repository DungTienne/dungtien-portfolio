/** Builds the notification email sent to the site owner. Plain text only: nothing is rendered as HTML. */
import type { ContactInput, ContactNeed } from './contactSchema';

/** The owner reads the mail, so labels are fixed (Vietnamese) whatever language the visitor used. */
const NEED_LABELS: Record<ContactNeed, string> = {
  hire: 'Thuê làm dự án',
  software: 'Hỏi về phần mềm',
  other: 'Khác',
};

const SUBJECT_NAME_MAX = 60;

/**
 * Control characters, line separators, bidi overrides/isolates (U+202A-202E, U+2066-2069) and
 * zero-width characters (U+200B-200F, U+FEFF). The last two groups can make a name or subject
 * display as something else in the owner's mail client.
 */
const UNSAFE_HEADER_CHARS =
  /[\u0000-\u001f\u007f\u2028\u2029\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]+/g;

/** Header values must be a single line, or a crafted name could inject extra headers. */
export function singleLine(value: string): string {
  return value.replace(UNSAFE_HEADER_CHARS, ' ').trim();
}

export interface ContactEmail {
  subject: string;
  text: string;
}

export function buildContactEmail(
  data: Pick<ContactInput, 'name' | 'email' | 'need' | 'message' | 'lang'>,
): ContactEmail {
  const name = singleLine(data.name);
  const shortName =
    name.length > SUBJECT_NAME_MAX ? `${name.slice(0, SUBJECT_NAME_MAX - 1)}…` : name;
  const need = NEED_LABELS[data.need];
  const text = [
    `Tên: ${name}`,
    `Email: ${singleLine(data.email)}`,
    `Nhu cầu: ${need}`,
    `Ngôn ngữ trang: ${data.lang}`,
    '',
    data.message,
    '',
  ].join('\n');
  return { subject: `[Portfolio] ${need} – ${shortName}`, text };
}
