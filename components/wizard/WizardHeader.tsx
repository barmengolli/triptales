'use client';

import { Trip, TripDay, Photo, TripProgress } from '@/lib/types';
import { Button } from '@/components/ui/Button';
import { ArrowLeft, Save, X } from 'lucide-react';
import Link from 'next/link';

interface WizardHeaderProps {
  trip: Trip;
  tripDays: TripDay[];
  photos: Photo[];
  currentView: 'dashboard' | 'day-flow';
  currentDay?: TripDay;
  currentPhotoIndex?: number;
  totalPhotosInDay?: number;
  onSaveAndExit?: () => void;
  onBack?: () => void;
  isSaving?: boolean;
}

function calculateProgress(tripDays: TripDay[], photos: Photo[]): TripProgress {
  const totalDays = tripDays.length;
  const completedDays = tripDays.filter((d) => d.status === 'complete').length;
  const skippedDays = tripDays.filter((d) => d.status === 'skipped').length;
  const inProgressDays = tripDays.filter((d) => d.status === 'in_progress').length;
  const notStartedDays = tripDays.filter((d) => d.status === 'not_started').length;

  const totalPhotos = photos.length;
  const selectedPhotos = photos.filter((p) => p.is_selected).length;
  const describedPhotos = photos.filter(
    (p) => p.is_selected && p.user_description
  ).length;

  return {
    totalDays,
    completedDays,
    skippedDays,
    inProgressDays,
    notStartedDays,
    totalPhotos,
    selectedPhotos,
    describedPhotos,
  };
}

export function WizardHeader({
  trip,
  tripDays,
  photos,
  currentView,
  currentDay,
  currentPhotoIndex,
  totalPhotosInDay,
  onSaveAndExit,
  onBack,
  isSaving = false,
}: WizardHeaderProps) {
  const progress = calculateProgress(tripDays, photos);
  const activeDays = progress.totalDays - progress.skippedDays;

  return (
    <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Left side - Back navigation */}
          <div className="flex items-center gap-4">
            {currentView === 'day-flow' && onBack ? (
              <button
                onClick={onBack}
                className="flex items-center gap-2 text-gray-600 hover:text-[#B8860B] transition-colors"
              >
                <ArrowLeft className="h-5 w-5" />
                <span className="hidden sm:inline">Back to Dashboard</span>
              </button>
            ) : (
              <Link
                href="/dashboard"
                className="flex items-center gap-2 text-gray-600 hover:text-[#B8860B] transition-colors"
              >
                <X className="h-5 w-5" />
                <span className="hidden sm:inline">Exit</span>
              </Link>
            )}
          </div>

          {/* Center - Progress info */}
          <div className="flex-1 flex flex-col items-center justify-center">
            <h1 className="text-lg font-semibold text-[#2D2A24] truncate max-w-xs sm:max-w-md">
              {trip.title}
            </h1>
            <div className="text-sm text-gray-500">
              {currentView === 'dashboard' ? (
                <span>
                  {progress.completedDays} of {activeDays} days complete
                  {progress.skippedDays > 0 && (
                    <span className="text-gray-400">
                      {' '}
                      ({progress.skippedDays} skipped)
                    </span>
                  )}
                </span>
              ) : currentDay ? (
                <span>
                  Day {currentDay.day_number || 1}
                  {currentDay.title && `: ${currentDay.title}`}
                  {currentPhotoIndex !== undefined &&
                    totalPhotosInDay !== undefined && (
                      <span className="ml-2 text-gray-400">
                        Photo {currentPhotoIndex + 1} of {totalPhotosInDay}
                      </span>
                    )}
                </span>
              ) : null}
            </div>
          </div>

          {/* Right side - Save & Exit */}
          <div className="flex items-center gap-2">
            {onSaveAndExit && (
              <Button
                variant="outline"
                size="sm"
                onClick={onSaveAndExit}
                disabled={isSaving}
              >
                <Save className="h-4 w-4 mr-2" />
                {isSaving ? 'Saving...' : 'Save & Exit'}
              </Button>
            )}
          </div>
        </div>

        {/* Progress bar for dashboard view */}
        {currentView === 'dashboard' && activeDays > 0 && (
          <div className="pb-3">
            <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#B8860B] transition-all duration-300"
                style={{
                  width: `${(progress.completedDays / activeDays) * 100}%`,
                }}
              />
            </div>
          </div>
        )}

        {/* Progress bar for day flow */}
        {currentView === 'day-flow' &&
          totalPhotosInDay !== undefined &&
          currentPhotoIndex !== undefined && (
            <div className="pb-3">
              <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#B8860B] transition-all duration-300"
                  style={{
                    width: `${
                      ((currentPhotoIndex + 1) / totalPhotosInDay) * 100
                    }%`,
                  }}
                />
              </div>
            </div>
          )}
      </div>
    </header>
  );
}
