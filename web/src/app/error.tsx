'use client';

import Link from 'next/link';

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="mx-auto flex min-h-[60vh] w-full max-w-3xl items-center px-6 py-16">
      <section className="w-full rounded-2xl border border-rose-200 bg-white p-8">
        <h1 className="text-2xl font-semibold text-slate-950">Something went wrong</h1>
        <p className="mt-3 text-sm text-slate-600">
          The page could not be loaded. Try again, or return to the home page.
        </p>
        <div className="mt-6 flex gap-3">
          <button
            type="button"
            onClick={reset}
            className="rounded-md bg-emerald-700 px-4 py-2 text-sm font-medium text-white"
          >
            Try again
          </button>
          <Link
            href="/"
            className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
          >
            Go home
          </Link>
        </div>
      </section>
    </main>
  );
}
