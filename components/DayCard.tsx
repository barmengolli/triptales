'use client';

import { useState, useMemo } from 'react';
import { Photo, TripDay } from '@/lib/types';
import { PhotoGrid } from './PhotoGrid';
import { PhotoModal } from './PhotoModal';
import { Textarea } from './ui/Textarea';
import { createClient } from '@/lib/supabase/client';
import { formatDate } from '@/lib/utils';
import { Calendar, MapPin } from 'lucide-react';
import debounce from 'lodash.debounce';

interface DayCardProps {
  day: TripDay | null;
  photos: Photo[];
  tripId: string;
}

export function DayCard({ day, photos, tripId }: DayCardProps) {
  const supabase = createClient();
  const [reflection, setReflection] = useState(day?.user_reflection || '');
  const [dayTitle, setDayTitle] = useState(day?.title || '');
  const [selectedPhoto, setSelectedPhoto] = useState<Photo | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const dateDisplay = day?.date
    ? formatDate(day.date)
    : photos[0]?.taken_at
      ? formatDate(photos[0].taken_at.split('T')[0])
      : 'Unknown Date';

  const cityDisplay = day?.city || photos.find((p) => p.city)?.city;

  const saveReflection = useMemo(
    () =>
      debounce(async (value: string) => {
        if (!day) return;
        setIsSaving(true);
        await supabase
          .from('trip_days')
          .update({ user_reflection: value })
          .eq('id', day.id);
        setIsSaving(false);
      }, 1000),
    [day?.id]
  );

  const saveTitle = useMemo(
    () =>
      debounce(async (value: string) => {
        if (!day) return;
        setIsSaving(true);
        await supabase
          .from('trip_days')
          .update({ title: value })
          .eq('id', day.id);
        setIsSaving(false);
      }, 1000),
    [day?.id]
  );

  const handleReflectionChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const value = e.target.value;
    setReflection(value);
    saveReflection(value);
  };

  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setDayTitle(value);
    saveTitle(value);
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
      {/* Day Header */}
      <div className="p-6 border-b border-gray-100">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="flex-1">
            <div className="flex items-center gap-4 mb-2">
              <span className="flex items-center gap-1 text-gray-500">
                <Calendar className="h-4 w-4" />
                {dateDisplay}
              </span>
              {cityDisplay && (
                <span className="flex items-center gap-1 text-gray-500">
                  <MapPin className="h-4 w-4" />
                  {cityDisplay}
                </span>
              )}
              {day?.day_number && (
                <span className="bg-[#B8860B]/10 text-[#B8860B] px-2 py-0.5 rounded text-sm font-medium">
                  Day {day.day_number}
                </span>
              )}
            </div>
            <input
              type="text"
              value={dayTitle}
              onChange={handleTitleChange}
              placeholder="Give this day a title..."
              className="text-xl font-semibold text-[#2D2A24] bg-transparent border-none focus:outline-none focus:ring-0 w-full placeholder:text-gray-400"
            />
          </div>
          {isSaving && (
            <span className="text-sm text-gray-400">Saving...</span>
          )}
        </div>
      </div>

      {/* Photos Grid */}
      <div className="p-6">
        <PhotoGrid photos={photos} onPhotoClick={setSelectedPhoto} />
      </div>

      {/* Reflection Section */}
      <div className="px-6 pb-6">
        <Textarea
          label="Your Reflection"
          value={reflection}
          onChange={handleReflectionChange}
          placeholder="What happened this day? What did you see, feel, experience? This will help create your story..."
          rows={4}
        />
      </div>

      {/* Photo Modal */}
      {selectedPhoto && (
        <PhotoModal
          photo={selectedPhoto}
          onClose={() => setSelectedPhoto(null)}
          tripId={tripId}
        />
      )}
    </div>
  );
}
