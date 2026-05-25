// frontend/components/features/EntityForm.tsx
'use client';
import { useEntityForm } from '../../hooks/useEntityForm';

interface EntityFormProps {
  onCreated: () => void;
}

export function EntityForm({ onCreated }: EntityFormProps) {
  const { fields, setField, submit, status, error } = useEntityForm(onCreated);

  const isSubmitting = status === 'submitting';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem' }}>
      <div style={{ display: 'flex', gap: '0.5rem' }}>
        <input
          type="text"
          value={fields.name}
          onChange={(e) => setField('name', e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') submit(); }}
          placeholder="Nome da nova entidade"
          maxLength={255}
          className="field-input"
          style={{ flex: 1 }}
          disabled={isSubmitting}
        />
        <button
          onClick={submit}
          disabled={isSubmitting || !fields.name.trim()}
          className="cmd-btn-primary"
          style={{ flexShrink: 0 }}
        >
          {isSubmitting ? 'Criando…' : 'Criar'}
        </button>
      </div>

      {status === 'success' && (
        <div className="alert-success">Entidade criada com sucesso.</div>
      )}
      {(status === 'validation_error' || status === 'error') && error && (
        <div className="alert-error">{error.message}</div>
      )}
    </div>
  );
}
