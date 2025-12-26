'use client';

import { useState, useEffect, useMemo } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Photo, TripDay } from '@/lib/types';
import { Button } from '../ui/Button';
import { Textarea } from '../ui/Textarea';
import { ArrowLeft, ArrowRight, Check, SkipForward } from 'lucide-react';
import Image from 'next/image';
import { formatDate } from '@/lib/utils';
import { StrengthMeter } from '../StrengthMeter';
import debounce from 'lodash.debounce';

interface DescribeStepProps {
  tripId: string;
  photos: Photo[];
  tripDays: TripDay[];
  currentDayIndex: number;
  onBack: () => void;
  onContinue: () => void;
  onUpdateCurrentDay: (dayIndex: number) => void;
}

interface DayWithPhotos {
  day: TripDay | null;
  date: string;
  photos: Photo[];
  dayNumber: number;
}

type SubStep = 'day-summary' | 'photo';

// Prompts for variety
const DAY_PROMPTS = [
  "What was the highlight of this day?",
  "How would you describe this day in a few sentences?",
  "What do you want to remember most about this day?",
];

const PHOTO_PROMPTS = [
  "What's the story behind this photo?",
  "What was happening in this moment?",
  "Why did you take this photo?",
  "Who were you with? What were you feeling?",
];

export function DescribeStep({
  tripId,
  photos,
  tripDays,
  currentDayIndex,
  onBack,
  onContinue,
  onUpdateCurrentDay,
}: DescribeStepProps) {
  const supabase = createClient();

  // Group selected photos by day
  const daysWithPhotos = useMemo(() => groupPhotosByDay(photos, tripDays), [photos, tripDays]);
  const totalDays = daysWithPhotos.length;

  // Current state
  const [subStep, setSubStep] = useState<SubStep>('day-summary');
  const [currentPhotoIndex, setCurrentPhotoIndex] = useState(0);
  const [isSaving, setIsSaving] = useState(false);

  // Current day data
  const currentDay = daysWithPhotos[currentDayIndex];
  const currentPhotos = currentDay?.photos || [];
  const currentPhoto = currentPhotos[currentPhotoIndex];

  // Form state
  const [dayReflection, setDayReflection] = useState('');
  const [photoDescription, setPhotoDescription] = useState('');

  // Load initial data when day changes
  useEffect(() => {
    if (currentDay?.day?.user_reflection) {
      setDayReflection(currentDay.day.user_reflection);
    } else {
      setDayReflection('');
    }
    setCurrentPhotoIndex(0);
    setSubStep('day-summary');
  }, [currentDayIndex]);

  // Load photo description when photo changes
  useEffect(() => {
    if (currentPhoto?.user_description) {
      setPhotoDescription(currentPhoto.user_description);
    } else {
      setPhotoDescription('');
    }
  }, [currentPhoto?.id]);

  // Auto-save day reflection
  const saveDayReflection = useMemo(
    () =>
      debounce(async (value: string, dayId: string | undefined) => {
        if (!dayId) return;
        setIsSaving(true);
        await supabase
          .from('trip_days')
          .update({ user_reflection: value })
          .eq('id', dayId);
        setIsSaving(false);
      }, 1000),
    []
  );

  // Auto-save photo description
  const savePhotoDescription = useMemo(
    () =>
      debounce(async (value: string, photoId: string) => {
        setIsSaving(true);
        await supabase
          .from('photos')
          .update({ user_description: value })
          .eq('id', photoId);
        setIsSaving(false);
      }, 1000),
    []
  );

  const handleDayReflectionChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const value = e.target.value;
    setDayReflection(value);
    saveDayReflection(value, currentDay?.day?.id);
  };

  const handlePhotoDescriptionChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const value = e.target.value;
    setPhotoDescription(value);
    if (currentPhoto) {
      savePhotoDescription(value, currentPhoto.id);
    }
  };

  const handleContinueFromDaySummary = () => {
    // Ensure the reflection is saved
    if (currentDay?.day?.id) {
      saveDayReflection.flush();
    }
    setSubStep('photo');
    setCurrentPhotoIndex(0);
  };

  const handleNextPhoto = () => {
    // Ensure description is saved
    savePhotoDescription.flush();

    if (currentPhotoIndex < currentPhotos.length - 1) {
      setCurrentPhotoIndex((prev) => prev + 1);
    } else {
      // Move to next day or finish
      if (currentDayIndex < totalDays - 1) {
        onUpdateCurrentDay(currentDayIndex + 1);
      } else {
        onContinue();
      }
    }
  };

  const handlePreviousPhoto = () => {
    savePhotoDescription.flush();

    if (currentPhotoIndex > 0) {
      setCurrentPhotoIndex((prev) => prev - 1);
    } else {
      setSubStep('day-summary');
    }
  };

  const handleSkipPhoto = () => {
    handleNextPhoto();
  };

  const handleBack = () => {
    if (subStep === 'photo' && currentPhotoIndex > 0) {
      handlePreviousPhoto();
    } else if (subStep === 'photo') {
      setSubStep('day-summary');
    } else if (currentDayIndex > 0) {
      onUpdateCurrentDay(currentDayIndex - 1);
    } else {
      onBack();
    }
  };

  // Progress calculation
  const totalPhotos = daysWithPhotos.reduce((sum, d) => sum + d.photos.length, 0);
  const photosBeforeCurrentDay = daysWithPhotos
    .slice(0, currentDayIndex)
    .reduce((sum, d) => sum + d.photos.length, 0);
  const currentProgress = photosBeforeCurrentDay + currentPhotoIndex + (subStep === 'photo' ? 1 : 0);
  const progressPercent = totalPhotos > 0 ? Math.round((currentProgress / totalPhotos) * 100) : 0;

  // Random prompt selection (seeded by day/photo index for consistency)
  const dayPrompt = DAY_PROMPTS[currentDayIndex % DAY_PROMPTS.length];
  const photoPrompt = PHOTO_PROMPTS[(currentDayIndex + currentPhotoIndex) % PHOTO_PROMPTS.length];

  if (!currentDay) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-600">No photos to describe.</p>
        <Button onClick={onContinue} className="mt-4">
          Continue to Generate
        </Button>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Progress header */}
      <div className="text-center">
        <p className="text-sm text-gray-500 mb-1">
          Day {currentDayIndex + 1} of {totalDays}
          {subStep === 'photo' && ` • Photo ${currentPhotoIndex + 1} of ${currentPhotos.length}`}
        </p>
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div
            className="bg-[#B8860B] h-2 rounded-full transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
        <p className="text-xs text-gray-400 mt-1">{progressPercent}% complete</p>
      </div>

      {/* Day Summary View */}
      {subStep === 'day-summary' && (
        <div className="bg-white rounded-xl shadow-sm p-6 space-y-6">
          <div className="text-center">
            <h2 className="text-xl font-bold text-[#2D2A24]">
              {currentDay.day ? formatDate(currentDay.day.date) : `Day ${currentDayIndex + 1}`}
            </h2>
            <p className="text-gray-500 text-sm">
              {currentPhotos.length} photo{currentPhotos.length !== 1 ? 's' : ''} from this day
            </p>
          </div>

          {/* Photo thumbnails */}
          <div className="flex gap-2 justify-center flex-wrap">
            {currentPhotos.slice(0, 6).map((photo) => (
              <div
                key={photo.id}
                className="w-16 h-16 relative rounded-lg overflow-hidden"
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
            {currentPhotos.length > 6 && (
              <div className="w-16 h-16 bg-gray-100 rounded-lg flex items-center justify-center text-sm text-gray-500">
                +{currentPhotos.length - 6}
              </div>
            )}
          </div>

          {/* Day reflection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              {dayPrompt}
            </label>
            <Textarea
              value={dayReflection}
              onChange={handleDayReflectionChange}
              placeholder="Tell us about your day..."
              rows={4}
            />
            <div className="mt-2">
              <StrengthMeter text={dayReflection} />
            </div>
          </div>

          {/* Saving indicator */}
          {isSaving && (
            <p className="text-sm text-gray-400 text-center">Saving...</p>
          )}
        </div>
      )}

      {/* Photo Description View */}
      {subStep === 'photo' && currentPhoto && (
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          {/* Photo */}
          <div className="relative aspect-[4/3] bg-gray-100">
            <Image
              src={currentPhoto.public_url}
              alt=""
              fill
              className="object-contain"
              sizes="(max-width: 768px) 100vw, 768px"
            />
          </div>

          {/* Description form */}
          <div className="p-6 space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {photoPrompt}
              </label>
              <Textarea
                value={photoDescription}
                onChange={handlePhotoDescriptionChange}
                placeholder="Add details that will make this moment come alive in your story..."
                rows={3}
              />
              <div className="mt-2">
                <StrengthMeter text={photoDescription} />
              </div>
            </div>

            {/* Skip option */}
            <button
              onClick={handleSkipPhoto}
              className="text-sm text-gray-500 hover:text-gray-700 flex items-center gap-1"
            >
              <SkipForward className="h-4 w-4" />
              Skip this photo
            </button>

            {isSaving && (
              <p className="text-sm text-gray-400">Saving...</p>
            )}
          </div>
        </div>
      )}

      {/* Navigation */}
      <div className="flex justify-between">
        <Button variant="outline" onClick={handleBack}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </Button>

        {subStep === 'day-summary' ? (
          <Button onClick={handleContinueFromDaySummary}>
            Continue to Photos
            <ArrowRight className="h-4 w-4 ml-2" />
          </Button>
        ) : (
          <Button onClick={handleNextPhoto}>
            {currentPhotoIndex < currentPhotos.length - 1 ? (
              <>
                Next Photo
                <ArrowRight className="h-4 w-4 ml-2" />
              </>
            ) : currentDayIndex < totalDays - 1 ? (
              <>
                Next Day
                <ArrowRight className="h-4 w-4 ml-2" />
              </>
            ) : (
              <>
                Finish
                <Check className="h-4 w-4 ml-2" />
              </>
            )}
          </Button>
        )}
      </div>
    </div>
  );
}

function groupPhotosByDay(photos: Photo[], days: TripDay[]): DayWithPhotos[] {
  // Only include selected photos
  const selectedPhotos = photos.filter((p) => p.is_selected);

  const dayMap = new Map<string, TripDay>();
  days.forEach((day) => {
    dayMap.set(day.date, day);
  });

  const groupedMap = new Map<string, Photo[]>();

  selectedPhotos.forEach((photo) => {
    const dateKey = photo.taken_at
      ? new Date(photo.taken_at).toISOString().split('T')[0]
      : 'unknown';

    if (!groupedMap.has(dateKey)) {
      groupedMap.set(dateKey, []);
    }
    groupedMap.get(dateKey)!.push(photo);
  });

  const result: DayWithPhotos[] = [];
  const sortedDates = Array.from(groupedMap.keys()).sort();

  sortedDates.forEach((date, index) => {
    result.push({
      day: dayMap.get(date) || null,
      date,
      photos: groupedMap.get(date) || [],
      dayNumber: index + 1,
    });
  });

  return result;
}
