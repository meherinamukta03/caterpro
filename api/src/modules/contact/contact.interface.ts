export interface ContactMessageInput {
  name: string;
  email: string;
  phone?: string | null;
  subject: string;
  message: string;
}

export interface PublicContactMessage {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  subject: string;
  message: string;
  submittedAt: string;
}

export interface ContactService {
  create(input: ContactMessageInput): Promise<PublicContactMessage>;
}
