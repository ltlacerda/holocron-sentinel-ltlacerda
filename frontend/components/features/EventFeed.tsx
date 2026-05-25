'use client';
import { useState } from 'react';
import type { StreamedEvent } from 'contracts/events';
import { useEventStream } from '../../hooks/useEventStream';
import { EventTypeBadge } from '../ui/EventTypeBadge';
import { EmptyState } from '../ui/EmptyState';
import { SystemOffline } from '../ui/SystemOffline';
import { mergeUniqueById } from '../../lib/utils';

function isOfflineError(message: string): boolean {
  return /fetch failed|failed to fetch|econnrefused|networkerror|network error|sse connection/i.test(message)
}

export function EventFeed() {
  const [events, setEvents] = useState<StreamedEvent[]>([]);
  const { isConnected, error } = useEventStream({
    onEvent: (e) => setEvents((prev) => mergeUniqueById(prev, e)),
  });

  if (error && isOfflineError(error.message)) {
    return <SystemOffline compact />
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>

      {/* Status bar */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '0.5rem',
        padding: '0.5rem 0.75rem',
        background: 'var(--raised)',
        border: '1px solid var(--border)',
        borderLeft: `3px solid ${isConnected ? 'var(--emerald)' : 'var(--txt-3)'}`,
      }}>
        <div className={`live-dot${isConnected ? '' : ' offline'}`} />
        <span style={{
          fontFamily: 'var(--font-display)',
          fontSize: '0.58rem',
          letterSpacing: '0.1em',
          textTransform: 'uppercase',
          color: isConnected ? 'var(--emerald)' : 'var(--txt-3)',
        }}>
          {isConnected ? 'Stream Ativo' : 'Reconectando…'}
        </span>
        {events.length > 0 && (
          <span style={{
            marginLeft: 'auto',
            fontFamily: 'var(--font-data)',
            fontSize: '0.7rem',
            color: 'var(--txt-3)',
          }}>
            {events.length} eventos
          </span>
        )}
      </div>

      {/* Feed */}
      {events.length === 0 ? (
        <EmptyState message="Aguardando eventos…" />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem', maxHeight: '70vh', overflowY: 'auto' }}>
          {events.map((event) => (
            <div key={event.id} className={`feed-item type-${event.type}`}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.3rem' }}>
                <EventTypeBadge type={event.type} />
                <span style={{ fontWeight: 500, fontSize: '0.85rem', color: 'var(--txt-1)' }}>
                  {event.entity_name}
                </span>
                <span style={{ fontFamily: 'var(--font-data)', fontSize: '0.7rem', color: 'var(--txt-3)', marginLeft: 'auto' }}>
                  {event.external_id}
                </span>
              </div>
              <p style={{ fontFamily: 'var(--font-data)', fontSize: '0.68rem', color: 'var(--txt-3)' }}>
                {new Date(event.created_at).toLocaleString('pt-BR')}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
