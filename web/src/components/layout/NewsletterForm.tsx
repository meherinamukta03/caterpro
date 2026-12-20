'use client';

import { Send } from 'lucide-react';
import { useState, type FormEvent } from 'react';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Feedback = {
  type: 'error' | 'info';
  message: string;
};

export function NewsletterForm() {
  const [email, setEmail] = useState('');
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const value = email.trim();

    if (!EMAIL_PATTERN.test(value)) {
      setFeedback({
        type: 'error',
        message: 'Please enter a valid email address.',
      });
      return;
    }

    setFeedback({
      type: 'info',
      message: 'Email looks valid. Newsletter subscriptions are not available yet.',
    });
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="w-full max-w-xl">
      <label htmlFor="newsletter-email" className="sr-only">
        Email address
      </label>
      <div className="flex w-full flex-col gap-2 sm:flex-row">
        <input
          id="newsletter-email"
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="Your email address"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            if (feedback?.type === 'error') setFeedback(null);
          }}
          aria-invalid={feedback?.type === 'error'}
          aria-describedby="newsletter-feedback"
          className="min-w-0 flex-1 rounded-full border border-[#E8D8C6] bg-[#F3E9DC] px-4 py-2.5 text-sm text-[#493B38] placeholder:text-[#493B38]/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9B9B0]"
        />
        <button
          type="submit"
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#A65D6A] px-5 py-2.5 text-sm font-semibold text-[#FFFFFF] transition-colors hover:bg-[#D9B9B0] hover:text-[#493B38] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9B9B0] focus-visible:ring-offset-2 focus-visible:ring-offset-[#854653]"
        >
          Subscribe
          <Send className="size-4" strokeWidth={1.8} aria-hidden="true" />
        </button>
      </div>

      {feedback ? (
        <p
          id="newsletter-feedback"
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`mt-2 text-xs leading-5 ${
            feedback.type === 'error'
              ? 'text-[#FFFFFF]'
              : 'text-[#F3E9DC]/85'
          }`}
        >
          {feedback.message}
        </p>
      ) : null}
    </form>
  );
}
