'use client';

import { useState, useMemo, useEffect } from 'react';
import { Photo } from '@/lib/types';
import { createClient } from '@/lib/supabase/client';
import { Button } from './ui/Button';
import { Textarea } from './ui/Textarea';
import { X, MapPin, Calendar, Trash2 } from 'lucide-react';
import Image from 'next/image';
import debounce from 'lodash.debounce';
import { formatDate } from '@/lib/utils';
import { useRouter } from 'next/navigation';
import { StrengthMeter } from './StrengthMeter';

interface PhotoModalProps {
  photo: Photo;
  onClose: () => void;
  tripId: string;
}

export function PhotoModal({ photo, onClose, tripId }: PhotoModalProps) {
  const supabase = createClient();
  const router = useRouter();
  const [description, setDescription] = useState(photo.user_description || '');
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [onClose]);

  const saveDescription = useMemo(
    () =>
      debounce(async (value: string) => {
        setIsSaving(true);
        await supabase
          .from('photos')
          .update({ user_description: value })
          .eq('id', photo.id);
        setIsSaving(false);
      }, 1000),
    [photo.id]
  );

  const handleDescriptionChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const value = e.target.value;
    setDescription(value);
    saveDescription(value);
  };

  const handleDelete = async () => {
    if (!confirm('Are you sure you want to delete this photo?')) return;

    setIsDeleting(true);
    try {
      await supabase.storage.from('photos').remove([photo.storage_path]);
      await supabase.from('photos').delete().eq('id', photo.id);
      onClose();
      router.refresh();
    } catch (error) {
      console.error('Error deleting photo:', error);
      alert('Failed to delete photo');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex justify-between items-center p-4 border-b">
          <div className="flex items-center gap-4 text-sm text-gray-500">
            {photo.taken_at && (
              <span className="flex items-center gap-1">
                <Calendar className="h-4 w-4" />
                {formatDate(photo.taken_at.split('T')[0])}
              </span>
            )}
            {photo.city && (
              <span className="flex items-center gap-1">
                <MapPin className="h-4 w-4" />
                {photo.city}
                {photo.country && `, ${photo.country}`}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {isSaving && <span className="text-sm text-gray-400">Saving...</span>}
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 rounded-full transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-auto flex flex-col md:flex-row">
          {/* Image */}
          <div className="flex-1 relative min-h-[300px] bg-gray-100">
            <Image
              src={photo.public_url}
              alt={photo.user_description || 'Trip photo'}
              fill
              className="object-contain"
              sizes="(max-width: 768px) 100vw, 50vw"
            />
          </div>

          {/* Details Panel */}
          <div className="w-full md:w-80 p-4 border-t md:border-t-0 md:border-l">
            <Textarea
              label="Photo Description"
              value={description}
              onChange={handleDescriptionChange}
              placeholder="What's happening in this photo? Add details that will help tell your story..."
              rows={6}
            />

            {/* Story Strength Meter */}
            <div className="mt-3">
              <StrengthMeter text={description} />
            </div>

            <div className="mt-6">
              <Button
                variant="ghost"
                className="text-red-600 hover:bg-red-50 hover:text-red-700 w-full justify-center"
                onClick={handleDelete}
                isLoading={isDeleting}
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Delete Photo
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
