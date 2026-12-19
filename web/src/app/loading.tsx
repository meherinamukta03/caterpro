export default function Loading() {
  return (
    <main className="mx-auto w-full max-w-6xl px-6 py-16" aria-busy="true">
      <div className="animate-pulse space-y-6">
        <div className="h-4 w-32 rounded bg-slate-200" />
        <div className="h-10 w-2/3 rounded bg-slate-200" />
        <div className="h-24 w-full rounded-xl bg-slate-100" />
      </div>
    </main>
  );
}
