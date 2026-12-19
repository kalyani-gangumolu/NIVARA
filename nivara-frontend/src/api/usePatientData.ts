import { useEffect, useState } from "react";

// The request identity changes when the patient, date range or reload counter changes.
export function usePatientData<T>(id: string | undefined, request: (uuid: string) => Promise<T>) {
  const [version, setVersion] = useState(0);
  const [result, setResult] = useState<{
    id: string; request: typeof request; version: number; data?: T; error?: string;
  }>();
  useEffect(() => {
    if (!id) return;
    let active = true;
    request(id).then(data => {
      if (active) setResult({ id, request, version, data });
    }).catch(() => {
      if (active) setResult({ id, request, version, error: "Could not load this patient's data." });
    });
    return () => { active = false; };
  }, [id, request, version]);
  const current = result && result.id === id && result.request === request && result.version === version
    ? result : undefined;
  return { data: current?.data, loading: !!id && !current, error: current?.error,
    reload: () => setVersion(n => n + 1) };
}
