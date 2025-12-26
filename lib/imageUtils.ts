/**
 * Utility functions for processing images for Claude's vision API
 */

import sharp from 'sharp';

const MAX_IMAGE_DIMENSION = 1024; // Max dimension in pixels for API
const JPEG_QUALITY = 80;

/**
 * Fetches an image from a URL, resizes it, and returns it as base64
 * Resizes large images to reduce token usage and API payload size
 */
export async function fetchImageAsBase64(
  imageUrl: string
): Promise<{ base64: string; mediaType: string } | null> {
  try {
    // Fetch the image
    const response = await fetch(imageUrl);
    if (!response.ok) {
      console.error(`Failed to fetch image: ${response.status}`);
      return null;
    }

    const arrayBuffer = await response.arrayBuffer();
    const inputBuffer = Buffer.from(arrayBuffer);

    // Get image metadata to check dimensions
    const metadata = await sharp(inputBuffer).metadata();
    const { width, height } = metadata;

    // Determine if resizing is needed
    let processedBuffer: Buffer;
    const needsResize =
      width && height && (width > MAX_IMAGE_DIMENSION || height > MAX_IMAGE_DIMENSION);

    if (needsResize) {
      // Resize maintaining aspect ratio, fitting within MAX_IMAGE_DIMENSION
      processedBuffer = await sharp(inputBuffer)
        .resize(MAX_IMAGE_DIMENSION, MAX_IMAGE_DIMENSION, {
          fit: 'inside',
          withoutEnlargement: true,
        })
        .jpeg({ quality: JPEG_QUALITY })
        .toBuffer();
    } else {
      // Just convert to JPEG for consistent format and compression
      processedBuffer = await sharp(inputBuffer)
        .jpeg({ quality: JPEG_QUALITY })
        .toBuffer();
    }

    const base64 = processedBuffer.toString('base64');

    return { base64, mediaType: 'image/jpeg' };
  } catch (error) {
    console.error('Error fetching/processing image:', error);
    return null;
  }
}

/**
 * Processes multiple images in parallel with concurrency limit
 */
export async function fetchMultipleImagesAsBase64(
  imageUrls: string[],
  concurrency: number = 5
): Promise<Map<string, { base64: string; mediaType: string } | null>> {
  const results = new Map<string, { base64: string; mediaType: string } | null>();

  // Process in batches to avoid overwhelming the server
  for (let i = 0; i < imageUrls.length; i += concurrency) {
    const batch = imageUrls.slice(i, i + concurrency);
    const batchResults = await Promise.all(
      batch.map(async (url) => {
        const result = await fetchImageAsBase64(url);
        return { url, result };
      })
    );

    batchResults.forEach(({ url, result }) => {
      results.set(url, result);
    });
  }

  return results;
}

/**
 * Estimates token cost for an image based on size
 * Claude charges roughly 1-2k tokens per image at 1024px
 */
export function estimateImageTokens(imageCount: number): number {
  // Conservative estimate: 1500 tokens per image at 1024px
  return imageCount * 1500;
}
