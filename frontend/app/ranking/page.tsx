import { RankingTable } from '../../components/features/RankingTable';

export default function RankingPage() {
  return (
    <div>
      <div className="section-header">
        <span className="section-tag">RNK-03</span>
        <h1 className="section-title">Ranking de Ameaças Críticas</h1>
        <span style={{
          marginLeft: 'auto',
          fontFamily: 'var(--font-display)',
          fontSize: '0.55rem',
          letterSpacing: '0.1em',
          color: 'var(--txt-3)',
          textTransform: 'uppercase',
        }}>
          Últimos 7 dias
        </span>
      </div>
      <RankingTable />
    </div>
  );
}
