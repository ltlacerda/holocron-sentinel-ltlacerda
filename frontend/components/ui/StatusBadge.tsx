import type { EntityStatus } from 'contracts/entities';

const config: Record<EntityStatus, { dot: string; text: string; label: string }> = {
  active:    { dot: 'var(--emerald)', text: 'var(--emerald)', label: 'Ativo' },
  suspended: { dot: 'var(--crimson)', text: 'var(--crimson)', label: 'Suspenso' },
};

export function StatusBadge({ status }: { status: EntityStatus }) {
  const { dot, text, label } = config[status];
  return (
    <span style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: '0.35rem',
      fontFamily: 'var(--font-display)',
      fontSize: '0.58rem',
      fontWeight: 500,
      letterSpacing: '0.08em',
      textTransform: 'uppercase',
      color: text,
      border: `1px solid ${dot}`,
      background: `color-mix(in srgb, ${dot} 10%, transparent)`,
      padding: '0.15rem 0.5rem',
    }}>
      <span style={{ width: '5px', height: '5px', borderRadius: '50%', background: dot, flexShrink: 0 }} />
      {label}
    </span>
  );
}
