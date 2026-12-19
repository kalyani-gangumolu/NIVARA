import { createContext, useCallback, useContext, useEffect } from "react";

import en from "../locales/en.json";
import te from "../locales/te.json";
import hi from "../locales/hi.json";
import ta from "../locales/ta.json";
import kn from "../locales/kn.json";
import ml from "../locales/ml.json";
import mr from "../locales/mr.json";
import bn from "../locales/bn.json";


const dictionaries = {en,te,hi,ta,kn,ml,mr,bn} satisfies Record<string,typeof en>;
export const names = {en:"English",te:"తెలుగు",hi:"हिन्दी",ta:"தமிழ்",kn:"ಕನ್ನಡ",ml:"മലയാളം",mr:"मराठी",bn:"বাংলা"};
export const titles:Record<string,string> = { MEMORY_MATCH:"Memory Match",MEMORY_TIMELINE:"Memory Timeline",
  REVEAL_REMEMBER:"Reveal & Remember",FAMILY_RECOGNITION:"Family Member Recognition",MATCH_IT:"Match It",SPEAK_RECALL:"Speak & Recall" };
export const defaults={language:"en" as keyof typeof names, theme:"Light",size:"Normal",simple:false,voice:false,motion:false,favourite:""};
export type Prefs=typeof defaults;
export const Context=createContext({prefs:defaults,update:(_change:Partial<Prefs>)=>{}});
export function usePatient(){
  const {prefs,update}=useContext(Context);
  const locale=prefs.language+"-IN";
  function t(key:string){
    const catalog=dictionaries[prefs.language];
    return Object.hasOwn(catalog,key) ? catalog[key as keyof typeof catalog] : key;
  }
  const speak=useCallback((text:string)=>{
    if(!window.speechSynthesis) return;
    speechSynthesis.cancel();
    const u=new SpeechSynthesisUtterance(text);
    u.lang=locale;u.rate=.86;
    speechSynthesis.speak(u);
  },[locale]);
  return {t,prefs,update,locale,speak};
}

export function useGuide(text:string){
  const {prefs,speak}=usePatient();
  useEffect(()=>{
    if(!prefs.voice || !text) return;
    const id=setTimeout(()=>speak(text),300);
    return ()=>{clearTimeout(id);window.speechSynthesis?.cancel();};
  },[text,prefs.voice,speak]);
}

