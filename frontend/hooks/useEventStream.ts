'use client';
import { useEffect, useRef, useState } from 'react';
import type { StreamedEvent } from 'contracts/events';
import type { ApiError } from 'contracts/api';
import { apiBase } from '../lib/api/client';

interface UseEventStreamOptions {
  onEvent: (event: StreamedEvent) => void;
}

interface UseEventStreamResult {
  isConnected: boolean;
  error: ApiError | null;
}

export function useEventStream({ onEvent }: UseEventStreamOptions): UseEventStreamResult {
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const onEventRef = useRef(onEvent);

  useEffect(() => {
    onEventRef.current = onEvent;
  });

  useEffect(() => {
    let es: EventSource;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

    function connect() {
      es = new EventSource(`${apiBase}/api/events/stream`);

      es.onopen = () => {
        setIsConnected(true);
        setError(null);
      };

      es.onmessage = (e) => {
        try {
          const event: StreamedEvent = JSON.parse(e.data);
          onEventRef.current(event);
        } catch {
          // ignore malformed messages
        }
      };

      es.onerror = () => {
        setIsConnected(false);
        setError({ message: 'Network error: SSE connection lost' });
        es.close();
        reconnectTimer = setTimeout(connect, 3000);
      };
    }

    connect();

    return () => {
      es?.close();
      if (reconnectTimer) clearTimeout(reconnectTimer);
    };
  }, []);

  return { isConnected, error };
}
