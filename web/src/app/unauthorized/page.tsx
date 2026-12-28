import Link from 'next/link';

export default function UnauthorizedPage() {
  return (
    <main className="mx-auto flex min-h-[60vh] w-full max-w-3xl items-center px-6 py-16">
      <section className="w-full rounded-3xl border border-[#E8D8C6] bg-white p-8 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#A65D6A]">403</p>
        <h1 className="mt-3 text-2xl font-semibold text-[#493B38]">Unauthorized Access</h1>
        <p className="mt-3 text-sm text-[#766762]">
          Your account does not have permission to view this page or perform this action.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/"
            className="inline-flex rounded-full bg-[#854653] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#A65D6A]"
          >
            Return home
          </Link>
          <Link
            href="/login"
            className="inline-flex rounded-full border border-[#D9B9B0] px-5 py-2.5 text-sm font-semibold text-[#854653] transition-colors hover:bg-[#F3E9DC]"
          >
            Sign in
          </Link>
        </div>
      </section>
    </main>
  );
}
