'use client';

import { Trip, TripDay, Photo } from '@/lib/types';
import { Button } from '@/components/ui/Button';
import { X, AlertCircle, Check, Clock } from 'lucide-react';
import Image from 'next/image';

interface DraftPreviewProps {
  trip: Trip;
  tripDays: TripDay[];
  photos: Photo[];
  onClose: () => void;
  onEditDay: (dayId: string) => void;
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr + 'T00:00:00');
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

export function DraftPreview({
  trip,
  tripDays,
  photos,
  onClose,
  onEditDay,
}: DraftPreviewProps) {
  // Group photos by day
  const photosByDay = new Map<string, Photo[]>();
  tripDays.forEach((day) => {
    photosByDay.set(day.id, []);
  });

  photos.forEach((photo) => {
    if (!photo.taken_at || !photo.is_selected) return;
    const photoDate = new Date(photo.taken_at).toISOString().split('T')[0];
    const matchingDay = tripDays.find((d) => d.date === photoDate);
    if (matchingDay) {
      const existing = photosByDay.get(matchingDay.id) || [];
      existing.push(photo);
      photosByDay.set(matchingDay.id, existing);
    }
  });

  // Filter to only show non-skipped days
  const visibleDays = tripDays.filter((d) => d.status !== 'skipped');

  // Count complete vs incomplete
  const completeDays = visibleDays.filter((d) => d.status === 'complete').length;
  const incompleteDays = visibleDays.length - completeDays;

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
      <div className="bg-[#FDFBF7] rounded-xl max-w-4xl w-full max-h-[90vh] overflow-hidden shadow-xl flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b bg-white">
          <div>
            <h2 className="text-lg font-semibold text-[#2D2A24]">
              Draft Preview: {trip.title}
            </h2>
            <p className="text-sm text-gray-500">
              {completeDays} of {visibleDays.length} days complete
              {incompleteDays > 0 && (
                <span className="text-amber-600 ml-2">
                  ({incompleteDays} incomplete)
                </span>
              )}
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {incompleteDays > 0 && (
            <div className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-lg flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-amber-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-amber-800">
                  This is a draft preview
                </p>
                <p className="text-sm text-amber-700">
                  Incomplete days are shown with a dashed border. Complete all
                  days to generate your final story.
                </p>
              </div>
            </div>
          )}

          <div className="space-y-8">
            {visibleDays.map((day, index) => {
              const dayPhotos = photosByDay.get(day.id) || [];
              const isComplete = day.status === 'complete';
              const isInProgress = day.status === 'in_progress';

              return (
                <div
                  key={day.id}
                  className={`rounded-xl overflow-hidden ${
                    isComplete
                      ? 'border-2 border-gray-200'
                      : 'border-2 border-dashed border-amber-300 bg-amber-50/30'
                  }`}
                >
                  {/* Day header */}
                  <div
                    className={`p-4 flex items-center justify-between ${
                      isComplete ? 'bg-white' : 'bg-amber-50'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center ${
                          isComplete
                            ? 'bg-green-100 text-green-600'
                            : 'bg-amber-100 text-amber-600'
                        }`}
                      >
                        {isComplete ? (
                          <Check className="h-4 w-4" />
                        ) : (
                          <Clock className="h-4 w-4" />
                        )}
                      </div>
                      <div>
                        <h3 className="font-semibold text-[#2D2A24]">
                          Day {index + 1}
                          {day.title && `: ${day.title}`}
                        </h3>
                        <p className="text-sm text-gray-500">
                          {formatDate(day.date)}
                        </p>
                      </div>
                    </div>

                    {!isComplete && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          onClose();
                          onEditDay(day.id);
                        }}
                      >
                        {isInProgress ? 'Continue' : 'Start'}
                      </Button>
                    )}
                  </div>

                  {/* Day reflection */}
                  {day.user_reflection && (
                    <div className="px-4 py-3 border-t border-gray-100 bg-white">
                      <p className="text-gray-700 italic">
                        &ldquo;{day.user_reflection}&rdquo;
                      </p>
                    </div>
                  )}

                  {/* Photos grid */}
                  {dayPhotos.length > 0 ? (
                    <div
                      className={`p-4 border-t ${
                        isComplete ? 'bg-white' : 'bg-white/50'
                      }`}
                    >
                      <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
                        {dayPhotos.map((photo) => (
                          <div
                            key={photo.id}
                            className={`aspect-square relative rounded-lg overflow-hidden ${
                              !isComplete ? 'opacity-60' : ''
                            }`}
                          >
                            <Image
                              src={photo.public_url}
                              alt=""
                              fill
                              className="object-cover"
                              sizes="100px"
                            />
                            {photo.user_description && (
                              <div className="absolute bottom-0 left-0 right-0 bg-black/60 p-1">
                                <p className="text-[10px] text-white line-clamp-2">
                                  {photo.user_description}
                                </p>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div
                      className={`p-8 text-center border-t ${
                        isComplete ? 'bg-gray-50' : 'bg-white/50'
                      }`}
                    >
                      <p className="text-gray-500 text-sm">
                        No photos selected for this day
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t bg-white">
          <Button onClick={onClose} className="w-full">
            Close Preview
          </Button>
        </div>
      </div>
    </div>
  );
}
