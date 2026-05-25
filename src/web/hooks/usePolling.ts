import { useState, useEffect, useCallback, useRef } from 'react';

interface UsePollingOptions<T> {
  fetchFn: () => Promise<T>;
  intervalMs?: number;
  enabled?: boolean;
}

interface UsePollingResult<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
  lastUpdate: Date | null;
  refresh: () => void;
}

export function usePolling<T>({
  fetchFn,
  intervalMs = 60000,
  enabled = true,
}: UsePollingOptions<T>): UsePollingResult<T> {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);

  // Track pending request to avoid duplicate requests
  const pendingRef = useRef<boolean>(false);

  const fetchData = useCallback(async () => {
    if (pendingRef.current) {
      return;
    }

    pendingRef.current = true;
    setLoading(true);
    setError(null);

    try {
      const result = await fetchFn();
      setData(result);
      setLastUpdate(new Date());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setLoading(false);
      pendingRef.current = false;
    }
  }, [fetchFn]);

  const refresh = useCallback(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    if (!enabled) {
      return;
    }

    // Initial fetch
    fetchData();

    // Set up polling interval
    const interval = setInterval(fetchData, intervalMs);
    return () => clearInterval(interval);
  }, [enabled, fetchData, intervalMs]);

  return {
    data,
    loading,
    error,
    lastUpdate,
    refresh,
  };
}