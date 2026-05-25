'use client'

interface SystemOfflineProps {
  onRetry?: () => void
  compact?: boolean
}

export function SystemOffline({ onRetry, compact = false }: SystemOfflineProps) {
  if (compact) {
    return (
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '0.625rem',
        padding: '0.625rem 0.875rem',
        background: 'var(--amber-glow)',
        border: '1px solid var(--amber-dim)',
        borderLeft: '3px solid var(--amber)',
        color: 'var(--amber)',
        fontSize: '0.8rem',
      }}>
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" style={{ flexShrink: 0 }}>
          <path d="M7 1L13 12H1L7 1Z" stroke="var(--amber)" strokeWidth="1" fill="none"/>
          <path d="M7 5v3M7 10v.5" stroke="var(--amber)" strokeWidth="1.2" strokeLinecap="round"/>
        </svg>
        <div>
          <p style={{ fontFamily: 'var(--font-display)', fontSize: '0.55rem', letterSpacing: '0.12em', textTransform: 'uppercase', marginBottom: '0.2rem' }}>
            Sinal perdido
          </p>
          <p style={{ fontFamily: 'var(--font-body)', color: 'var(--txt-2)' }}>
            Servidor da Aliança inacessível — reconectando automaticamente
          </p>
        </div>
        {onRetry && (
          <button onClick={onRetry} className="cmd-btn" style={{ marginLeft: 'auto', flexShrink: 0 }}>
            Tentar
          </button>
        )}
      </div>
    )
  }

  return (
    <div style={{
      minHeight: '60vh',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '1.5rem',
      textAlign: 'center',
      padding: '3rem 1.5rem',
    }}>

      {/* Broken holocron icon */}
      <div style={{ position: 'relative', width: '72px', height: '72px' }}>
        <svg width="72" height="72" viewBox="0 0 72 72" fill="none" style={{ opacity: 0.4 }}>
          <path d="M36 4L66 21.5V54.5L36 72L6 54.5V21.5L36 4Z" stroke="var(--amber)" strokeWidth="1" fill="none"/>
          <path d="M36 18L52 27V45L36 54L20 45V27L36 18Z" fill="var(--amber)" opacity="0.1"/>
        </svg>
        {/* Signal break lines */}
        <svg width="72" height="72" viewBox="0 0 72 72" fill="none" style={{ position: 'absolute', inset: 0 }}>
          <line x1="20" y1="20" x2="52" y2="52" stroke="var(--crimson)" strokeWidth="1.5" opacity="0.6"/>
          <line x1="52" y1="20" x2="20" y2="52" stroke="var(--crimson)" strokeWidth="1.5" opacity="0.6"/>
        </svg>
      </div>

      {/* Code tag */}
      <div style={{
        fontFamily: 'var(--font-display)',
        fontSize: '0.5rem',
        letterSpacing: '0.2em',
        color: 'var(--crimson)',
        textTransform: 'uppercase',
        background: 'var(--crimson-glow)',
        border: '1px solid var(--crimson-dim)',
        padding: '0.2rem 0.75rem',
      }}>
        ERR — 503 · Sinal perdido
      </div>

      {/* Title */}
      <div>
        <h2 style={{
          fontFamily: 'var(--font-display)',
          fontSize: '1.15rem',
          fontWeight: 700,
          letterSpacing: '0.06em',
          textTransform: 'uppercase',
          color: 'var(--txt-1)',
          marginBottom: '0.625rem',
        }}>
          Holocron Sentinel Offline
        </h2>
        <p style={{
          fontFamily: 'var(--font-body)',
          fontSize: '0.875rem',
          color: 'var(--txt-2)',
          maxWidth: '26rem',
          lineHeight: 1.6,
        }}>
          O servidor de monitoramento da Aliança Rebelde está temporariamente inacessível.
          As entidades estratégicas não podem ser acompanhadas neste momento.
        </p>
      </div>

      {/* Detail */}
      <p style={{
        fontFamily: 'var(--font-data)',
        fontSize: '0.7rem',
        color: 'var(--txt-3)',
        letterSpacing: '0.04em',
      }}>
        ECONNREFUSED · backend:8000 · aguardando reconexão
      </p>

      {onRetry && (
        <button onClick={onRetry} className="cmd-btn-primary" style={{ marginTop: '0.5rem' }}>
          Tentar reconexão
        </button>
      )}
    </div>
  )
}
