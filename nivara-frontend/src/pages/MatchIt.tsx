import { usePatient,useGuide } from "./usePatient";
import { useState } from "react";
import { Check, Lightbulb } from "lucide-react";

const scenes = [
  {title:"Grow a garden", items:["🌱 Seedling","🪴 Flowerpot","💧 Water"]},
  {title:"Write a letter", items:["🖊️ Pen","📄 Paper","✉️ Envelope"]},
  {title:"Make a cup of tea", items:["🫖 Teapot","🍵 Teacup","🍃 Tea leaves"]},
  {title:"Brush your teeth", items:["🪥 Toothbrush","🦷 Toothpaste","🥛 Rinsing glass"]},
  {title:"Play cricket", items:["🏏 Bat","🔴 Cricket ball","🧤 Gloves"]},
  {title:"Play music", items:["🥁 Drum","🎹 Piano","🎸 Guitar"]},
];

function mix<T>(values:T[]) {
  const copy = [...values];
  for (let i=copy.length-1;i>0;i--) {
    const j=Math.floor(Math.random()*(i+1));
    [copy[i],copy[j]]=[copy[j],copy[i]];
  }
  return copy;
}

export function MatchIt({level,finish,paused}:{paused:boolean;level:number;finish:(completed:boolean)=>void}) {
  const {t}=usePatient();
  const [played,setPlayed]=useState(false);
  const [rounds] = useState(()=>mix(scenes).slice(0,3).map(scene=>{
    const answers=mix(scene.items).slice(0,level===1 ? 2 : 3);
    const others=mix(scenes.filter(s=>s!==scene).flatMap(s=>s.items)).slice(0,level===3 ? 5 : 2);
    return {title:scene.title,answers,choices:mix([...answers,...others])};
  }));
  const [index,setIndex]=useState(0);
  const [picked,setPicked]=useState<string[]>([]);
  const [hint,setHint]=useState("");
  const scene=rounds[index];
  const complete=picked.length===scene.answers.length;
  const instruction=complete?t("Well done!"):hint?t("Hint")+" · "+t(hint.slice(hint.indexOf(" ")+1)):t("Collect what you need");
  useGuide(paused?"":t(scene.title)+". "+instruction);
  function next(){
    if(index===rounds.length-1) finish(played || complete);
    else {setPlayed(played || complete);setIndex(index+1);setPicked([]);setHint("");window.scrollTo(0,0);}
  }
  const clue=()=>setHint(scene.answers.find(item=>!picked.includes(item)) ?? "");
  function select(item:string) {
    if(!scene.answers.includes(item)){clue();return;}
    setPicked([...picked,item]); setHint("");
  }
  return <>
    <div className="round-head"><p>{index+1} / {rounds.length}</p>
      <button className="back-games" onClick={()=>finish(false)}>{t("End early")}</button></div>
    <h3>{t(scene.title)}</h3>
    <p role="status">{instruction} · {picked.length} / {scene.answers.length}</p>
    <div className="scene-tray" aria-label={t("Done")}>
      {scene.answers.map((_,i)=><span key={i}>{picked[i]?.split(" ")[0] ?? "·"}</span>)}
    </div>
    <div className="scene-choices">{scene.choices.map(item=>{
      const found=picked.includes(item);
      return <button key={item} disabled={complete || found} aria-pressed={found}
        className={hint===item ? "guided" : ""} onClick={()=>select(item)}>
        <span aria-hidden="true">{item.split(" ")[0]}</span>{t(item.slice(item.indexOf(" ")+1))}
        {found && <Check size={20}/>}
      </button>;
    })}</div>
    {complete ? <button className="suggest" onClick={next}>{t(index===rounds.length-1 ? "Finish game" : "Next activity")}</button> :
      <div className="round-actions"><button className="hint" onClick={clue}><Lightbulb/>{t("Give me a hint")}</button>
      <button onClick={next}>{t("Skip")}</button></div>}
  </>;
}
