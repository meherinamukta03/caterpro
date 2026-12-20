import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[60vh] w-full max-w-3xl items-center px-6 py-16">
      <section className="w-full rounded-2xl border border-slate-200 bg-white p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-700">404</p>
        <h1 className="mt-3 text-2xl font-semibold text-slate-950">Page not found</h1>
        <p className="mt-3 text-sm text-slate-600">
          The requested Feastify page does not exist or is unavailable.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex rounded-md bg-emerald-700 px-4 py-2 text-sm font-medium text-white"
        >
          Return home
        </Link>
      </section>
    </main>
  );
}
