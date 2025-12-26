'use client';

import { useState, useEffect } from 'react';
import { Button } from '../ui/Button';
import { ArrowLeft, BookOpen, Sparkles } from 'lucide-react';
import { useRouter } from 'next/navigation';

interface GenerateStepProps {
  tripId: string;
  onBack: () => void;
}

const LOADING_MESSAGES = [
  "Analyzing your photos...",
  "Reading your memories...",
  "Weaving your story together...",
  "Crafting the perfect narrative...",
  "Designing your pages...",
  "Adding the finishing touches...",
  "Almost there...",
];

export function GenerateStep({ tripId, onBack }: GenerateStepProps) {
  const router = useRouter();
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [messageIndex, setMessageIndex] = useState(0);
  const [isComplete, setIsComplete] = useState(false);

  // Cycle through loading messages
  useEffect(() => {
    if (!isGenerating) return;

    const interval = setInterval(() => {
      setMessageIndex((prev) => (prev + 1) % LOADING_MESSAGES.length);
    }, 3000);

    return () => clearInterval(interval);
  }, [isGenerating]);

  const handleGenerate = async () => {
    setIsGenerating(true);
    setError(null);

    try {
      const response = await fetch('/api/generate-story', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tripId }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to generate story');
      }

      // Mark wizard as complete
      const { createClient } = await import('@/lib/supabase/client');
      const supabase = createClient();
      await supabase
        .from('trips')
        .update({
          wizard_step: 'complete',
          wizard_completed_at: new Date().toISOString(),
        })
        .eq('id', tripId);

      setIsComplete(true);
    } catch (err) {
      console.error('Generation error:', err);
      setError(err instanceof Error ? err.message : 'Something went wrong');
      setIsGenerating(false);
    }
  };

  const handleViewStory = () => {
    router.push(`/trip/${tripId}/story`);
  };

  // Completed state
  if (isComplete) {
    return (
      <div className="max-w-lg mx-auto text-center py-12 space-y-6">
        <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto">
          <BookOpen className="h-10 w-10 text-green-600" />
        </div>
        <div>
          <h2 className="text-2xl font-bold text-[#2D2A24]">Your Story is Ready!</h2>
          <p className="text-gray-600 mt-2">
            We&apos;ve woven your photos and memories into a beautiful travel story.
          </p>
        </div>
        <Button onClick={handleViewStory} size="lg" className="px-8">
          <BookOpen className="h-5 w-5 mr-2" />
          View Your Story
        </Button>
      </div>
    );
  }

  // Generating state
  if (isGenerating) {
    return (
      <div className="max-w-lg mx-auto text-center py-12 space-y-8">
        <div className="relative">
          {/* Animated book icon */}
          <div className="w-24 h-24 bg-[#B8860B]/10 rounded-full flex items-center justify-center mx-auto animate-pulse">
            <BookOpen className="h-12 w-12 text-[#B8860B]" />
          </div>
          {/* Sparkles */}
          <Sparkles className="absolute top-0 right-1/3 h-6 w-6 text-[#B8860B] animate-bounce" />
          <Sparkles className="absolute bottom-2 left-1/3 h-4 w-4 text-[#B8860B] animate-bounce delay-150" />
        </div>

        <div>
          <h2 className="text-2xl font-bold text-[#2D2A24]">Creating Your Storybook</h2>
          <p className="text-gray-600 mt-2 h-6 transition-opacity duration-300">
            {LOADING_MESSAGES[messageIndex]}
          </p>
        </div>

        {/* Progress indicator */}
        <div className="w-48 mx-auto">
          <div className="h-1 bg-gray-200 rounded-full overflow-hidden">
            <div className="h-full bg-[#B8860B] rounded-full animate-progress" />
          </div>
        </div>

        <p className="text-sm text-gray-400">
          This may take a minute or two...
        </p>

        <style jsx>{`
          @keyframes progress {
            0% { width: 0%; }
            50% { width: 70%; }
            100% { width: 100%; }
          }
          .animate-progress {
            animation: progress 30s ease-out forwards;
          }
        `}</style>
      </div>
    );
  }

  // Initial state - ready to generate
  return (
    <div className="max-w-lg mx-auto text-center py-12 space-y-6">
      <div className="w-20 h-20 bg-[#B8860B]/10 rounded-full flex items-center justify-center mx-auto">
        <Sparkles className="h-10 w-10 text-[#B8860B]" />
      </div>

      <div>
        <h2 className="text-2xl font-bold text-[#2D2A24]">Ready to Generate Your Story</h2>
        <p className="text-gray-600 mt-2">
          We&apos;ll use AI to weave your photos and descriptions into a beautiful travel narrative.
        </p>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-left">
          <p className="text-sm text-red-800">{error}</p>
          <button
            onClick={() => setError(null)}
            className="text-sm text-red-600 hover:underline mt-2"
          >
            Try again
          </button>
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-3 justify-center">
        <Button variant="outline" onClick={onBack}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </Button>
        <Button onClick={handleGenerate} size="lg" className="px-8">
          <Sparkles className="h-5 w-5 mr-2" />
          Generate Story
        </Button>
      </div>
    </div>
  );
}
