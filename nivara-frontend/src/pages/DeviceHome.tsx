import { Accessibility, LanguagePicker, Preferences } from "./patientPreferences";
import { Users, Music, Smile, Coffee, Moon, Sparkles, ChevronRight } from "lucide-react";
import { usePatient, useGuide, titles } from "./usePatient";
import { Brand } from "../components/Brand";
import { Check, CircleCheck, GlassWater } from "lucide-react";
import { Gamepad2, CalendarDays, MessagesSquare, RefreshCw, Bell, House, Images, CircleHelp, Settings, ChevronLeft, UserRound, HeartHandshake } from "lucide-react";
import { watchConnection } from "../browserSupport";
import { PushControl } from "../components/PushControl";
import { MemoryGallery } from "./MemoryGallery";
import { PatientGames } from "./PatientGames";
import { DailyPlan } from "./DailyPlan";
import { useCallback, useEffect, useRef, useState } from "react";
import { api, ApiError, errorMessage, setAuthToken } from "../api/client";
import type { PatientResponseType, ReminderOccurrenceResponse as Activity, TokenResponse } from "../types/api";
import { ConversationPanel } from "./AssistantPage";
import "./device.css";

const key = "nivara.device";
const localServer = import.meta.env.DEV && ["localhost","127.0.0.1"].includes(location.hostname)
  && (import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8080").replace(/\/$/, "") === "http://localhost:8080";
const care = "/api/me/daily-care";
interface Profile { fullName: string; preferredName: string | null; timezone: string }
interface Pairing { deviceUuid: string; deviceSecret: string; token: TokenResponse }

export function DeviceHome({ storage = localStorage }: { storage?: Storage }) {
  return <Preferences storage={storage}><PatientHome storage={storage}/></Preferences>;
}

function PatientHome({storage}:{storage:Storage}) {
  const {t,prefs,locale}=usePatient();
  const [more,setMore]=useState(false);
  const [mood,setMood]=useState("");
  const [recent,setRecent]=useState<{code:string;difficulty:number}>();
  const [available,setAvailable]=useState<string[]>([]);
  const [profile, setProfile] = useState<Profile>();
  const demo = localServer && ["Lakshmi Rao","Arun Demo","Mira Demo"].includes(profile?.fullName ?? "");
  const [now, setNow] = useState(Date.now);
  const breakKey = "nivara.break." + (JSON.parse(storage.getItem(key) || "{}").deviceUuid ?? "");
  const [until, setUntil] = useState(() => Number(storage.getItem(breakKey)) || 0);
  useEffect(() => {
    const sync = () => {
      setUntil(Number(storage.getItem(breakKey)) || 0);
      setNow(Date.now());
    };
    sync();
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [breakKey, storage]);
  useEffect(()=>{const timer=setInterval(()=>setNow(Date.now()),15000);return ()=>clearInterval(timer);},[]);
  const remaining = Math.max(0, Math.ceil((until - now) / 1000));
  const resting = !demo && remaining > 0;
  function clearDemoBreak() {
    if (!demo) return;
    setUntil(0);
    storage.removeItem(breakKey);
  }
  useEffect(() => {
    if (!resting) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [resting]);
  const day = new Intl.DateTimeFormat("en-CA",{timeZone:profile?.timezone}).format(now);
  const planKey = breakKey+".plan."+day;
  const [checks,setChecks] = useState<string[]>([]);
  useEffect(()=>{
    const read=()=>setChecks(JSON.parse(storage.getItem(planKey) || "[]"));
    read();
    window.addEventListener("storage",read);
    return ()=>window.removeEventListener("storage",read);
  },[planKey,storage]);
  function checkTask(id:string,complete=false) {
    const saved:string[]=JSON.parse(storage.getItem(planKey) || "[]");
    const next=saved.includes(id) ? complete ? saved : saved.filter(x=>x!==id) : [...saved,id];
    storage.setItem(planKey,JSON.stringify(next));
    setChecks(next);
  }
  function startBreak(completedCode?:string) {
    if(completedCode) checkTask(completedCode,true);
    setRecent(undefined);
    const end = Date.now() + 120000;
    setNow(Date.now());
    setUntil(end);
    storage.setItem(breakKey, String(end));
  }
  const [items, setItems] = useState<Activity[]>([]);
  const [code, setCode] = useState("");
  const [message, setMessage] = useState("");
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [page, setPage] = useState("Today");
  const [launch,setLaunch] = useState<{code?:string;level?:number;version:number}>({version:0});
  function go(next: string,code?:string,recommended?:number) {
    window.speechSynthesis?.cancel();
    if(next==="Games") setLaunch(old=>({code,level:recommended,version:old.version+1}));
    setMessage("");
    setPage(next);
    window.scrollTo(0, 0);
  }
  const [paired, setPaired] = useState(() => !!storage.getItem(key));
  const expires = useRef(0);
  const pending = useRef(false);
  const revision = useRef(0);

  function forget() {
    setRecent(undefined);setMood("");
    storage.removeItem(key);
    void navigator.serviceWorker?.getRegistration("/me").then(r => r?.pushManager.getSubscription()).then(s => s?.unsubscribe()).finally(() => location.reload());
    if (!navigator.serviceWorker) location.reload();
  }

  const refresh = useCallback(async () => {
    if (pending.current) return;
    const saved = storage.getItem(key);
    if (!saved) return;
    pending.current = true;
    const version = revision.current;
    try {
      if (expires.current <= Date.now() + 30000) {
        setAuthToken(null);
        const token = await api.post<TokenResponse>("/api/auth/device/token", JSON.parse(saved));
        setAuthToken(token.accessToken);
        expires.current = Date.parse(token.expiresAt);
      }
      const patient = await api.get<Profile>("/api/me/patient");
      const rows = await api.get<Activity[]>(care);
      setProfile(patient);
      setNow(Date.now());
      if (version === revision.current) setItems(rows);
      setProblem("");
    } catch (error) {
      if (error instanceof ApiError && [401, 403].includes(error.status)) {
        storage.removeItem(key);
        setAuthToken(null);
        setProfile(undefined);
        setItems([]);
        setPaired(false);
        setSigningOut(false);
        setMessage("");
        setRecent(undefined);setMood("");setPage("Today");
        expires.current = 0;
        setProblem("This device has lost access. Ask for a new pairing code.");
      } else setProblem("Could not update your activities. Check your connection and try again.");
    } finally { pending.current = false; }
  }, [storage]);

  useEffect(() => {
    if (!paired) return;
    const initial = setTimeout(refresh, 0);
    const timer = setInterval(refresh, 10000);
    const changed = (e: StorageEvent) => { if (!e.key || e.key === key) location.reload(); };
    window.addEventListener("storage", changed);
    const unwatch = watchConnection(window, refresh, () => setProblem("You’re offline. Reconnect to save responses."));
    return () => {
      clearTimeout(initial);
      clearInterval(timer);
      window.removeEventListener("storage", changed);
      unwatch();
    };
  }, [paired, refresh]);

  async function pair() {
    setBusy(true);
    try {
      const { deviceUuid, deviceSecret, token } = await api.post<Pairing>("/api/auth/device/pair", { code });
      storage.setItem(key, JSON.stringify({ deviceUuid, deviceSecret }));
      setAuthToken(token.accessToken);
      expires.current = Date.parse(token.expiresAt);
      setCode("");
      setProblem("");
      setPaired(true);
    } catch (e) {
      setProblem(e instanceof ApiError && e.status === 400 ? "Invalid or expired code. Ask for a new one." : errorMessage(e, "Could not connect. Check your connection and browser storage."));
    } finally { setBusy(false); }
  }

  async function answer(item: Activity, responseType: PatientResponseType) {
    setBusy(true);
    setMessage("");
    try {
      const updated = await api.post<Activity>(care + "/" + item.uuid + "/respond", { responseType });
      revision.current++;
      setItems(rows => rows.map(row => row.uuid === item.uuid ? updated : row));
      setMessage({ TAKEN: "Done", REMIND_LATER: "Postponed", NEED_HELP: "Help requested" }[responseType]);
    } catch {
      setMessage("Could not send");
      await refresh();
    } finally { setBusy(false); }
  }

  async function requestHelp() {
    setMessage("");
    setBusy(true);
    try {
      await api.post("/api/me/help", {});
      setMessage("Help sent");
    } catch {
      setMessage("Could not send");
    } finally { setBusy(false); }
  }

  const time = (date: number | string) => new Date(date).toLocaleTimeString(locale, { timeZone: profile?.timezone, hour: "numeric", minute: "2-digit" });
  const hour = Number(new Date(now).toLocaleString("en-GB", {timeZone: profile?.timezone, hour: "2-digit", hourCycle:"h23"}));
  const tabs = [{name:"Today", icon: House}, {name:"Today’s plan", icon: CalendarDays}, {name:"Games", icon: Gamepad2}, {name:"Memories", icon: Images}, {name:"Help", icon: CircleHelp}];
  const waiting = (a: Activity) => a.responseType === "REMIND_LATER" && a.notifiedAt === a.respondedAt && !a.escalated;
  const active = items.filter(a => a.responseStatus !== "COMPLETED" && a.responseType !== "NEED_HELP" && !waiting(a))
    .sort((a,b) => Date.parse(a.scheduledAt) - Date.parse(b.scheduledAt));
  const due = active.filter(a => Date.parse(a.scheduledAt) <= now);
  const greeting=t(hour<12?"Good morning":hour<17?"Good afternoon":"Good evening");
  const names:Record<string,string>={"Today’s plan":"My routine",Assistant:"Talk to Nivaara",Family:"My family",Music:"My music"};
  const pageTitle=t(names[page] ?? page);
  useEffect(()=>{
    if (!paired || !profile?.fullName || page!=="Today") return;
    let current=true;
    api.get<{code:string;levels:{need:string}[]}[]>("/api/me/games/library").then(games=>{
      if(current) setAvailable(games.filter(g=>g.code==="MATCH_IT" || g.levels.some(l=>!l.need)).map(g=>g.code));
    }).catch(()=>{if(current)setAvailable([]);});
    return ()=>{current=false;};
  },[page,paired,profile?.fullName]);
  const preferred=mood==="Tired" ? ["REVEAL_REMEMBER","MATCH_IT"] :
    mood==="Happy" ? [prefs.favourite,"MEMORY_MATCH"] :
    [prefs.favourite,recent?.code,mood==="Calm" ? "MEMORY_TIMELINE" : "FAMILY_RECOGNITION"];
  const choice=preferred.find(code=>code && available.includes(code)) || available[0];
  const level=mood==="Tired" || prefs.simple || !recent || recent.code!==choice ? 1 : recent.difficulty;
  useGuide(!profile || page==="Games" ? "" : page==="Today" ? greeting+", "+(profile.preferredName || profile.fullName)+". "+t("How are you feeling?") : pageTitle);
  async function checkMood(name:string) {
    setMood(mood===name?"":name);
    if(!recent && name!==mood) {
      try {setRecent(await api.post<{code:string;difficulty:number}>("/api/me/games/library/recommendations"));}
      catch { /* The local suggestion is available even without history. */ }
    }
  }
  function activity(item: Activity) {
    const ready = due.includes(item);
    const state = item.responseStatus === "COMPLETED" ? "Done" : item.responseType === "NEED_HELP" ? "Help requested" :
      waiting(item) ? "Postponed" : ready ? "Due now" : page === "Today’s plan" ? "Upcoming" : "Next reminder";
    const done = item.responseStatus === "COMPLETED";
    return <section className={done ? "card activity finished" : ready ? "card activity due" : "card activity"} key={item.uuid}>
      <p>{done ? <CircleCheck size={26} /> : <Bell size={22} />} {t(state)} · {time(item.scheduledAt)}</p>
      <h3>{demo ? t(item.reminderTitle) : item.reminderTitle}</h3>
      {ready && <fieldset className="device-actions" disabled={busy}>
        <button className="btn btn-primary" onClick={() => answer(item,"TAKEN")}><Check />{t("Done")}</button>
        {!item.escalated && <button onClick={() => answer(item,"REMIND_LATER")}>{t("Remind me later")}</button>}
        <button onClick={() => answer(item,"NEED_HELP")}>{t("Need help")}</button>
      </fieldset>}
    </section>;
  }

  return <main className={profile ? "device-home paired" : "device-home"} data-home={!!profile && page==="Today"}>
    {profile ? page === "Today" ? <header className="today-banner">
      <div className="patient-tools"><LanguagePicker/><button className="settings-link" onClick={() => go("Settings")}><Settings />{t("Settings")}</button></div>
      <h1>{greeting}, {profile.preferredName || profile.fullName}!</h1>
      <p>{new Date(now).toLocaleDateString(locale, {timeZone:profile.timezone,weekday:"long",day:"numeric",month:"long"})} · {time(now)}</p>
      {demo && <small>{t("Demo Family — Synthetic Data")}</small>}
    </header> : <header className="screen-title"><button onClick={() => go("Today")}><ChevronLeft />{t("Back")}</button><h1>{pageTitle}</h1></header> : <Brand />}
    {problem && <p role="alert">{prefs.language==="en"?problem:t(paired?"Check your connection":"Enter the code from your caregiver.")}</p>}
    {!paired ? <form className="card" onSubmit={e => { e.preventDefault(); void pair(); }}>
      <LanguagePicker/>
      <nav className="role-picker" aria-label="Choose login">
        <a href="/"><HeartHandshake />{t("Caregiver login")}</a>
        <a href="/me" aria-current="page"><UserRound />{t("Patient login")}</a>
      </nav>
      <h2>{t("Connect this device")}</h2>
      <p>{t("Enter the code from your caregiver.")}</p>
      <label>{t("Pairing code")}<input required maxLength={20} value={code} onChange={e => setCode(e.target.value)} /></label>
      <button disabled={busy} className="btn btn-primary">{t("Connect this device")}</button>

    </form> : <>
      <p role="status">{t(message)}</p>
      {profile && <>
        {remaining > 0 && ["Today","Games","Today’s plan"].includes(page) && <section className="card game-rest">
          <h2><GlassWater /> {t("Take a short break")}</h2>
          <p>{t("Drink water or rest comfortably.")}</p>
          {demo && <button onClick={clearDemoBreak}>{t("Dismiss")}</button>}
          {page==="Games" && <button onClick={()=>go("Today’s plan")}>{t("My routine")}</button>}
        </section>}
        {page === "Today" && <>
          <div className="home-summary">
          <button className="care-contact" disabled={busy || message==="Help sent"} onClick={requestHelp}><HeartHandshake/>{t(message==="Help sent" ? message : "Alert my caregiver")}</button>
          {active[0] && activity(active[0])}
          <section className="mood-check">
            <h2>{t("How are you feeling?")}</h2>
            <div>{[["Happy",Smile],["Calm",Coffee],["Tired",Moon]].map(([name,Icon])=>
              <button key={String(name)} aria-pressed={mood===name} onClick={()=>void checkMood(String(name))}><Icon/>{t(String(name))}</button>)}</div>
          </section>
          {!resting && choice && <button className="home-pick" onClick={()=>go("Games",choice,level)}>
            <Sparkles/><span><small>{t("For you")} · {t("Level")} {level}</small>{t(titles[choice])}</span><ChevronRight/>
          </button>}
          </div>
          <div className="home-grid">
            <button disabled={resting} onClick={() => go("Games")}><Gamepad2 />{t("Games")}</button>
            <button onClick={() => go("Today’s plan")}><CalendarDays />{t("My routine")}</button>
            <button onClick={() => go("Family")}><Users />{t("My family")}</button>
            <button onClick={() => go("Music")}><Music />{t("My music")}</button>
            {(!prefs.simple || more) && <>
              <button onClick={() => go("Memories")}><Images />{t("My memories")}</button>
              <button onClick={() => go("Assistant")}><MessagesSquare />{t("Talk to Nivaara")}</button>
            </>}
          </div>
          {prefs.simple && <button className="btn btn-block" aria-expanded={more} onClick={()=>setMore(!more)}>{t("More")}</button>}
        </>}
        {page !== "Today" && page !== "Today’s plan" && page !== "Help" && due.length > 0 &&
          <button className="btn btn-block" onClick={() => go("Today’s plan")}><Bell />{due.length} · {t("Due now")} · {t("Plan")}</button>}
        {page === "Today’s plan" && <DailyPlan items={items} zone={profile.timezone} renderActivity={activity}
          done={checks} toggle={checkTask} play={code=>go("Games",code)} resting={resting} demo={demo}/>}
        {page === "Help" && <>
          <button className="care-contact" disabled={busy} onClick={requestHelp}><HeartHandshake/>{t("Alert my caregiver")}</button>
          {due.map(activity)}
          <button className="btn btn-block" onClick={() => go("Assistant")}>{t("Talk to Nivaara")}</button>
        </>}
        {page === "Assistant" && <ConversationPanel self />}
        {page === "Memories" && <MemoryGallery />}
        {page==="Family" && <MemoryGallery kind="person"/>}
        {page==="Music" && <MemoryGallery kind="music"/>}
        {page==="Settings" && <Accessibility/>}
        {page==="Games" && <PatientGames key={launch.version} initialCode={launch.code} recommended={launch.level} resting={resting} onFinish={startBreak} onStart={clearDemoBreak} />}
        <nav className="patient-nav" aria-label={t("Today")} data-simple={prefs.simple}>
          {tabs.filter(tab=>!prefs.simple || !["Memories","Games"].includes(tab.name)).map(tab => <button key={tab.name} aria-current={page === tab.name ? "page" : undefined} onClick={() => go(tab.name)}><tab.icon />{t(tab.name==="Today’s plan" ? "Plan" : tab.name)}</button>)}
        </nav>
      </>}
      {(!profile || page === "Settings") && <>
      <button className="btn" onClick={() => refresh()}><RefreshCw />{t("Refresh")}</button>
      {profile && <PushControl patient />}
      <div className="device-actions signout">
        {signingOut ? <>
          <p>{t("Pair again to sign in")}</p>
          <button onClick={forget}>{t("Sign out")}</button>
          <button onClick={() => setSigningOut(false)}>{t("Cancel")}</button>
        </> : <button disabled={busy} onClick={() => setSigningOut(true)}>{t("Sign out")}</button>}
      </div>
      </>}
    </>}
  </main>;
}
