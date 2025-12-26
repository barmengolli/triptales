'use client';

import { TripDay, Photo, DayStatus } from '@/lib/types';
import { Button } from '@/components/ui/Button';
import {
  CheckCircle,
  Circle,
  Clock,
  SkipForward,
  Play,
  Pencil,
  RotateCcw,
  Image as ImageIcon,
} from 'lucide-react';
import Image from 'next/image';

interface DayStatusCardProps {
  day: TripDay;
  photos: Photo[];
  dayNumber: number;
  onStartDay: () => void;
  onContinueDay: () => void;
  onSkipDay: () => void;
  onUndoSkip: () => void;
  onEditDay: () => void;
}

function getStatusConfig(status: DayStatus) {
  switch (status) {
    case 'complete':
      return {
        icon: CheckCircle,
        bgColor: 'bg-green-50',
        borderColor: 'border-green-200',
        iconColor: 'text-green-600',
        label: 'Complete',
      };
    case 'in_progress':
      return {
        icon: Clock,
        bgColor: 'bg-amber-50',
        borderColor: 'border-amber-200',
        iconColor: 'text-amber-600',
        label: 'In Progress',
      };
    case 'skipped':
      return {
        icon: SkipForward,
        bgColor: 'bg-gray-50',
        borderColor: 'border-gray-300 border-dashed',
        iconColor: 'text-gray-400',
        label: 'Skipped',
      };
    case 'not_started':
    default:
      return {
        icon: Circle,
        bgColor: 'bg-white',
        borderColor: 'border-gray-200',
        iconColor: 'text-gray-400',
        label: 'Not Started',
      };
  }
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr + 'T00:00:00');
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

export function DayStatusCard({
  day,
  photos,
  dayNumber,
  onStartDay,
  onContinueDay,
  onSkipDay,
  onUndoSkip,
  onEditDay,
}: DayStatusCardProps) {
  const config = getStatusConfig(day.status);
  const StatusIcon = config.icon;
  const selectedPhotos = photos.filter((p) => p.is_selected);
  const describedPhotos = selectedPhotos.filter((p) => p.user_description);

  // Calculate progress percentage for in_progress days
  const progressPercent =
    day.status === 'in_progress' && selectedPhotos.length > 0
      ? Math.round((describedPhotos.length / selectedPhotos.length) * 100)
      : 0;

  // Get first 4 photos for preview
  const previewPhotos = photos.slice(0, 4);

  return (
    <div
      className={`rounded-xl border-2 ${config.borderColor} ${config.bgColor} p-4 transition-all hover:shadow-md`}
    >
      {/* Header row */}
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          <StatusIcon className={`h-5 w-5 ${config.iconColor}`} />
          <div>
            <h3 className="font-semibold text-[#2D2A24]">
              Day {dayNumber}
              {day.title && (
                <span className="font-normal text-gray-600">
                  : {day.title}
                </span>
              )}
            </h3>
            <p className="text-sm text-gray-500">{formatDate(day.date)}</p>
          </div>
        </div>
        <span
          className={`text-xs px-2 py-1 rounded-full ${
            day.status === 'complete'
              ? 'bg-green-100 text-green-700'
              : day.status === 'in_progress'
              ? 'bg-amber-100 text-amber-700'
              : day.status === 'skipped'
              ? 'bg-gray-100 text-gray-500'
              : 'bg-gray-100 text-gray-600'
          }`}
        >
          {config.label}
        </span>
      </div>

      {/* Photo preview grid */}
      {day.status !== 'skipped' && photos.length > 0 && (
        <div className="mb-3">
          <div className="grid grid-cols-4 gap-1 rounded-lg overflow-hidden">
            {previewPhotos.map((photo) => (
              <div
                key={photo.id}
                className="aspect-square relative bg-gray-100"
              >
                <Image
                  src={photo.public_url}
                  alt=""
                  fill
                  className={`object-cover ${
                    !photo.is_selected && day.status !== 'not_started'
                      ? 'opacity-40'
                      : ''
                  }`}
                  sizes="80px"
                />
              </div>
            ))}
            {/* Fill empty slots */}
            {previewPhotos.length < 4 &&
              Array.from({ length: 4 - previewPhotos.length }).map((_, i) => (
                <div
                  key={`empty-${i}`}
                  className="aspect-square bg-gray-100 flex items-center justify-center"
                >
                  <ImageIcon className="h-4 w-4 text-gray-300" />
                </div>
              ))}
          </div>
        </div>
      )}

      {/* Stats row */}
      {day.status !== 'skipped' && (
        <div className="flex items-center gap-4 text-sm text-gray-600 mb-3">
          <span className="flex items-center gap-1">
            <ImageIcon className="h-4 w-4" />
            {photos.length} photos
          </span>
          {day.status !== 'not_started' && selectedPhotos.length > 0 && (
            <span>
              {selectedPhotos.length} selected
              {day.status === 'in_progress' && describedPhotos.length > 0 && (
                <span className="text-gray-400">
                  {' '}
                  · {describedPhotos.length} described
                </span>
              )}
            </span>
          )}
        </div>
      )}

      {/* Progress bar for in_progress */}
      {day.status === 'in_progress' && selectedPhotos.length > 0 && (
        <div className="mb-3">
          <div className="h-1.5 bg-gray-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-amber-500 transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <p className="text-xs text-gray-500 mt-1">{progressPercent}% complete</p>
        </div>
      )}

      {/* Action buttons */}
      <div className="flex gap-2">
        {day.status === 'not_started' && (
          <>
            <Button size="sm" onClick={onStartDay} className="flex-1">
              <Play className="h-4 w-4 mr-1" />
              Start Day
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={onSkipDay}
              className="text-gray-500"
            >
              <SkipForward className="h-4 w-4" />
            </Button>
          </>
        )}

        {day.status === 'in_progress' && (
          <>
            <Button size="sm" onClick={onContinueDay} className="flex-1">
              <Play className="h-4 w-4 mr-1" />
              Continue
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={onSkipDay}
              className="text-gray-500"
            >
              <SkipForward className="h-4 w-4" />
            </Button>
          </>
        )}

        {day.status === 'complete' && (
          <Button
            size="sm"
            variant="outline"
            onClick={onEditDay}
            className="flex-1"
          >
            <Pencil className="h-4 w-4 mr-1" />
            Edit
          </Button>
        )}

        {day.status === 'skipped' && (
          <Button
            size="sm"
            variant="outline"
            onClick={onUndoSkip}
            className="flex-1"
          >
            <RotateCcw className="h-4 w-4 mr-1" />
            Undo Skip
          </Button>
        )}
      </div>
    </div>
  );
}
