import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { api, ApiError } from './api';
import { useAuth } from './auth';

type Query<T> = { path: string; userId: string; data?: T; loading: boolean; error?: string };

export function useFocusedData<T>(path: string | null) {
  const { token, user } = useAuth();
  const userId = user?.id;
  const [result, setResult] = useState<Query<T>>();
  const [version, setVersion] = useState(0);
  useFocusEffect(
    useCallback(() => {
      if (!path || !token || !userId) {
        setResult(undefined);
        return;
      }
      const controller = new AbortController();
      // Token rotation must not unmount an editor or discard a learner's unsaved answers.
      setResult(previous => ({ path, userId, loading: true,
        data: previous?.path === path && previous.userId === userId ? previous.data : undefined,
      }));
      api<T>(path, { token, signal: controller.signal })
        .then(data => {
          if (!controller.signal.aborted) setResult({ path, userId, data, loading: false });
        })
        .catch(error => {
          if (controller.signal.aborted) return;
          const transient = error instanceof ApiError && (error.status === 0 || error.status >= 500);
          setResult(previous => ({ path, userId, loading: false, error: error.message,
            data: transient ? previous?.data : undefined,
          }));
        });
      return () => controller.abort();
    }, [token, userId, path, version]),
  );
  const current = result?.path === path && result.userId === userId ? result : undefined;
  return {
    data: current?.data,
    loading: current?.loading ?? Boolean(path && token),
    error: current?.error ?? '',
    reload: () => setVersion(v => v + 1),
  };
}
