'use client';

import { useState, useEffect, useMemo } from 'react';
import { createClient } from '@/lib/supabase/client';
import { TripDay, Photo } from '@/lib/types';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { ArrowLeft, ArrowRight, Sparkles, Image as ImageIcon } from 'lucide-react';
import Image from 'next/image';
import debounce from 'lodash.debounce';

interface DaySummaryStepProps {
  tripId: string;
  day: TripDay;
  selectedPhotos: Photo[];
  onBack: () => void;
  onContinue: () => void;
}

export function DaySummaryStep({
  tripId,
  day,
  selectedPhotos,
  onBack,
  onContinue,
}: DaySummaryStepProps) {
  const supabase = createClient();
  const [title, setTitle] = useState(day.title || '');
  const [reflection, setReflection] = useState(day.user_reflection || '');
  const [isSaving, setIsSaving] = useState(false);

  // Debounced save for title
  const saveTitle = useMemo(
    () =>
      debounce(async (value: string) => {
        setIsSaving(true);
        await supabase
          .from('trip_days')
          .update({ title: value || null })
          .eq('id', day.id);
        setIsSaving(false);
      }, 1000),
    [day.id, supabase]
  );

  // Debounced save for reflection
  const saveReflection = useMemo(
    () =>
      debounce(async (value: string) => {
        setIsSaving(true);
        await supabase
          .from('trip_days')
          .update({ user_reflection: value || null })
          .eq('id', day.id);
        setIsSaving(false);
      }, 1000),
    [day.id, supabase]
  );

  // Cleanup debounced functions
  useEffect(() => {
    return () => {
      saveTitle.cancel();
      saveReflection.cancel();
    };
  }, [saveTitle, saveReflection]);

  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setTitle(value);
    saveTitle(value);
  };

  const handleReflectionChange = (
    e: React.ChangeEvent<HTMLTextAreaElement>
  ) => {
    const value = e.target.value;
    setReflection(value);
    saveReflection(value);
  };

  const handleContinue = async () => {
    // Flush any pending saves
    saveTitle.flush();
    saveReflection.flush();
    onContinue();
  };

  // Calculate story strength based on content
  const hasTitle = title.trim().length > 0;
  const hasReflection = reflection.trim().length > 20;
  const strengthPercent = (hasTitle ? 50 : 0) + (hasReflection ? 50 : 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="text-center">
        <h1 className="text-2xl font-bold text-[#2D2A24] mb-2">
          Describe Day {day.day_number}
        </h1>
        <p className="text-gray-600">
          Give this day a title and share your memories. This helps create a
          richer story.
        </p>
      </div>

      {/* Photo preview strip */}
      <div className="bg-white rounded-xl p-4 shadow-sm">
        <div className="flex items-center gap-2 mb-3">
          <ImageIcon className="h-4 w-4 text-gray-500" />
          <span className="text-sm text-gray-600">
            {selectedPhotos.length} photos selected
          </span>
        </div>
        <div className="flex gap-2 overflow-x-auto pb-2">
          {selectedPhotos.slice(0, 8).map((photo) => (
            <div
              key={photo.id}
              className="flex-shrink-0 w-16 h-16 relative rounded-lg overflow-hidden"
            >
              <Image
                src={photo.public_url}
                alt=""
                fill
                className="object-cover"
                sizes="64px"
              />
            </div>
          ))}
          {selectedPhotos.length > 8 && (
            <div className="flex-shrink-0 w-16 h-16 bg-gray-100 rounded-lg flex items-center justify-center text-sm text-gray-500">
              +{selectedPhotos.length - 8}
            </div>
          )}
        </div>
      </div>

      {/* Day title input */}
      <div className="bg-white rounded-xl p-6 shadow-sm space-y-4">
        <Input
          label="Day Title (optional)"
          type="text"
          value={title}
          onChange={handleTitleChange}
          placeholder="e.g., Arrival Day, Beach Adventure, Mountain Hike..."
        />

        <Textarea
          label="Day Reflection (optional)"
          value={reflection}
          onChange={handleReflectionChange}
          placeholder="What made this day special? What do you want to remember about it?"
          rows={4}
        />

        {/* Story strength indicator */}
        <div className="pt-2">
          <div className="flex items-center justify-between text-sm mb-2">
            <span className="flex items-center gap-1 text-gray-600">
              <Sparkles className="h-4 w-4 text-[#B8860B]" />
              Story Strength
            </span>
            <span
              className={
                strengthPercent >= 100
                  ? 'text-green-600'
                  : strengthPercent >= 50
                  ? 'text-amber-600'
                  : 'text-gray-400'
              }
            >
              {strengthPercent}%
            </span>
          </div>
          <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${
                strengthPercent >= 100
                  ? 'bg-green-500'
                  : strengthPercent >= 50
                  ? 'bg-amber-500'
                  : 'bg-gray-300'
              }`}
              style={{ width: `${strengthPercent}%` }}
            />
          </div>
          <p className="text-xs text-gray-500 mt-1">
            {strengthPercent < 50
              ? 'Add a title or reflection to strengthen your story'
              : strengthPercent < 100
              ? 'Great start! Add more details for a richer narrative'
              : 'Excellent! Your day has great context for the story'}
          </p>
        </div>
      </div>

      {/* Saving indicator */}
      {isSaving && (
        <div className="text-center text-sm text-gray-500">Saving...</div>
      )}

      {/* Navigation buttons */}
      <div className="flex justify-between">
        <Button variant="outline" onClick={onBack}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </Button>
        <Button onClick={handleContinue}>
          {selectedPhotos.length > 0 ? 'Add Photo Details' : 'Complete Day'}
          <ArrowRight className="h-4 w-4 ml-2" />
        </Button>
      </div>
    </div>
  );
}
