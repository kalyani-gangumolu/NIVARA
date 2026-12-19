import { PushControl } from "../components/PushControl";
import { MemoryBook } from "./MemoryBook";
import { PatientAdmin } from "./PatientAdmin";
import { useAuth } from "../auth/useAuth";
import { DeviceControls } from "./DeviceControls";
import { useEffect, useState } from "react";
import { DashboardApi, PatientsApi } from "../api/endpoints";
import { usePatients } from "../auth/usePatients";
import { PatientSelector } from "../components/PatientSelector";
import type { DashboardSummaryResponse, PatientCaregiverResponse } from "../types/api";

/** Module 13: a simple patient header — a daily-care status, never framed as a medical status. */
export function PatientPage() {
  const { account, logout } = useAuth();
  const { selected } = usePatients();
  const [summary, setSummary] = useState<DashboardSummaryResponse | null>(null);
  const [team, setTeam] = useState<PatientCaregiverResponse[]>([]);

  useEffect(() => {
    if (!selected) return;
    let current = true;
    DashboardApi.summary(selected.uuid).then(data => { if (current) setSummary(data); });
    PatientsApi.caregivers(selected.uuid).then(data => { if (current) setTeam(data); });
    return () => { current = false; };
  }, [selected]);

  if (!selected) {
    return (
      <div className="page">
        <p>Your caregiver account ID · {account?.uuid}</p>
        <button className="btn" onClick={logout}>Log out</button>
        <p className="empty-state">Create a patient in Overview to get started.</p>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="greeting">{selected.fullName}</h1>
          {selected.fullName==="Lakshmi Rao" && import.meta.env.DEV && <p>Demo Family — Synthetic Data</p>}
          <PatientSelector />
        </div>
      </div>

      <p style={{overflowWrap:"anywhere"}}>Your caregiver account ID · {account?.uuid}</p>
      {selected.accessLevel !== "VIEWER" && <PatientAdmin key={selected.uuid + selected.updatedAt} patient={selected} mode="profile" />}
      {selected.accessLevel !== "VIEWER" && <DeviceControls key={selected.uuid} patient={selected.uuid} />}
      <PushControl />
      <MemoryBook key={"book" + selected.uuid} patient={selected.uuid} editable={selected.accessLevel !== "VIEWER"} />
      <button className="btn mobile-logout" onClick={logout}>Log out</button>
      {summary?.patient.uuid === selected.uuid && (
        <div className={`status-pill ${summary.careStatus === "ON_TRACK" ? "success" : "warning"}`} style={{ marginBottom: "var(--space-5)" }}>
          <span aria-hidden="true">{summary.careStatus === "ON_TRACK" ? "✓" : "⚠"}</span>
          Today's care status: {summary.careStatus === "ON_TRACK" ? "On Track" : "Needs Attention"}
        </div>
      )}

      <div className="card">
        <dl style={{ display: "grid", gridTemplateColumns: "auto 1fr", gap: "var(--space-2) var(--space-4)" }}>
          {selected.preferredName && (
            <>
              <dt className="subtitle">Called</dt>
              <dd style={{ margin: 0 }}>{selected.preferredName}</dd>
            </>
          )}
          {selected.birthYear && (
            <>
              <dt className="subtitle">Birth year</dt>
              <dd style={{ margin: 0 }}>{selected.birthYear}</dd>
            </>
          )}
          <dt className="subtitle">Preferred language</dt>
          <dd style={{ margin: 0 }}>{selected.preferredLanguage}</dd>
          <dt className="subtitle">Timezone</dt>
          <dd style={{ margin: 0 }}>{selected.timezone}</dd>
        </dl>
      </div>

      <h2 className="section-title">Care Team</h2>
      {selected.accessLevel === "OWNER" && <PatientAdmin key={"team" + selected.uuid} patient={selected} mode="team" />}
      {team.length === 0 ? (
        <p className="empty-state">No care team information yet.</p>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-3)" }}>
          {team.filter(m => m.patientUuid === selected.uuid).map((member) => (
            <div key={member.caregiverUserUuid} className="card" style={{ display: "grid", gap: "1rem" }}>
              <div>
                <strong>{member.caregiverFullName}</strong>
                <p className="subtitle" style={{ margin: 0 }}>
                  {member.relationship} {member.primary ? "· Primary caregiver" : ""}
                </p>
              </div>
              <span className="status-pill neutral">{member.accessLevel}</span>
              {selected.accessLevel === "OWNER" && <PatientAdmin key={member.updatedAt} patient={selected} member={member} mode="team" />}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
