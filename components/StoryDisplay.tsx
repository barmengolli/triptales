'use client';

import { Story, Photo, TripDay } from '@/lib/types';
import { Button } from './ui/Button';
import { Printer, Copy, Check, RefreshCw } from 'lucide-react';
import { useState } from 'react';
import Image from 'next/image';

interface StoryDisplayProps {
  story: Story;
  photos: Photo[];
  days: TripDay[];
  onRegenerate: () => void;
  isRegenerating: boolean;
}

export function StoryDisplay({
  story,
  photos,
  days,
  onRegenerate,
  isRegenerating,
}: StoryDisplayProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(story.narrative_content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error('Failed to copy:', error);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const paragraphs = story.narrative_content.split('\n\n').filter(Boolean);

  const interspersedContent = interspersPhotos(paragraphs, photos, days);

  return (
    <div>
      {/* Action Buttons */}
      <div className="flex flex-wrap gap-3 mb-8 no-print">
        <Button variant="outline" onClick={handlePrint}>
          <Printer className="h-4 w-4 mr-2" />
          Print
        </Button>
        <Button variant="outline" onClick={handleCopy}>
          {copied ? (
            <>
              <Check className="h-4 w-4 mr-2" />
              Copied!
            </>
          ) : (
            <>
              <Copy className="h-4 w-4 mr-2" />
              Copy Text
            </>
          )}
        </Button>
        <Button variant="ghost" onClick={onRegenerate} isLoading={isRegenerating}>
          <RefreshCw className="h-4 w-4 mr-2" />
          Regenerate
        </Button>
      </div>

      {/* Story Content */}
      <article className="story-content prose prose-lg max-w-none">
        {story.title && (
          <h1 className="text-4xl font-serif font-bold text-[#2D2A24] mb-8 text-center">
            {story.title}
          </h1>
        )}

        <div className="space-y-6 text-[#2D2A24] leading-relaxed font-serif">
          {interspersedContent.map((item, index) => (
            <div key={index}>
              {item.type === 'paragraph' && (
                <p className="text-lg">{item.content}</p>
              )}
              {item.type === 'photo' && item.photo && (
                <figure className="my-8">
                  <div className="relative aspect-[4/3] rounded-lg overflow-hidden">
                    <Image
                      src={item.photo.public_url}
                      alt={item.photo.user_description || 'Trip photo'}
                      fill
                      className="object-cover"
                      sizes="(max-width: 768px) 100vw, 700px"
                    />
                  </div>
                  {item.photo.user_description && (
                    <figcaption className="text-center text-gray-500 mt-3 italic">
                      {item.photo.user_description}
                    </figcaption>
                  )}
                </figure>
              )}
            </div>
          ))}
        </div>

        {/* Word Count Footer */}
        <div className="mt-12 pt-6 border-t border-gray-200 text-center text-gray-500 no-print">
          <p>{story.word_count?.toLocaleString()} words</p>
          <p className="text-sm mt-1">
            Generated on{' '}
            {new Date(story.generated_at).toLocaleDateString('en-US', {
              year: 'numeric',
              month: 'long',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            })}
          </p>
        </div>
      </article>
    </div>
  );
}

interface ContentItem {
  type: 'paragraph' | 'photo';
  content?: string;
  photo?: Photo;
}

function interspersPhotos(
  paragraphs: string[],
  photos: Photo[],
  days: TripDay[]
): ContentItem[] {
  const result: ContentItem[] = [];

  const photosWithDescriptions = photos.filter((p) => p.user_description);
  const photosPerSection = Math.ceil(
    photosWithDescriptions.length / Math.max(1, Math.ceil(paragraphs.length / 3))
  );

  let photoIndex = 0;

  paragraphs.forEach((paragraph, index) => {
    result.push({ type: 'paragraph', content: paragraph });

    if (
      (index + 1) % 3 === 0 &&
      photoIndex < photosWithDescriptions.length &&
      photosPerSection > 0
    ) {
      result.push({ type: 'photo', photo: photosWithDescriptions[photoIndex] });
      photoIndex++;
    }
  });

  return result;
}
