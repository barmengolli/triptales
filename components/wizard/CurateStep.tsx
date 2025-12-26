'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Photo, TripDay } from '@/lib/types';
import { Button } from '../ui/Button';
import { ArrowLeft, ArrowRight, Check, Info } from 'lucide-react';
import Image from 'next/image';
import { formatDate } from '@/lib/utils';

interface CurateStepProps {
  tripId: string;
  photos: Photo[];
  tripDays: TripDay[];
  onBack: () => void;
  onContinue: () => void;
}

interface GroupedPhotos {
  day: TripDay | null;
  date: string;
  photos: Photo[];
}

export function CurateStep({ tripId, photos, tripDays, onBack, onContinue }: CurateStepProps) {
  const supabase = createClient();
  const [selectedIds, setSelectedIds] = useState<Set<string>>(
    new Set(photos.filter((p) => p.is_selected).map((p) => p.id))
  );
  const [isSaving, setIsSaving] = useState(false);

  // Group photos by day
  const groupedPhotos: GroupedPhotos[] = groupPhotosByDay(photos, tripDays);

  const togglePhoto = (photoId: string) => {
    setSelectedIds((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(photoId)) {
        newSet.delete(photoId);
      } else {
        newSet.add(photoId);
      }
      return newSet;
    });
  };

  const toggleAllForDay = (dayPhotos: Photo[]) => {
    const allSelected = dayPhotos.every((p) => selectedIds.has(p.id));
    setSelectedIds((prev) => {
      const newSet = new Set(prev);
      dayPhotos.forEach((p) => {
        if (allSelected) {
          newSet.delete(p.id);
        } else {
          newSet.add(p.id);
        }
      });
      return newSet;
    });
  };

  const handleContinue = async () => {
    setIsSaving(true);
    try {
      // Update all photos with their selection status
      const updates = photos.map((photo) => ({
        id: photo.id,
        is_selected: selectedIds.has(photo.id),
      }));

      // Batch update using individual updates (Supabase doesn't support batch update directly)
      for (const update of updates) {
        await supabase
          .from('photos')
          .update({ is_selected: update.is_selected })
          .eq('id', update.id);
      }

      onContinue();
    } catch (error) {
      console.error('Error saving selections:', error);
      alert('Failed to save selections. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const selectedCount = selectedIds.size;
  const totalCount = photos.length;
  const canContinue = selectedCount >= 3;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="text-center">
        <h2 className="text-2xl font-bold text-[#2D2A24]">Select Photos for Your Book</h2>
        <p className="text-gray-600 mt-2">
          You uploaded {totalCount} photos. Pick the ones that tell your story.
        </p>
      </div>

      {/* Tip */}
      <div className="bg-amber-50 border border-amber-100 rounded-lg p-4">
        <div className="flex gap-3">
          <Info className="h-5 w-5 text-amber-600 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-amber-800">
            <strong>Tip:</strong> 15-25 photos usually makes a great book.
            You can always come back and adjust your selection later.
          </p>
        </div>
      </div>

      {/* Selection counter */}
      <div className="sticky top-0 bg-[#FDFBF7] z-10 py-3 border-b">
        <div className="flex justify-between items-center">
          <p className="font-medium text-[#2D2A24]">
            {selectedCount} of {totalCount} photos selected
          </p>
          {selectedCount < 3 && (
            <p className="text-sm text-red-600">Select at least 3 photos to continue</p>
          )}
        </div>
        {/* Progress bar */}
        <div className="w-full bg-gray-200 rounded-full h-1.5 mt-2">
          <div
            className="bg-[#B8860B] h-1.5 rounded-full transition-all duration-300"
            style={{ width: `${Math.min((selectedCount / totalCount) * 100, 100)}%` }}
          />
        </div>
      </div>

      {/* Photo grid by day */}
      <div className="space-y-8">
        {groupedPhotos.map(({ day, date, photos: dayPhotos }) => {
          const allSelected = dayPhotos.every((p) => selectedIds.has(p.id));
          const someSelected = dayPhotos.some((p) => selectedIds.has(p.id));
          const selectedInDay = dayPhotos.filter((p) => selectedIds.has(p.id)).length;

          return (
            <div key={date} className="bg-white rounded-xl shadow-sm overflow-hidden">
              {/* Day header */}
              <div className="flex items-center justify-between p-4 bg-gray-50 border-b">
                <div>
                  <h3 className="font-semibold text-[#2D2A24]">
                    {day ? formatDate(day.date) : 'Unknown Date'}
                  </h3>
                  <p className="text-sm text-gray-500">
                    {selectedInDay} of {dayPhotos.length} selected
                  </p>
                </div>
                <button
                  onClick={() => toggleAllForDay(dayPhotos)}
                  className="text-sm text-[#B8860B] hover:underline"
                >
                  {allSelected ? 'Deselect All' : 'Select All'}
                </button>
              </div>

              {/* Photo grid */}
              <div className="grid grid-cols-4 sm:grid-cols-5 md:grid-cols-6 gap-1 p-1">
                {dayPhotos.map((photo) => {
                  const isSelected = selectedIds.has(photo.id);
                  return (
                    <button
                      key={photo.id}
                      onClick={() => togglePhoto(photo.id)}
                      className={`
                        relative aspect-square overflow-hidden rounded-sm
                        transition-all duration-150
                        ${isSelected ? 'ring-2 ring-[#B8860B] ring-offset-1' : 'opacity-60 hover:opacity-100'}
                      `}
                    >
                      <Image
                        src={photo.public_url}
                        alt=""
                        fill
                        className="object-cover"
                        sizes="(max-width: 640px) 25vw, (max-width: 768px) 20vw, 16vw"
                      />
                      {/* Selection indicator */}
                      <div
                        className={`
                          absolute top-1 right-1 w-5 h-5 rounded-full
                          flex items-center justify-center transition-all
                          ${isSelected ? 'bg-[#B8860B]' : 'bg-black/30'}
                        `}
                      >
                        {isSelected && <Check className="h-3 w-3 text-white" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Navigation */}
      <div className="flex justify-between pt-4">
        <Button variant="outline" onClick={onBack}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </Button>
        <Button
          onClick={handleContinue}
          disabled={!canContinue || isSaving}
          isLoading={isSaving}
        >
          Continue
          <ArrowRight className="h-4 w-4 ml-2" />
        </Button>
      </div>
    </div>
  );
}

function groupPhotosByDay(photos: Photo[], days: TripDay[]): GroupedPhotos[] {
  const dayMap = new Map<string, TripDay>();
  days.forEach((day) => {
    dayMap.set(day.date, day);
  });

  const groupedMap = new Map<string, Photo[]>();

  photos.forEach((photo) => {
    const dateKey = photo.taken_at
      ? new Date(photo.taken_at).toISOString().split('T')[0]
      : 'unknown';

    if (!groupedMap.has(dateKey)) {
      groupedMap.set(dateKey, []);
    }
    groupedMap.get(dateKey)!.push(photo);
  });

  const result: GroupedPhotos[] = [];
  const sortedDates = Array.from(groupedMap.keys()).sort();

  sortedDates.forEach((date) => {
    result.push({
      day: dayMap.get(date) || null,
      date,
      photos: groupedMap.get(date) || [],
    });
  });

  return result;
}
