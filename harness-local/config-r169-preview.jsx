import React,{useState} from 'react'
import{createRoot}from'react-dom/client'
import{usePublishedConfig}from'../src/utils/publishedConfig'
import'../src/index.css'
const normalize=value=>value&&typeof value==='object'?value:{title:'نسخة محفوظة'}
function Consumer({id}){const{value,status}=usePublishedConfig('liveControl',normalize,true);return <section data-consumer={id} className="rounded-2xl border border-line bg-white p-4 dark:bg-night-2 dark:text-white"><h2>مستهلك {id}</h2><p>{value.title}</p><p data-status>{status}</p></section>}
function Preview(){const[mode,setMode]=useState(2);window.__configMount=setMode;return <><h1 className="text-lg font-bold dark:text-white">اختبار محلي لمصدر الإعدادات المشترك</h1>{mode>0&&<Consumer id="A"/>}{mode>1&&<Consumer id="B"/>}</>}
window.__rfqDevSignIn=()=>{throw Error('No auth in synthetic config QA')};createRoot(document.getElementById('root')).render(<Preview/>);
