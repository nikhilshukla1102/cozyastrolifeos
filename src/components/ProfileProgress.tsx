import { Check, LoaderCircle } from 'lucide-react';
import { CozyAstroWordmark } from './CozyAstroOrbitLogo';

const steps = ['Creating your birth charts', 'Analyzing planets and life periods', 'Organizing habits and weekly to-dos', 'Comparing dates for your year'];

export function ProfileProgress({ name, step }: { name: string; step: number | null }) {
  return (
    <main className="min-h-dvh cozy-paper-bg flex flex-col items-center justify-center gap-8 py-10 px-5 text-[var(--text-primary)]">
      <CozyAstroWordmark variant="lg" />
      <section className="glass-panel w-full max-w-md rounded-[28px] p-6 sm:p-8" role="status" aria-live="polite">
        <h1 className="font-display text-2xl font-semibold break-words">{step === null ? 'Updating your planner' : `Getting ready for ${name}`}</h1>
        {step === null ? <p className="flex items-center gap-3 mt-4 text-sm"><LoaderCircle className="size-4 animate-spin"/>Comparing your chart with daily transits…</p> : (
          <>
            <div className="h-1.5 rounded-full bg-[var(--tone-lavender)] my-6 overflow-hidden">
              <div className="bg-[var(--accent)] h-full transition-all duration-500" style={{width: `${(step + 1) / steps.length * 100}%`}} />
            </div>
            <ol className="space-y-4">
              {steps.map((label, i) => (
                <li key={label} aria-current={i === step ? 'step' : undefined} className={`flex gap-3 items-center text-sm ${i === step ? 'text-[var(--accent)] font-semibold' : 'text-[var(--text-secondary)]'}`}>
                  <span className="rounded-full size-7 shrink-0 grid place-items-center bg-[var(--tone-lavender)] text-xs">
                    {i < step ? <Check className="size-4"/> : i === step ? <LoaderCircle className="size-4 animate-spin"/> : i + 1}
                  </span>{label}{i === step ? '…' : ''}
                </li>
              ))}
            </ol>
          </>
        )}
      </section>
    </main>
  );
}
