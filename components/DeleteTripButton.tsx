'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Button } from './ui/Button';
import { Trash2, X, AlertTriangle } from 'lucide-react';
import { useRouter } from 'next/navigation';

interface DeleteTripButtonProps {
  tripId: string;
  tripTitle: string;
  photoCount?: number;
  variant?: 'button' | 'icon' | 'menu-item';
  onDeleted?: () => void;
}

export function DeleteTripButton({
  tripId,
  tripTitle,
  photoCount = 0,
  variant = 'button',
  onDeleted,
}: DeleteTripButtonProps) {
  const supabase = createClient();
  const router = useRouter();
  const [showConfirm, setShowConfirm] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleDelete = async () => {
    setIsDeleting(true);
    setError(null);

    try {
      // 1. Get all photos for this trip to delete from storage
      const { data: photos } = await supabase
        .from('photos')
        .select('storage_path')
        .eq('trip_id', tripId);

      // 2. Delete photos from storage bucket
      if (photos && photos.length > 0) {
        const storagePaths = photos.map((p) => p.storage_path);
        const { error: storageError } = await supabase.storage
          .from('photos')
          .remove(storagePaths);

        if (storageError) {
          console.error('Error deleting photos from storage:', storageError);
          // Continue anyway - database cleanup is more important
        }
      }

      // 3. Delete the trip (cascades to photos, trip_days, stories via foreign keys)
      const { error: deleteError } = await supabase
        .from('trips')
        .delete()
        .eq('id', tripId);

      if (deleteError) {
        throw deleteError;
      }

      // 4. Success - redirect or callback
      setShowConfirm(false);
      if (onDeleted) {
        onDeleted();
      } else {
        router.push('/dashboard');
        router.refresh();
      }
    } catch (err) {
      console.error('Error deleting trip:', err);
      setError('Failed to delete trip. Please try again.');
      setIsDeleting(false);
    }
  };

  const renderTrigger = () => {
    switch (variant) {
      case 'icon':
        return (
          <button
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setShowConfirm(true);
            }}
            className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-full transition-colors"
            title="Delete trip"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        );
      case 'menu-item':
        return (
          <button
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setShowConfirm(true);
            }}
            className="flex items-center gap-2 w-full px-4 py-2 text-left text-red-600 hover:bg-red-50 transition-colors"
          >
            <Trash2 className="h-4 w-4" />
            Delete Trip
          </button>
        );
      default:
        return (
          <Button
            variant="ghost"
            className="text-red-600 hover:bg-red-50 hover:text-red-700"
            onClick={() => setShowConfirm(true)}
          >
            <Trash2 className="h-4 w-4 mr-2" />
            Delete Trip
          </Button>
        );
    }
  };

  return (
    <>
      {renderTrigger()}

      {/* Confirmation Modal */}
      {showConfirm && (
        <div
          className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4"
          onClick={() => !isDeleting && setShowConfirm(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center flex-shrink-0">
                <AlertTriangle className="h-6 w-6 text-red-600" />
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-semibold text-gray-900">
                  Delete Trip
                </h3>
                <p className="text-gray-600 mt-1">
                  Are you sure you want to delete <strong>{tripTitle}</strong>?
                </p>
              </div>
              <button
                onClick={() => setShowConfirm(false)}
                disabled={isDeleting}
                className="p-1 hover:bg-gray-100 rounded-full transition-colors disabled:opacity-50"
              >
                <X className="h-5 w-5 text-gray-400" />
              </button>
            </div>

            {/* Warning */}
            <div className="mt-4 p-4 bg-red-50 rounded-lg">
              <p className="text-sm text-red-800">
                This action cannot be undone. This will permanently delete:
              </p>
              <ul className="text-sm text-red-700 mt-2 space-y-1">
                <li>• The trip and all its settings</li>
                {photoCount > 0 && (
                  <li>• {photoCount} photo{photoCount !== 1 ? 's' : ''} and their descriptions</li>
                )}
                <li>• Any generated stories</li>
                <li>• Daily reflections and notes</li>
              </ul>
            </div>

            {/* Error message */}
            {error && (
              <div className="mt-4 p-3 bg-red-100 border border-red-200 rounded-lg">
                <p className="text-sm text-red-800">{error}</p>
              </div>
            )}

            {/* Actions */}
            <div className="mt-6 flex gap-3 justify-end">
              <Button
                variant="outline"
                onClick={() => setShowConfirm(false)}
                disabled={isDeleting}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                className="bg-red-600 hover:bg-red-700 text-white"
                onClick={handleDelete}
                isLoading={isDeleting}
              >
                {isDeleting ? 'Deleting...' : 'Delete Trip'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
