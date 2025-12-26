'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Button } from './ui/Button';
import { Upload } from 'lucide-react';
import { useRouter } from 'next/navigation';

interface AddPhotosButtonProps {
  tripId: string;
}

export function AddPhotosButton({ tripId }: AddPhotosButtonProps) {
  const supabase = createClient();
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

  const handleClick = async () => {
    setIsLoading(true);
    try {
      // Reset wizard to upload step so user can add more photos
      await supabase
        .from('trips')
        .update({ wizard_step: 'upload' })
        .eq('id', tripId);

      router.push(`/trip/${tripId}/setup`);
    } catch (error) {
      console.error('Error:', error);
      setIsLoading(false);
    }
  };

  return (
    <Button variant="outline" onClick={handleClick} disabled={isLoading}>
      <Upload className="h-4 w-4 mr-2" />
      {isLoading ? 'Loading...' : 'Add Photos'}
    </Button>
  );
}
