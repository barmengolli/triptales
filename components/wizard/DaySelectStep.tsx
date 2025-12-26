'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { TripDay, Photo } from '@/lib/types';
import { Button } from '@/components/ui/Button';
import { ArrowLeft, ArrowRight, Check, CheckSquare, Square } from 'lucide-react';
import Image from 'next/image';

interface DaySelectStepProps {
  tripId: string;
  day: TripDay;
  photos: Photo[];
  onBack: () => void;
  onContinue: () => void;
  onPhotoSelectionChange: (photoId: string, selected: boolean) => void;
}

export function DaySelectStep({
  tripId,
  day,
  photos,
  onBack,
  onContinue,
  onPhotoSelectionChange,
}: DaySelectStepProps) {
  const supabase = createClient();
  const [isSaving, setIsSaving] = useState(false);

  const selectedCount = photos.filter((p) => p.is_selected).length;
  const allSelected = selectedCount === photos.length;
  const noneSelected = selectedCount === 0;

  const handleTogglePhoto = async (photo: Photo) => {
    const newSelected = !photo.is_selected;

    // Optimistically update UI
    onPhotoSelectionChange(photo.id, newSelected);

    // Save to database
    await supabase
      .from('photos')
      .update({ is_selected: newSelected })
      .eq('id', photo.id);
  };

  const handleSelectAll = async () => {
    setIsSaving(true);
    try {
      const photoIds = photos.map((p) => p.id);
      await supabase
        .from('photos')
        .update({ is_selected: true })
        .in('id', photoIds);

      photos.forEach((p) => onPhotoSelectionChange(p.id, true));
    } catch (error) {
      console.error('Error selecting all:', error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeselectAll = async () => {
    setIsSaving(true);
    try {
      const photoIds = photos.map((p) => p.id);
      await supabase
        .from('photos')
        .update({ is_selected: false })
        .in('id', photoIds);

      photos.forEach((p) => onPhotoSelectionChange(p.id, false));
    } catch (error) {
      console.error('Error deselecting all:', error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleContinue = async () => {
    if (noneSelected) return;
    setIsSaving(true);
    try {
      onContinue();
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="text-center">
        <h1 className="text-2xl font-bold text-[#2D2A24] mb-2">
          Select Photos
        </h1>
        <p className="text-gray-600">
          Choose which photos from Day {day.day_number} to include in your
          story. You can always add or remove photos later.
        </p>
      </div>

      {/* Selection controls */}
      <div className="bg-white rounded-xl p-4 shadow-sm">
        <div className="flex items-center justify-between">
          <span className="font-medium text-[#2D2A24]">
            {selectedCount} of {photos.length} selected
          </span>
          <div className="flex gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleSelectAll}
              disabled={allSelected || isSaving}
            >
              <CheckSquare className="h-4 w-4 mr-1" />
              Select All
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleDeselectAll}
              disabled={noneSelected || isSaving}
            >
              <Square className="h-4 w-4 mr-1" />
              Deselect All
            </Button>
          </div>
        </div>
      </div>

      {/* Photo grid */}
      <div className="bg-white rounded-xl p-4 shadow-sm">
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {photos.map((photo) => (
            <button
              key={photo.id}
              onClick={() => handleTogglePhoto(photo)}
              className={`relative aspect-square rounded-lg overflow-hidden border-2 transition-all ${
                photo.is_selected
                  ? 'border-[#B8860B] ring-2 ring-[#B8860B]/20'
                  : 'border-transparent hover:border-gray-300'
              }`}
            >
              <Image
                src={photo.public_url}
                alt={photo.filename || 'Photo'}
                fill
                className={`object-cover transition-opacity ${
                  photo.is_selected ? 'opacity-100' : 'opacity-60'
                }`}
                sizes="(max-width: 640px) 50vw, (max-width: 768px) 33vw, 25vw"
              />

              {/* Selection indicator */}
              <div
                className={`absolute top-2 right-2 w-6 h-6 rounded-full flex items-center justify-center transition-colors ${
                  photo.is_selected
                    ? 'bg-[#B8860B] text-white'
                    : 'bg-white/80 text-gray-400'
                }`}
              >
                {photo.is_selected ? (
                  <Check className="h-4 w-4" />
                ) : (
                  <div className="w-4 h-4 border-2 border-gray-400 rounded-full" />
                )}
              </div>

              {/* Time overlay */}
              {photo.taken_at && (
                <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 to-transparent p-2">
                  <span className="text-xs text-white">
                    {new Date(photo.taken_at).toLocaleTimeString('en-US', {
                      hour: 'numeric',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Validation message */}
      {noneSelected && (
        <div className="text-center text-amber-600 text-sm">
          Please select at least one photo to continue.
        </div>
      )}

      {/* Navigation buttons */}
      <div className="flex justify-between">
        <Button variant="outline" onClick={onBack}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </Button>
        <Button onClick={handleContinue} disabled={noneSelected || isSaving}>
          Continue
          <ArrowRight className="h-4 w-4 ml-2" />
        </Button>
      </div>
    </div>
  );
}
