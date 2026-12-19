import { Link } from "react-router-dom";
import { usePatientData } from "../api/usePatientData";
import { useState, type FormEvent } from "react";
import { DashboardApi, PatientsApi, RemindersApi } from "../api/endpoints";
import { useAuth } from "../auth/useAuth";
import { usePatients } from "../auth/usePatients";
import { PatientSelector } from "../components/PatientSelector";
import { formatCard } from "../components/formatCard";
import { StatCard } from "../components/StatCard";
import { StatusPill } from "../components/StatusPill";

import { CareIcon } from "../components/CareIcon";

function greetingWord(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

// Local calendar date, not toISOString(): that is the UTC date, which in India is still
// yesterday until 05:30.
function todayIso(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

function AddFirstPatient() {
  const { reload } = usePatients();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    try {
      await PatientsApi.create(name.trim());
      reload();
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="card" onSubmit={submit}>
      <h2 className="section-title" style={{ marginTop: 0 }}>
        Add your first patient
      </h2>
      <div className="field">
        <label htmlFor="patientName">Patient's full name</label>
        <input id="patientName" value={name} onChange={(e) => setName(e.target.value)} placeholder="Lakshmi Rao" required />
      </div>
      <button type="submit" className="btn btn-primary" disabled={busy}>
        {busy ? "Adding…" : "Add patient"}
      </button>
    </form>
  );
}

const loadWeek = (id: string) => DashboardApi.progress(id, 7);
const loadDashboard = (id: string) => Promise.all([DashboardApi.summary(id), RemindersApi.dailyCare(id, todayIso())]);

export function OverviewPage() {
  const { account } = useAuth();
  const { selected, patients, loading: patientsLoading } = usePatients();
  const { data: [summary, timeline] = [null, []], loading, error } = usePatientData(selected?.uuid, loadDashboard);

  const { data: week, error: weeklyError } = usePatientData(selected?.uuid, loadWeek);

  if (!selected) {
    return (
      <div className="page">
        {patientsLoading ? (
          <p className="subtitle">Loading…</p>
        ) : patients.length === 0 ? (
          <AddFirstPatient />
        ) : (
          <p className="empty-state">Select a patient to see their dashboard.</p>
        )}
      </div>
    );
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="greeting">
            {greetingWord()}, {account?.fullName?.split(" ")[0] ?? "there"}
          </h1>
          <p className="subtitle">Here’s how {selected.fullName} is doing today.</p>
        </div>
        {patients.length > 1 && <PatientSelector />}
      </div>

      {error && <p role="alert">{error}</p>}
      {loading && <p className="subtitle">Loading…</p>}

      {summary && (
        <>
          <div
            className={`status-pill ${summary.careStatus === "ON_TRACK" ? "success" : "warning"}`}
            style={{ marginBottom: "var(--space-4)" }}
          >
            <span aria-hidden="true">{summary.careStatus === "ON_TRACK" ? "✓" : "⚠"}</span>
            {summary.careStatus === "ON_TRACK" ? "Today's care is on track" : "Today needs attention"}
          </div>

          <div className="stat-grid">
            <StatCard
              icon="COGNITIVE_ACTIVITY"
              label="Cognitive Activity"
              {...formatCard(summary.dailyActivity.cognitiveActivity.completed, summary.dailyActivity.cognitiveActivity.total)}
            />
            <StatCard
              icon="MEDICINE"
              label="Medicine"
              {...formatCard(summary.dailyActivity.medicine.completed, summary.dailyActivity.medicine.total)}
            />
            <StatCard
              icon="HYDRATION"
              label="Hydration"
              {...formatCard(summary.dailyActivity.hydration.completed, summary.dailyActivity.hydration.total)}
            />
            <StatCard
              icon="MOVEMENT"
              label="Movement"
              {...formatCard(summary.dailyActivity.movement.completed, summary.dailyActivity.movement.total)}
            />
          </div>

          {summary.openAlerts.length > 0 && (
            <>
              <h2 className="section-title">Needs attention</h2>
              <div className="card">
                {summary.openAlerts.slice(0, 3).map((alert) => (
                  <p key={alert.uuid} style={{ margin: "0 0 var(--space-2)" }}>
                    <Link to={"/alerts/" + alert.uuid}>{alert.title}</Link>
                  </p>
                ))}
              </div>
            </>
          )}
        </>
      )}

      <div className="dashboard-panels">
      <section className="card">
      <h2 className="section-title">Today's Care Timeline</h2>
      {timeline.length === 0 ? (
        <p className="empty-state">No reminders scheduled for today yet.</p>
      ) : (
        <ol className="timeline">
          {timeline.map((item) => (
            <li key={item.uuid} className={item.responseStatus === "COMPLETED" ? "timeline-item complete" : "timeline-item"}>
              <span className="timeline-time">
                {new Date(item.scheduledAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
              </span>
              <div className="card timeline-card">
                <div className="timeline-title">
                  <CareIcon category={item.category} />
                  {item.reminderTitle}
                </div>
                <StatusPill status={item.responseStatus} />
              </div>
            </li>
          ))}
        </ol>
      )}
        <Link className="more-link" to="/daily-care">Manage daily care →</Link>
      </section>
      <section className="card">
        <h2 className="section-title">Last 7 days</h2>
        {weeklyError ? <p role="alert">{weeklyError}</p> : week ? <>
          <p>{week.gamesCompleted} games completed</p>
          {Object.entries(week.domainAccuracy).map(([domain, value]) =>
            <div className="week-row" key={domain}>
              {domain.toLowerCase().replaceAll("_", " ")} <b>{value}%</b>
              <progress aria-label={domain} max={100} value={value} />
            </div>)}
          {!week.gamesCompleted && <p className="subtitle">Accuracy by skill will appear here after a game.</p>}
        </> : <p>Loading progress…</p>}
        <Link className="more-link" to="/progress">View progress →</Link>
      </section>
      </div>
    </div>
  );
}
