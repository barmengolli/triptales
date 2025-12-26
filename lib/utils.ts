import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(dateString: string | null): string {
  if (!dateString) return 'Unknown date';
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export function formatShortDate(dateString: string | null): string {
  if (!dateString) return 'Unknown';
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function groupPhotosByDate(
  photos: { taken_at: string | null; [key: string]: unknown }[]
): Map<string, typeof photos> {
  const grouped = new Map<string, typeof photos>();

  photos.forEach((photo) => {
    const dateKey = photo.taken_at
      ? new Date(photo.taken_at).toISOString().split('T')[0]
      : 'unknown';

    if (!grouped.has(dateKey)) {
      grouped.set(dateKey, []);
    }
    grouped.get(dateKey)!.push(photo);
  });

  return grouped;
}
