import { usePatient } from "../pages/usePatient";
import { allowNotifications } from "../browserSupport";
import { useEffect, useState } from "react";
import { api } from "../api/client";

export function PushControl({ patient = false }: {patient?: boolean}) {
  const {t}=usePatient();
  const [key, setKey] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const scope = patient ? "/me" : "/alerts";

  useEffect(() => {
    if ("serviceWorker" in navigator && "PushManager" in window && "Notification" in window)
      api.get<{publicKey:string}>("/api/push").then(config => setKey(config.publicKey)).catch(() => {});
  }, []);

  async function change(enable: boolean) {
    setBusy(true);
    try {
      if (enable && !(await allowNotifications(() => Notification.requestPermission()))) {
        setMessage("Notifications are blocked. You can still check updates in the app.");
        return;
      }
      const registration = await navigator.serviceWorker.register("/push.js",{scope});
      if (!registration.active) {
        const worker = registration.installing || registration.waiting;
        if (worker && worker.state !== "activated") await new Promise<void>((resolve,reject) => {
          worker.addEventListener("statechange", () => {
            if (worker.state === "activated") resolve();
            if (worker.state === "redundant") reject();
          });
        });
      }
      const manager = registration.pushManager;
      let sub = await manager.getSubscription();
      if (!enable) {
        if (sub) {
          await api.post("/api/push/unsubscribe", {endpoint:sub.endpoint});
          await sub.unsubscribe();
        }
        setMessage("Notifications off for this browser.");
        return;
      }
      const bytes = Uint8Array.from(atob(key.replaceAll("-","+").replaceAll("_","/")), x => x.charCodeAt(0));
      sub ??= await manager.subscribe({userVisibleOnly:true,applicationServerKey:bytes});
      await api.post("/api/push",{endpoint: sub.endpoint});
      setMessage("Notifications on for this browser.");
    } catch { setMessage("Could not change notifications. Check browser permissions and try again."); }
    finally { setBusy(false); }
  }
  if (!key) return null;
  return <section className="card">
    <h3>{t("Notifications")}</h3>
    {!patient && <p>Show a private reminder to open NIVARA on this browser.</p>}
    <button className="btn" disabled={busy} onClick={() => change(true)}>{t("Enable")}</button>
    <button className="btn" disabled={busy} onClick={() => change(false)}>{t("Disable")}</button>
    <p role="status">{patient && message ? t(message.startsWith("Could")?"Try again":"Done") : message}</p>
  </section>;
}
