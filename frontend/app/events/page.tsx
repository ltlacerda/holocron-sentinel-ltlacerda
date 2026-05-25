import { EventForm } from '../../components/features/EventForm';
import { EventFeed } from '../../components/features/EventFeed';

export default function EventsPage() {
  return (
    <div>
      <div className="section-header">
        <span className="section-tag">EVT-02</span>
        <h1 className="section-title">Registro de Eventos</h1>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem' }}>
        <div>
          <p style={{
            fontFamily: 'var(--font-display)',
            fontSize: '0.58rem',
            letterSpacing: '0.12em',
            textTransform: 'uppercase',
            color: 'var(--txt-3)',
            marginBottom: '1rem',
          }}>
            — Transmissão de Evento
          </p>
          <EventForm />
        </div>

        <div>
          <p style={{
            fontFamily: 'var(--font-display)',
            fontSize: '0.58rem',
            letterSpacing: '0.12em',
            textTransform: 'uppercase',
            color: 'var(--txt-3)',
            marginBottom: '1rem',
          }}>
            — Feed em Tempo Real
          </p>
          <EventFeed />
        </div>
      </div>
    </div>
  );
}
