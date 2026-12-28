import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[60vh] w-full max-w-3xl items-center px-6 py-16">
      <section className="w-full rounded-3xl border border-[#E8D8C6] bg-white p-8 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#A65D6A]">404</p>
        <h1 className="mt-3 text-2xl font-semibold text-[#493B38]">Page not found</h1>
        <p className="mt-3 text-sm text-[#766762]">
          The requested Feastify page does not exist or is unavailable.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex rounded-full bg-[#854653] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#A65D6A]"
        >
          Return home
        </Link>
      </section>
    </main>
  );
}
