import { connectDatabase } from '../../config/db.js';

import type {
  ContactMessageInput,
  ContactService,
  PublicContactMessage,
} from './contact.interface.js';
import { ContactMessageModel } from './contact.model.js';

async function create(input: ContactMessageInput): Promise<PublicContactMessage> {
  await connectDatabase();

  const document = await ContactMessageModel.create({
    name: input.name,
    email: input.email,
    phone: input.phone || null,
    subject: input.subject,
    message: input.message,
  });

  return {
    id: document.id,
    name: document.name,
    email: document.email,
    phone: document.phone ?? null,
    subject: document.subject,
    message: document.message,
    submittedAt: document.createdAt.toISOString(),
  };
}

export const contactService = {
  create,
} satisfies Pick<ContactService, 'create'>;
