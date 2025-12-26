'use client';

import { LegacyWizardStep } from '@/lib/types';
import { Check } from 'lucide-react';

// Legacy WizardProgress - DEPRECATED
// This component is kept for backward compatibility with TripWizard.
// New implementations should use WizardHeader instead.

interface WizardProgressProps {
  currentStep: LegacyWizardStep;
  className?: string;
}

const STEPS: { key: LegacyWizardStep; label: string; number: number }[] = [
  { key: 'upload', label: 'Upload', number: 1 },
  { key: 'curate', label: 'Curate', number: 2 },
  { key: 'describe', label: 'Describe', number: 3 },
  { key: 'generate', label: 'Generate', number: 4 },
];

const STEP_ORDER: Record<LegacyWizardStep, number> = {
  upload: 0,
  curate: 1,
  describe: 2,
  generate: 3,
  complete: 4,
};

export function WizardProgress({ currentStep, className = '' }: WizardProgressProps) {
  const currentIndex = STEP_ORDER[currentStep];

  return (
    <div className={`flex items-center justify-center gap-2 sm:gap-4 ${className}`}>
      {STEPS.map((step, index) => {
        const isCompleted = currentIndex > index;
        const isCurrent = currentIndex === index;
        const isFuture = currentIndex < index;

        return (
          <div key={step.key} className="flex items-center">
            {/* Step indicator */}
            <div className="flex items-center gap-2">
              <div
                className={`
                  w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium transition-colors
                  ${isCompleted ? 'bg-[#B8860B] text-white' : ''}
                  ${isCurrent ? 'bg-[#B8860B] text-white ring-4 ring-[#B8860B]/20' : ''}
                  ${isFuture ? 'bg-gray-200 text-gray-400' : ''}
                `}
              >
                {isCompleted ? (
                  <Check className="h-4 w-4" />
                ) : (
                  step.number
                )}
              </div>
              <span
                className={`
                  text-sm font-medium hidden sm:block
                  ${isCompleted || isCurrent ? 'text-[#2D2A24]' : 'text-gray-400'}
                `}
              >
                {step.label}
              </span>
            </div>

            {/* Connector line */}
            {index < STEPS.length - 1 && (
              <div
                className={`
                  w-8 sm:w-12 h-0.5 mx-2 sm:mx-3
                  ${currentIndex > index ? 'bg-[#B8860B]' : 'bg-gray-200'}
                `}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
