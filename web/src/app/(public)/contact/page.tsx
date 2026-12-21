import type { Metadata } from 'next';

import { ContactDetails, ContactForm, ContactHero } from '@/components/contact';

export const metadata: Metadata = {
  title: 'Contact',
  description:
    'Contact Feastify about catering packages, menus, and upcoming events. Send an enquiry and our team will get back to you.',
};

export default function ContactPage() {
  return (
    <main className="min-w-0">
      <ContactHero />
      <section
        aria-labelledby="contact-form-heading"
        className="bg-gradient-to-b from-[#F3E9DC] to-[#E8D8C6]/70"
      >
        <div className="mx-auto grid w-full max-w-7xl gap-8 px-4 py-14 sm:px-6 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-12 lg:px-8 lg:py-20">
          <ContactDetails />
          <ContactForm />
        </div>
      </section>
    </main>
  );
}
