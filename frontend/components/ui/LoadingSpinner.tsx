export function LoadingSpinner() {
  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '3rem 1.5rem',
      gap: '1rem',
    }}>
      <div style={{ position: 'relative', width: '40px', height: '40px' }}>
        {/* Outer ring */}
        <div style={{
          position: 'absolute',
          inset: 0,
          borderRadius: '50%',
          border: '1px solid var(--border)',
          borderTopColor: 'var(--cyan)',
          animation: 'spin-ring 1s linear infinite',
        }} />
        {/* Inner ring */}
        <div style={{
          position: 'absolute',
          inset: '7px',
          borderRadius: '50%',
          border: '1px solid var(--border)',
          borderBottomColor: 'var(--cyan-dim)',
          animation: 'spin-ring 1.5s linear infinite reverse',
        }} />
        {/* Center dot */}
        <div style={{
          position: 'absolute',
          inset: '18px',
          borderRadius: '50%',
          background: 'var(--cyan)',
          opacity: 0.7,
        }} />
      </div>
      <span style={{
        fontFamily: 'var(--font-display)',
        fontSize: '0.55rem',
        letterSpacing: '0.15em',
        textTransform: 'uppercase',
        color: 'var(--txt-3)',
      }}>
        Carregando...
      </span>
    </div>
  );
}
