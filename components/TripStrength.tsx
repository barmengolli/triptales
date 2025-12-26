'use client';

import { Photo } from '@/lib/types';
import { getDescriptionStrength } from './StrengthMeter';
import { Sparkles, CheckCircle2, Eye } from 'lucide-react';
import Link from 'next/link';

interface TripStrengthProps {
  photos: Photo[];
  tripId: string;
}

interface StrengthBreakdown {
  excellent: number;
  great: number;
  good: number;
  fair: number;
  basic: number;
}

function getBreakdown(photos: Photo[]): StrengthBreakdown {
  const breakdown: StrengthBreakdown = {
    excellent: 0,
    great: 0,
    good: 0,
    fair: 0,
    basic: 0,
  };

  photos.forEach((photo) => {
    const strength = getDescriptionStrength(photo.user_description || '');
    switch (strength.level) {
      case 'excellent':
        breakdown.excellent++;
        break;
      case 'great':
        breakdown.great++;
        break;
      case 'good':
        breakdown.good++;
        break;
      case 'fair':
        breakdown.fair++;
        break;
      case 'basic':
        breakdown.basic++;
        break;
    }
  });

  return breakdown;
}

function getOverallStrength(breakdown: StrengthBreakdown, total: number): {
  level: 'basic' | 'fair' | 'good' | 'great' | 'excellent';
  percent: number;
  label: string;
  color: string;
  barColor: string;
} {
  if (total === 0) {
    return {
      level: 'basic',
      percent: 0,
      label: 'No photos',
      color: 'text-stone-400',
      barColor: 'bg-stone-300',
    };
  }

  // Weight: excellent=100, great=80, good=60, fair=40, basic=25
  // With vision, even basic (no description) has value
  const score =
    (breakdown.excellent * 100 +
      breakdown.great * 80 +
      breakdown.good * 60 +
      breakdown.fair * 40 +
      breakdown.basic * 25) /
    total;

  if (score >= 80) {
    return {
      level: 'excellent',
      percent: Math.min(100, score),
      label: 'Excellent',
      color: 'text-emerald-600',
      barColor: 'bg-emerald-500',
    };
  }

  if (score >= 65) {
    return {
      level: 'great',
      percent: score,
      label: 'Great',
      color: 'text-green-600',
      barColor: 'bg-green-500',
    };
  }

  if (score >= 50) {
    return {
      level: 'good',
      percent: score,
      label: 'Good',
      color: 'text-lime-600',
      barColor: 'bg-lime-400',
    };
  }

  if (score >= 35) {
    return {
      level: 'fair',
      percent: score,
      label: 'Fair',
      color: 'text-orange-600',
      barColor: 'bg-orange-400',
    };
  }

  return {
    level: 'basic',
    percent: Math.max(25, score),
    label: 'Basic',
    color: 'text-amber-600',
    barColor: 'bg-amber-400',
  };
}

export function TripStrength({ photos, tripId }: TripStrengthProps) {
  const breakdown = getBreakdown(photos);
  const total = photos.length;
  const overall = getOverallStrength(breakdown, total);

  const personalizedCount = breakdown.excellent + breakdown.great + breakdown.good;
  const basicCount = breakdown.basic;

  if (total === 0) {
    return null;
  }

  return (
    <div className="bg-white rounded-xl border border-stone-200 p-5">
      <div className="flex items-center gap-2 mb-4">
        <Sparkles className="h-5 w-5 text-[#B8860B]" />
        <h3 className="font-semibold text-[#2D2A24]">Story Strength</h3>
      </div>

      {/* Overall progress bar */}
      <div className="mb-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm text-stone-600">Overall</span>
          <span className={`text-sm font-medium ${overall.color}`}>
            {overall.label}
          </span>
        </div>
        <div className="h-3 bg-stone-200 rounded-full overflow-hidden">
          <div
            className={`h-full ${overall.barColor} transition-all duration-500`}
            style={{ width: `${overall.percent}%` }}
          />
        </div>
      </div>

      {/* Breakdown stats */}
      <div className="space-y-2 text-sm">
        {personalizedCount > 0 && (
          <div className="flex items-center gap-2 text-green-700">
            <CheckCircle2 className="h-4 w-4" />
            <span>
              {personalizedCount} of {total} photos have personal details
            </span>
          </div>
        )}

        {basicCount > 0 && (
          <div className="flex items-center gap-2 text-amber-600">
            <Eye className="h-4 w-4" />
            <span>
              {basicCount} {basicCount === 1 ? 'photo' : 'photos'} will use AI vision only
            </span>
          </div>
        )}
      </div>

      {/* Helpful message */}
      <div className="mt-4 pt-4 border-t border-stone-100">
        {overall.level === 'excellent' || overall.level === 'great' ? (
          <p className="text-sm text-green-700">
            Your story will be rich with personal memories!
          </p>
        ) : overall.level === 'good' ? (
          <p className="text-sm text-stone-600">
            Good foundation! Add more personal details for an even richer story.
          </p>
        ) : basicCount === total ? (
          <p className="text-sm text-stone-600">
            AI will describe what it sees in your photos. Add personal details to make your story unique.
          </p>
        ) : (
          <p className="text-sm text-stone-600">
            Your story will mix AI observations with your memories. Add more details for a personal touch.
          </p>
        )}
      </div>

      {/* Action buttons */}
      <div className="mt-4 flex gap-3">
        <Link
          href={`/trip/${tripId}/story`}
          className="flex-1 text-center px-4 py-2 bg-[#B8860B] text-white rounded-lg hover:bg-[#9A7209] transition-colors text-sm font-medium"
        >
          Generate Story
        </Link>
      </div>
    </div>
  );
}
