'use client';

import { Trip } from '@/lib/types';
import { MapPin, Calendar, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { DeleteTripButton } from './DeleteTripButton';
import { formatShortDate } from '@/lib/utils';

interface TripCardProps {
  trip: Trip;
}

export function TripCard({ trip }: TripCardProps) {
  const router = useRouter();
  const hasDateRange = trip.start_date || trip.end_date;

  const handleDeleted = () => {
    router.refresh();
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-md transition-shadow group relative">
      <Link href={`/trip/${trip.id}`}>
        {trip.cover_photo_url ? (
          <div
            className="h-40 bg-cover bg-center"
            style={{ backgroundImage: `url(${trip.cover_photo_url})` }}
          />
        ) : (
          <div className="h-40 bg-gradient-to-br from-[#B8860B]/20 to-[#6B7B6E]/20 flex items-center justify-center">
            <MapPin className="h-12 w-12 text-[#B8860B]/50" />
          </div>
        )}
        <div className="p-4">
          <div className="flex justify-between items-start">
            <div className="flex-1 min-w-0 pr-2">
              <h3 className="font-semibold text-[#2D2A24] group-hover:text-[#B8860B] transition-colors truncate">
                {trip.title}
              </h3>
              {trip.destination_country && (
                <p className="text-sm text-gray-500 flex items-center gap-1 mt-1">
                  <MapPin className="h-3 w-3 flex-shrink-0" />
                  <span className="truncate">{trip.destination_country}</span>
                </p>
              )}
            </div>
            <ChevronRight className="h-5 w-5 text-gray-400 group-hover:text-[#B8860B] transition-colors flex-shrink-0" />
          </div>
          {hasDateRange && (
            <p className="text-sm text-gray-500 flex items-center gap-1 mt-2">
              <Calendar className="h-3 w-3 flex-shrink-0" />
              {trip.start_date && formatShortDate(trip.start_date)}
              {trip.start_date && trip.end_date && ' - '}
              {trip.end_date && formatShortDate(trip.end_date)}
            </p>
          )}
          {trip.description && (
            <p className="text-sm text-gray-600 mt-2 line-clamp-2">{trip.description}</p>
          )}
        </div>
      </Link>

      {/* Delete button - appears on hover */}
      <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
        <DeleteTripButton
          tripId={trip.id}
          tripTitle={trip.title}
          variant="icon"
          onDeleted={handleDeleted}
        />
      </div>
    </div>
  );
}
