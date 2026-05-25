'use client';
import { useState } from 'react';
import type { Entity } from 'contracts/entities';
import { useEventForm } from '../../hooks/useEventForm';
import { EntitySearchSelect } from '../ui/EntitySearchSelect';

const typeConfig = {
  info:     { color: 'var(--cyan)',    label: 'Info' },
  warning:  { color: 'var(--amber)',   label: 'Alerta' },
  critical: { color: 'var(--crimson)', label: 'Crítico' },
};

export function EventForm() {
  const { fields, setField, submit, status, result, error, reset } = useEventForm();
  const [selectedEntity, setSelectedEntity] = useState<Entity | null>(null);

  const isSubmitting = status === 'submitting';
  const isSuspended = selectedEntity?.status === 'suspended';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>

      <div>
        <label className="field-label">Entidade</label>
        <EntitySearchSelect
          value={fields.entity_id}
          onChange={(id, entity) => {
            setField('entity_id', id);
            setSelectedEntity(entity);
          }}
          disabled={isSubmitting}
        />
        {isSuspended && (
          <div style={{
            marginTop: '0.5rem',
            padding: '0.5rem 0.75rem',
            background: 'color-mix(in srgb, var(--crimson) 10%, transparent)',
            border: '1px solid color-mix(in srgb, var(--crimson) 35%, transparent)',
            borderRadius: '2px',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
          }}>
            <span style={{
              fontFamily: 'var(--font-display)',
              fontSize: '0.58rem',
              letterSpacing: '0.1em',
              textTransform: 'uppercase',
              color: 'var(--crimson)',
            }}>
              ⚠ Entidade suspensa — eventos serão rejeitados
            </span>
          </div>
        )}
      </div>

      <div>
        <label className="field-label">ID Externo</label>
        <input
          type="text"
          value={fields.external_id}
          onChange={(e) => setField('external_id', e.target.value)}
          className="field-input"
          placeholder="unique-event-id"
          disabled={isSubmitting}
          style={{ fontFamily: 'var(--font-data)' }}
        />
      </div>

      <div>
        <label className="field-label">Tipo de Evento</label>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.5rem' }}>
          {(['info', 'warning', 'critical'] as const).map((t) => {
            const { color, label } = typeConfig[t];
            const isSelected = fields.type === t;
            return (
              <button
                key={t}
                type="button"
                onClick={() => setField('type', t)}
                disabled={isSubmitting}
                style={{
                  background: isSelected ? `color-mix(in srgb, ${color} 12%, transparent)` : 'var(--raised)',
                  border: `1px solid ${isSelected ? color : 'var(--border)'}`,
                  color: isSelected ? color : 'var(--txt-2)',
                  padding: '0.5rem',
                  fontFamily: 'var(--font-display)',
                  fontSize: '0.58rem',
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                  cursor: isSubmitting ? 'not-allowed' : 'pointer',
                  transition: 'all 0.15s',
                  opacity: isSubmitting ? 0.5 : 1,
                  boxShadow: isSelected ? `0 0 10px color-mix(in srgb, ${color} 20%, transparent)` : 'none',
                }}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <label className="field-label">Payload JSON</label>
        <textarea
          value={fields.payload}
          onChange={(e) => setField('payload', e.target.value)}
          className="field-input"
          rows={4}
          disabled={isSubmitting}
          style={{ fontFamily: 'var(--font-data)', fontSize: '0.78rem', resize: 'vertical' }}
        />
      </div>

      <div style={{ display: 'flex', gap: '0.625rem', alignItems: 'center' }}>
        <button
          onClick={submit}
          disabled={isSubmitting || !fields.entity_id || !fields.external_id || !fields.type}
          className="cmd-btn-primary"
        >
          {isSubmitting ? 'Transmitindo…' : 'Transmitir Evento'}
        </button>
        {status !== 'idle' && (
          <button onClick={() => { reset(); setSelectedEntity(null); }} className="cmd-btn-ghost">
            Limpar
          </button>
        )}
      </div>

      {status === 'success' && result && (
        <div className="alert-success">
          Evento registrado.{' '}
          <span style={{ fontFamily: 'var(--font-data)', fontSize: '0.75rem' }}>ID: {result.event.id}</span>
        </div>
      )}
      {status === 'duplicate' && result && (
        <div className="alert-warning">
          Evento já processado — idempotência aplicada.{' '}
          <span style={{ fontFamily: 'var(--font-data)', fontSize: '0.75rem' }}>ID: {result.event.id}</span>
        </div>
      )}
      {status === 'entity_suspended' && (
        <div className="alert-error">
          Entidade suspensa — não aceita novos eventos.
        </div>
      )}
      {(status === 'validation_error' || status === 'error') && error && (
        <div className="alert-error">
          {error.message}
        </div>
      )}
    </div>
  );
}
