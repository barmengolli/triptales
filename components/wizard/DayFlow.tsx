'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Trip, TripDay, Photo, DayStep } from '@/lib/types';
import { WizardHeader } from './WizardHeader';
import { DayPreviewStep } from './DayPreviewStep';
import { DaySelectStep } from './DaySelectStep';
import { DaySummaryStep } from './DaySummaryStep';
import { DayDetailsStep } from './DayDetailsStep';

interface DayFlowProps {
  trip: Trip;
  day: TripDay;
  photos: Photo[];
  allDays: TripDay[];
  onComplete: () => void;
  onExit: () => void;
}

export function DayFlow({
  trip,
  day,
  photos,
  allDays,
  onComplete,
  onExit,
}: DayFlowProps) {
  const supabase = createClient();
  const [currentStep, setCurrentStep] = useState<DayStep>(day.day_step);
  const [localPhotos, setLocalPhotos] = useState<Photo[]>(photos);
  const [currentPhotoIndex, setCurrentPhotoIndex] = useState(
    day.current_photo_index
  );
  const [isSaving, setIsSaving] = useState(false);

  // Get selected photos for details step
  const selectedPhotos = localPhotos.filter((p) => p.is_selected);

  // Update day_step in database when step changes
  useEffect(() => {
    const updateStep = async () => {
      await supabase
        .from('trip_days')
        .update({ day_step: currentStep })
        .eq('id', day.id);
    };
    updateStep();
  }, [currentStep, day.id, supabase]);

  // Update current_photo_index in database
  useEffect(() => {
    const updateIndex = async () => {
      await supabase
        .from('trip_days')
        .update({ current_photo_index: currentPhotoIndex })
        .eq('id', day.id);
    };
    updateIndex();
  }, [currentPhotoIndex, day.id, supabase]);

  const handleSaveAndExit = async () => {
    setIsSaving(true);
    try {
      // Save current state
      await supabase
        .from('trip_days')
        .update({
          day_step: currentStep,
          current_photo_index: currentPhotoIndex,
        })
        .eq('id', day.id);

      onExit();
    } catch (error) {
      console.error('Error saving:', error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleBack = () => {
    switch (currentStep) {
      case 'select':
        setCurrentStep('preview');
        break;
      case 'summary':
        setCurrentStep('select');
        break;
      case 'details':
        if (currentPhotoIndex > 0) {
          setCurrentPhotoIndex(currentPhotoIndex - 1);
        } else {
          setCurrentStep('summary');
        }
        break;
      default:
        onExit();
    }
  };

  const handlePreviewContinue = () => {
    setCurrentStep('select');
  };

  const handleSelectContinue = () => {
    setCurrentStep('summary');
  };

  const handleSummaryContinue = () => {
    if (selectedPhotos.length > 0) {
      setCurrentPhotoIndex(0);
      setCurrentStep('details');
    } else {
      // No photos selected, complete the day
      onComplete();
    }
  };

  const handleDetailsNext = () => {
    if (currentPhotoIndex < selectedPhotos.length - 1) {
      setCurrentPhotoIndex(currentPhotoIndex + 1);
    } else {
      // All photos done, complete the day
      onComplete();
    }
  };

  const handlePhotoSelectionChange = (photoId: string, selected: boolean) => {
    setLocalPhotos((prev) =>
      prev.map((p) => (p.id === photoId ? { ...p, is_selected: selected } : p))
    );
  };

  const handlePhotoUpdate = (photoId: string, updates: Partial<Photo>) => {
    setLocalPhotos((prev) =>
      prev.map((p) => (p.id === photoId ? { ...p, ...updates } : p))
    );
  };

  const renderStep = () => {
    switch (currentStep) {
      case 'preview':
        return (
          <DayPreviewStep
            day={day}
            photos={localPhotos}
            onContinue={handlePreviewContinue}
          />
        );

      case 'select':
        return (
          <DaySelectStep
            tripId={trip.id}
            day={day}
            photos={localPhotos}
            onBack={handleBack}
            onContinue={handleSelectContinue}
            onPhotoSelectionChange={handlePhotoSelectionChange}
          />
        );

      case 'summary':
        return (
          <DaySummaryStep
            tripId={trip.id}
            day={day}
            selectedPhotos={selectedPhotos}
            onBack={handleBack}
            onContinue={handleSummaryContinue}
          />
        );

      case 'details':
        return (
          <DayDetailsStep
            tripId={trip.id}
            day={day}
            selectedPhotos={selectedPhotos}
            currentPhotoIndex={currentPhotoIndex}
            allDays={allDays}
            onBack={handleBack}
            onNext={handleDetailsNext}
            onComplete={onComplete}
            onPhotoUpdate={handlePhotoUpdate}
            onUpdatePhotoIndex={setCurrentPhotoIndex}
          />
        );

      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-[#FDFBF7]">
      <WizardHeader
        trip={trip}
        tripDays={allDays}
        photos={localPhotos}
        currentView="day-flow"
        currentDay={day}
        currentPhotoIndex={
          currentStep === 'details' ? currentPhotoIndex : undefined
        }
        totalPhotosInDay={
          currentStep === 'details' ? selectedPhotos.length : undefined
        }
        onSaveAndExit={handleSaveAndExit}
        onBack={handleBack}
        isSaving={isSaving}
      />

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {renderStep()}
      </main>
    </div>
  );
}
