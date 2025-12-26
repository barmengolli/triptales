'use client';

import { Photo, StoryPage } from '@/lib/types';
import Image from 'next/image';

interface PageLayoutProps {
  page: StoryPage;
  photo: Photo | undefined;
  pageNum: number;
  isLeftPage?: boolean;
}

/**
 * Helper to format day label from date
 */
function formatDayLabel(dateStr: string): string {
  const date = new Date(dateStr);
  const dayOfWeek = date.toLocaleDateString('en-US', { weekday: 'long' });
  const monthDay = date.toLocaleDateString('en-US', { month: 'long', day: 'numeric' });
  return `${dayOfWeek} · ${monthDay}`;
}

/**
 * Standard Layout: Photo on top, text below
 * Universal layout that adapts to any photo orientation
 * Photo fills available space, text is capped
 */
export function StandardLayout({ page, photo, pageNum, isLeftPage }: PageLayoutProps) {
  return (
    <div className="h-full flex flex-col" style={{ padding: '5% 7%' }}>
      {/* Photo container - fills all available space */}
      {photo && (
        <div className="flex-1 flex items-center justify-center min-h-0">
          <Image
            src={photo.public_url}
            alt={photo.user_description || 'Trip photo'}
            width={photo.width || 800}
            height={photo.height || 800}
            className="object-contain rounded-sm"
            style={{
              maxWidth: '100%',
              maxHeight: '100%',
              width: 'auto',
              height: 'auto',
            }}
          />
        </div>
      )}

      {/* Text - compact, below photo */}
      <div className="flex-shrink-0 pt-3">
        <p className="font-serif text-stone-800 text-sm leading-relaxed line-clamp-4">
          {page.narrative}
        </p>
      </div>

      {/* Page number */}
      <div
        className={`flex-shrink-0 pt-2 text-stone-400 text-xs ${
          isLeftPage === true ? 'text-left' : isLeftPage === false ? 'text-right' : 'text-center'
        }`}
      >
        {pageNum}
      </div>
    </div>
  );
}

/**
 * Full Portrait Layout: Centered tall photo with text below
 * Optimized for portrait photos - photo gets maximum space
 */
export function FullPortraitLayout({ page, photo, pageNum, isLeftPage }: PageLayoutProps) {
  return (
    <div className="h-full flex flex-col items-center" style={{ padding: '4% 7%' }}>
      {/* Portrait photo - grows to fill, minimum 55% */}
      {photo && (
        <div
          className="flex-1 flex items-center justify-center w-full min-h-0"
          style={{ minHeight: '55%' }}
        >
          <Image
            src={photo.public_url}
            alt={photo.user_description || 'Trip photo'}
            width={photo.width || 600}
            height={photo.height || 900}
            className="object-contain rounded-sm"
            style={{
              maxWidth: '100%',
              maxHeight: '100%',
              width: 'auto',
              height: 'auto',
            }}
          />
        </div>
      )}

      {/* Text below photo - capped at 30% */}
      <div
        className="flex-shrink-0 pt-3 w-full overflow-hidden"
        style={{ maxHeight: '30%' }}
      >
        <p className="font-serif text-stone-800 text-sm leading-relaxed text-center">
          {page.narrative}
        </p>
      </div>

      {/* Page number */}
      <div
        className={`flex-shrink-0 pt-2 text-stone-400 text-xs w-full ${
          isLeftPage === true ? 'text-left' : isLeftPage === false ? 'text-right' : 'text-center'
        }`}
      >
        {pageNum}
      </div>
    </div>
  );
}

/**
 * Photo Spread Layout: Wide panoramic photo with text below
 */
export function PhotoSpreadLayout({ page, photo, pageNum, isLeftPage }: PageLayoutProps) {
  return (
    <div className="h-full flex flex-col" style={{ padding: '5% 7%' }}>
      {/* Wide photo - grows to fill, minimum 40% */}
      {photo && (
        <div
          className="flex-1 flex items-center justify-center w-full min-h-0"
          style={{ minHeight: '40%' }}
        >
          <Image
            src={photo.public_url}
            alt={photo.user_description || 'Trip photo'}
            width={photo.width || 1200}
            height={photo.height || 500}
            className="object-contain rounded-sm"
            style={{
              maxWidth: '100%',
              maxHeight: '100%',
              width: 'auto',
              height: 'auto',
            }}
          />
        </div>
      )}

      {/* Text area - capped at 40% */}
      <div
        className="flex-shrink-0 pt-3 overflow-hidden"
        style={{ maxHeight: '40%' }}
      >
        <p className="font-serif text-stone-800 text-sm leading-relaxed">
          {page.narrative}
        </p>
      </div>

      {/* Page number */}
      <div
        className={`flex-shrink-0 pt-2 text-stone-400 text-xs ${
          isLeftPage === true ? 'text-left' : isLeftPage === false ? 'text-right' : 'text-center'
        }`}
      >
        {pageNum}
      </div>
    </div>
  );
}

/**
 * Side-by-Side Layout: Photo and text side by side
 * Photo takes left half, text takes right half
 */
export function SideBySideLayout({ page, photo, pageNum, isLeftPage }: PageLayoutProps) {
  return (
    <div className="h-full flex flex-col" style={{ padding: '5% 7%' }}>
      <div className="flex-1 flex flex-row gap-4 min-h-0">
        {/* Photo - left side, fills height */}
        {photo && (
          <div className="w-1/2 flex items-center justify-center h-full">
            <Image
              src={photo.public_url}
              alt={photo.user_description || 'Trip photo'}
              width={photo.width || 600}
              height={photo.height || 600}
              className="object-contain rounded-sm"
              style={{
                maxWidth: '100%',
                maxHeight: '100%',
                width: 'auto',
                height: 'auto',
              }}
            />
          </div>
        )}

        {/* Text - right side */}
        <div className="w-1/2 flex flex-col justify-center overflow-hidden">
          <p className="font-serif text-stone-800 text-sm leading-relaxed">
            {page.narrative}
          </p>
        </div>
      </div>

      {/* Page number */}
      <div
        className={`flex-shrink-0 pt-3 text-stone-400 text-xs ${
          isLeftPage === true ? 'text-left' : isLeftPage === false ? 'text-right' : 'text-center'
        }`}
      >
        {pageNum}
      </div>
    </div>
  );
}

/**
 * Photo-Only Layout: Full photo, no text
 * Used when you want one page with just a large photo (paired with text-only page)
 */
export function PhotoOnlyLayout({ photo, pageNum, isLeftPage }: PageLayoutProps) {
  return (
    <div className="h-full flex flex-col" style={{ padding: '5% 7%' }}>
      {/* Photo fills the entire page */}
      {photo && (
        <div className="flex-1 flex items-center justify-center min-h-0">
          <Image
            src={photo.public_url}
            alt={photo.user_description || 'Trip photo'}
            width={photo.width || 800}
            height={photo.height || 800}
            className="object-contain rounded-sm"
            style={{
              maxWidth: '100%',
              maxHeight: '100%',
              width: 'auto',
              height: 'auto',
            }}
          />
        </div>
      )}

      {/* Page number */}
      <div
        className={`flex-shrink-0 pt-2 text-stone-400 text-xs ${
          isLeftPage === true ? 'text-left' : isLeftPage === false ? 'text-right' : 'text-center'
        }`}
      >
        {pageNum}
      </div>
    </div>
  );
}

/**
 * Text-Heavy Layout: Full text page, no photo
 * Used when you want one page with just text (paired with photo-only page)
 */
export function TextHeavyLayout({ page, pageNum, isLeftPage }: PageLayoutProps) {
  return (
    <div className="h-full flex flex-col justify-center" style={{ padding: '10% 12%' }}>
      {/* Full text area - centered vertically */}
      <div className="flex-1 flex flex-col justify-center">
        <p className="font-serif text-stone-800 text-base sm:text-lg leading-relaxed">
          {page.narrative}
        </p>
      </div>

      {/* Page number */}
      <div
        className={`flex-shrink-0 pt-4 text-stone-400 text-xs ${
          isLeftPage === true ? 'text-left' : isLeftPage === false ? 'text-right' : 'text-center'
        }`}
      >
        {pageNum}
      </div>
    </div>
  );
}

/**
 * Chapter Opener Layout: Date header, large photo, brief text below
 * Photo gets maximum space with headers above
 */
export function ChapterOpenerLayout({ page, photo, pageNum, isLeftPage }: PageLayoutProps) {
  const dayLabel = photo?.taken_at ? formatDayLabel(photo.taken_at) : '';

  return (
    <div className="h-full flex flex-col items-center text-center" style={{ padding: '4% 7%' }}>
      {/* Date header - above photo */}
      {dayLabel && (
        <div className="flex-shrink-0 mb-2">
          <span className="text-xs sm:text-sm uppercase tracking-[0.2em] text-stone-500 font-medium">
            {dayLabel}
          </span>
        </div>
      )}

      {/* Location if available */}
      {photo?.city && (
        <h2 className="flex-shrink-0 font-serif text-base sm:text-lg text-stone-800 font-medium mb-2">
          {photo.city}
          {photo.country && <span className="text-stone-500">, {photo.country}</span>}
        </h2>
      )}

      {/* Photo - grows to fill, minimum 45% */}
      {photo && (
        <div
          className="flex-1 flex items-center justify-center w-full min-h-0"
          style={{ minHeight: '45%' }}
        >
          <Image
            src={photo.public_url}
            alt={photo.user_description || 'Trip photo'}
            width={photo.width || 800}
            height={photo.height || 600}
            className="object-contain rounded-sm"
            style={{
              maxWidth: '100%',
              maxHeight: '100%',
              width: 'auto',
              height: 'auto',
            }}
          />
        </div>
      )}

      {/* Brief narrative text below photo - capped at 25% */}
      <div
        className="flex-shrink-0 pt-3 w-full overflow-hidden"
        style={{ maxHeight: '25%' }}
      >
        <p className="font-serif text-stone-700 text-sm italic leading-relaxed">
          {page.narrative}
        </p>
      </div>

      {/* Page number */}
      <div
        className={`flex-shrink-0 pt-2 text-stone-400 text-xs w-full ${
          isLeftPage === true ? 'text-left' : isLeftPage === false ? 'text-right' : 'text-center'
        }`}
      >
        {pageNum}
      </div>
    </div>
  );
}

/**
 * Renders the appropriate layout component based on the page's layout type
 */
export function PageLayoutRenderer(props: PageLayoutProps) {
  const layout = props.page.layout || 'standard';

  switch (layout) {
    case 'full-portrait':
      return <FullPortraitLayout {...props} />;
    case 'photo-spread':
      return <PhotoSpreadLayout {...props} />;
    case 'side-by-side':
      return <SideBySideLayout {...props} />;
    case 'photo-only':
      return <PhotoOnlyLayout {...props} />;
    case 'text-heavy':
      return <TextHeavyLayout {...props} />;
    case 'chapter-opener':
      return <ChapterOpenerLayout {...props} />;
    case 'standard':
    default:
      return <StandardLayout {...props} />;
  }
}
