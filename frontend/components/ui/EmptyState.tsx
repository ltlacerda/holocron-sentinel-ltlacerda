export function EmptyState({ message }: { message: string }) {
  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '3rem 1.5rem',
      gap: '0.75rem',
      border: '1px dashed var(--border)',
      background: 'rgba(4, 16, 30, 0.4)',
    }}>
      <svg width="28" height="28" viewBox="0 0 28 28" fill="none" opacity="0.3">
        <circle cx="14" cy="14" r="12" stroke="var(--txt-2)" strokeWidth="1"/>
        <path d="M14 8v6M14 18v.5" stroke="var(--txt-2)" strokeWidth="1.5" strokeLinecap="round"/>
      </svg>
      <p style={{
        fontFamily: 'var(--font-display)',
        fontSize: '0.6rem',
        letterSpacing: '0.1em',
        textTransform: 'uppercase',
        color: 'var(--txt-3)',
      }}>
        {message}
      </p>
    </div>
  );
}
