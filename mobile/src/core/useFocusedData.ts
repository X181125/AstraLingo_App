import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { api } from './api';
import { useAuth } from './auth';

export function useFocusedData<T>(path: string | null) {
  const { token } = useAuth();
  const [result, setResult] = useState<{ path: string; token: string; data: T }>();
  const [loading, setLoading] = useState(Boolean(path));
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0);
  useFocusEffect(
    useCallback(() => {
      if (!path || !token) return;
      const controller = new AbortController();
      setLoading(true);
      setError('');
      api<T>(path, { token, signal: controller.signal })
        .then((value) => {
          if (!controller.signal.aborted) setResult({ path, token, data: value });
        })
        .catch((e) => {
          if (!controller.signal.aborted) {
            setResult(undefined);
            setError(e.message);
          }
        })
        .finally(() => {
          if (!controller.signal.aborted) setLoading(false);
        });
      return () => controller.abort();
    }, [token, path, version]),
  );
  return {
    data: result?.path === path && result.token === token ? result.data : undefined,
    loading,
    error,
    reload: () => setVersion((v) => v + 1),
  };
}
