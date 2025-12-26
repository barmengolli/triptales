'use client';

import { useState, useEffect, use } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Navbar } from '@/components/Navbar';
import { StoryDisplay } from '@/components/StoryDisplay';
import { PageReader } from '@/components/PageReader';
import { Button } from '@/components/ui/Button';
import { ArrowLeft, Sparkles, BookOpen, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { Story, Photo, TripDay, Trip } from '@/lib/types';
import { User } from '@supabase/supabase-js';

interface PageProps {
  params: Promise<{ tripId: string }>;
}

export default function StoryPage({ params }: PageProps) {
  const { tripId } = use(params);
  const supabase = createClient();
  const [user, setUser] = useState<User | null>(null);
  const [trip, setTrip] = useState<Trip | null>(null);
  const [story, setStory] = useState<Story | null>(null);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [days, setDays] = useState<TripDay[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [showPageReader, setShowPageReader] = useState(false);

  useEffect(() => {
    async function loadData() {
      const { data: { user } } = await supabase.auth.getUser();
      setUser(user);

      const { data: trip } = await supabase
        .from('trips')
        .select('*')
        .eq('id', tripId)
        .single();
      setTrip(trip);

      const { data: story } = await supabase
        .from('stories')
        .select('*')
        .eq('trip_id', tripId)
        .order('generated_at', { ascending: false })
        .limit(1)
        .single();
      setStory(story);

      const { data: photos } = await supabase
        .from('photos')
        .select('*')
        .eq('trip_id', tripId)
        .order('taken_at', { ascending: true });
      setPhotos(photos || []);

      const { data: days } = await supabase
        .from('trip_days')
        .select('*')
        .eq('trip_id', tripId)
        .order('date', { ascending: true });
      setDays(days || []);

      setIsLoading(false);
    }

    loadData();
  }, [tripId, supabase]);

  const generateStory = async () => {
    setIsGenerating(true);
    setError('');

    try {
      const response = await fetch('/api/generate-story', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tripId }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to generate story');
      }

      const { data: newStory } = await supabase
        .from('stories')
        .select('*')
        .eq('trip_id', tripId)
        .order('generated_at', { ascending: false })
        .limit(1)
        .single();

      setStory(newStory);

      // Auto-open PageReader if story has pages
      if (newStory?.pages && newStory.pages.length > 0) {
        setShowPageReader(true);
      }
    } catch (err) {
      console.error('Error generating story:', err);
      setError(err instanceof Error ? err.message : 'Failed to generate story. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  // Check if story has the new page format
  const hasPages = story?.pages && story.pages.length > 0;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#FDFBF7] flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-[#B8860B]" />
      </div>
    );
  }

  if (!trip) {
    return (
      <div className="min-h-screen bg-[#FDFBF7]">
        <Navbar user={user} />
        <main className="max-w-4xl mx-auto px-4 py-16 text-center">
          <h1 className="text-2xl font-bold text-[#2D2A24]">Trip not found</h1>
          <Link href="/dashboard" className="text-[#B8860B] hover:underline mt-4 block">
            Back to Dashboard
          </Link>
        </main>
      </div>
    );
  }

  // Show full-screen PageReader when active
  if (showPageReader && hasPages && story) {
    return (
      <PageReader
        pages={story.pages!}
        photos={photos}
        tripTitle={trip.title}
        onRegenerate={generateStory}
        onClose={() => setShowPageReader(false)}
        isRegenerating={isGenerating}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#FDFBF7]">
      <Navbar user={user} />

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Link
          href={`/trip/${tripId}`}
          className="inline-flex items-center text-gray-600 hover:text-[#B8860B] mb-6 no-print"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to {trip.title}
        </Link>

        {story ? (
          <div className="bg-white rounded-2xl p-8 sm:p-12 shadow-sm">
            {hasPages ? (
              // New page-based story UI
              <div className="text-center">
                <div className="w-20 h-20 bg-[#B8860B]/10 rounded-full flex items-center justify-center mx-auto mb-6">
                  <BookOpen className="h-10 w-10 text-[#B8860B]" />
                </div>
                <h1 className="text-2xl font-bold text-[#2D2A24] mb-4">
                  {trip.title}
                </h1>
                <p className="text-gray-600 mb-2">
                  {story.pages!.length} pages | {story.word_count} words
                </p>
                <p className="text-gray-400 text-sm mb-8">
                  Generated {new Date(story.generated_at).toLocaleDateString()}
                </p>

                <Button size="lg" onClick={() => setShowPageReader(true)}>
                  <BookOpen className="h-5 w-5 mr-2" />
                  Read Story
                </Button>

                <div className="mt-4">
                  <button
                    onClick={generateStory}
                    disabled={isGenerating}
                    className="text-gray-500 hover:text-[#B8860B] text-sm"
                  >
                    {isGenerating ? 'Regenerating...' : 'Regenerate story'}
                  </button>
                </div>
              </div>
            ) : (
              // Legacy scrolling story display
              <>
                <div className="mb-6 p-4 bg-amber-50 rounded-lg text-amber-700 text-sm">
                  <p>This story uses the classic format. Regenerate it to get the new page-by-page experience!</p>
                  <button
                    onClick={generateStory}
                    disabled={isGenerating}
                    className="text-[#B8860B] hover:underline mt-2"
                  >
                    {isGenerating ? 'Regenerating...' : 'Upgrade to page format'}
                  </button>
                </div>
                <StoryDisplay
                  story={story}
                  photos={photos}
                  days={days}
                  onRegenerate={generateStory}
                  isRegenerating={isGenerating}
                />
              </>
            )}
          </div>
        ) : (
          <div className="bg-white rounded-2xl p-8 sm:p-12 shadow-sm text-center">
            <div className="w-20 h-20 bg-[#B8860B]/10 rounded-full flex items-center justify-center mx-auto mb-6">
              <BookOpen className="h-10 w-10 text-[#B8860B]" />
            </div>
            <h1 className="text-2xl font-bold text-[#2D2A24] mb-4">
              Generate Your Story
            </h1>
            <p className="text-gray-600 max-w-md mx-auto mb-8">
              Your photos and reflections are ready. Click the button below to transform them
              into a beautiful travel narrative.
            </p>

            {photos.length === 0 ? (
              <div className="text-amber-600 bg-amber-50 p-4 rounded-lg mb-6">
                <p>You haven&apos;t uploaded any photos yet. Add some photos first to generate a richer story.</p>
                <Link href={`/trip/${tripId}/upload`} className="text-[#B8860B] hover:underline mt-2 block">
                  Upload Photos
                </Link>
              </div>
            ) : days.length === 0 || days.every((d) => !d.user_reflection) ? (
              <div className="text-amber-600 bg-amber-50 p-4 rounded-lg mb-6">
                <p>Add some reflections to your days for a more personal story.</p>
                <Link href={`/trip/${tripId}`} className="text-[#B8860B] hover:underline mt-2 block">
                  Add Reflections
                </Link>
              </div>
            ) : null}

            {error && (
              <div className="text-red-600 bg-red-50 p-4 rounded-lg mb-6">
                {error}
              </div>
            )}

            <Button
              size="lg"
              onClick={generateStory}
              isLoading={isGenerating}
              disabled={isGenerating}
            >
              <Sparkles className="h-5 w-5 mr-2" />
              {isGenerating ? 'Generating Your Story...' : 'Generate Story'}
            </Button>

            {isGenerating && (
              <div className="mt-8 text-gray-500">
                <p className="animate-pulse">
                  Our AI is crafting your travel narrative...
                </p>
                <p className="text-sm mt-2">This may take a minute or two.</p>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
