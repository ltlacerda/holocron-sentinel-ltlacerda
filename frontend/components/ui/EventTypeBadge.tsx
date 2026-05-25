import type { EventType } from 'contracts/events';

const config: Record<EventType, { color: string; label: string }> = {
  info:     { color: 'var(--cyan)',    label: 'INFO' },
  warning:  { color: 'var(--amber)',   label: 'ALERTA' },
  critical: { color: 'var(--crimson)', label: 'CRÍTICO' },
};

export function EventTypeBadge({ type }: { type: EventType }) {
  const { color, label } = config[type];
  return (
    <span style={{
      display: 'inline-flex',
      alignItems: 'center',
      fontFamily: 'var(--font-display)',
      fontSize: '0.55rem',
      fontWeight: 700,
      letterSpacing: '0.1em',
      color,
      border: `1px solid ${color}`,
      background: `color-mix(in srgb, ${color} 10%, transparent)`,
      padding: '0.15rem 0.45rem',
      whiteSpace: 'nowrap',
    }}>
      {label}
    </span>
  );
}
