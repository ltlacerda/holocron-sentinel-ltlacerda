'use client'

import { fontDisplay, fontBody, fontData } from '../lib/fonts';
import './globals.css';

interface GlobalErrorProps {
  error: Error & { digest?: string }
  reset: () => void
}

export default function GlobalError({ error, reset }: GlobalErrorProps) {
  return (
    <html lang="pt-BR">
      <body className={`${fontDisplay.variable} ${fontBody.variable} ${fontData.variable}`}>
        <div style={{
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '1.25rem',
          textAlign: 'center',
          padding: '3rem 1.5rem',
          background: 'var(--deep)',
          color: 'var(--txt-1)',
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
            Falha crítica do sistema
          </div>

          <h1 style={{
            fontFamily: 'var(--font-display)',
            fontSize: '1rem',
            fontWeight: 700,
            letterSpacing: '0.06em',
            textTransform: 'uppercase',
            color: 'var(--txt-1)',
            margin: 0,
          }}>
            Erro no layout raiz
          </h1>

          <p style={{
            fontFamily: 'var(--font-data)',
            fontSize: '0.72rem',
            color: 'var(--txt-3)',
            maxWidth: '30rem',
            margin: 0,
          }}>
            {error.message}
            {error.digest && (
              <>
                <br />
                <span style={{ opacity: 0.6 }}>digest: {error.digest}</span>
              </>
            )}
          </p>

          <button onClick={reset} className="cmd-btn-primary">
            Recarregar
          </button>
        </div>
      </body>
    </html>
  );
}
