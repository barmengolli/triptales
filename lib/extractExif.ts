import exifr from 'exifr';

export interface PhotoMetadata {
  takenAt: Date | null;
  latitude: number | null;
  longitude: number | null;
  width: number | null;
  height: number | null;
}

export async function extractPhotoMetadata(file: File): Promise<PhotoMetadata> {
  try {
    const exif = await exifr.parse(file, {
      pick: ['DateTimeOriginal', 'latitude', 'longitude', 'ImageWidth', 'ImageHeight', 'ExifImageWidth', 'ExifImageHeight'],
      gps: true,
    });

    let takenAt: Date | null = null;

    if (exif?.DateTimeOriginal) {
      const exifDate = exif.DateTimeOriginal;

      if (exifDate instanceof Date) {
        takenAt = new Date(
          exifDate.getUTCFullYear(),
          exifDate.getUTCMonth(),
          exifDate.getUTCDate(),
          exifDate.getUTCHours(),
          exifDate.getUTCMinutes(),
          exifDate.getUTCSeconds()
        );
      }
    }

    // Get dimensions from EXIF - try different fields
    let width = exif?.ExifImageWidth || exif?.ImageWidth || null;
    let height = exif?.ExifImageHeight || exif?.ImageHeight || null;

    // If EXIF doesn't have dimensions, get from image directly
    if (!width || !height) {
      const dimensions = await getImageDimensions(file);
      width = dimensions.width;
      height = dimensions.height;
    }

    return {
      takenAt,
      latitude: exif?.latitude || null,
      longitude: exif?.longitude || null,
      width,
      height,
    };
  } catch (error) {
    console.error('Error extracting EXIF:', error);
    // Still try to get dimensions even if EXIF fails
    const dimensions = await getImageDimensions(file);
    return {
      takenAt: null,
      latitude: null,
      longitude: null,
      width: dimensions.width,
      height: dimensions.height,
    };
  }
}

/**
 * Get image dimensions by loading the image
 */
function getImageDimensions(file: File): Promise<{ width: number | null; height: number | null }> {
  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve({ width: img.naturalWidth, height: img.naturalHeight });
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve({ width: null, height: null });
    };

    img.src = url;
  });
}
