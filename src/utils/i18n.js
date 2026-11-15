import {useEffect,useState} from 'react'
import {DICT,getSavedLang,applyLangDoc} from './i18nData.js'
export {DICT,getSavedLang,applyLangDoc}

export function useAppLang(){
  const [lang,setLang]=useState(getSavedLang)
  useEffect(()=>{applyLangDoc(lang)},[lang])
  const t=k=>(DICT[lang]&&DICT[lang][k])||DICT.ar[k]||k
  return{lang,setLang,t}
}
