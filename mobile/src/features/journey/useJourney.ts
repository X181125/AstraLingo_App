import { useEffect } from 'react';
import { useFocusedData } from '@/core/useFocusedData';
import { useAuth } from '@/core/auth';
import type { Journey } from './journey';

export function useJourney() {
  const { user, updateUser } = useAuth();
  const journey = useFocusedData<Journey>('/journey');
  // Teacher placement reviews and advancement can change the level on another screen.
  useEffect(() => {
    if (journey.data && user && journey.data.level !== user.level) updateUser({ ...user, level: journey.data.level });
  }, [journey.data]);
  return journey;
}
