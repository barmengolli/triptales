import { createClient } from '@/lib/supabase/server';
import { notFound, redirect } from 'next/navigation';
import { UploadStep, TripDashboard } from '@/components/wizard';
import { Navbar } from '@/components/Navbar';

interface PageProps {
  params: Promise<{ tripId: string }>;
}

export default async function TripSetupPage({ params }: PageProps) {
  const { tripId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  const { data: trip, error: tripError } = await supabase
    .from('trips')
    .select('*')
    .eq('id', tripId)
    .eq('user_id', user.id)
    .single();

  if (tripError || !trip) {
    notFound();
  }

  // If wizard is complete, redirect to trip page
  if (trip.wizard_step === 'complete') {
    redirect(`/trip/${tripId}`);
  }

  const { data: photos } = await supabase
    .from('photos')
    .select('*')
    .eq('trip_id', tripId)
    .order('taken_at', { ascending: true });

  const { data: tripDays } = await supabase
    .from('trip_days')
    .select('*')
    .eq('trip_id', tripId)
    .order('date', { ascending: true });

  // Normalize tripDays with default values for new fields
  const normalizedTripDays = (tripDays || []).map((day) => ({
    ...day,
    status: day.status || 'not_started',
    day_step: day.day_step || 'preview',
    current_photo_index: day.current_photo_index || 0,
  }));

  // If no photos yet or wizard_step is 'upload', show upload step
  if (!photos?.length || trip.wizard_step === 'upload') {
    return (
      <div className="min-h-screen bg-[#FDFBF7]">
        <Navbar user={user} />
        <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <UploadStep
            tripId={tripId}
            userId={user.id}
            existingPhotos={photos || []}
            onContinue={() => {
              // This will be handled client-side
            }}
          />
        </main>
      </div>
    );
  }

  // Otherwise show the trip dashboard
  return (
    <TripDashboard
      trip={trip}
      tripDays={normalizedTripDays}
      photos={photos}
      userId={user.id}
    />
  );
}
