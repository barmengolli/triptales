'use client';

import { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { Trip, TripDay, Photo, DayWithPhotos } from '@/lib/types';
import { WizardHeader } from './WizardHeader';
import { DayStatusCard } from './DayStatusCard';
import { DayFlow } from './DayFlow';
import { Button } from '@/components/ui/Button';
import { Eye, Sparkles, AlertCircle } from 'lucide-react';

interface TripDashboardProps {
  trip: Trip;
  tripDays: TripDay[];
  photos: Photo[];
  userId: string;
}

function groupPhotosByDay(
  photos: Photo[],
  days: TripDay[]
): Map<string, Photo[]> {
  const dayMap = new Map<string, Photo[]>();

  // Initialize map with all days
  days.forEach((day) => {
    dayMap.set(day.id, []);
  });

  // Group photos by their date matching to trip_days
  photos.forEach((photo) => {
    if (!photo.taken_at) return;

    const photoDate = new Date(photo.taken_at).toISOString().split('T')[0];
    const matchingDay = days.find((d) => d.date === photoDate);

    if (matchingDay) {
      const existing = dayMap.get(matchingDay.id) || [];
      existing.push(photo);
      dayMap.set(matchingDay.id, existing);
    }
  });

  return dayMap;
}

export function TripDashboard({
  trip,
  tripDays,
  photos,
  userId,
}: TripDashboardProps) {
  const router = useRouter();
  const supabase = createClient();

  const [currentDayId, setCurrentDayId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [localTripDays, setLocalTripDays] = useState<TripDay[]>(tripDays);

  // Group photos by day
  const photosByDay = useMemo(
    () => groupPhotosByDay(photos, localTripDays),
    [photos, localTripDays]
  );

  // Build days with photos
  const daysWithPhotos: DayWithPhotos[] = useMemo(() => {
    return localTripDays.map((day, index) => {
      const dayPhotos = photosByDay.get(day.id) || [];
      const selectedPhotos = dayPhotos.filter((p) => p.is_selected);
      const describedCount = selectedPhotos.filter(
        (p) => p.user_description
      ).length;
      const completionPercent =
        selectedPhotos.length > 0
          ? Math.round((describedCount / selectedPhotos.length) * 100)
          : 0;

      return {
        day: { ...day, day_number: day.day_number || index + 1 },
        photos: dayPhotos,
        selectedPhotos,
        completionPercent,
      };
    });
  }, [localTripDays, photosByDay]);

  // Check if trip can be completed
  const completedDays = daysWithPhotos.filter(
    (d) => d.day.status === 'complete' || d.day.status === 'skipped'
  );
  const canCompleteTrip = completedDays.length === daysWithPhotos.length;
  const hasCompleteDays = daysWithPhotos.some(
    (d) => d.day.status === 'complete'
  );

  // Find current day if in day-flow
  const currentDayData = currentDayId
    ? daysWithPhotos.find((d) => d.day.id === currentDayId)
    : null;

  const handleStartDay = async (dayId: string) => {
    setIsLoading(true);
    try {
      // Update day status
      await supabase
        .from('trip_days')
        .update({ status: 'in_progress', day_step: 'preview' })
        .eq('id', dayId);

      // Update trip to track current day
      await supabase
        .from('trips')
        .update({
          wizard_step: 'day-flow',
          wizard_current_day_id: dayId,
        })
        .eq('id', trip.id);

      // Update local state
      setLocalTripDays((prev) =>
        prev.map((d) =>
          d.id === dayId
            ? { ...d, status: 'in_progress' as const, day_step: 'preview' as const }
            : d
        )
      );

      setCurrentDayId(dayId);
    } catch (error) {
      console.error('Error starting day:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleContinueDay = async (dayId: string) => {
    setIsLoading(true);
    try {
      await supabase
        .from('trips')
        .update({
          wizard_step: 'day-flow',
          wizard_current_day_id: dayId,
        })
        .eq('id', trip.id);

      setCurrentDayId(dayId);
    } catch (error) {
      console.error('Error continuing day:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSkipDay = async (dayId: string) => {
    setIsLoading(true);
    try {
      // Deselect all photos for this day
      const dayPhotos = photosByDay.get(dayId) || [];
      if (dayPhotos.length > 0) {
        await supabase
          .from('photos')
          .update({ is_selected: false })
          .in(
            'id',
            dayPhotos.map((p) => p.id)
          );
      }

      // Mark day as skipped
      await supabase
        .from('trip_days')
        .update({ status: 'skipped', day_step: 'complete' })
        .eq('id', dayId);

      // Update local state
      setLocalTripDays((prev) =>
        prev.map((d) =>
          d.id === dayId
            ? { ...d, status: 'skipped' as const, day_step: 'complete' as const }
            : d
        )
      );

      router.refresh();
    } catch (error) {
      console.error('Error skipping day:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleUndoSkip = async (dayId: string) => {
    setIsLoading(true);
    try {
      await supabase
        .from('trip_days')
        .update({ status: 'not_started', day_step: 'preview' })
        .eq('id', dayId);

      setLocalTripDays((prev) =>
        prev.map((d) =>
          d.id === dayId
            ? { ...d, status: 'not_started' as const, day_step: 'preview' as const }
            : d
        )
      );
    } catch (error) {
      console.error('Error undoing skip:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleEditDay = async (dayId: string) => {
    setIsLoading(true);
    try {
      // Set day back to in_progress at preview step for re-editing
      await supabase
        .from('trip_days')
        .update({ status: 'in_progress', day_step: 'preview' })
        .eq('id', dayId);

      await supabase
        .from('trips')
        .update({
          wizard_step: 'day-flow',
          wizard_current_day_id: dayId,
        })
        .eq('id', trip.id);

      setLocalTripDays((prev) =>
        prev.map((d) =>
          d.id === dayId
            ? { ...d, status: 'in_progress' as const, day_step: 'preview' as const }
            : d
        )
      );

      setCurrentDayId(dayId);
    } catch (error) {
      console.error('Error editing day:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDayComplete = async () => {
    if (!currentDayId) return;

    try {
      // Mark day as complete
      await supabase
        .from('trip_days')
        .update({ status: 'complete', day_step: 'complete' })
        .eq('id', currentDayId);

      // Return to dashboard
      await supabase
        .from('trips')
        .update({
          wizard_step: 'dashboard',
          wizard_current_day_id: null,
        })
        .eq('id', trip.id);

      setLocalTripDays((prev) =>
        prev.map((d) =>
          d.id === currentDayId
            ? { ...d, status: 'complete' as const, day_step: 'complete' as const }
            : d
        )
      );

      setCurrentDayId(null);
      router.refresh();
    } catch (error) {
      console.error('Error completing day:', error);
    }
  };

  const handleDayExit = async () => {
    if (!currentDayId) return;

    try {
      // Return to dashboard without changing day status
      await supabase
        .from('trips')
        .update({
          wizard_step: 'dashboard',
          wizard_current_day_id: null,
        })
        .eq('id', trip.id);

      setCurrentDayId(null);
    } catch (error) {
      console.error('Error exiting day:', error);
    }
  };

  const handleCompleteTrip = async () => {
    setIsLoading(true);
    try {
      await supabase
        .from('trips')
        .update({
          wizard_step: 'complete',
          wizard_completed_at: new Date().toISOString(),
        })
        .eq('id', trip.id);

      router.push(`/trip/${trip.id}/story`);
    } catch (error) {
      console.error('Error completing trip:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handlePreviewDraft = () => {
    // Navigate to story preview in draft mode
    router.push(`/trip/${trip.id}/story?draft=true`);
  };

  // If we're in day-flow mode, show the DayFlow component
  if (currentDayId && currentDayData) {
    return (
      <DayFlow
        trip={trip}
        day={currentDayData.day}
        photos={currentDayData.photos}
        allDays={localTripDays}
        onComplete={handleDayComplete}
        onExit={handleDayExit}
      />
    );
  }

  // Dashboard view
  return (
    <div className="min-h-screen bg-[#FDFBF7]">
      <WizardHeader
        trip={trip}
        tripDays={localTripDays}
        photos={photos}
        currentView="dashboard"
      />

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Instructions */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-[#2D2A24] mb-2">
            Complete Your Trip
          </h2>
          <p className="text-gray-600">
            Work through each day to select photos and add descriptions.
            Complete all days to generate your story.
          </p>
        </div>

        {/* Day cards grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
          {daysWithPhotos.map((dayData, index) => (
            <DayStatusCard
              key={dayData.day.id}
              day={dayData.day}
              photos={dayData.photos}
              dayNumber={index + 1}
              onStartDay={() => handleStartDay(dayData.day.id)}
              onContinueDay={() => handleContinueDay(dayData.day.id)}
              onSkipDay={() => handleSkipDay(dayData.day.id)}
              onUndoSkip={() => handleUndoSkip(dayData.day.id)}
              onEditDay={() => handleEditDay(dayData.day.id)}
            />
          ))}
        </div>

        {/* Bottom actions */}
        <div className="bg-white rounded-xl p-6 shadow-sm">
          <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
            <div>
              {!canCompleteTrip && (
                <div className="flex items-center gap-2 text-amber-600">
                  <AlertCircle className="h-5 w-5" />
                  <span className="text-sm">
                    Complete or skip all days to finish your trip
                  </span>
                </div>
              )}
              {canCompleteTrip && (
                <div className="flex items-center gap-2 text-green-600">
                  <Sparkles className="h-5 w-5" />
                  <span className="text-sm">
                    All days complete! Ready to generate your story.
                  </span>
                </div>
              )}
            </div>

            <div className="flex gap-3">
              {hasCompleteDays && (
                <Button variant="outline" onClick={handlePreviewDraft}>
                  <Eye className="h-4 w-4 mr-2" />
                  Preview Draft
                </Button>
              )}
              <Button
                onClick={handleCompleteTrip}
                disabled={!canCompleteTrip || isLoading}
              >
                <Sparkles className="h-4 w-4 mr-2" />
                {isLoading ? 'Completing...' : 'Complete Trip'}
              </Button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
