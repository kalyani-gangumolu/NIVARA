import { useEffect, useState } from "react";
import { api } from "../api/client";

interface Device { uuid: string; label: string | null; status: string }
interface Code { deviceUuid: string; pairingCode: string; expiresAt: string }

export function DeviceControls({ patient }: { patient: string }) {
  const path = `/api/patients/${patient}/devices`;
  const [devices, setDevices] = useState<Device[]>([]);
  const [code, setCode] = useState<Code>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    const refresh = () => api.get<Device[]>(path).then(rows => {
      if (active) setDevices(rows);
    }).catch(() => { if (active) setError("Unable to refresh devices."); });
    void refresh();
    const timer = setInterval(refresh, 15000);
    return () => { active = false; clearInterval(timer); };
  }, [path, busy]);

  async function change(device?: Device) {
    if (device && !confirm("Revoke access for this device?")) return;
    setBusy(true);
    setError("");
    try {
      if (device) {
        await api.del(path + "/" + device.uuid);
        if (code?.deviceUuid === device.uuid) setCode(undefined);
      } else {
        setCode(await api.post<Code>(path + "/pairing-code", { label: "Patient browser" }));
      }
    } catch { setError("Could not update devices. Check your connection and permissions."); }
    finally { setBusy(false); }
  }

  return <section className="card">
    <h2>Patient devices</h2>
    <p>Open {location.origin}/me on the patient’s device.</p>
    <button className="btn btn-primary" disabled={busy} onClick={() => change()}>Create pairing code</button>
    {code && !devices.some(d => d.uuid === code.deviceUuid && d.status !== "PENDING") &&
      <p role="status"><strong>{code.pairingCode}</strong> · Expires {new Date(code.expiresAt).toLocaleTimeString()}</p>}
    {error && <p role="alert">{error}</p>}
    {devices.map(d => <div key={d.uuid}>
      {d.label || "Device"} · {d.uuid.slice(0, 6)} · {d.status}{" "}
      {["ACTIVE", "PENDING"].includes(d.status) && <button className="btn" disabled={busy} onClick={() => change(d)}>Revoke</button>}
    </div>)}
  </section>;
}
