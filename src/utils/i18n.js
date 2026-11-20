import {useEffect} from 'react'
import {DICT,getSavedLang,applyLangDoc} from './i18nData.js'
export {DICT,getSavedLang,applyLangDoc}

export function useAppLang(){
  useEffect(()=>{applyLangDoc()},[])
  return {lang:'ar',t:key=>DICT.ar[key]||key}
}
