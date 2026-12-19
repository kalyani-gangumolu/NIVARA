import { usePatient } from "../pages/usePatient";
import { useEffect, useRef, useState } from "react";
import { api } from "../api/client";

export function SongEditor({ path }: { path: string }) {
  const [file,setFile] = useState<File>();
  const [words,setWords] = useState("");
  const [message,setMessage] = useState("");
  const [busy,setBusy] = useState(false);

  async function save(remove: boolean) {
    if (remove && !confirm("Remove the song clip from this event?")) return;
    setBusy(true);
    try {
      if (remove) await api.del(path);
      else {
        if (!file || file.size > 10000000) throw Error();
        const context = new OfflineAudioContext(1, 240000, 16000);
        const decoded = await context.decodeAudioData(await file.arrayBuffer());
        const samples = decoded.getChannelData(0).subarray(0,240000);
        let bytes = "";
        for (const sample of samples) {
          const x = Math.round(Math.max(-1,Math.min(1,sample))*32767);
          bytes += String.fromCharCode(x & 255,(x >> 8) & 255);
        }
        await api.put(path,{samples:btoa(bytes),continuation:words.trim()});
      }
      setMessage(remove ? "Clip removed." : "Song saved for Sing & Recall.");
    } catch { setMessage("Could not update this clip. Use a supported audio file under 10 MB and check your connection."); }
    finally { setBusy(false); }
  }

  return <details><summary>Sing & Recall · optional song clip</summary>
    <fieldset disabled={busy}>
      <p>Use a recording you have permission to share. Only the first 15 seconds play. Choose a clip ending just before the words to recall.</p>
      <label>Song clip<input type="file" accept="audio/*" onChange={e=>setFile(e.target.files?.[0])} /></label>
      <label>Next words<input maxLength={160} value={words} onChange={e=>setWords(e.target.value)} /></label>
      <button type="button" disabled={!file || !words.trim()} onClick={()=>save(false)}>Save clip</button>
      <button type="button" onClick={()=>save(true)}>Remove clip</button>
      <p role="status">{message}</p>
    </fieldset>
  </details>;
}

export function Listen({ id, onEnd }: { id: string; onEnd: () => void }) {
  const {t}=usePatient();
  const audio = useRef<AudioContext | null>(null);
  const [message,setMessage] = useState("");
  const [playing,setPlaying] = useState(false);
  const [paused,setPaused] = useState(false);
  function stop(){
    void audio.current?.close();
    audio.current=null;
    setPlaying(false);
    setPaused(false);
  }
  useEffect(()=>{
    window.addEventListener("nivara-stop-audio",stop);
    return ()=>{
      window.removeEventListener("nivara-stop-audio",stop);
      void audio.current?.close(); audio.current=null;
    };
  },[]);
  async function play() {
    window.speechSynthesis?.cancel();
    window.dispatchEvent(new Event("nivara-stop-audio"));
    setPlaying(true);
    setMessage("");
    try {
      const context = audio.current ??= new AudioContext();
      await context.resume();
      const clip = await api.get<{samples:string}>("/api/me/songs/"+id);
      if (context !== audio.current) return;
      const binary = atob(clip.samples);
      const pcm = new DataView(Uint8Array.from(binary,c=>c.charCodeAt(0)).buffer);
      const buffer = context.createBuffer(1,binary.length/2,16000);
      const channel = buffer.getChannelData(0);
      for(let i=0;i<channel.length;i++) channel[i] = pcm.getInt16(i*2,true)/32768;
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.connect(context.destination);
      source.onended = () => { if(context===audio.current){stop();onEnd();} };
      source.start();
    } catch {
      setPlaying(false);
      setMessage(t("Try again"));
    }
  }
  return <><button onClick={playing ? stop : play}>{t(playing ? "Stop" : "Listen")}</button>
    {playing && <button onClick={async()=>{
      const ctx=audio.current;
      if(!ctx)return;
      try {
        if(paused) await ctx.resume(); else await ctx.suspend();
        if(ctx===audio.current)setPaused(!paused);
      } catch {setMessage(t("Try again"));}
    }}>{t(paused?"Resume":"Pause")}</button>}
    <p role="status">{message}</p></>;
}
