import { LanguagePicker } from "./patientPreferences";
import { useGuide, usePatient } from "./usePatient";
import { MatchIt } from "./MatchIt";
import { Listen } from "../components/SongClip";
import { MemoryGallery, type Entry } from "./MemoryGallery";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Layers, CalendarDays, Grid2X2, Users, Shapes, Mic, Lightbulb, Check, Leaf, Sparkles, RotateCcw } from "lucide-react";
import { api, ApiError, errorMessage } from "../api/client";
import { AssistantApi } from "../api/endpoints";
import { GamePhoto } from "../components/GamePhoto";
import { useRecorder } from "../hooks/useRecorder";

interface Level { number: number; mode: string; need: string }
interface Game { code: string; name: string; levels: Level[] }
interface Pick { code: string; difficulty: number; reason: string }
interface Choice { label: string; photo?: string }
interface Round {
  id: string; code: string; difficulty: number; revision: number; index: number; total: number;
  question: { prompt: string; photo?: string; song?: string; choices: Choice[] };
  used: number[]; feedback: string; hint?: { level: number; text: string; highlight: number[] };
  status: "PLAYING" | "ABANDONED" | "COMPLETED"; score: number;
}
type Move = { type: "skip" | "answer" | "hint" | "stop"; choice?: number; second?: number; spoken?: string };
const base = "/api/me/games";
const descriptions:Record<string,string> = {
  MEMORY_MATCH:"Find picture pairs", MEMORY_TIMELINE:"Put life events in order",
  REVEAL_REMEMBER:"Uncover a photo", FAMILY_RECOGNITION:"Meet familiar faces",
  MATCH_IT:"Collect what you need", SPEAK_RECALL:"Talk about a memory",
};
const moods:Record<string,string> = {
  REVEAL_REMEMBER:"A gentle start", FAMILY_RECOGNITION:"See my family",
  MEMORY_MATCH:"Feeling energetic", SPEAK_RECALL:"I’d like to talk",
  MEMORY_TIMELINE:"Revisit a story", MATCH_IT:"Something simple",
};
const icons: Record<string, typeof Leaf> = {
  MEMORY_MATCH: Layers, MEMORY_TIMELINE: CalendarDays, REVEAL_REMEMBER: Grid2X2,
  FAMILY_RECOGNITION: Users, MATCH_IT: Shapes, SPEAK_RECALL: Mic,
};

function Picture({ id, onLoad }: { id: string; onLoad?: () => void }) {
  return <GamePhoto key={id} path={"/api/me/photos/" + id} onLoad={onLoad} />;
}

function PhotoTalk({entry,skip,end,paused}:{entry:Entry;paused:boolean;skip:()=>void;end:()=>void}) {
  const conversation = useRef("");
  const [draft,setDraft] = useState("");
  const [reply,setReply] = useState("");
  const [problem,setProblem] = useState("");
  const [waiting,setWaiting] = useState(false);
  const {locale:language,t}=usePatient();
  const prompt=t("What does this photo bring to mind?");
  useGuide(paused ? "" : reply || prompt);
  async function session(){
    if(!conversation.current) conversation.current=(await AssistantApi.start()).uuid;
    return conversation.current;
  }
  const mic=useRecorder(30,async recording=>{
    setWaiting(true);setProblem("");
    try {setDraft((await AssistantApi.transcribe(await session(),recording.blob,recording.fileName)).transcript);}
    catch {setProblem(t("Voice unavailable"));}
    finally {setWaiting(false);}
  });
  const cancel=mic.cancel;
  useEffect(()=>{if(paused)cancel();},[paused,cancel]);
  async function share(){
    setWaiting(true);setProblem("");
    try {
      const result=await AssistantApi.send(await session(), "Photo from my memory book: "+entry.label+
        ". Please respond gently in "+language+" without testing me or assuming details. My thoughts: "+draft.trim());
      setReply(result.reply.content);setDraft("");
    } catch {setProblem(t("Could not send"));}
    finally {setWaiting(false);}
  }
  useEffect(()=>()=>window.speechSynthesis?.cancel(),[]);
  return <>
    <LanguagePicker/>
    <Picture id={entry.id} /><h3>{entry.label}</h3>
    <p aria-live="polite">{reply || prompt}</p>
    {window.speechSynthesis && <button onClick={()=>{
      const voice=new SpeechSynthesisUtterance(reply || prompt);voice.lang=language;
      speechSynthesis.cancel();speechSynthesis.speak(voice);
    }}>{t("Listen")}</button>}
    <button disabled={waiting || mic.state==="requesting"} onClick={()=>mic.state==="recording" ? mic.stop() : mic.start()}><Mic/>{t(mic.state==="recording"?"Stop":"Tap to speak")}</button>
    <label>{t("Your message")}<input value={draft} onChange={e=>setDraft(e.target.value)} maxLength={1000} disabled={waiting}/></label>
    {(mic.error || problem) && <p role="alert">{mic.error ? t("Voice unavailable") : problem}</p>}
    <button className="suggest" disabled={waiting || !draft.trim() || mic.state!=="idle"} onClick={share}>{t(waiting?"Loading…":"Send")}</button>
    <div className="mood-list"><button onClick={skip}>{t("Skip")}</button><button onClick={end}>{t("End early")}</button></div>
  </>;
}

function Speak({ round, submit,paused }: { paused:boolean;round: Round; submit: (move: Move) => void }) {
  const {t}=usePatient();
  const [text, setText] = useState("");
  const [note, setNote] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const conversation = useRef("");
  const recall = round.difficulty === 4;
  useEffect(() => {
    if (paused || !recall || !loaded) return;
    const timer = setTimeout(() => setHidden(true), 5000);
    return () => clearTimeout(timer);
  }, [recall, loaded,paused]);
  const mic = useRecorder(15, async recording => {
    setReviewing(true);
    try {
      if (!conversation.current) conversation.current = (await AssistantApi.start()).uuid;
      const result = await AssistantApi.transcribe(conversation.current, recording.blob, recording.fileName);
      setText(result.transcript);
      setNote(t("Check answer"));
    } catch { setNote(t("Voice unavailable")); }
    finally { setReviewing(false); }
  });
  const cancel=mic.cancel;
  useEffect(()=>{if(paused)cancel();},[paused,cancel]);
  return <>
    {!paused && round.question.song && <Listen id={round.question.song} onEnd={() => setHidden(true)} />}
    {round.question.photo && !hidden && <Picture id={round.question.photo} onLoad={() => setLoaded(true)} />}
    {round.question.song && !hidden ? <p>{t("Listen, then continue the song")}</p> : recall && !hidden ? <p>{t("Look at the pictures")}</p> : <>

      <button disabled={reviewing || mic.state === "requesting"} onClick={() => mic.state === "recording" ? mic.stop() : mic.start()}>
        <Mic /> {t(mic.state === "recording" ? "Stop" : reviewing ? "Loading…" : "Tap to speak")}
      </button>
      <p role="status">{mic.error ? t("Voice unavailable") : note}</p>
      <label>{t("Your answer")}<input value={text} maxLength={500} onChange={e => setText(e.target.value)} /></label>
      <button className="btn btn-primary" disabled={!text.trim() || reviewing || mic.state !== "idle"}
        onClick={() => submit({type:"answer",spoken:text})}>{t("Check answer")}</button>
    </>}
  </>;
}

function Reveal({ round }: { round: Round }) {
  const {t}=usePatient();
  const [opened, setOpened] = useState<number[]>([]);
  const cells = [2,6,4,7,8,1,3,0,5];
  const covered = [0,3,5,8][round.difficulty] - (round.hint?.level ?? 0) * 3;
  const remaining = cells.flatMap((rank,i)=>rank<covered && !opened.includes(i) ? [i] : []);
  return <><div className="tile-photo">
    <Picture id={round.question.photo!} />
    <div>{cells.map((rank, i) => rank < covered && !opened.includes(i)
      ? <button key={i} aria-label={t("Reveal more")+" " + (i+1)} onClick={() => setOpened(old => [...old,i])}><Leaf /></button>
      : <span key={i} />)}</div>
  </div>
  <div className="reveal-controls">
    <span>{9-remaining.length} / 9</span>
    {remaining.length>0 && <button onClick={()=>setOpened([...opened,remaining[0]])}>{t("Reveal more")}</button>}
    {opened.length>0 && <button onClick={()=>setOpened([])}>{t("Start again")}</button>}
  </div></>;
}

function Board({ round, submit, pending,paused }: {paused:boolean; round: Round; submit: (move: Move) => void; pending?: Move }) {
  const {t}=usePatient();
  const [selection, setSelection] = useState<{index: number; revision: number}>();
  const first = selection?.revision === round.revision ? selection.index : undefined;
  const second = pending?.second;
  const pair = round.code === "MEMORY_MATCH";
  const [preview,setPreview] = useState(pair);
  const [loaded,setLoaded] = useState(0);
  useEffect(()=>{
    if (!preview || paused) return;
    const timer = setTimeout(()=>setPreview(false),loaded >= round.question.choices.length ? 2800 : 8000);
    return ()=>clearTimeout(timer);
  },[paused,preview,loaded,round.question.choices.length]);
  const timeline = round.code === "MEMORY_TIMELINE";
  function select(i: number) {
    if (!pair) return submit({type:"answer",choice:i});
    if (first === undefined) { setSelection({index:i, revision:round.revision}); return; }
    if (first === i || second !== undefined) return;
    setSelection(undefined);
    submit({type:"answer",choice:first,second:i});
  }
  return <>
    {pair && <p role="status">{t(preview ? "Look at the pictures" : first!==undefined ? "Choose a second card." : "Take your time.")}</p>}
    <div className={pair ? "pairs board-"+round.question.choices.length : timeline ? "sequence" : "options"}>
    {round.question.choices.map((option,i) => {
      const used = round.used.includes(i);
      const chosen = i===pending?.choice || i===second;
      const highlight = round.hint?.highlight.includes(i);
      const face = !pair || preview || highlight || used || i===first || chosen;
      return <button key={i} className={"game-answer" + (used ? " found" : "") + (highlight ? " guided" : "") + (chosen ? " picked" : "")}
        disabled={preview || used || (pair && first===i)} onClick={() => select(i)}
        aria-label={t(option.label) || (t(used ? "Done" : "Picture")+" ") + (i+1)} aria-pressed={pair ? face : undefined}>
        {pair && !face && <Leaf aria-hidden="true" />}
        {option.photo && <span hidden={!face}><Picture id={option.photo} onLoad={pair ? ()=>setLoaded(n=>n+1) : undefined} /></span>}
        {t(option.label)}
        {used && <b>{timeline ? round.used.indexOf(i)+1 : <Check />}</b>}
      </button>;
    })}
  </div></>;
}

export function PatientGames({ initialCode, recommended, resting, onFinish, onStart }: {
  initialCode?: string; recommended?:number; resting: boolean; onFinish: (completedCode?:string) => void; onStart: () => void;
}) {
  const {t,prefs}=usePatient();
  const [paused,pause]=useState(false);
  const [games, setGames] = useState<Game[]>([]);
  const [game, setGame] = useState<Game>();
  const [round, setRound] = useState<Round>();
  const [pick, setPick] = useState<Pick>();
  const [choosing,setChoosing] = useState(false);
  const [explore,setExplore] = useState(false);
  const [topic,setTopic] = useState<Entry>();
  const [topics,setTopics] = useState<Entry[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState<Move>();
  const [refresh, setRefresh] = useState(0);
  const top = useRef<HTMLDivElement>(null);
  const [notice, setNotice] = useState("");
  const [retryAction, setRetryAction] = useState<() => void>();
  const [blocked, setBlocked] = useState("");
  const initial=useRef(initialCode);
  const [matchLevel,setMatchLevel]=useState(0);
  const live=useRef(false);
  const active=useRef<Round | undefined>(undefined);
  function closeSession() {
    const current=active.current;
    active.current=undefined;
    if(current?.status==="PLAYING") void api.post(base+"/sessions/"+current.id,{type:"stop",revision:current.revision}).catch(()=>{});
  }
  useEffect(()=>{
    live.current=true;
    return ()=>{live.current=false;closeSession();window.speechSynthesis?.cancel();};
  },[]);
  const raw=round?.question?.prompt || "";
  const prompt=raw.startsWith("How is ") ? raw.slice(7,-" related to you?".length)+" · "+t("Relation") :
    raw.startsWith("Where do you keep your ") ? raw.slice("Where do you keep your ".length,-1)+" · "+t("Where") :
    raw.startsWith("I keep my ") ? raw.slice(10,-5)+" · "+t("Where") : t(raw);
  const hintText=round?.hint?.text || "";
  const clue=prefs.language==="en" || !hintText ? hintText :
    round?.code==="MEMORY_MATCH" ? t(["","First hidden card","Highlighted card","Highlighted pair"][round.hint!.level]) :
    t("Hint")+" · "+hintText.replace(/^(Look for an event from |Look for |It begins with |It starts with |Try )/,"");
  useGuide(paused || matchLevel || topic ? "" : clue || prompt || t(game?.name || "Games"));
  const selectedCode = game?.code;
  useEffect(() => {
    top.current?.scrollIntoView({block:"start"});
  }, [matchLevel, explore, selectedCode, round?.id, round?.index, round?.status]);


  useEffect(() => {
    if (round) return;
    let current = true;
    api.get<Game[]>(base+"/library").then(data => {
      if (!current) return;
      const catalog=data.map(g=>g.code==="MATCH_IT" ? {...g,levels:["Find 2 of 4","Find 3 of 5","Find 3 of 8"].map((mode,i)=>({number:i+1,mode,need:""}))} : g);
      setGames(catalog);
      const requested=initial.current;
      initial.current=undefined;
      setGame(old => catalog.find(g => g.code===(requested ?? old?.code)));
      setError("");
    }).catch(() => { if (current) setError("Could not load your games."); });
    return () => { current=false; };
  },[round,refresh]);

  async function run(fn: () => Promise<void>, label = "Finding a game…") {
    if (busy) return;
    setNotice(label);
    setBlocked("");
    setRetryAction(undefined);
    setBusy(true);
    setError("");
    try { await fn(); }
    catch (e) {
      const expired = e instanceof ApiError && [404,409].includes(e.status);
      setError(expired ? "This round is no longer available. Choose another game." :
        errorMessage(e, "No response from the game. Check your connection and retry."));
      setRetry(undefined);
      if (!expired) setRetryAction(() => () => void run(fn,label));
    }
    finally { setBusy(false); setNotice(""); }
  }

  function start(g: Game, difficulty: number) {
    if (resting) return;
    if (g.code==="MATCH_IT") {
      onStart();setGame(g);setMatchLevel(difficulty);setPick(undefined);return;
    }
    void run(async () => {
      const data = await api.post<Round>(base+"/sessions",{code:g.code,difficulty});
      active.current=data;
      if(!live.current){closeSession();return;}
      onStart();
      setGame(g); setRound(data); setPick(undefined); setRetry(undefined);
    }, "Opening "+g.name+"…");
  }
  function send(move: Move) {
    if (!round || busy) return;
    void run(async () => {
      setRetry(move);
      const data = await api.post<Round>(base+"/sessions/"+round.id,{...move,revision:round.revision});
      active.current=data;
      if(!live.current) closeSession();
      if(data.status!=="PLAYING") onFinish(data.status==="COMPLETED" ? data.code : undefined);
      if (move.type==="answer") {
        const advanced = data.index > round.index;
        setNotice(advanced ? "Well done!" : data.feedback || "Try another answer.");
        await new Promise(resolve => setTimeout(resolve,advanced ? 400 : round.code==="MEMORY_MATCH" ? 1100 : 750));
      }
      setRetry(undefined);
      setRound(data);
    }, move.type==="answer" ? "Checking answer…" : move.type==="hint" ? "Getting a hint…" : "Saving your round…");
  }

  function back() {
    pause(false);closeSession();setMatchLevel(0);
    setChoosing(false); setExplore(false); setTopic(undefined);
    if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
    setBlocked(""); setRetryAction(undefined);
    setRound(undefined); setGame(undefined); setRetry(undefined); setError(""); setPick(undefined);
  }
  const suggested = games.find(g => g.code===pick?.code);
  const pair = round?.code==="MEMORY_MATCH";
  const playing=round?.status==="PLAYING";
  if (resting && (!round || round.status === "PLAYING")) return null;
  return <div className="play" ref={top}>
    {error && <div className="game-notice game-error" role="alert">{prefs.language==="en"?error:t("Try again")}
      {retryAction && <button onClick={retryAction}>{t("Retry")}</button>}
      <button onClick={() => { back(); setRefresh(x=>x+1); }}>{t(game ? "All games" : "Retry")}</button>
    </div>}
    {!error && (notice || blocked) && <div className="game-notice" role="status">{blocked ? (prefs.language==="en"?blocked:t("No memories here yet.")) : notice==="Well done!" ? t(notice) : t("Loading…")}
      {blocked && <button onClick={() => setBlocked("")}>{t("Dismiss")}</button>}
    </div>}
    {(playing || matchLevel>0 || topic) && <div className="round-actions">
      <button disabled={busy} aria-pressed={paused} onClick={()=>{window.speechSynthesis?.cancel();pause(!paused);}}>{t(paused?"Resume":"Pause")}</button>
      {playing && !paused && <button disabled={busy} onClick={()=>send({type:"skip"})}>{t("Skip")}</button>}
      {paused && <button onClick={()=>{if(playing)send({type:"stop"});else {back();onFinish();}pause(false);}}>{t("End early")}</button>}
    </div>}
    <fieldset hidden={paused} disabled={busy || paused} className="play-body">
    {!game ? <>
      {!games.length && !error && <p role="status">{t("Loading…")}</p>}
      {games.some(g=>g.levels.some(l=>!l.need)) &&
        <button className="suggest" aria-expanded={choosing} onClick={() => {setChoosing(!choosing);setPick(undefined);}}><Sparkles />{t(choosing ? "All games" : "Suggest a game")}</button>}
      {choosing && <><h2>{t("How are you feeling?")}</h2>
        <div className="mood-list">{games.map(g=>{
          const level=g.levels.find(l=>!l.need);
          return level && <button key={g.code} onClick={()=>{setChoosing(false); setPick({code:g.code,difficulty:level.number,reason:descriptions[g.code]});}}>{t(moods[g.code])}</button>;
        })}</div>
        <button onClick={()=>run(async()=>{setPick(await api.post<Pick>(base+"/library/recommendations"));setChoosing(false);})}>{t("Use my recent games")}</button></>}
      {pick && suggested && <div className="card"><p>{t(descriptions[suggested.code])}</p>
        <button onClick={() => start(suggested,pick.difficulty)}>{t("Play")} {t(suggested.name)} · {t("Level")} {pick.difficulty}</button></div>}
      {!choosing && <div className="game-grid">{games.map(g => {
        const Icon = icons[g.code] ?? Leaf;
        return <button key={g.code} aria-label={t(g.name)} onClick={() => {setGame(g);setError("");setRetryAction(undefined);}}><Icon />
          <span>{t(g.name)}<small>{t(g.levels.some(l=>!l.need) ? descriptions[g.code] : "No memories here yet.")}</small></span></button>;
      })}</div>}
    </> : !round ? <>
      <button className="back-games" onClick={()=>{back();if(topic || matchLevel)onFinish();}}><ArrowLeft /> {t("All games")}</button>
      <h2>{t(game.name)}</h2>
      {["FAMILY_RECOGNITION","MEMORY_TIMELINE"].includes(game.code) &&
        <button className="suggest" onClick={()=>{if(explore)window.speechSynthesis?.cancel();setExplore(!explore);}}>
          {t(game.code==="MEMORY_TIMELINE" ? explore ? "Arrange memories" : "Explore memories" : explore ? "Choose a level" : "My family")}
        </button>}
      {game.code==="SPEAK_RECALL" && !explore && <button className="suggest" onClick={()=>run(async()=>{
        const photos=(await api.get<Entry[]>(base+"/gallery")).filter(e=>e.photo);
        if (!photos.length) {setBlocked(t("No memories here yet.")); return;}
        onStart();
        setTopics(photos);setTopic(photos.find(e=>e.kind==="place") ?? photos[0]);setExplore(true);
      })}>{t("Talk about a photo")}</button>}
      {matchLevel ? <MatchIt paused={paused} level={matchLevel} finish={completed=>{back();onFinish(completed ? "MATCH_IT" : undefined);}}/> : explore ?
        topic ? <PhotoTalk paused={paused} key={topic.id} entry={topic} skip={()=>setTopic(topics[(topics.indexOf(topic)+1)%topics.length])} end={()=>{back();onFinish();}} /> :
        <MemoryGallery kind={game.code==="MEMORY_TIMELINE" ? "event" : "person"} /> : <>
        <p>{t(game.code==="MEMORY_TIMELINE" ? "Arrange memories" : "Choose a level")}</p>
        {game.levels.map(l => <div key={l.number}>
          <button className={l.need ? "needs-content" : "ready-level"} onClick={() => l.need ? setBlocked(l.need) : start(game,l.number)}><strong>{t("Level")} {l.number}</strong> {t(l.mode)}{initialCode===game.code && recommended===l.number && !l.need && <small>{t("For you")}</small>}{l.need && <small>{t("Help")}</small>}</button>
        </div>)}
      </>}
    </> : round.status!=="PLAYING" ? <>
      <h2>{t(round.status==="COMPLETED" ? "Well done!" : "Thanks for playing")}</h2>

      {!resting && <>
        <button onClick={back}>{t("All games")}</button>
        <button onClick={() => start(game,round.difficulty)}><RotateCcw />{t("Play again")}</button>
      </>}
    </> : <>
      <div className="round-head"><div><h2>{t(game.name)}</h2>
      <p>{t("Level")} {round.difficulty} · {pair ? round.index+" / "+round.total+" "+t("Pairs") : (round.index+1)+" / "+round.total}</p></div>
      <button className="back-games" onClick={() => send({type:"stop"})}>{t("End early")}</button></div>
      <progress aria-label={t("Games")} value={round.index+(pair?0:1)} max={round.total} />
      <h3>{prompt}</h3>
      <p role="status" key={round.revision}>{round.feedback && t(round.feedback==="Well done!"?"Well done!":"Take your time.")}</p>
      {round.code==="SPEAK_RECALL" ? <Speak paused={paused} key={round.index} round={round} submit={send} /> : <>
        {round.code==="REVEAL_REMEMBER" ? <Reveal key={round.index} round={round} /> :
          round.question.photo && <Picture id={round.question.photo} />}
        <Board paused={paused} key={pair ? round.id : round.index} round={round} submit={send} pending={retry} />
      </>}
      {round.hint && <p role="status" className="clue">{clue}</p>}
      {(round.hint?.level ?? 0)<3 && <button className="hint" onClick={() => send({type:"hint"})}><Lightbulb />{t("Give me a hint")}</button>}
    </>}
    </fieldset>
  </div>;
}
