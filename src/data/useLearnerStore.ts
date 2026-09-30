import { useMemo } from 'react';
import { useAuth } from '@/features/auth/AuthProvider';
import { createLocalStore } from './LocalStore';
import type { LearnerStore } from './LearnerStore';

export function useLearnerStore(): LearnerStore {
  const { user } = useAuth();
  const userId = user?.id ?? 'anon';
  return useMemo(() => createLocalStore(userId), [userId]);
}
