import { cn } from '@/lib/utils';
import { Check, ChevronRight } from 'lucide-react';

interface StepIndicatorProps {
  steps: string[];
  currentStep: number;
}

export function StepIndicator({ steps, currentStep }: StepIndicatorProps) {
  return (
    <nav className="flex items-center gap-1 overflow-x-auto">
      {steps.map((label, index) => {
        const isActive = index === currentStep;
        const isCompleted = index < currentStep;
        const isFuture = index > currentStep;

        return (
          <div key={label} className="flex items-center gap-1 shrink-0">
            <div
              className={cn(
                'flex items-center gap-2 px-3 py-2 text-sm font-mono transition-colors',
                isActive && 'text-brand-orange font-semibold border-b-2 border-brand-orange',
                isCompleted && 'text-gray-400 line-through',
                isFuture && 'text-gray-300'
              )}
            >
              {isCompleted && <Check className="h-3.5 w-3.5" />}
              <span>{index + 1}. {label}</span>
            </div>
            {index < steps.length - 1 && (
              <ChevronRight className="h-4 w-4 text-gray-300 shrink-0" />
            )}
          </div>
        );
      })}
    </nav>
  );
}
