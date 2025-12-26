'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Trip, Photo, TripDay, LegacyWizardStep } from '@/lib/types';
import { WizardProgress } from './WizardProgress';
import { UploadStep } from './UploadStep';
import { CurateStep } from './CurateStep';
import { DescribeStep } from './DescribeStep';
import { GenerateStep } from './GenerateStep';

// Legacy TripWizard - DEPRECATED
// This component is kept for backward compatibility.
// New implementations should use TripDashboard instead.

interface TripWizardProps {
  trip: Trip;
  photos: Photo[];
  tripDays: TripDay[];
  userId: string;
}

export function TripWizard({ trip, photos: initialPhotos, tripDays: initialTripDays, userId }: TripWizardProps) {
  const supabase = createClient();

  // Map new wizard_step values to legacy steps for backward compatibility
  const getInitialStep = (): LegacyWizardStep => {
    const step = trip.wizard_step;
    if (step === 'dashboard' || step === 'day-flow') return 'curate';
    if (step === 'upload' || step === 'complete') return step as LegacyWizardStep;
    return 'upload';
  };

  const [currentStep, setCurrentStep] = useState<LegacyWizardStep>(getInitialStep());
  const [photos, setPhotos] = useState<Photo[]>(initialPhotos);
  const [tripDays, setTripDays] = useState<TripDay[]>(initialTripDays);
  const [currentDayIndex, setCurrentDayIndex] = useState(trip.wizard_current_day ? trip.wizard_current_day - 1 : 0);

  // Refresh data when step changes
  const refreshData = async () => {
    const { data: newPhotos } = await supabase
      .from('photos')
      .select('*')
      .eq('trip_id', trip.id)
      .order('taken_at', { ascending: true });

    const { data: newDays } = await supabase
      .from('trip_days')
      .select('*')
      .eq('trip_id', trip.id)
      .order('date', { ascending: true });

    if (newPhotos) setPhotos(newPhotos);
    if (newDays) setTripDays(newDays);
  };

  // Update wizard step in database
  const updateWizardStep = async (step: LegacyWizardStep, dayIndex?: number) => {
    const update: Record<string, unknown> = { wizard_step: step };
    if (dayIndex !== undefined) {
      update.wizard_current_day = dayIndex + 1;
    }

    await supabase
      .from('trips')
      .update(update)
      .eq('id', trip.id);

    setCurrentStep(step);
    if (dayIndex !== undefined) {
      setCurrentDayIndex(dayIndex);
    }
  };

  // Step navigation handlers
  const handleUploadContinue = async () => {
    await refreshData();
    await updateWizardStep('curate');
  };

  const handleCurateBack = () => {
    updateWizardStep('upload');
  };

  const handleCurateContinue = async () => {
    await refreshData();
    await updateWizardStep('describe', 0);
  };

  const handleDescribeBack = () => {
    updateWizardStep('curate');
  };

  const handleDescribeContinue = async () => {
    await updateWizardStep('generate');
  };

  const handleDescribeUpdateDay = async (dayIndex: number) => {
    await updateWizardStep('describe', dayIndex);
  };

  const handleGenerateBack = () => {
    updateWizardStep('describe');
  };

  return (
    <div className="min-h-screen bg-[#FDFBF7]">
      {/* Progress header */}
      <div className="bg-white border-b py-4 px-4 sticky top-0 z-20">
        <div className="max-w-4xl mx-auto">
          <WizardProgress currentStep={currentStep} />
        </div>
      </div>

      {/* Main content */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {currentStep === 'upload' && (
          <UploadStep
            tripId={trip.id}
            userId={userId}
            existingPhotos={photos}
            onContinue={handleUploadContinue}
          />
        )}

        {currentStep === 'curate' && (
          <CurateStep
            tripId={trip.id}
            photos={photos}
            tripDays={tripDays}
            onBack={handleCurateBack}
            onContinue={handleCurateContinue}
          />
        )}

        {currentStep === 'describe' && (
          <DescribeStep
            tripId={trip.id}
            photos={photos}
            tripDays={tripDays}
            currentDayIndex={currentDayIndex}
            onBack={handleDescribeBack}
            onContinue={handleDescribeContinue}
            onUpdateCurrentDay={handleDescribeUpdateDay}
          />
        )}

        {currentStep === 'generate' && (
          <GenerateStep
            tripId={trip.id}
            onBack={handleGenerateBack}
          />
        )}
      </main>
    </div>
  );
}
