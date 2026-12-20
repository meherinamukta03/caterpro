import type { ReactNode } from 'react';

interface PagePlaceholderProps {
  title: string;
  description: string;
  area?: string;
  actions?: ReactNode;
}

export function PagePlaceholder({
  title,
  description,
  area = 'Feastify',
  actions,
}: PagePlaceholderProps) {
  return (
    <main className="mx-auto flex min-h-[60vh] w-full max-w-6xl flex-col justify-center px-6 py-16">
      <section className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-700">
          {area}
        </p>
        <h1 className="mt-3 text-3xl font-semibold text-slate-950">{title}</h1>
        <p className="mt-4 max-w-2xl text-sm leading-6 text-slate-600">{description}</p>
        {actions ? <div className="mt-6 flex flex-wrap gap-3">{actions}</div> : null}
      </section>
    </main>
  );
}
