'use client';

import { TripDay, Photo } from '@/lib/types';
import { Button } from '@/components/ui/Button';
import { ArrowRight, Image as ImageIcon, MapPin, Calendar } from 'lucide-react';
import Image from 'next/image';

interface DayPreviewStepProps {
  day: TripDay;
  photos: Photo[];
  onContinue: () => void;
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr + 'T00:00:00');
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export function DayPreviewStep({
  day,
  photos,
  onContinue,
}: DayPreviewStepProps) {
  // Get unique locations from photos
  const locations = [...new Set(photos.map((p) => p.city).filter(Boolean))];

  return (
    <div className="space-y-6">
      {/* Day header */}
      <div className="text-center">
        <h1 className="text-2xl font-bold text-[#2D2A24] mb-2">
          Day {day.day_number}
          {day.title && <span className="font-normal">: {day.title}</span>}
        </h1>
        <div className="flex items-center justify-center gap-4 text-gray-600">
          <span className="flex items-center gap-1">
            <Calendar className="h-4 w-4" />
            {formatDate(day.date)}
          </span>
          {locations.length > 0 && (
            <span className="flex items-center gap-1">
              <MapPin className="h-4 w-4" />
              {locations.join(', ')}
            </span>
          )}
        </div>
      </div>

      {/* Photo count */}
      <div className="bg-white rounded-xl p-4 text-center shadow-sm">
        <div className="flex items-center justify-center gap-2 text-lg">
          <ImageIcon className="h-5 w-5 text-[#B8860B]" />
          <span className="font-semibold text-[#2D2A24]">
            {photos.length} photos
          </span>
          <span className="text-gray-500">from this day</span>
        </div>
        <p className="text-sm text-gray-600 mt-1">
          Take a quick look, then select which photos to include in your story.
        </p>
      </div>

      {/* Photo grid preview */}
      <div className="bg-white rounded-xl p-4 shadow-sm">
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-2">
          {photos.map((photo) => (
            <div
              key={photo.id}
              className="aspect-square relative rounded-lg overflow-hidden bg-gray-100"
            >
              <Image
                src={photo.public_url}
                alt={photo.filename || 'Photo'}
                fill
                className="object-cover"
                sizes="(max-width: 640px) 33vw, (max-width: 768px) 25vw, (max-width: 1024px) 20vw, 16vw"
              />
            </div>
          ))}
        </div>
      </div>

      {/* Continue button */}
      <div className="flex justify-center">
        <Button size="lg" onClick={onContinue}>
          Select Photos
          <ArrowRight className="h-5 w-5 ml-2" />
        </Button>
      </div>
    </div>
  );
}
