'use client';

import { useState, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import { extractPhotoMetadata } from '@/lib/extractExif';
import { Button } from './ui/Button';
import { Upload, X, Check, AlertCircle, Image as ImageIcon } from 'lucide-react';
import { useRouter } from 'next/navigation';

interface PhotoUploaderProps {
  tripId: string;
  userId: string;
}

interface UploadingFile {
  file: File;
  preview: string;
  status: 'pending' | 'uploading' | 'success' | 'error';
  progress: number;
  error?: string;
}

export function PhotoUploader({ tripId, userId }: PhotoUploaderProps) {
  const supabase = createClient();
  const router = useRouter();
  const [files, setFiles] = useState<UploadingFile[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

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
        });

        if (insertError) throw insertError;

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
      } catch (error: unknown) {
        const errorMessage = error instanceof Error
          ? error.message
          : (error as { message?: string })?.message || JSON.stringify(error) || 'Upload failed';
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
    router.refresh();
  };

  const pendingCount = files.filter((f) => f.status === 'pending').length;
  const successCount = files.filter((f) => f.status === 'success').length;

  return (
    <div className="space-y-6">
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
          Supports JPEG, PNG, HEIC, WebP (max 10MB each)
        </p>
      </div>

      {/* File List */}
      {files.length > 0 && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="font-medium text-[#2D2A24]">
              {files.length} photo{files.length !== 1 ? 's' : ''} selected
              {successCount > 0 && ` (${successCount} uploaded)`}
            </h3>
            {pendingCount > 0 && (
              <Button onClick={uploadFiles} isLoading={isUploading}>
                Upload {pendingCount} Photo{pendingCount !== 1 ? 's' : ''}
              </Button>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {files.map((file, index) => (
              <div
                key={index}
                className="relative aspect-square rounded-lg overflow-hidden bg-gray-100 group"
              >
                <img
                  src={file.preview}
                  alt={file.file.name}
                  className="w-full h-full object-cover"
                />

                {/* Status Overlay */}
                {file.status === 'uploading' && (
                  <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                    <div className="text-white text-center">
                      <div className="w-12 h-12 border-4 border-white/30 border-t-white rounded-full animate-spin mx-auto mb-2" />
                      <span className="text-sm">{file.progress}%</span>
                    </div>
                  </div>
                )}

                {file.status === 'success' && (
                  <div className="absolute inset-0 bg-green-500/20 flex items-center justify-center">
                    <div className="w-10 h-10 bg-green-500 rounded-full flex items-center justify-center">
                      <Check className="h-6 w-6 text-white" />
                    </div>
                  </div>
                )}

                {file.status === 'error' && (
                  <div className="absolute inset-0 bg-red-500/20 flex items-center justify-center">
                    <div className="w-10 h-10 bg-red-500 rounded-full flex items-center justify-center">
                      <AlertCircle className="h-6 w-6 text-white" />
                    </div>
                  </div>
                )}

                {/* Remove Button */}
                {file.status === 'pending' && (
                  <button
                    onClick={() => removeFile(index)}
                    className="absolute top-2 right-2 w-6 h-6 bg-black/50 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <X className="h-4 w-4 text-white" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Empty State Tip */}
      {files.length === 0 && (
        <div className="bg-blue-50 border border-blue-100 rounded-lg p-4">
          <div className="flex gap-3">
            <ImageIcon className="h-5 w-5 text-blue-500 flex-shrink-0 mt-0.5" />
            <div>
              <h4 className="font-medium text-blue-900">Tip: Use photos with metadata</h4>
              <p className="text-sm text-blue-700 mt-1">
                Photos taken with your phone usually contain date and location data.
                We&apos;ll use this to automatically organize your trip by day and location.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
