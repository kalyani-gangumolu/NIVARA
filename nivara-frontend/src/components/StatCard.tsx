import { CareIcon } from "./CareIcon";
interface StatCardProps {
  icon: string;
  label: string;
  value: string;
  done: boolean;
}

/** One of the four dashboard summary cards (Module 1). Always icon + text, never color alone. */
export function StatCard({ icon, label, value, done }: StatCardProps) {
  return (
    <div className="stat-card">
      <span className="stat-icon" aria-hidden="true">
        <CareIcon category={icon} />
      </span>
      <span className="stat-label">{label}</span>
      <span className="stat-value">
        {done ? "✓ " : ""}
        {value}
      </span>
    </div>
  );
}
