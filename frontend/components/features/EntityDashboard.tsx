'use client';
import { useCallback, useRef, useState } from 'react';
import type { EntityStatus } from 'contracts/entities';
import { useEntities } from '../../hooks/useEntities';
import { useEventStream } from '../../hooks/useEventStream';
import { EntityForm } from './EntityForm';
import { StatusBadge } from '../ui/StatusBadge';
import { AlertBadge } from '../ui/AlertBadge';
import { EmptyState } from '../ui/EmptyState';
import { LoadingSpinner } from '../ui/LoadingSpinner';
import { ErrorMessage } from '../ui/ErrorMessage';

const CRITICAL_LIMIT = Number(process.env.NEXT_PUBLIC_CRITICAL_EVENTS_LIMIT ?? 10);

export function EntityDashboard() {
  const [statusFilter, setStatusFilter] = useState<EntityStatus | undefined>();
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const { data, meta, isLoading, error, refetch } = useEntities({ status: statusFilter, page, per_page: perPage, sort_dir: sortDir });

  const filterLabels: Record<'all' | EntityStatus, string> = {
    all: 'Todos',
    active: 'Ativos',
    suspended: 'Suspensos',
  };

  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const debouncedRefetch = useCallback(() => {
    if (debounceTimer.current) clearTimeout(debounceTimer.current);
    debounceTimer.current = setTimeout(refetch, 500);
  }, [refetch]);

  useEventStream({ onEvent: debouncedRefetch });

  if (isLoading && data.length === 0) return <LoadingSpinner />;
  if (error) return <ErrorMessage error={error} onRetry={refetch} />;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>

      {/* Entity creation */}
      <div className="holo-card" style={{ padding: '1rem 1.25rem' }}>
        <p style={{
          fontFamily: 'var(--font-display)',
          fontSize: '0.55rem',
          letterSpacing: '0.12em',
          textTransform: 'uppercase',
          color: 'var(--txt-3)',
          marginBottom: '0.75rem',
        }}>
          — Nova Entidade
        </p>
        <EntityForm onCreated={refetch} />
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <span style={{
          fontFamily: 'var(--font-display)',
          fontSize: '0.55rem',
          letterSpacing: '0.1em',
          textTransform: 'uppercase',
          color: 'var(--txt-3)',
          marginRight: '0.25rem',
        }}>
          Filtro:
        </span>
        {(['all', 'active', 'suspended'] as const).map((s) => (
          <button
            key={s}
            onClick={() => { setStatusFilter(s === 'all' ? undefined : s); setPage(1); }}
            className={`cmd-btn ${((s === 'all' && !statusFilter) || s === statusFilter) ? 'active' : ''}`}
          >
            {filterLabels[s]}
          </button>
        ))}

        {meta && (
          <span style={{
            marginLeft: 'auto',
            fontFamily: 'var(--font-data)',
            fontSize: '0.7rem',
            color: 'var(--txt-3)',
          }}>
            {meta.total} entidades
          </span>
        )}
      </div>

      {/* Pagination — above the table */}
      {meta && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <button
            className="cmd-btn"
            onClick={() => setPage((p) => p - 1)}
            disabled={!meta || meta.current_page <= 1}
            style={{ opacity: !meta || meta.current_page <= 1 ? 0.3 : 1 }}
          >
            ← Anterior
          </button>

          <span style={{ fontFamily: 'var(--font-data)', fontSize: '0.7rem', color: 'var(--txt-3)' }}>
            {meta.current_page} / {meta.last_page}
          </span>

          <button
            className="cmd-btn"
            onClick={() => setPage((p) => p + 1)}
            disabled={meta.current_page >= meta.last_page}
            style={{ opacity: meta.current_page >= meta.last_page ? 0.3 : 1 }}
          >
            Próxima →
          </button>

          <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
            <span style={{ fontFamily: 'var(--font-display)', fontSize: '0.52rem', letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--txt-3)' }}>
              por página:
            </span>
            {[10, 25, 50].map((n) => (
              <button
                key={n}
                className={`cmd-btn${perPage === n ? ' active' : ''}`}
                onClick={() => { setPerPage(n); setPage(1); }}
              >
                {n}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Table */}
      {data.length === 0 ? (
        <EmptyState message="Nenhuma entidade encontrada." />
      ) : (
        <div className="holo-card" style={{ overflow: 'hidden', opacity: isLoading ? 0.5 : 1, transition: 'opacity 0.15s' }}>
          <table className="sentinel-table">
            <thead>
              <tr>
                <th>Entidade</th>
                <th>Status</th>
                <th>Eventos</th>
                <th>Críticos</th>
                <th>
                  <button
                    onClick={() => { setSortDir((d) => d === 'desc' ? 'asc' : 'desc'); setPage(1); }}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'var(--font-display)', fontSize: '0.55rem', fontWeight: 500, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--cyan)', display: 'flex', alignItems: 'center', gap: '0.375rem', padding: 0 }}
                  >
                    Último Evento
                    <span style={{ opacity: 0.8 }}>{sortDir === 'desc' ? '↓' : '↑'}</span>
                  </button>
                </th>
              </tr>
            </thead>
            <tbody>
              {data.map((entity) => {
                const nearLimit = entity.critical_events_count / CRITICAL_LIMIT >= 0.8;
                const isSuspended = entity.status === 'suspended';
                const rowClass = isSuspended ? 'row-suspended' : nearLimit ? 'row-near-limit' : 'row-active';
                return (
                  <tr key={entity.id} className={rowClass}>
                    <td>
                      <span style={{ fontWeight: 500, color: isSuspended ? 'var(--txt-2)' : 'var(--txt-1)' }}>
                        {entity.name}
                      </span>
                    </td>
                    <td>
                      <StatusBadge status={entity.status} />
                    </td>
                    <td>
                      <span style={{ fontFamily: 'var(--font-data)', color: 'var(--txt-2)' }}>
                        {entity.total_events.toLocaleString()}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <span style={{
                          fontFamily: 'var(--font-data)',
                          fontWeight: 500,
                          color: entity.critical_events_count > 0 ? 'var(--crimson)' : 'var(--txt-2)',
                        }}>
                          {entity.critical_events_count}
                        </span>
                        <AlertBadge count={entity.critical_events_count} limit={CRITICAL_LIMIT} />
                      </div>
                    </td>
                    <td>
                      <span style={{ fontFamily: 'var(--font-data)', fontSize: '0.72rem', color: 'var(--txt-3)' }}>
                        {entity.last_event_at
                          ? new Date(entity.last_event_at).toLocaleString('pt-BR')
                          : '—'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

    </div>
  );
}
