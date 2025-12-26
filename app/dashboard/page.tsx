import { createClient } from '@/lib/supabase/server';
import { Navbar } from '@/components/Navbar';
import { Button } from '@/components/ui/Button';
import { Plus, MapPin } from 'lucide-react';
import Link from 'next/link';
import { Trip } from '@/lib/types';
import { TripCard } from '@/components/TripCard';

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { data: trips } = await supabase
    .from('trips')
    .select('*')
    .order('created_at', { ascending: false });

  return (
    <div className="min-h-screen bg-[#FDFBF7]">
      <Navbar user={user} />

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-[#2D2A24]">Your Trips</h1>
            <p className="text-gray-600 mt-1">Create and manage your travel stories</p>
          </div>
          <Link href="/trip/new">
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              New Trip
            </Button>
          </Link>
        </div>

        {!trips || trips.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {trips.map((trip: Trip) => (
              <TripCard key={trip.id} trip={trip} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="text-center py-16 bg-white rounded-2xl shadow-sm">
      <div className="w-16 h-16 bg-[#B8860B]/10 rounded-full flex items-center justify-center mx-auto mb-4">
        <MapPin className="h-8 w-8 text-[#B8860B]" />
      </div>
      <h2 className="text-xl font-semibold text-[#2D2A24] mb-2">No trips yet</h2>
      <p className="text-gray-600 mb-6">Create your first trip to start building your travel story.</p>
      <Link href="/trip/new">
        <Button>
          <Plus className="h-4 w-4 mr-2" />
          Create Your First Trip
        </Button>
      </Link>
    </div>
  );
}
