import {useEffect,useState} from 'react'
import {DICT,getSavedLang,setSavedLang,applyLangDoc} from './i18nData.js'
export {DICT,getSavedLang,setSavedLang,applyLangDoc}

export function useAppLang(){
  const [lang,setLangState]=useState(getSavedLang)
  useEffect(()=>{applyLangDoc(lang)},[lang])
  const setLang=v=>setLangState(setSavedLang(v))
  return {lang,setLang,t:key=>(DICT[lang]&&DICT[lang][key])||DICT.ar[key]||key}
}
