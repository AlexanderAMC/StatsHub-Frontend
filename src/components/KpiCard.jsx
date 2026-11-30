export default function KpiCard({ title, value, footer, badge, color, icon: Icon }) {
  return (
    <div className={`card border-0 shadow-sm h-100 rounded-3 p-3 sh-kpi sh-kpi-${color}`}>
      <span className="sh-kpi-icon mb-3 align-self-start"><Icon size={22} /></span>
      <span className="text-muted small fw-semibold d-block">{title}</span>
      <p className="sh-kpi-value fw-bold my-1">{value}</p>
      <span className="text-muted small d-block">{footer}</span>
      {badge && (
        <span className="badge bg-secondary-subtle text-secondary-emphasis fw-medium mt-1 align-self-start">{badge}</span>
      )}
    </div>
  );
}
