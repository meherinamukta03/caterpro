import type { RequestHandler } from 'express';

import { sendError, sendSuccess } from '../../utils/response.js';

import { contactService } from './contact.service.js';
import { contactMessageSchema } from './contact.validation.js';

const submit: RequestHandler = async (req, res) => {
  const parsed = contactMessageSchema.safeParse(req.body);

  if (!parsed.success) {
    sendError(res, 'Please check the highlighted fields and try again.', {
      status: 400,
      code: 'INVALID_CONTACT_MESSAGE',
      details: parsed.error.flatten().fieldErrors,
    });
    return;
  }

  try {
    const saved = await contactService.create(parsed.data);

    sendSuccess(
      res,
      { id: saved.id, submittedAt: saved.submittedAt },
      { status: 201, message: 'Thank you! Your message has been received.' },
    );
  } catch {
    // Database details are intentionally never exposed to the client.
    sendError(res, 'We could not save your message right now. Please try again shortly.', {
      status: 503,
      code: 'CONTACT_STORAGE_UNAVAILABLE',
    });
  }
};

export const contactController = {
  submit,
} satisfies { submit: RequestHandler };

export interface ContactController {
  submit: RequestHandler;
}
