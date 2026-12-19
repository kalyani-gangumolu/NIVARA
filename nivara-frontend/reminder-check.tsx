// Disposable Vite development fixture, excluded from the production entry point.
// Exercise the real reminder UI without reading or modifying device credentials.
import { createRoot } from "react-dom/client";
import { DeviceHome } from "./src/pages/DeviceHome";
import "./src/index.css";

const activity = {
  uuid:"demo", reminderTitle:"Water break", scheduledAt:new Date().toISOString(),
  responseStatus:"SENT", responseType:null, escalated:false,
};
let offline = false;
let first = true;
window.fetch = async (url, options) => {
  const path = new URL(String(url), location.href).pathname;
  if (offline) throw new TypeError("Offline");
  if (path.endsWith("/device/token")) return Response.json({accessToken:"demo",expiresAt:"2099-01-01T00:00:00Z"});
  if (path.endsWith("/me/patient")) return Response.json({fullName:"Mira Demo",timezone:"Asia/Kolkata"});
  if (path.endsWith("/daily-care")) return Response.json([activity]);
  if (path.endsWith("/respond")) {
    if (first) {
      first = false;
      offline = true;
      window.dispatchEvent(new Event("offline"));
      setTimeout(() => { offline = false; window.dispatchEvent(new Event("online")); }, 2500);
      throw new TypeError("Lost connection");
    }
    const {responseType} = JSON.parse(String(options?.body));
    Object.assign(activity,{responseType, responseStatus: responseType === "TAKEN" ? "COMPLETED" : "SEEN"});
    return Response.json(activity);
  }
  if (path.endsWith("/games")) return Response.json([]);
  return Response.json({});
};
sessionStorage.setItem("nivara.device","{}");
createRoot(document.getElementById("root")!).render(<DeviceHome storage={sessionStorage} />);
