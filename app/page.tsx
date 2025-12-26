import Link from 'next/link';
import { Navbar } from '@/components/Navbar';
import { Button } from '@/components/ui/Button';
import { BookOpen, Camera, Sparkles, MapPin } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';

export default async function Home() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (user) {
    redirect('/dashboard');
  }

  return (
    <div className="min-h-screen bg-[#FDFBF7]">
      <Navbar />

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        {/* Hero Section */}
        <div className="text-center mb-16">
          <div className="flex justify-center mb-6">
            <div className="bg-[#B8860B]/10 p-4 rounded-full">
              <BookOpen className="h-16 w-16 text-[#B8860B]" />
            </div>
          </div>
          <h1 className="text-4xl sm:text-5xl font-bold text-[#2D2A24] mb-4">
            Turn Your Travels Into Stories
          </h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto mb-8">
            Upload your photos, add your reflections, and let AI transform your
            journey into a beautiful narrative storybook.
          </p>
          <div className="flex justify-center gap-4">
            <Link href="/signup">
              <Button size="lg">
                Start Your Story
              </Button>
            </Link>
            <Link href="/login">
              <Button variant="outline" size="lg">
                Log In
              </Button>
            </Link>
          </div>
        </div>

        {/* Features Section */}
        <div className="grid md:grid-cols-3 gap-8 mb-16">
          <FeatureCard
            icon={<Camera className="h-8 w-8" />}
            title="Upload Photos"
            description="Drag and drop your travel photos. We automatically extract dates and locations from your images."
          />
          <FeatureCard
            icon={<MapPin className="h-8 w-8" />}
            title="Organize by Day"
            description="Photos are automatically grouped by date and location, creating a natural timeline of your journey."
          />
          <FeatureCard
            icon={<Sparkles className="h-8 w-8" />}
            title="Generate Stories"
            description="Add your reflections and let AI weave your memories into a beautiful, personal narrative."
          />
        </div>

        {/* How It Works */}
        <div className="bg-white rounded-2xl p-8 sm:p-12 shadow-sm">
          <h2 className="text-2xl font-bold text-[#2D2A24] text-center mb-8">
            How It Works
          </h2>
          <div className="space-y-6">
            <Step
              number={1}
              title="Create a Trip"
              description="Start by giving your trip a name and destination."
            />
            <Step
              number={2}
              title="Upload Your Photos"
              description="Add photos from your camera roll. We'll read the metadata to organize them by date."
            />
            <Step
              number={3}
              title="Add Your Reflections"
              description="Write a few notes about each day—what you saw, how you felt, special moments."
            />
            <Step
              number={4}
              title="Generate Your Story"
              description="Click generate and watch as AI transforms your inputs into a flowing narrative."
            />
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-gray-200 py-8">
        <div className="max-w-6xl mx-auto px-4 text-center text-gray-500">
          <p>TripTales — Transform your travels into timeless stories</p>
        </div>
      </footer>
    </div>
  );
}

function FeatureCard({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
      <div className="text-[#B8860B] mb-4">{icon}</div>
      <h3 className="text-lg font-semibold text-[#2D2A24] mb-2">{title}</h3>
      <p className="text-gray-600">{description}</p>
    </div>
  );
}

function Step({
  number,
  title,
  description,
}: {
  number: number;
  title: string;
  description: string;
}) {
  return (
    <div className="flex gap-4">
      <div className="flex-shrink-0 w-8 h-8 bg-[#B8860B] text-white rounded-full flex items-center justify-center font-semibold">
        {number}
      </div>
      <div>
        <h3 className="font-semibold text-[#2D2A24]">{title}</h3>
        <p className="text-gray-600">{description}</p>
      </div>
    </div>
  );
}
