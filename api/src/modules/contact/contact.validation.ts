import { z } from 'zod';

/**
 * Input sanitisation.
 * - Single-line fields: strip control characters, collapse internal
 *   whitespace, trim ends.
 * - Multi-line field: strip control characters (keeping line breaks),
 *   normalise CRLF, trim ends.
 * Values are stored as plain text and rendered escaped on any client.
 */
function sanitizeSingleLine(value: string): string {
  return value
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function sanitizeMultiLine(value: string): string {
  return value
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/\r\n?/g, '\n')
    .trim();
}

const singleLine = (min: number, max: number, label: string) =>
  z.preprocess(
    (value) => (typeof value === 'string' ? sanitizeSingleLine(value) : value),
    z
      .string({ required_error: `${label} is required.` })
      .min(min, `${label} must be at least ${min} characters.`)
      .max(max, `${label} must be ${max} characters or fewer.`),
  );

// Phone is optional; when provided it must look like a phone number.
const phone = z.preprocess(
  (value) => (typeof value === 'string' ? sanitizeSingleLine(value) : value),
  z
    .string()
    .max(30, 'Phone number must be 30 characters or fewer.')
    .regex(
      /^$|^\+?[0-9][0-9()\-\s]{6,19}$/,
      'Enter a valid phone number using digits, spaces, +, - or parentheses.',
    )
    .optional(),
);

export const contactMessageSchema = z.object({
  name: singleLine(2, 100, 'Full name'),
  email: z.preprocess(
    (value) => (typeof value === 'string' ? sanitizeSingleLine(value) : value),
    z
      .string({ required_error: 'Email address is required.' })
      .email('Enter a valid email address.')
      .max(254, 'Email address must be 254 characters or fewer.'),
  ),
  phone,
  subject: singleLine(3, 150, 'Subject'),
  message: z.preprocess(
    (value) => (typeof value === 'string' ? sanitizeMultiLine(value) : value),
    z
      .string({ required_error: 'Message is required.' })
      .min(10, 'Message must be at least 10 characters.')
      .max(2000, 'Message must be 2000 characters or fewer.'),
  ),
});

export type ContactMessagePayload = z.infer<typeof contactMessageSchema>;
