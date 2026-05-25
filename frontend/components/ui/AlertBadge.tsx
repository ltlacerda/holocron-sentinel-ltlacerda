export function AlertBadge({ count, limit }: { count: number; limit: number }) {
  const ratio = count / limit;
  if (ratio < 0.8) return null;

  const pct = Math.round(ratio * 100);
  const isCritical = ratio >= 1;

  return (
    <span style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: '0.3rem',
      fontFamily: 'var(--font-display)',
      fontSize: '0.55rem',
      fontWeight: 700,
      letterSpacing: '0.06em',
      color: isCritical ? 'var(--crimson)' : 'var(--amber)',
      border: `1px solid ${isCritical ? 'var(--crimson)' : 'var(--amber)'}`,
      background: isCritical ? 'var(--crimson-glow)' : 'var(--amber-glow)',
      padding: '0.15rem 0.45rem',
    }}>
      ▲ {pct}%
    </span>
  );
}
