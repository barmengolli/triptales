'use client';

import { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { extractPhotoMetadata } from '@/lib/extractExif';
import { Photo } from '@/lib/types';
import { Button } from '../ui/Button';
import { Upload, X, Check, AlertCircle, Image as ImageIcon, ArrowRight } from 'lucide-react';

interface UploadStepProps {
  tripId: string;
  userId: string;
  existingPhotos?: Photo[];
  onContinue?: () => void;
}

interface UploadingFile {
  file: File;
  preview: string;
  status: 'pending' | 'uploading' | 'success' | 'error';
  progress: number;
  error?: string;
}

export function UploadStep({ tripId, userId, existingPhotos = [], onContinue }: UploadStepProps) {
  const router = useRouter();
  const supabase = createClient();
  const [files, setFiles] = useState<UploadingFile[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadedCount, setUploadedCount] = useState(existingPhotos.length);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);

    const droppedFiles = Array.from(e.dataTransfer.files).filter((file) =>
      file.type.startsWith('image/')
    );

    addFiles(droppedFiles);
  }, []);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const selectedFiles = Array.from(e.target.files);
      addFiles(selectedFiles);
    }
  };

  const addFiles = (newFiles: File[]) => {
    const uploadingFiles: UploadingFile[] = newFiles.map((file) => ({
      file,
      preview: URL.createObjectURL(file),
      status: 'pending' as const,
      progress: 0,
    }));
    setFiles((prev) => [...prev, ...uploadingFiles]);
  };

  const removeFile = (index: number) => {
    setFiles((prev) => {
      const newFiles = [...prev];
      URL.revokeObjectURL(newFiles[index].preview);
      newFiles.splice(index, 1);
      return newFiles;
    });
  };

  const uploadFiles = async () => {
    setIsUploading(true);

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (file.status !== 'pending') continue;

      setFiles((prev) => {
        const newFiles = [...prev];
        newFiles[i] = { ...newFiles[i], status: 'uploading', progress: 10 };
        return newFiles;
      });

      try {
        const metadata = await extractPhotoMetadata(file.file);

        setFiles((prev) => {
          const newFiles = [...prev];
          newFiles[i] = { ...newFiles[i], progress: 30 };
          return newFiles;
        });

        const fileExt = file.file.name.split('.').pop();
        const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
        const storagePath = `${userId}/${tripId}/${fileName}`;

        const { error: uploadError } = await supabase.storage
          .from('photos')
          .upload(storagePath, file.file);

        if (uploadError) throw uploadError;

        setFiles((prev) => {
          const newFiles = [...prev];
          newFiles[i] = { ...newFiles[i], progress: 70 };
          return newFiles;
        });

        const { data: { publicUrl } } = supabase.storage
          .from('photos')
          .getPublicUrl(storagePath);

        const { error: insertError } = await supabase.from('photos').insert({
          trip_id: tripId,
          user_id: userId,
          storage_path: storagePath,
          public_url: publicUrl,
          filename: file.file.name,
          taken_at: metadata.takenAt?.toISOString() || null,
          latitude: metadata.latitude,
          longitude: metadata.longitude,
          width: metadata.width,
          height: metadata.height,
          is_selected: true, // Default to selected for wizard flow
        });

        if (insertError) throw insertError;

        // Create trip day if photo has date
        if (metadata.takenAt) {
          const dateStr = metadata.takenAt.toISOString().split('T')[0];
          await supabase
            .from('trip_days')
            .upsert(
              { trip_id: tripId, date: dateStr },
              { onConflict: 'trip_id,date' }
            );
        }

        setFiles((prev) => {
          const newFiles = [...prev];
          newFiles[i] = { ...newFiles[i], status: 'success', progress: 100 };
          return newFiles;
        });
        setUploadedCount((prev) => prev + 1);
      } catch (error: unknown) {
        const errorMessage = error instanceof Error
          ? error.message
          : (error as { message?: string })?.message || 'Upload failed';
        console.error('Upload error:', errorMessage, error);
        setFiles((prev) => {
          const newFiles = [...prev];
          newFiles[i] = {
            ...newFiles[i],
            status: 'error',
            error: errorMessage,
          };
          return newFiles;
        });
      }
    }

    setIsUploading(false);
  };

  const pendingCount = files.filter((f) => f.status === 'pending').length;
  const successCount = files.filter((f) => f.status === 'success').length;
  const totalUploaded = uploadedCount;
  const overallProgress = files.length > 0
    ? Math.round((successCount / files.length) * 100)
    : 0;

  const canContinue = totalUploaded > 0 && pendingCount === 0 && !isUploading;

  const handleContinue = async () => {
    // Update wizard_step to dashboard
    await supabase
      .from('trips')
      .update({ wizard_step: 'dashboard' })
      .eq('id', tripId);

    if (onContinue) {
      onContinue();
    } else {
      // Refresh to show dashboard
      router.refresh();
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      {/* Header */}
      <div className="text-center">
        <h2 className="text-2xl font-bold text-[#2D2A24]">Upload Photos</h2>
        <p className="text-gray-600 mt-2">
          Add all the photos from your trip. We&apos;ll organize them by day automatically.
        </p>
      </div>

      {/* Drop Zone */}
      <div
        className={`border-2 border-dashed rounded-xl p-12 text-center transition-colors ${
          isDragging
            ? 'border-[#B8860B] bg-[#B8860B]/5'
            : 'border-gray-300 hover:border-gray-400'
        }`}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
      >
        <Upload className="h-12 w-12 text-gray-400 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-[#2D2A24] mb-2">
          Drag and drop your photos here
        </h3>
        <p className="text-gray-500 mb-4">or</p>
        <label>
          <input
            type="file"
            multiple
            accept="image/*"
            onChange={handleFileSelect}
            className="hidden"
          />
          <span className="inline-flex items-center justify-center px-4 py-2 font-medium rounded-lg transition-colors border-2 border-[#B8860B] text-[#B8860B] hover:bg-[#B8860B] hover:text-white cursor-pointer">
            Browse Files
          </span>
        </label>
        <p className="text-sm text-gray-400 mt-4">
          Supports JPEG, PNG, HEIC, WebP
        </p>
      </div>

      {/* Upload Progress */}
      {files.length > 0 && (
        <div className="bg-white rounded-xl p-6 shadow-sm">
          <div className="flex justify-between items-center mb-4">
            <div>
              <p className="font-medium text-[#2D2A24]">
                {isUploading ? 'Uploading...' : `${totalUploaded} photos uploaded`}
              </p>
              {isUploading && (
                <p className="text-sm text-gray-500">
                  {successCount} of {files.length} complete
                </p>
              )}
            </div>
            {pendingCount > 0 && !isUploading && (
              <Button onClick={uploadFiles} size="sm">
                Upload {pendingCount} Photo{pendingCount !== 1 ? 's' : ''}
              </Button>
            )}
          </div>

          {/* Progress bar */}
          {isUploading && (
            <div className="w-full bg-gray-200 rounded-full h-2 mb-4">
              <div
                className="bg-[#B8860B] h-2 rounded-full transition-all duration-300"
                style={{ width: `${overallProgress}%` }}
              />
            </div>
          )}

          {/* Thumbnail grid */}
          <div className="grid grid-cols-6 sm:grid-cols-8 md:grid-cols-10 gap-2">
            {files.map((file, index) => (
              <div
                key={index}
                className="relative aspect-square rounded-lg overflow-hidden bg-gray-100 group"
              >
                <img
                  src={file.preview}
                  alt=""
                  className="w-full h-full object-cover"
                />

                {/* Status Overlay */}
                {file.status === 'uploading' && (
                  <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  </div>
                )}

                {file.status === 'success' && (
                  <div className="absolute inset-0 bg-green-500/30 flex items-center justify-center">
                    <Check className="h-4 w-4 text-white" />
                  </div>
                )}

                {file.status === 'error' && (
                  <div className="absolute inset-0 bg-red-500/30 flex items-center justify-center">
                    <AlertCircle className="h-4 w-4 text-white" />
                  </div>
                )}

                {/* Remove Button */}
                {file.status === 'pending' && (
                  <button
                    onClick={() => removeFile(index)}
                    className="absolute top-1 right-1 w-5 h-5 bg-black/50 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <X className="h-3 w-3 text-white" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tip */}
      {files.length === 0 && totalUploaded === 0 && (
        <div className="bg-blue-50 border border-blue-100 rounded-lg p-4">
          <div className="flex gap-3">
            <ImageIcon className="h-5 w-5 text-blue-500 flex-shrink-0 mt-0.5" />
            <div>
              <h4 className="font-medium text-blue-900">Tip: Use photos with metadata</h4>
              <p className="text-sm text-blue-700 mt-1">
                Photos taken with your phone usually contain date and location data.
                We&apos;ll use this to automatically organize your trip by day.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Continue Button */}
      <div className="flex justify-end">
        <Button
          onClick={handleContinue}
          disabled={!canContinue}
          className="px-6"
        >
          Continue
          <ArrowRight className="h-4 w-4 ml-2" />
        </Button>
      </div>
    </div>
  );
}
