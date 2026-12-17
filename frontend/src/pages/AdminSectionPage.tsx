import { Sparkles } from 'lucide-react';
import { useOutletContext } from 'react-router-dom';
import type { AdminSection } from '@/pages/AdminPage';

export function AdminSectionPage() {
  const { section } = useOutletContext<{ section: AdminSection }>();
  const Icon = section.icon;

  return (
    <div className="mx-auto max-w-5xl">
      <div className="shadow-warm relative overflow-hidden rounded-[2rem] border border-white/85 bg-white/70 p-8 backdrop-blur-xl sm:p-10">
        <div className="pointer-events-none absolute -right-24 -top-28 size-72 rounded-full bg-oven-200/55 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -left-20 size-64 rounded-full bg-oven-100/70 blur-3xl" />

        <div className="relative flex flex-col gap-8 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-oven-200 bg-oven-50 px-3 py-1.5 text-[0.65rem] font-bold uppercase tracking-[0.18em] text-oven-700">
              <Sparkles className="size-3.5" />
              Sección en preparación
            </div>

            <div className="mt-7 flex size-14 items-center justify-center rounded-2xl bg-espresso-900 text-oven-300 shadow-[0_16px_30px_-16px_rgba(45,29,19,0.9)]">
              <Icon className="size-6.5" strokeWidth={1.8} />
            </div>

            <h2 className="mt-5 font-display text-4xl font-semibold tracking-[-0.025em] text-espresso-950 sm:text-5xl">
              {section.label}
            </h2>

            <p className="mt-4 text-base leading-7 text-espresso-700/75">
              {section.description}
            </p>

            <p className="mt-2 text-sm leading-6 text-espresso-700/50">
              El contenido de esta sección se construirá en la siguiente iteración.
            </p>
          </div>

          <div className="grid w-full gap-3 sm:grid-cols-2 lg:w-[22rem]">
            {[0, 1, 2, 3].map((item) => (
              <div
                key={item}
                className="rounded-2xl border border-dashed border-espresso-900/10 bg-cream-50/65 p-4"
              >
                <div className="h-2.5 w-16 rounded-full bg-espresso-900/10" />
                <div className="mt-3 h-2 w-full rounded-full bg-espresso-900/6" />
                <div className="mt-2 h-2 w-2/3 rounded-full bg-espresso-900/6" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
