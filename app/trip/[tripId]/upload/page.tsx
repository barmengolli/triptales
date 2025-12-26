import { createClient } from '@/lib/supabase/server';
import { Navbar } from '@/components/Navbar';
import { PhotoUploader } from '@/components/PhotoUploader';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';

interface PageProps {
  params: Promise<{ tripId: string }>;
}

export default async function UploadPage({ params }: PageProps) {
  const { tripId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  const { data: trip, error } = await supabase
    .from('trips')
    .select('*')
    .eq('id', tripId)
    .single();

  if (error || !trip) {
    notFound();
  }

  return (
    <div className="min-h-screen bg-[#FDFBF7]">
      <Navbar user={user} />

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Link
          href={`/trip/${tripId}`}
          className="inline-flex items-center text-gray-600 hover:text-[#B8860B] mb-6"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to {trip.title}
        </Link>

        <div className="bg-white rounded-2xl p-6 sm:p-8 shadow-sm">
          <h1 className="text-2xl font-bold text-[#2D2A24] mb-2">Upload Photos</h1>
          <p className="text-gray-600 mb-8">
            Add photos from your trip. We&apos;ll extract the date and location from each photo
            to help organize your journey.
          </p>

          <PhotoUploader tripId={tripId} userId={user.id} />
        </div>
      </main>
    </div>
  );
}
