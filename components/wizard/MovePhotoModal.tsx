'use client';

import { useState } from 'react';
import { TripDay, Photo } from '@/lib/types';
import { Button } from '@/components/ui/Button';
import { X, Calendar, ArrowRight } from 'lucide-react';
import Image from 'next/image';

interface MovePhotoModalProps {
  photo: Photo;
  currentDay: TripDay;
  allDays: TripDay[];
  onMove: (targetDayId: string, targetDay: TripDay) => void;
  onClose: () => void;
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr + 'T00:00:00');
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

export function MovePhotoModal({
  photo,
  currentDay,
  allDays,
  onMove,
  onClose,
}: MovePhotoModalProps) {
  const [selectedDayId, setSelectedDayId] = useState<string | null>(null);
  const [isMoving, setIsMoving] = useState(false);

  // Filter out current day and skipped days
  const availableDays = allDays.filter(
    (d) => d.id !== currentDay.id && d.status !== 'skipped'
  );

  const handleMove = async () => {
    if (!selectedDayId) return;

    const targetDay = allDays.find((d) => d.id === selectedDayId);
    if (!targetDay) return;

    setIsMoving(true);
    await onMove(selectedDayId, targetDay);
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl max-w-md w-full max-h-[80vh] overflow-hidden shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b">
          <h2 className="text-lg font-semibold text-[#2D2A24]">
            Move Photo to Different Day
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Photo preview */}
        <div className="p-4 border-b bg-gray-50">
          <div className="flex items-center gap-4">
            <div className="w-20 h-20 relative rounded-lg overflow-hidden flex-shrink-0">
              <Image
                src={photo.public_url}
                alt=""
                fill
                className="object-cover"
                sizes="80px"
              />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm text-gray-600">Currently in:</p>
              <p className="font-medium text-[#2D2A24]">
                Day {currentDay.day_number}
                {currentDay.title && `: ${currentDay.title}`}
              </p>
              <p className="text-sm text-gray-500">{formatDate(currentDay.date)}</p>
            </div>
          </div>
        </div>

        {/* Day selection */}
        <div className="p-4 overflow-y-auto max-h-[300px]">
          <p className="text-sm text-gray-600 mb-3">Select destination day:</p>

          {availableDays.length === 0 ? (
            <p className="text-center text-gray-500 py-4">
              No other days available.
            </p>
          ) : (
            <div className="space-y-2">
              {availableDays.map((day, index) => (
                <button
                  key={day.id}
                  onClick={() => setSelectedDayId(day.id)}
                  className={`w-full flex items-center gap-3 p-3 rounded-lg border-2 transition-all text-left ${
                    selectedDayId === day.id
                      ? 'border-[#B8860B] bg-[#B8860B]/5'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                      selectedDayId === day.id
                        ? 'bg-[#B8860B] text-white'
                        : 'bg-gray-100 text-gray-600'
                    }`}
                  >
                    {index + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-[#2D2A24] truncate">
                      Day {day.day_number || index + 1}
                      {day.title && `: ${day.title}`}
                    </p>
                    <p className="text-sm text-gray-500 flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      {formatDate(day.date)}
                    </p>
                  </div>
                  {selectedDayId === day.id && (
                    <ArrowRight className="h-5 w-5 text-[#B8860B]" />
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex gap-3 p-4 border-t bg-gray-50">
          <Button
            variant="outline"
            onClick={onClose}
            className="flex-1"
            disabled={isMoving}
          >
            Cancel
          </Button>
          <Button
            onClick={handleMove}
            disabled={!selectedDayId || isMoving}
            className="flex-1"
          >
            {isMoving ? 'Moving...' : 'Move Photo'}
          </Button>
        </div>
      </div>
    </div>
  );
}
