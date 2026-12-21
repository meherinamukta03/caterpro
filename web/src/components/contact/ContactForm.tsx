'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { motion } from 'framer-motion';
import { Loader2, Send } from 'lucide-react';
import { useRef } from 'react';
import { useForm, type FieldPath } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';

import { ContactApiError, submitContactMessage } from '@/services/contact.service';

const contactFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Please enter your full name (at least 2 characters).')
    .max(100, 'Full name must be 100 characters or fewer.'),
  email: z
    .string()
    .trim()
    .email('Please enter a valid email address.')
    .max(254, 'Email address must be 254 characters or fewer.'),
  phone: z
    .string()
    .trim()
    .regex(
      /^\+?[0-9][0-9()\-\s]{6,19}$/,
      'Use digits only, with optional +, spaces, - or parentheses.',
    ),
  subject: z
    .string()
    .trim()
    .min(3, 'Please add a short subject (at least 3 characters).')
    .max(150, 'Subject must be 150 characters or fewer.'),
  message: z
    .string()
    .trim()
    .min(10, 'Please tell us a little more (at least 10 characters).')
    .max(2000, 'Message must be 2000 characters or fewer.'),
});

type ContactFormValues = z.infer<typeof contactFormSchema>;

const INPUT_BASE =
  'mt-1.5 block w-full rounded-xl border bg-[#F3E9DC]/60 px-3.5 py-3 text-sm text-[#493B38] placeholder:text-[#493B38]/45 transition-colors focus:bg-[#FFFFFF] focus:outline-none focus:ring-2 focus:ring-[#D9B9B0]/60';
const INPUT_OK = `${INPUT_BASE} border-[#E8D8C6] focus:border-[#A65D6A]`;
const INPUT_ERROR = `${INPUT_BASE} border-[#854653] focus:border-[#854653]`;

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;

  return (
    <p id={id} role="alert" className="mt-1.5 text-xs font-medium text-[#854653]">
      {message}
    </p>
  );
}

export function ContactForm() {
  const submittingRef = useRef(false);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ContactFormValues>({
    resolver: zodResolver(contactFormSchema),
    defaultValues: { name: '', email: '', phone: '', subject: '', message: '' },
    mode: 'onBlur',
  });

  const onSubmit = async (values: ContactFormValues) => {
    if (submittingRef.current) return;
    submittingRef.current = true;

    try {
      await submitContactMessage(values);
      toast.success('Your message has been sent. We will be in touch soon.');
      reset();
    } catch (error) {
      if (error instanceof ContactApiError) {
        if (error.status === 400 && error.fieldErrors) {
          for (const key of Object.keys(values) as FieldPath<ContactFormValues>[]) {
            const message = error.fieldErrors[key]?.[0];
            if (message) setError(key, { type: 'server', message });
          }
        }
        toast.error(error.message);
      } else {
        toast.error('Something went wrong. Please try again.');
      }
    } finally {
      submittingRef.current = false;
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 22 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: 'easeOut', delay: 0.08 }}
      className="min-w-0 rounded-3xl border border-[#E8D8C6] bg-[#FFFFFF] p-6 shadow-sm sm:p-8"
    >
      <h2 id="contact-form-heading" className="text-lg font-semibold text-[#493B38]">
        Send us a message
      </h2>
      <p className="mt-2 text-sm leading-6 text-[#493B38]/70">
        Fill in the details below and our team will review your enquiry.
      </p>

      <form noValidate onSubmit={handleSubmit(onSubmit)} className="mt-7 space-y-5" id="contact-form">
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="min-w-0">
            <label htmlFor="contact-name" className="text-sm font-medium text-[#493B38]">
              Full Name <span className="text-[#A65D6A]">*</span>
            </label>
            <input
              id="contact-name"
              type="text"
              autoComplete="name"
              placeholder="Your full name"
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? 'contact-name-error' : undefined}
              className={errors.name ? INPUT_ERROR : INPUT_OK}
              {...register('name')}
            />
            <FieldError id="contact-name-error" message={errors.name?.message} />
          </div>

          <div className="min-w-0">
            <label htmlFor="contact-email" className="text-sm font-medium text-[#493B38]">
              Email Address <span className="text-[#A65D6A]">*</span>
            </label>
            <input
              id="contact-email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? 'contact-email-error' : undefined}
              className={errors.email ? INPUT_ERROR : INPUT_OK}
              {...register('email')}
            />
            <FieldError id="contact-email-error" message={errors.email?.message} />
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div className="min-w-0">
            <label htmlFor="contact-phone" className="text-sm font-medium text-[#493B38]">
              Phone Number <span className="text-[#A65D6A]">*</span>
            </label>
            <input
              id="contact-phone"
              type="tel"
              autoComplete="tel"
              placeholder="+880 1XXX XXX XXX"
              aria-invalid={Boolean(errors.phone)}
              aria-describedby={errors.phone ? 'contact-phone-error' : undefined}
              className={errors.phone ? INPUT_ERROR : INPUT_OK}
              {...register('phone')}
            />
            <FieldError id="contact-phone-error" message={errors.phone?.message} />
          </div>

          <div className="min-w-0">
            <label htmlFor="contact-subject" className="text-sm font-medium text-[#493B38]">
              Subject <span className="text-[#A65D6A]">*</span>
            </label>
            <input
              id="contact-subject"
              type="text"
              placeholder="What is this about?"
              aria-invalid={Boolean(errors.subject)}
              aria-describedby={errors.subject ? 'contact-subject-error' : undefined}
              className={errors.subject ? INPUT_ERROR : INPUT_OK}
              {...register('subject')}
            />
            <FieldError id="contact-subject-error" message={errors.subject?.message} />
          </div>
        </div>

        <div className="min-w-0">
          <label htmlFor="contact-message" className="text-sm font-medium text-[#493B38]">
            Message <span className="text-[#A65D6A]">*</span>
          </label>
          <textarea
            id="contact-message"
            rows={6}
            placeholder="Tell us about your event, guest count, or menu ideas..."
            aria-invalid={Boolean(errors.message)}
            aria-describedby={errors.message ? 'contact-message-error' : undefined}
            className={`${errors.message ? INPUT_ERROR : INPUT_OK} resize-y`}
            {...register('message')}
          />
          <FieldError id="contact-message-error" message={errors.message?.message} />
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex min-w-44 items-center justify-center gap-2 rounded-full bg-[#A65D6A] px-6 py-3 text-sm font-semibold text-[#FFFFFF] transition-colors hover:bg-[#854653] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9B9B0] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FFFFFF] disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                Sending...
              </>
            ) : (
              <>
                <Send className="size-4" strokeWidth={2} aria-hidden="true" />
                Send message
              </>
            )}
          </button>
          <p className="text-xs text-[#493B38]/60">Fields marked * are required.</p>
        </div>
      </form>
    </motion.div>
  );
}
