import { useEffect, useState } from "react";
import { api } from "../api/client";
import { usePatient } from "../pages/usePatient";

interface Photo { jpeg: string }

export function GamePhoto({ path, reveal = 3, onLoad }: {path: string; reveal?: number; onLoad?: () => void}) {
  const [src, setSrc] = useState("");
  const {t}=usePatient();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let current = true;
    api.get<Photo>(path).then(photo => {
      if (current) setSrc("data:image/jpeg;base64," + photo.jpeg);
    }).catch(() => { if (current) setFailed(true); });
    return () => { current = false; };
  }, [path]);
  if (failed) return <p>{t("Picture")} · {t("Try again")}</p>;
  return src ? <img onLoad={onLoad} src={src} alt={t("Picture")} style={{
    maxWidth:"100%", width:"20rem", maxHeight:"18rem", objectFit:"contain",
    clipPath: reveal >= 3 ? undefined : `inset(0 ${(3 - reveal) * 30}% 0 0)`,
  }} /> : <p>{t("Loading…")}</p>;
}

export function PhotoEditor({ path, exists, onChange }: {
  path: string; exists: boolean; onChange: (exists: boolean) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const [revision, setRevision] = useState(0);
  async function change(file?: File) {
    setBusy(true);
    setProblem("");
    try {
      if (file) {
        if (!["image/jpeg","image/png","image/webp"].includes(file.type) || file.size > 10000000)
          throw new Error("Unsupported image");
        const image = await createImageBitmap(file);
        try {
          const canvas = document.createElement("canvas");
          const scale = Math.min(1, 800 / Math.max(image.width, image.height));
          canvas.width = Math.max(1, Math.round(image.width * scale));
          canvas.height = Math.max(1, Math.round(image.height * scale));
          const context = canvas.getContext("2d");
          if (!context) throw new Error("Canvas unavailable");
          context.drawImage(image, 0, 0, canvas.width, canvas.height);
          await api.put(path, {jpeg: canvas.toDataURL("image/jpeg", .85).split(",")[1]});
        } finally { image.close(); }
      } else {
        await api.del(path);
      }
      setRevision(r => r + 1);
      onChange(!!file);
    } catch { setProblem("Could not update the photo. Check your connection or choose a JPEG, PNG or WebP under 10 MB."); }
    finally { setBusy(false); }
  }
  return <fieldset disabled={busy}>
    <legend>Game photo</legend>
    <p>Photos save immediately. Use only photos you have permission to share.</p>
    {exists && <><GamePhoto key={revision} path={path} />
      <button type="button" className="btn" onClick={() => confirm("Remove this game photo?") && change()}>Remove photo</button></>}
    <label>{exists ? "Replace photo" : "Add photo"}
      <input type="file" accept="image/jpeg,image/png,image/webp" onChange={e => {
        const file = e.target.files?.[0];
        if (file) void change(file);
        e.target.value = "";
      }} />
    </label>
    {problem && <p role="alert">{problem}</p>}
  </fieldset>;
}
