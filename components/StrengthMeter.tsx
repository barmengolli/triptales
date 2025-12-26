'use client';

interface StrengthMeterProps {
  text: string;
  showHint?: boolean;
  compact?: boolean;
}

type StrengthLevel = 'basic' | 'fair' | 'good' | 'great' | 'excellent';

interface StrengthInfo {
  level: StrengthLevel;
  label: string;
  color: string;
  bgColor: string;
  barColor: string;
  percent: number;
  hint: string;
}

function calculateStrength(text: string): StrengthInfo {
  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;

  // With vision, empty descriptions still get a baseline since AI can see the photo
  if (wordCount === 0) {
    return {
      level: 'basic',
      label: 'Basic',
      color: 'text-amber-600',
      bgColor: 'bg-amber-50',
      barColor: 'bg-amber-400',
      percent: 25,
      hint: 'AI will describe what it sees. Add your perspective to make it personal.',
    };
  }

  if (wordCount <= 5) {
    return {
      level: 'fair',
      label: 'Fair',
      color: 'text-orange-600',
      bgColor: 'bg-orange-50',
      barColor: 'bg-orange-400',
      percent: 40,
      hint: 'Good start! Add who you were with or how you felt.',
    };
  }

  if (wordCount <= 15) {
    return {
      level: 'good',
      label: 'Good',
      color: 'text-lime-600',
      bgColor: 'bg-lime-50',
      barColor: 'bg-lime-400',
      percent: 60,
      hint: 'Nice! What made this moment special?',
    };
  }

  if (wordCount <= 30) {
    return {
      level: 'great',
      label: 'Great',
      color: 'text-green-600',
      bgColor: 'bg-green-50',
      barColor: 'bg-green-500',
      percent: 80,
      hint: 'This will be a vivid page in your story.',
    };
  }

  return {
    level: 'excellent',
    label: 'Excellent',
    color: 'text-emerald-600',
    bgColor: 'bg-emerald-50',
    barColor: 'bg-emerald-500',
    percent: 100,
    hint: 'Perfect! Rich detail for a memorable page.',
  };
}

export function StrengthMeter({ text, showHint = true, compact = false }: StrengthMeterProps) {
  const strength = calculateStrength(text);

  if (compact) {
    return (
      <div className="flex items-center gap-2">
        <div className="flex-1 h-1.5 bg-stone-200 rounded-full overflow-hidden">
          <div
            className={`h-full ${strength.barColor} transition-all duration-300`}
            style={{ width: `${strength.percent}%` }}
          />
        </div>
        <span className={`text-xs font-medium ${strength.color}`}>
          {strength.label}
        </span>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs text-stone-500">Story Strength</span>
        <span className={`text-xs font-medium ${strength.color}`}>
          {strength.label}
        </span>
      </div>

      {/* Progress bar */}
      <div className="h-2 bg-stone-200 rounded-full overflow-hidden">
        <div
          className={`h-full ${strength.barColor} transition-all duration-300`}
          style={{ width: `${strength.percent}%` }}
        />
      </div>

      {/* Hint text */}
      {showHint && (
        <p className={`text-xs ${strength.level === 'excellent' ? strength.color : 'text-stone-500'}`}>
          {strength.hint}
        </p>
      )}
    </div>
  );
}

// Export the calculation function for use in other components
export function getDescriptionStrength(text: string): StrengthInfo {
  return calculateStrength(text);
}

// Export types
export type { StrengthLevel, StrengthInfo };
