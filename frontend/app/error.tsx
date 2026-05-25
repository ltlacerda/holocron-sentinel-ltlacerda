'use client'

import { SystemOffline } from '../components/ui/SystemOffline'

interface ErrorPageProps {
  error: Error & { digest?: string }
  reset: () => void
}

function isBackendOffline(message: string): boolean {
  return /fetch failed|failed to fetch|econnrefused|networkerror|network error|pipe/i.test(message)
}

export default function ErrorPage({ error, reset }: ErrorPageProps) {
  if (isBackendOffline(error.message)) {
    return <SystemOffline onRetry={reset} />
  }

  return (
    <div style={{
      minHeight: '60vh',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '1.25rem',
      textAlign: 'center',
      padding: '3rem 1.5rem',
    }}>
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
        Falha inesperada do sistema
      </div>

      <h2 style={{
        fontFamily: 'var(--font-display)',
        fontSize: '1rem',
        fontWeight: 700,
        letterSpacing: '0.06em',
        textTransform: 'uppercase',
        color: 'var(--txt-1)',
      }}>
        Erro interno
      </h2>

      <p style={{ fontFamily: 'var(--font-data)', fontSize: '0.72rem', color: 'var(--txt-3)', maxWidth: '30rem' }}>
        {error.message}
        {error.digest && <><br /><span style={{ opacity: 0.6 }}>digest: {error.digest}</span></>}
      </p>

      <button onClick={reset} className="cmd-btn-primary">
        Recarregar
      </button>
    </div>
  )
}
