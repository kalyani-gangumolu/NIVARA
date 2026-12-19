import { useEffect,useState,type ReactNode } from "react";
import { Languages, Volume2 } from "lucide-react";
import { Context, defaults, names, titles, usePatient, type Prefs } from "./usePatient";
import "./patientAccess.css";

export function Preferences({storage,children}:{storage:Storage;children:ReactNode}){
  const key="nivara.patient.preferences.v1";
  const [prefs,set]=useState<Prefs>(()=>{
    try {
      const saved=JSON.parse(storage.getItem(key) || "{}");
      return {...defaults,...saved,language:Object.hasOwn(names,saved.language)?saved.language:"en"};
    } catch {return defaults;}
  });
  function update(change:Partial<Prefs>) {
    const next={...prefs,...change};
    storage.setItem(key,JSON.stringify(next));set(next);
  }
  useEffect(()=>{
    const root=document.documentElement;
    const before=root.lang;
    root.lang=prefs.language+"-IN";
    root.dataset.patientTheme=prefs.theme;
    root.dataset.patientSize=prefs.size;
    root.dataset.reduceMotion=String(prefs.motion);
    return ()=>{
      root.lang=before;
      delete root.dataset.patientTheme;delete root.dataset.patientSize;delete root.dataset.reduceMotion;
      window.speechSynthesis?.cancel();
    };
  },[prefs]);
  return <Context.Provider value={{prefs,update}}>{children}</Context.Provider>;
}

export function LanguagePicker(){
  const {t,prefs,update}=usePatient();
  return <label className="language-picker"><Languages aria-hidden="true"/>{t("Language")}
    <select value={prefs.language} onChange={e=>update({language:e.target.value as Prefs["language"]})}>
      {Object.entries(names).map(([code,name])=><option key={code} lang={code} value={code}>{name}</option>)}
    </select>
  </label>;
}

export function Accessibility(){
  const {t,prefs,update,speak}=usePatient();
  return <div className="patient-prefs">
    <LanguagePicker/>
    {(["theme","size"] as const).map(key=><fieldset key={key}>
      <legend>{t(key==="theme"?"Appearance":"Text size")}</legend>
      {(key==="theme"?["Light","Dark","High contrast"]:["Normal","Large","Extra large"]).map(value=>
        <button key={value} aria-pressed={prefs[key]===value} onClick={()=>update({[key]:value})}>{t(value)}</button>)}
    </fieldset>)}
    {(["simple","motion","voice"] as const).map(key=><label key={key}>
      <input type="checkbox" checked={prefs[key]} disabled={key==="voice" && !window.speechSynthesis}
        onChange={e=>update({[key]:e.target.checked})}/>
      {t({simple:"Simple mode",motion:"Reduce motion",voice:"Voice guidance"}[key])}
    </label>)}
    {window.speechSynthesis ? <button onClick={()=>speak(t("Voice guidance"))}><Volume2/>{t("Listen")}</button> : <p>{t("Voice unavailable")}</p>}
    <label>{t("Favourite game")}<select value={prefs.favourite} onChange={e=>update({favourite:e.target.value})}>
      <option value="">{t("Automatic")}</option>
      {Object.entries(titles).map(([code,title])=><option key={code} value={code}>{t(title)}</option>)}
    </select></label>
  </div>;
}
