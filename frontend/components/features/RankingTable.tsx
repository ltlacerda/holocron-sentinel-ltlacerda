'use client';
import { useState } from 'react';
import { useRanking } from '../../hooks/useRanking';
import { StatusBadge } from '../ui/StatusBadge';
import { EmptyState } from '../ui/EmptyState';
import { LoadingSpinner } from '../ui/LoadingSpinner';
import { ErrorMessage } from '../ui/ErrorMessage';

const RANK_COLORS = ['var(--amber)', 'var(--txt-2)', 'var(--txt-3)'];

export function RankingTable() {
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const { data, meta, isLoading, error } = useRanking({ page, per_page: perPage });

  if (isLoading && data.length === 0) return <LoadingSpinner />;
  if (error) return <ErrorMessage error={error} />;
  if (data.length === 0) return <EmptyState message="Nenhum evento crítico nos últimos 7 dias." />;

  const maxCount = data[0]?.critical_events_in_period ?? 1;

  return (
    <>
    {meta && (
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
        <button
          className="cmd-btn"
          onClick={() => setPage((p) => p - 1)}
          disabled={meta.current_page <= 1}
          style={{ opacity: meta.current_page <= 1 ? 0.3 : 1 }}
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
    <div className="holo-card" style={{ overflow: 'hidden', opacity: isLoading ? 0.5 : 1, transition: 'opacity 0.15s' }}>
      <table className="sentinel-table">
        <thead>
          <tr>
            <th style={{ width: '3rem' }}>#</th>
            <th>Entidade</th>
            <th>Status</th>
            <th>Críticos (7d)</th>
            <th>Intensidade</th>
            <th>Último Evento</th>
          </tr>
        </thead>
        <tbody>
          {data.map((item, i) => {
            const barWidth = Math.round((item.critical_events_in_period / maxCount) * 100);
            const rankColor = RANK_COLORS[i] ?? 'var(--txt-3)';
            return (
              <tr key={item.id} className={item.status === 'suspended' ? 'row-suspended' : 'row-active'}>
                <td>
                  <span style={{
                    fontFamily: 'var(--font-display)',
                    fontSize: '0.9rem',
                    fontWeight: 700,
                    color: rankColor,
                    opacity: i < 3 ? 1 : 0.5,
                  }}>
                    {String(i + 1).padStart(2, '0')}
                  </span>
                </td>
                <td style={{ fontWeight: 500 }}>{item.name}</td>
                <td><StatusBadge status={item.status} /></td>
                <td>
                  <span style={{
                    fontFamily: 'var(--font-data)',
                    fontWeight: 700,
                    fontSize: '1rem',
                    color: 'var(--crimson)',
                  }}>
                    {item.critical_events_in_period}
                  </span>
                </td>
                <td style={{ minWidth: '120px' }}>
                  <div style={{
                    height: '4px',
                    background: 'var(--raised)',
                    border: '1px solid var(--border)',
                    borderRadius: '1px',
                    overflow: 'hidden',
                  }}>
                    <div style={{
                      height: '100%',
                      width: `${barWidth}%`,
                      background: `linear-gradient(90deg, var(--crimson-dim), var(--crimson))`,
                      boxShadow: '0 0 6px var(--crimson-glow)',
                    }} />
                  </div>
                </td>
                <td>
                  <span style={{ fontFamily: 'var(--font-data)', fontSize: '0.72rem', color: 'var(--txt-3)' }}>
                    {item.last_event_at
                      ? new Date(item.last_event_at).toLocaleString('pt-BR')
                      : '—'}
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>

    </>
  );
}
