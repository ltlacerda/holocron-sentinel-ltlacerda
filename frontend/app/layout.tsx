import type { Metadata } from 'next';
import Link from 'next/link';
import { NavLink } from '../components/ui/NavLink';
import '@fontsource-variable/orbitron';
import '@fontsource-variable/exo-2';
import '@fontsource-variable/jetbrains-mono';
import './globals.css';

export const metadata: Metadata = {
  title: 'Holocron Sentinel',
  description: 'Sistema de Monitoramento Estratégico da Aliança Rebelde',
};

const navLinks = [
  { href: '/dashboard', label: 'Dashboard' },
  { href: '/events', label: 'Eventos' },
  { href: '/ranking', label: 'Ranking' },
];

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>
        <header style={{
          background: 'var(--void)',
          borderBottom: '1px solid var(--border)',
          position: 'sticky',
          top: 0,
          zIndex: 50,
        }}>
          <div style={{ maxWidth: '82rem', margin: '0 auto', padding: '0 1.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', height: '3.25rem' }}>

              {/* Logo */}
              <Link href="/dashboard" style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', textDecoration: 'none', flexShrink: 0 }}>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <path d="M8 1L14.5 4.75V11.25L8 15L1.5 11.25V4.75L8 1Z" stroke="var(--cyan)" strokeWidth="1" fill="none" opacity="0.7"/>
                  <path d="M8 4L11.5 6V10L8 12L4.5 10V6L8 4Z" fill="var(--cyan)" opacity="0.3"/>
                  <circle cx="8" cy="8" r="1.5" fill="var(--cyan)"/>
                </svg>
                <span style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  letterSpacing: '0.12em',
                  color: 'var(--txt-1)',
                  textTransform: 'uppercase',
                }}>
                  Holocron<span style={{ color: 'var(--cyan)', marginLeft: '0.35rem' }}>Sentinel</span>
                </span>
              </Link>

              {/* Divider */}
              <div style={{ width: '1px', height: '1.25rem', background: 'var(--border-lit)', flexShrink: 0 }} />

              {/* Nav links */}
              <nav style={{ display: 'flex', gap: '0.125rem' }}>
                {navLinks.map((link) => (
                  <NavLink key={link.href} href={link.href} label={link.label} />
                ))}
              </nav>

              {/* Spacer */}
              <div style={{ flex: 1 }} />

              {/* System status */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexShrink: 0 }}>
                <div className="live-dot" />
                <span style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: '0.58rem',
                  letterSpacing: '0.1em',
                  color: 'var(--txt-3)',
                  textTransform: 'uppercase',
                }}>Sys Online</span>
              </div>

            </div>
          </div>
        </header>

        <main style={{ maxWidth: '82rem', margin: '0 auto', padding: '2rem 1.5rem' }}>
          {children}
        </main>

      </body>
    </html>
  );
}
