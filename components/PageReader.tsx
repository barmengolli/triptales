'use client';

import { useState, useEffect, useCallback } from 'react';
import { Photo, StoryPage } from '@/lib/types';
import {
  ChevronLeft,
  ChevronRight,
  X,
  Printer,
  Copy,
  RefreshCw,
} from 'lucide-react';
import { PageLayoutRenderer } from './PageLayouts';

interface PageReaderProps {
  pages: StoryPage[];
  photos: Photo[];
  tripTitle: string;
  onRegenerate: () => void;
  onClose: () => void;
  isRegenerating?: boolean;
}

export function PageReader({
  pages,
  photos,
  tripTitle,
  onRegenerate,
  onClose,
  isRegenerating = false,
}: PageReaderProps) {
  const [currentSpread, setCurrentSpread] = useState(0);
  const [touchStart, setTouchStart] = useState<number | null>(null);
  const [isWideScreen, setIsWideScreen] = useState(false);
  const [showLeftArrow, setShowLeftArrow] = useState(false);
  const [showRightArrow, setShowRightArrow] = useState(false);
  const [copied, setCopied] = useState(false);

  // Check screen width for two-page spread (need room for 12:8.5 ratio spread)
  useEffect(() => {
    const checkWidth = () => setIsWideScreen(window.innerWidth >= 1200);
    checkWidth();
    window.addEventListener('resize', checkWidth);
    return () => window.removeEventListener('resize', checkWidth);
  }, []);

  const totalPages = pages.length;
  const pagesPerSpread = isWideScreen ? 2 : 1;
  const totalSpreads = Math.ceil(totalPages / pagesPerSpread);

  // Get pages for current spread
  const getSpreadPages = () => {
    const startIdx = currentSpread * pagesPerSpread;
    const spreadPages: { page: StoryPage; photo: Photo | undefined; pageNum: number }[] = [];

    for (let i = 0; i < pagesPerSpread; i++) {
      const idx = startIdx + i;
      if (idx < totalPages) {
        const page = pages[idx];
        const photo = photos.find((p) => p.id === page.photo_id);
        spreadPages.push({ page, photo, pageNum: idx + 1 });
      }
    }

    return spreadPages;
  };

  const spreadPages = getSpreadPages();

  const goToNext = useCallback(() => {
    if (currentSpread < totalSpreads - 1) {
      setCurrentSpread((prev) => prev + 1);
    }
  }, [currentSpread, totalSpreads]);

  const goToPrev = useCallback(() => {
    if (currentSpread > 0) {
      setCurrentSpread((prev) => prev - 1);
    }
  }, [currentSpread]);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault();
        goToNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goToPrev();
      } else if (e.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [goToNext, goToPrev, onClose]);

  // Touch swipe handling
  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchStart(e.touches[0].clientX);
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStart === null) return;

    const touchEnd = e.changedTouches[0].clientX;
    const diff = touchStart - touchEnd;

    if (Math.abs(diff) > 50) {
      if (diff > 0) {
        goToNext();
      } else {
        goToPrev();
      }
    }

    setTouchStart(null);
  };

  const handlePrint = () => window.print();

  const handleCopy = async () => {
    const fullText = pages.map((p) => p.narrative).join('\n\n');
    await navigator.clipboard.writeText(fullText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Calculate current page numbers for display
  const firstPageNum = currentSpread * pagesPerSpread + 1;
  const lastPageNum = Math.min(firstPageNum + pagesPerSpread - 1, totalPages);

  if (spreadPages.length === 0) {
    return (
      <div className="fixed inset-0 bg-stone-200 flex items-center justify-center">
        <p className="text-stone-600">No pages to display</p>
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-stone-300 flex flex-col overflow-hidden"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Header - Outside the book */}
      <header className="flex-shrink-0 px-4 sm:px-6 py-3 flex items-center justify-between bg-stone-300/80 backdrop-blur-sm">
        <button
          onClick={onClose}
          className="p-2 rounded-lg text-stone-600 hover:bg-stone-400/50 transition-colors flex items-center gap-2"
          aria-label="Close"
        >
          <X className="h-5 w-5" />
          <span className="hidden sm:inline text-sm font-medium">Close</span>
        </button>

        <h1 className="text-stone-800 font-serif text-lg sm:text-xl font-medium truncate max-w-[40%]">
          {tripTitle}
        </h1>

        <div className="flex items-center gap-1">
          <button
            onClick={handlePrint}
            className="p-2 rounded-lg text-stone-600 hover:bg-stone-400/50 transition-colors"
            aria-label="Print"
            title="Print"
          >
            <Printer className="h-5 w-5" />
          </button>
          <button
            onClick={handleCopy}
            className="p-2 rounded-lg text-stone-600 hover:bg-stone-400/50 transition-colors relative"
            aria-label="Copy text"
            title="Copy text"
          >
            <Copy className="h-5 w-5" />
            {copied && (
              <span className="absolute -bottom-8 left-1/2 -translate-x-1/2 text-xs bg-stone-800 text-white px-2 py-1 rounded whitespace-nowrap z-30">
                Copied!
              </span>
            )}
          </button>
          <button
            onClick={onRegenerate}
            disabled={isRegenerating}
            className="p-2 rounded-lg text-stone-600 hover:bg-stone-400/50 transition-colors disabled:opacity-50"
            aria-label="Regenerate"
            title="Regenerate story"
          >
            <RefreshCw className={`h-5 w-5 ${isRegenerating ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </header>

      {/* Book Container - Centered with proper aspect ratio */}
      <div className="flex-1 flex items-center justify-center p-4 sm:p-6 overflow-hidden">
        <div className="relative flex items-center justify-center w-full h-full">
          {/* Navigation arrows - outside book */}
          <button
            onClick={goToPrev}
            disabled={currentSpread === 0}
            onMouseEnter={() => setShowLeftArrow(true)}
            onMouseLeave={() => setShowLeftArrow(false)}
            className="absolute left-2 sm:left-4 z-30 p-2 sm:p-3 rounded-full bg-white/80 shadow-lg text-stone-600 hover:bg-white transition-all disabled:opacity-30 disabled:cursor-not-allowed"
            aria-label="Previous page"
          >
            <ChevronLeft className="h-5 w-5 sm:h-6 sm:w-6" />
          </button>

          <button
            onClick={goToNext}
            disabled={currentSpread === totalSpreads - 1}
            onMouseEnter={() => setShowRightArrow(true)}
            onMouseLeave={() => setShowRightArrow(false)}
            className="absolute right-2 sm:right-4 z-30 p-2 sm:p-3 rounded-full bg-white/80 shadow-lg text-stone-600 hover:bg-white transition-all disabled:opacity-30 disabled:cursor-not-allowed"
            aria-label="Next page"
          >
            <ChevronRight className="h-5 w-5 sm:h-6 sm:w-6" />
          </button>

          {/* The Book - 6:8.5 aspect ratio */}
          <div
            className={`
              relative bg-[#FFFDF8] shadow-2xl
              ${isWideScreen && spreadPages.length === 2
                ? 'rounded-lg'
                : 'rounded-r-lg rounded-l-sm'
              }
            `}
            style={{
              // Book dimensions: 6" x 8.5" = 1:1.417 ratio for single page
              // Two-page spread: 12" x 8.5" = 1.41:1 ratio
              width: isWideScreen && spreadPages.length === 2
                ? 'min(1200px, calc(100vw - 120px), calc((100vh - 180px) * 1.41))'
                : 'min(600px, calc(100vw - 40px), calc((100vh - 180px) * 0.706))',
              aspectRatio: isWideScreen && spreadPages.length === 2 ? '12 / 8.5' : '6 / 8.5',
              boxShadow: `
                0 4px 6px rgba(0, 0, 0, 0.1),
                0 10px 40px rgba(0, 0, 0, 0.2),
                0 0 0 1px rgba(0, 0, 0, 0.05)
              `,
            }}
          >
            {/* Book pages/spread */}
            <div className={`flex h-full ${isWideScreen && spreadPages.length === 2 ? '' : 'justify-center'}`}>
              {spreadPages.map(({ page, photo, pageNum }, idx) => {
                const isLeftPage = isWideScreen && spreadPages.length === 2 ? idx === 0 : undefined;

                return (
                  <div
                    key={page.photo_id}
                    className={`relative h-full ${
                      isWideScreen && spreadPages.length === 2 ? 'w-1/2' : 'w-full'
                    }`}
                  >
                    {/* Center binding shadow for two-page spread */}
                    {isWideScreen && spreadPages.length === 2 && idx === 0 && (
                      <div
                        className="absolute right-0 top-0 bottom-0 w-8 z-10 pointer-events-none"
                        style={{
                          background: 'linear-gradient(to left, rgba(0,0,0,0.06), transparent)',
                        }}
                      />
                    )}
                    {isWideScreen && spreadPages.length === 2 && idx === 1 && (
                      <div
                        className="absolute left-0 top-0 bottom-0 w-8 z-10 pointer-events-none"
                        style={{
                          background: 'linear-gradient(to right, rgba(0,0,0,0.06), transparent)',
                        }}
                      />
                    )}

                    {/* Render layout-specific page */}
                    <PageLayoutRenderer
                      page={page}
                      photo={photo}
                      pageNum={pageNum}
                      isLeftPage={isLeftPage}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Footer - Page indicator outside the book */}
      <footer className="flex-shrink-0 px-4 py-3 flex flex-col items-center gap-2 bg-stone-300/80 backdrop-blur-sm">
        {/* Page indicator text */}
        <div className="text-stone-600 text-sm">
          {isWideScreen && spreadPages.length === 2
            ? `Pages ${firstPageNum}–${lastPageNum} of ${totalPages}`
            : `Page ${firstPageNum} of ${totalPages}`}
        </div>

        {/* Progress dots */}
        <div className="flex gap-1.5 flex-wrap justify-center max-w-md">
          {Array.from({ length: totalSpreads }).map((_, idx) => (
            <button
              key={idx}
              onClick={() => setCurrentSpread(idx)}
              className={`w-2 h-2 rounded-full transition-all ${
                idx === currentSpread
                  ? 'bg-stone-700 w-4'
                  : 'bg-stone-400 hover:bg-stone-500'
              }`}
              aria-label={`Go to ${isWideScreen ? 'spread' : 'page'} ${idx + 1}`}
            />
          ))}
        </div>

        {/* Keyboard hint */}
        <p className="text-stone-400 text-xs hidden sm:block">
          Use arrow keys to navigate
        </p>
      </footer>
    </div>
  );
}
