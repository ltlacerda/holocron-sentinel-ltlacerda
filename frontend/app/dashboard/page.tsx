import { EntityDashboard } from '../../components/features/EntityDashboard';

export default function DashboardPage() {
  return (
    <div>
      <div className="section-header">
        <span className="section-tag">MON-01</span>
        <h1 className="section-title">Entidades Monitoradas</h1>
      </div>
      <EntityDashboard />
    </div>
  );
}
