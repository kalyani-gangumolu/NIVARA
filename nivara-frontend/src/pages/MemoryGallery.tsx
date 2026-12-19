import { usePatient } from "./usePatient";
import { Listen } from "../components/SongClip";
import { useEffect, useState } from "react";
import { GamePhoto } from "../components/GamePhoto";
import { api } from "../api/client";

export interface Entry { id: string; kind: string; label: string; context: string; date?: string; photo: boolean }

export function MemoryGallery({kind}: {kind?: string}) {
  const {t,locale,speak}=usePatient();
  const music=kind==="music";
  const [filter,setFilter] = useState<string>();
  const [revision,reload] = useState(0);
  const [entries, setEntries] = useState<Entry[]>();
  const [recordings,setRecordings] = useState<string[]>([]);
  useEffect(()=>{
    if(!music) api.get<Entry[]>("/api/me/songs").then(rows=>setRecordings(rows.map(r=>r.id))).catch(()=>{});
  },[music]);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active=true;
    api.get<Entry[]>(music ? "/api/me/songs" : "/api/me/games/gallery")
      .then(rows=>{if(active) setEntries(rows);})
      .catch(()=>{if(active) setFailed(true);});
    return ()=>{active=false;window.speechSynthesis?.cancel();};
  }, [music,revision]);
  const retry=<button className="btn" onClick={()=>{
    setFailed(false); setEntries(undefined); setFilter(undefined); reload(n=>n+1);
  }}>{t(failed?"Try again":"Refresh")}</button>;
  if (failed) return retry;
  if (!entries) return <p>{t("Loading…")}</p>;
  if (!entries.length) return <><p>{t(music?"No recordings yet.":"No memories here yet.")}</p>{retry}</>;
  const categories=Object.entries({person:"People",event:"Stories",place:"Places",object:"Things"})
    .filter(([key])=>entries.some(entry=>entry.kind===key));
  const current=kind ?? filter ?? categories[0]?.[0];
  const selected = entries.filter(e=>music || e.kind===current)
    .sort((a,b)=>(a.date ?? "").localeCompare(b.date ?? ""));
  return <>
  {!kind && <div className="album-tabs">{categories.map(([key,name])=>
    <button key={key} aria-pressed={current===key} onClick={()=>setFilter(key)}>{t(name)}</button>)}</div>}
  {!selected.length && <><p>{t("No memories here yet.")}</p>{retry}</>}
  <div className="album">{selected.map(entry => <article className="card" key={entry.id}>
    {entry.photo && <GamePhoto path={"/api/me/photos/" + entry.id} />}
    <h3>{entry.label}</h3>
    {entry.date && <time>{new Date(entry.date + "T12:00").toLocaleDateString(locale,{dateStyle:"long"})}</time>}
    <p>{entry.kind==="person"?t(entry.context):entry.context}</p>
    {music || recordings.includes(entry.id) ? <Listen id={entry.id} onEnd={()=>{}}/> : kind && typeof speechSynthesis !== "undefined" && <button onClick={()=>{
      speak([entry.date?.slice(0,4),entry.label,entry.kind==="person"?t(entry.context):entry.context].filter(Boolean).join(". "));
    }}>{t("Listen")}</button>}
  </article>)}</div></>;
}
