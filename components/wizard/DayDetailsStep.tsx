'use client';

import { useState, useEffect, useMemo } from 'react';
import { createClient } from '@/lib/supabase/client';
import { TripDay, Photo } from '@/lib/types';
import { Button } from '@/components/ui/Button';
import { Textarea } from '@/components/ui/Textarea';
import { MovePhotoModal } from './MovePhotoModal';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Move,
  SkipForward,
  X,
} from 'lucide-react';
import Image from 'next/image';
import debounce from 'lodash.debounce';

interface DayDetailsStepProps {
  tripId: string;
  day: TripDay;
  selectedPhotos: Photo[];
  currentPhotoIndex: number;
  allDays: TripDay[];
  onBack: () => void;
  onNext: () => void;
  onComplete: () => void;
  onPhotoUpdate: (photoId: string, updates: Partial<Photo>) => void;
  onUpdatePhotoIndex: (index: number) => void;
}

interface KeywordInputProps {
  keywords: string[];
  onChange: (keywords: string[]) => void;
}

function KeywordInput({ keywords, onChange }: KeywordInputProps) {
  const [input, setInput] = useState('');

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      const newKeyword = input.trim().toLowerCase();
      if (newKeyword && !keywords.includes(newKeyword)) {
        onChange([...keywords, newKeyword]);
      }
      setInput('');
    } else if (e.key === 'Backspace' && !input && keywords.length > 0) {
      onChange(keywords.slice(0, -1));
    }
  };

  const removeKeyword = (keyword: string) => {
    onChange(keywords.filter((k) => k !== keyword));
  };

  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-gray-700">
        Keywords (optional)
      </label>
      <div className="flex flex-wrap gap-2 p-3 border rounded-lg bg-white min-h-[44px]">
        {keywords.map((keyword) => (
          <span
            key={keyword}
            className="inline-flex items-center gap-1 px-2 py-1 bg-[#B8860B]/10 text-[#B8860B] text-sm rounded-full"
          >
            {keyword}
            <button
              type="button"
              onClick={() => removeKeyword(keyword)}
              className="hover:text-[#8B6914]"
            >
              <X className="h-3 w-3" />
            </button>
          </span>
        ))}
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={keywords.length === 0 ? 'Type and press Enter...' : ''}
          className="flex-1 min-w-[120px] outline-none text-sm"
        />
      </div>
      <p className="text-xs text-gray-500">
        Press Enter or comma to add keywords like: food, sunset, landmark
      </p>
    </div>
  );
}

export function DayDetailsStep({
  tripId,
  day,
  selectedPhotos,
  currentPhotoIndex,
  allDays,
  onBack,
  onNext,
  onComplete,
  onPhotoUpdate,
  onUpdatePhotoIndex,
}: DayDetailsStepProps) {
  const supabase = createClient();
  const [showMoveModal, setShowMoveModal] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const currentPhoto = selectedPhotos[currentPhotoIndex];
  const isLastPhoto = currentPhotoIndex === selectedPhotos.length - 1;
  const isFirstPhoto = currentPhotoIndex === 0;

  const [description, setDescription] = useState(
    currentPhoto?.user_description || ''
  );
  const [keywords, setKeywords] = useState<string[]>(
    currentPhoto?.keywords || []
  );

  // Update local state when photo changes
  useEffect(() => {
    if (currentPhoto) {
      setDescription(currentPhoto.user_description || '');
      setKeywords(currentPhoto.keywords || []);
    }
  }, [currentPhoto]);

  // Debounced save for description
  const saveDescription = useMemo(
    () =>
      debounce(async (photoId: string, value: string) => {
        setIsSaving(true);
        await supabase
          .from('photos')
          .update({ user_description: value || null })
          .eq('id', photoId);
        onPhotoUpdate(photoId, { user_description: value || null });
        setIsSaving(false);
      }, 1000),
    [supabase, onPhotoUpdate]
  );

  // Debounced save for keywords
  const saveKeywords = useMemo(
    () =>
      debounce(async (photoId: string, value: string[]) => {
        setIsSaving(true);
        await supabase
          .from('photos')
          .update({ keywords: value.length > 0 ? value : null })
          .eq('id', photoId);
        onPhotoUpdate(photoId, { keywords: value.length > 0 ? value : null });
        setIsSaving(false);
      }, 1000),
    [supabase, onPhotoUpdate]
  );

  // Cleanup
  useEffect(() => {
    return () => {
      saveDescription.cancel();
      saveKeywords.cancel();
    };
  }, [saveDescription, saveKeywords]);

  const handleDescriptionChange = (
    e: React.ChangeEvent<HTMLTextAreaElement>
  ) => {
    const value = e.target.value;
    setDescription(value);
    if (currentPhoto) {
      saveDescription(currentPhoto.id, value);
    }
  };

  const handleKeywordsChange = (newKeywords: string[]) => {
    setKeywords(newKeywords);
    if (currentPhoto) {
      saveKeywords(currentPhoto.id, newKeywords);
    }
  };

  const handleNext = () => {
    // Flush pending saves
    saveDescription.flush();
    saveKeywords.flush();
    onNext();
  };

  const handleBack = () => {
    saveDescription.flush();
    saveKeywords.flush();
    onBack();
  };

  const handleSkip = () => {
    saveDescription.flush();
    saveKeywords.flush();
    onNext();
  };

  const handleMovePhoto = async (targetDayId: string, targetDay: TripDay) => {
    if (!currentPhoto) return;

    setIsSaving(true);
    try {
      // Update photo's taken_at to match target day (noon)
      await supabase
        .from('photos')
        .update({ taken_at: `${targetDay.date}T12:00:00Z` })
        .eq('id', currentPhoto.id);

      // Move to next photo or complete if this was the last one
      if (isLastPhoto && selectedPhotos.length === 1) {
        onComplete();
      } else if (isLastPhoto) {
        onUpdatePhotoIndex(currentPhotoIndex - 1);
      }
      // Otherwise stay at same index (next photo slides in)

      setShowMoveModal(false);
    } catch (error) {
      console.error('Error moving photo:', error);
    } finally {
      setIsSaving(false);
    }
  };

  if (!currentPhoto) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-600">No photos to describe.</p>
        <Button onClick={onComplete} className="mt-4">
          Complete Day
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Progress indicator */}
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-[#2D2A24]">
          Photo {currentPhotoIndex + 1} of {selectedPhotos.length}
        </h1>
        <div className="flex gap-1">
          {selectedPhotos.map((photo, index) => (
            <button
              key={photo.id}
              onClick={() => {
                saveDescription.flush();
                saveKeywords.flush();
                onUpdatePhotoIndex(index);
              }}
              className={`w-2 h-2 rounded-full transition-colors ${
                index === currentPhotoIndex
                  ? 'bg-[#B8860B]'
                  : photo.user_description
                  ? 'bg-green-400'
                  : 'bg-gray-300'
              }`}
              title={`Photo ${index + 1}${
                photo.user_description ? ' (described)' : ''
              }`}
            />
          ))}
        </div>
      </div>

      {/* Photo display */}
      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="relative aspect-[4/3] bg-gray-100">
          <Image
            src={currentPhoto.public_url}
            alt={currentPhoto.filename || 'Photo'}
            fill
            className="object-contain"
            sizes="(max-width: 768px) 100vw, 50vw"
            priority
          />
        </div>

        {/* Photo metadata */}
        <div className="p-4 border-t flex items-center justify-between text-sm text-gray-500">
          <div>
            {currentPhoto.taken_at && (
              <span>
                {new Date(currentPhoto.taken_at).toLocaleString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  hour: 'numeric',
                  minute: '2-digit',
                })}
              </span>
            )}
            {currentPhoto.city && (
              <span className="ml-3">{currentPhoto.city}</span>
            )}
          </div>
          <button
            onClick={() => setShowMoveModal(true)}
            className="flex items-center gap-1 text-gray-500 hover:text-[#B8860B] transition-colors"
          >
            <Move className="h-4 w-4" />
            Move to different day
          </button>
        </div>
      </div>

      {/* Description input */}
      <div className="bg-white rounded-xl p-6 shadow-sm space-y-4">
        <Textarea
          label="Photo Caption (optional)"
          value={description}
          onChange={handleDescriptionChange}
          placeholder="What's happening in this photo? What do you want to remember about this moment?"
          rows={3}
        />

        <KeywordInput keywords={keywords} onChange={handleKeywordsChange} />
      </div>

      {/* Saving indicator */}
      {isSaving && (
        <div className="text-center text-sm text-gray-500">Saving...</div>
      )}

      {/* Navigation buttons */}
      <div className="flex justify-between items-center">
        <Button variant="outline" onClick={handleBack}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          {isFirstPhoto ? 'Back to Summary' : 'Previous'}
        </Button>

        <Button variant="ghost" onClick={handleSkip} className="text-gray-500">
          <SkipForward className="h-4 w-4 mr-1" />
          Skip
        </Button>

        <Button onClick={handleNext}>
          {isLastPhoto ? (
            <>
              Complete Day
              <Check className="h-4 w-4 ml-2" />
            </>
          ) : (
            <>
              Next Photo
              <ArrowRight className="h-4 w-4 ml-2" />
            </>
          )}
        </Button>
      </div>

      {/* Move photo modal */}
      {showMoveModal && (
        <MovePhotoModal
          photo={currentPhoto}
          currentDay={day}
          allDays={allDays}
          onMove={handleMovePhoto}
          onClose={() => setShowMoveModal(false)}
        />
      )}
    </div>
  );
}
