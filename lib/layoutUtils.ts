/**
 * Layout assignment utilities for story pages
 * Assigns layouts based on photo aspect ratios with rhythm rules to prevent monotony
 */

import { Photo, PageLayout, StoryPage } from './types';

interface PhotoWithContext {
  photo: Photo;
  isFirstOfDay: boolean;
  dayNumber: number;
}

/**
 * Calculates aspect ratio category from photo dimensions
 */
function getAspectCategory(
  width: number | null,
  height: number | null
): 'portrait' | 'landscape' | 'square' | 'panoramic' | 'unknown' {
  if (!width || !height) return 'unknown';

  const ratio = width / height;

  if (ratio < 0.7) return 'portrait'; // Vertical photos (e.g., 3:4, 2:3)
  if (ratio > 1.8) return 'panoramic'; // Ultra-wide (e.g., 21:9, panoramas)
  if (ratio > 1.3) return 'landscape'; // Standard landscape (e.g., 4:3, 16:9)
  return 'square'; // Close to 1:1
}

/**
 * Determines base layout from aspect ratio
 * Now uses 'standard' as the universal default since it adapts to any orientation
 */
function getBaseLayout(category: ReturnType<typeof getAspectCategory>): PageLayout {
  switch (category) {
    case 'portrait':
      return 'standard'; // Standard layout adapts well to portraits now
    case 'panoramic':
      return 'photo-spread';
    case 'landscape':
      return 'standard';
    case 'square':
      return 'standard';
    default:
      return 'standard'; // Unknown dimensions also get standard
  }
}

/**
 * Checks if a layout was used too recently (within last 2 pages)
 */
function wasUsedRecently(
  layout: PageLayout,
  recentLayouts: PageLayout[],
  maxRepeats: number = 2
): boolean {
  const lastN = recentLayouts.slice(-maxRepeats);
  return lastN.every((l) => l === layout);
}

/**
 * Gets an alternative layout when the preferred one was used too recently
 * Simplified: mostly uses standard and side-by-side for variety
 */
function getAlternativeLayout(
  preferred: PageLayout,
  recentLayouts: PageLayout[]
): PageLayout {
  const alternatives: Record<PageLayout, PageLayout[]> = {
    standard: ['side-by-side', 'standard'],
    'full-portrait': ['standard', 'side-by-side'],
    'photo-spread': ['standard', 'side-by-side'],
    'side-by-side': ['standard', 'standard'],
    'photo-only': ['standard', 'side-by-side'],
    'text-heavy': ['standard', 'side-by-side'],
    'chapter-opener': ['standard', 'standard'],
  };

  const options = alternatives[preferred];
  for (const alt of options) {
    if (!wasUsedRecently(alt, recentLayouts, 1)) {
      return alt;
    }
  }
  return options[0]; // Fallback to first alternative
}

/**
 * Assigns layouts to story pages based on photo characteristics and rhythm rules
 */
export function assignLayouts(
  photos: Photo[],
  tripDays: { date: string }[]
): StoryPage[] {
  // Create photo context with day information
  const photosWithContext: PhotoWithContext[] = photos.map((photo, index) => {
    const photoDate = photo.taken_at
      ? new Date(photo.taken_at).toDateString()
      : null;

    // Determine day number
    let dayNumber = 0;
    if (photoDate) {
      const sortedDays = [...tripDays]
        .map((d) => new Date(d.date).toDateString())
        .sort();
      dayNumber = sortedDays.indexOf(photoDate) + 1;
    }

    // Check if this is the first photo of a new day
    let isFirstOfDay = false;
    if (index === 0) {
      isFirstOfDay = true;
    } else {
      const prevPhotoDate = photos[index - 1].taken_at
        ? new Date(photos[index - 1].taken_at!).toDateString()
        : null;
      isFirstOfDay = photoDate !== prevPhotoDate && photoDate !== null;
    }

    return { photo, isFirstOfDay, dayNumber };
  });

  const assignedLayouts: PageLayout[] = [];

  return photosWithContext.map(({ photo, isFirstOfDay, dayNumber }, index) => {
    let layout: PageLayout;

    // Rule 1: First photo of each day gets chapter-opener
    if (isFirstOfDay && dayNumber > 0) {
      layout = 'chapter-opener';
    } else {
      // Rule 2: Determine base layout from aspect ratio
      const aspectCategory = getAspectCategory(photo.width, photo.height);
      let baseLayout = getBaseLayout(aspectCategory);

      // Rule 3: Apply rhythm rules - prevent 3 identical layouts in a row
      if (wasUsedRecently(baseLayout, assignedLayouts, 2)) {
        baseLayout = getAlternativeLayout(baseLayout, assignedLayouts);
      }

      layout = baseLayout;
    }

    assignedLayouts.push(layout);

    return {
      photo_id: photo.id,
      narrative: '', // Will be filled by story generation
      order: index,
      layout,
    };
  });
}

/**
 * Adds layouts to existing story pages based on photo data
 * Used when regenerating layouts for an existing story
 */
export function addLayoutsToPages(
  pages: StoryPage[],
  photos: Photo[],
  tripDays: { date: string }[]
): StoryPage[] {
  // Get layout assignments based on photo characteristics
  const layoutAssignments = assignLayouts(photos, tripDays);
  const layoutMap = new Map(layoutAssignments.map((p) => [p.photo_id, p.layout]));

  // Apply layouts to existing pages
  return pages.map((page) => ({
    ...page,
    layout: layoutMap.get(page.photo_id) || 'standard',
  }));
}

/**
 * Gets layout statistics for debugging/display
 */
export function getLayoutStats(pages: StoryPage[]): Record<PageLayout, number> {
  const stats: Record<PageLayout, number> = {
    standard: 0,
    'full-portrait': 0,
    'photo-spread': 0,
    'side-by-side': 0,
    'photo-only': 0,
    'text-heavy': 0,
    'chapter-opener': 0,
  };

  pages.forEach((page) => {
    const layout = page.layout || 'standard';
    if (layout in stats) {
      stats[layout]++;
    }
  });

  return stats;
}
