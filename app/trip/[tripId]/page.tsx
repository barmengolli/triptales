import { createClient } from '@/lib/supabase/server';
import { Navbar } from '@/components/Navbar';
import { Button } from '@/components/ui/Button';
import { ArrowLeft, Upload, Sparkles, BookOpen, Calendar, MapPin } from 'lucide-react';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { DayCard } from '@/components/DayCard';
import { TripStrength } from '@/components/TripStrength';
import { DeleteTripButton } from '@/components/DeleteTripButton';
import { AddPhotosButton } from '@/components/AddPhotosButton';
import { Photo, TripDay } from '@/lib/types';
import { formatDate } from '@/lib/utils';

interface PageProps {
  params: Promise<{ tripId: string }>;
}

export default async function TripDetailPage({ params }: PageProps) {
  const { tripId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { data: trip, error: tripError } = await supabase
    .from('trips')
    .select('*')
    .eq('id', tripId)
    .single();

  if (tripError || !trip) {
    notFound();
  }

  // If wizard is not complete, redirect to setup
  if (trip.wizard_step && trip.wizard_step !== 'complete') {
    redirect(`/trip/${tripId}/setup`);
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

  const { data: stories } = await supabase
    .from('stories')
    .select('*')
    .eq('trip_id', tripId)
    .order('generated_at', { ascending: false })
    .limit(1);

  const hasStory = stories && stories.length > 0;
  const photoCount = photos?.length || 0;

  const groupedPhotos = groupPhotosByDay(photos || [], tripDays || []);

  return (
    <div className="min-h-screen bg-[#FDFBF7]">
      <Navbar user={user} />

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Link
          href="/dashboard"
          className="inline-flex items-center text-gray-600 hover:text-[#B8860B] mb-6"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Dashboard
        </Link>

        {/* Trip Header */}
        <div className="bg-white rounded-2xl p-6 sm:p-8 shadow-sm mb-8">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-4">
            <div>
              <h1 className="text-3xl font-bold text-[#2D2A24]">{trip.title}</h1>
              <div className="flex flex-wrap gap-4 mt-2 text-gray-600">
                {trip.destination_country && (
                  <span className="flex items-center gap-1">
                    <MapPin className="h-4 w-4" />
                    {trip.destination_country}
                  </span>
                )}
                {trip.start_date && (
                  <span className="flex items-center gap-1">
                    <Calendar className="h-4 w-4" />
                    {formatDate(trip.start_date)}
                    {trip.end_date && ` - ${formatDate(trip.end_date)}`}
                  </span>
                )}
              </div>
              {trip.description && (
                <p className="text-gray-600 mt-4">{trip.description}</p>
              )}
            </div>
            <div className="flex items-center gap-3">
              {photoCount > 0 && (
                <Link href={`/trip/${tripId}/story`}>
                  <Button>
                    {hasStory ? (
                      <>
                        <BookOpen className="h-4 w-4 mr-2" />
                        View Story
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-4 w-4 mr-2" />
                        Generate Story
                      </>
                    )}
                  </Button>
                </Link>
              )}
              <AddPhotosButton tripId={tripId} />
              <DeleteTripButton
                tripId={tripId}
                tripTitle={trip.title}
                photoCount={photoCount}
                variant="icon"
              />
            </div>
          </div>
        </div>

        {/* Photos Section */}
        {photoCount === 0 ? (
          <EmptyPhotosState tripId={tripId} />
        ) : (
          <div className="flex flex-col lg:flex-row gap-8">
            {/* Main content - Day cards */}
            <div className="flex-1 space-y-8">
              <div className="flex justify-between items-center">
                <h2 className="text-xl font-semibold text-[#2D2A24]">
                  Your Journey ({photoCount} photos)
                </h2>
              </div>
              {groupedPhotos.map(({ day, photos: dayPhotos }) => (
                <DayCard
                  key={day?.id || 'unknown'}
                  day={day}
                  photos={dayPhotos}
                  tripId={tripId}
                />
              ))}
            </div>

            {/* Sidebar - Story Strength */}
            <div className="lg:w-80 flex-shrink-0">
              <div className="lg:sticky lg:top-8">
                <TripStrength photos={photos || []} tripId={tripId} />
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

function EmptyPhotosState({ tripId }: { tripId: string }) {
  return (
    <div className="text-center py-16 bg-white rounded-2xl shadow-sm">
      <div className="w-16 h-16 bg-[#B8860B]/10 rounded-full flex items-center justify-center mx-auto mb-4">
        <Upload className="h-8 w-8 text-[#B8860B]" />
      </div>
      <h2 className="text-xl font-semibold text-[#2D2A24] mb-2">No photos yet</h2>
      <p className="text-gray-600 mb-6">
        Upload photos from your trip to start building your story.
      </p>
      <Link href={`/trip/${tripId}/setup`}>
        <Button>
          <Upload className="h-4 w-4 mr-2" />
          Start Setup
        </Button>
      </Link>
    </div>
  );
}

interface GroupedDay {
  day: TripDay | null;
  photos: Photo[];
}

function groupPhotosByDay(photos: Photo[], days: TripDay[]): GroupedDay[] {
  const dayMap = new Map<string, TripDay>();
  days.forEach((day) => {
    dayMap.set(day.date, day);
  });

  const groupedMap = new Map<string, Photo[]>();

  photos.forEach((photo) => {
    const dateKey = photo.taken_at
      ? new Date(photo.taken_at).toISOString().split('T')[0]
      : 'unknown';

    if (!groupedMap.has(dateKey)) {
      groupedMap.set(dateKey, []);
    }
    groupedMap.get(dateKey)!.push(photo);
  });

  const result: GroupedDay[] = [];

  const sortedDates = Array.from(groupedMap.keys()).sort();

  sortedDates.forEach((date) => {
    result.push({
      day: dayMap.get(date) || null,
      photos: groupedMap.get(date) || [],
    });
  });

  return result;
}
