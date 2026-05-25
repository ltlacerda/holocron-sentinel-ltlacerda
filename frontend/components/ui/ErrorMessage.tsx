import type { ApiError } from 'contracts/api';
import { SystemOffline } from './SystemOffline';

function isOfflineError(message: string): boolean {
  return /fetch failed|failed to fetch|econnrefused|networkerror|network error|sse connection/i.test(message)
}

export function ErrorMessage({ error, onRetry }: { error: ApiError; onRetry?: () => void }) {
  if (isOfflineError(error.message)) {
    return <SystemOffline compact onRetry={onRetry} />
  }

  return (
    <div className="alert-error" style={{ display: 'flex', alignItems: 'flex-start', gap: '0.625rem' }}>
      <svg width="14" height="14" viewBox="0 0 14 14" fill="none" style={{ flexShrink: 0, marginTop: '1px' }}>
        <path d="M7 1L13 12H1L7 1Z" stroke="var(--crimson)" strokeWidth="1" fill="none"/>
        <path d="M7 5v3M7 10v.5" stroke="var(--crimson)" strokeWidth="1.2" strokeLinecap="round"/>
      </svg>
      <div>
        <p style={{ fontFamily: 'var(--font-display)', fontSize: '0.58rem', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '0.25rem' }}>
          Erro de sistema
        </p>
        <p style={{ fontSize: '0.8rem', color: 'var(--txt-1)', fontFamily: 'var(--font-body)' }}>
          {error.message}
        </p>
      </div>
    </div>
  );
}
