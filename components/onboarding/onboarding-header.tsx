import { Logo } from '@/components/brand/logo';
import { cn } from '@/lib/utils';

export type OnboardingStepId = 'profile' | 'premium' | 'tax';

interface OnboardingHeaderProps {
  step: OnboardingStepId;
  /** Visa skattetabell-steget (efter Premium-val / Stripe). */
  includeTaxStep?: boolean;
}

const STEPS: Array<{ id: OnboardingStepId; label: string }> = [
  { id: 'profile', label: 'Jobbprofil' },
  { id: 'premium', label: 'Premium' },
  { id: 'tax', label: 'Skattetabell' },
];

function stepOrder(id: OnboardingStepId): number {
  if (id === 'profile') return 0;
  if (id === 'premium') return 1;
  return 2;
}

export function OnboardingHeader({ step, includeTaxStep = true }: OnboardingHeaderProps) {
  const visibleSteps = includeTaxStep ? STEPS : STEPS.filter((s) => s.id !== 'tax');
  const currentIndex = Math.max(
    0,
    visibleSteps.findIndex((s) => s.id === step),
  );
  const current = visibleSteps[currentIndex] ?? visibleSteps[0]!;

  return (
    <header className="mb-6 space-y-4 text-center">
      <div className="flex justify-center">
        <Logo href={null} size="md" showWordmark />
      </div>
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">Onboarding</h1>
        <p className="text-sm text-muted-foreground text-balance">
          För att kunna använda plattformen på bästa sätt, fyll i uppgifterna nedan.
        </p>
      </div>
      <nav aria-label="Onboardingsteg" className="flex flex-col items-center gap-3">
        <ol className="flex w-full max-w-sm items-center justify-between gap-1">
          {visibleSteps.map((s, index) => {
            const done = stepOrder(step) > stepOrder(s.id);
            const active = s.id === step;
            return (
              <li key={s.id} className="flex flex-1 flex-col items-center gap-1.5">
                <span
                  className={cn(
                    'flex size-8 items-center justify-center rounded-full text-sm font-medium tabular-nums',
                    active && 'bg-primary text-primary-foreground',
                    done && !active && 'bg-primary/15 text-primary',
                    !active && !done && 'bg-muted text-muted-foreground',
                  )}
                  aria-current={active ? 'step' : undefined}
                >
                  {index + 1}
                </span>
                <span
                  className={cn(
                    'text-xs',
                    active ? 'font-medium text-foreground' : 'text-muted-foreground',
                  )}
                >
                  {s.label}
                </span>
              </li>
            );
          })}
        </ol>
        <p className="text-xs text-muted-foreground">
          Steg {currentIndex + 1} av {visibleSteps.length} · {current.label}
        </p>
      </nav>
    </header>
  );
}
