import { usePatient } from "./usePatient";
import { Gamepad2 } from "lucide-react";
import type { ReactNode } from "react";
import type { ReminderOccurrenceResponse as Activity } from "../types/api";

const games = [
  ["09:30","Memory Match","MEMORY_MATCH"],
  ["11:00","Reveal & Remember","REVEAL_REMEMBER"],
  ["12:00","Match It","MATCH_IT"],
  ["14:30","Memory Timeline","MEMORY_TIMELINE"],
  ["16:00","Family Member Recognition","FAMILY_RECOGNITION"],
  ["18:30","Speak & Recall","SPEAK_RECALL"],
];
const routine = [
  ["07:00","Freshen up"],["07:30","Breakfast"],["10:30","Take a short break"],
  ["12:30","Lunch"],["13:15","Rest"],["16:30","Tea and a snack"],
  ["19:30","Dinner"],["20:30","Listen to music"],["21:30","Get ready for bed"],
];

export function DailyPlan({items,zone,renderActivity,done,toggle,play,resting,demo}:{
  items:Activity[]; zone:string; renderActivity:(item:Activity)=>ReactNode;
  done:string[]; toggle:(id:string)=>void; play:(code:string)=>void; resting:boolean; demo:boolean;
}) {
  const {t,locale}=usePatient();
  const clock=new Intl.DateTimeFormat("en-GB",{timeZone:zone,hour:"2-digit",minute:"2-digit",hourCycle:"h23"});
  const rows=[...games,...(demo ? routine : [])].map(([time,label,game])=>{
    const id=game || time;
    const checked=done.includes(id);
    const hour=Number(time.slice(0,2));
    return {time,checked,content:<section key={id} className={"plan-row"+(checked?" checked":"")}>
      <label>
        <input type="checkbox" checked={checked} onChange={()=>toggle(id)}/>
        <span><time>{new Date(2000,0,1,hour,Number(time.slice(3))).toLocaleTimeString(locale,{hour:"numeric",minute:"2-digit"})}</time>{t(label)}</span>
      </label>
      {game && <button disabled={resting} aria-label={t("Play")+" "+t(label)} onClick={()=>play(game)}><Gamepad2 size={20}/>{t("Play")}</button>}
    </section>};
  });
  for(const item of items) rows.push({time:clock.format(new Date(item.scheduledAt)),
    checked:item.responseStatus==="COMPLETED",content:<div key={item.uuid}>{renderActivity(item)}</div>});
  rows.sort((a,b)=>a.time.localeCompare(b.time));
  const count=rows.filter(row=>row.checked).length;
  return <>
    <div className="plan-progress"><strong>{t("Done")} · {count} / {rows.length}</strong>
      <progress aria-label={t("Done")} value={count} max={rows.length}/></div>
    {(["Morning","Afternoon","Evening"] as const).map((name,i)=>{
      const group=rows.filter(r=>(r.time<"12:00"?0:r.time<"17:00"?1:2)===i);
      return group.length>0 && <section key={name} className="plan-period"><h2>{t(name)}</h2>
        <div className="schedule">{group.map(r=>r.content)}</div></section>;
    })}
  </>;
}
