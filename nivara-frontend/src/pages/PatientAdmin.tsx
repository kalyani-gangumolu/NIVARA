import { useState, type FormEvent } from "react";
import { api, errorMessage } from "../api/client";
import { usePatients } from "../auth/usePatients";
import type { PatientResponse, PatientCaregiverResponse } from "../types/api";

export function PatientAdmin({ patient, member, mode }: {
  patient: PatientResponse;
  member?: PatientCaregiverResponse;
  mode: "profile" | "team";
}) {
  const { reload } = usePatients();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const profile = mode === "profile";
  const path = "/api/patients/" + patient.uuid;
  const team = path + "/caregivers";

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const element = event.currentTarget;
    const form = new FormData(element);
    const fields = Object.fromEntries(form);
    const remove = (event.nativeEvent as SubmitEvent).submitter?.getAttribute("value") === "remove";
    if (remove && !confirm("Remove this caregiver’s access?")) return;
    setBusy(true);
    setError("");
    try {
      if (profile) {
        await api.put(path, { ...fields, preferredName: fields.preferredName || null,
          birthYear: fields.birthYear ? Number(fields.birthYear) : null });
      } else {
        const body = { ...fields, primary: form.has("primary"), receivesAlerts: form.has("receivesAlerts") };
        if (!member) await api.post(team, body);
        else if (remove) await api.del(team + "/" + member.caregiverUserUuid);
        else await api.put(team + "/" + member.caregiverUserUuid, body);
      }
      reload();
      if (!member && !profile) element.reset();
    } catch (e) {
      setError(errorMessage(e, profile ? "Check the name, language and timezone." :
        "Check the account ID and role. Keep an owner and transfer primary responsibility before removal."));
    } finally { setBusy(false); }
  }

  return <details className="card">
    <summary>{profile ? "Edit profile" : member ? "Manage access" : "Add a caregiver"}</summary>
    <form onSubmit={save} style={{display:"grid", gap:"1rem", paddingTop:"1rem"}}>
      {profile ? <>
        <label>Full name <input name="fullName" required maxLength={120} defaultValue={patient.fullName} /></label>
        <label>Preferred name <input name="preferredName" maxLength={60} defaultValue={patient.preferredName || ""} /></label>
        <label>Birth year <input type="number" min={1900} max={2100} name="birthYear" defaultValue={patient.birthYear || ""} /></label>
        <label>Language code <input name="preferredLanguage" required defaultValue={patient.preferredLanguage} /></label>
        <label>Time zone <input name="timezone" required defaultValue={patient.timezone} /></label>
        <label>Cognitive stage <select name="cognitiveStage" defaultValue={patient.cognitiveStage}>
          {["UNKNOWN","NONE","MILD","MODERATE","SEVERE"].map(x => <option key={x}>{x}</option>)}
        </select></label>
      </> : <>
        {!member && <label>Caregiver account ID <input required name="caregiverUserUuid" /></label>}
        <label>Relationship <select name="relationship" defaultValue={member?.relationship || "CAREGIVER"}>
          {["SPOUSE","SON","DAUGHTER","SON_IN_LAW","DAUGHTER_IN_LAW","GRANDCHILD","SIBLING","RELATIVE","FRIEND","NEIGHBOUR","CAREGIVER","DOCTOR","OTHER"].map(x => <option key={x}>{x}</option>)}
        </select></label>
        <label>Access <select name="accessLevel" defaultValue={member?.accessLevel || "VIEWER"}>
          <option>VIEWER</option><option>EDITOR</option><option>OWNER</option>
        </select></label>
        <label><input type="checkbox" name="primary" defaultChecked={member?.primary} /> Primary caregiver (transfers responsibility)</label>
        <label><input type="checkbox" name="receivesAlerts" defaultChecked={member?.receivesAlerts} /> Receive alerts</label>
      </>}
      {error && <p role="alert">{error}</p>}
      <button className="btn btn-primary" disabled={busy}>Save</button>
      {member && <button className="btn" value="remove" disabled={busy}>Remove caregiver</button>}
    </form>
  </details>;
}
