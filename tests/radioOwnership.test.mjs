import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const source=readFileSync('src/components/Worship.jsx','utf8')
const body=source.slice(source.indexOf('    const attempt = ++radioAttempt.current'),source.indexOf('\n  const now = new Date()',source.indexOf('  const toggleRadio ='))).replace(/\n  }\s*$/,'')
const AsyncFunction=Object.getPrototypeOf(async function(){}).constructor
function harness({on=false,loading=false,native=true,paused=false,urls=async()=>['https://fixture.invalid/live']}={}){
 const calls=[],state={on,loading,error:''},attempt={current:0},owner={current:on||paused},a={pause:()=>calls.push('web.pause'),removeAttribute:()=>{},load:()=>{},play:async()=>calls.push('web.play')}
 const mn={resumeNative:async()=>calls.push('native.resume'),playUrl:async()=>calls.push('native.play'),pauseNative:async()=>calls.push('native.pause'),stopNative:async()=>calls.push('native.stop')}
 const args={radioAttempt:attempt,radioRef:{current:a},window:{Capacitor:{isNativePlatform:()=>native,Plugins:{MediaNotif:mn}}},radioOn:on,radioLoading:loading,radioNative:owner,setRadioOn:v=>state.on=v,setRadioLoading:v=>state.loading=v,setRadioErr:v=>state.error=v,haptic:()=>{},syncMediaPlaybackNotif:async()=>calls.push('sync.stop'),loadRadioUrls:urls,radioIdx:0,apiUrl:x=>x,en:false,navigator:{}}
 return{calls,state,attempt,owner,run:(forceIdx=null)=>new AsyncFunction(...Object.keys(args),'forceIdx',body)(...Object.values(args),forceIdx)}
}
test('native service owns startup beyond6seconds, with no competing web player or polling timeout',async()=>{const h=harness();await h.run();assert.deepEqual(h.calls,['native.play']);assert.equal(h.state.loading,true);assert.equal(h.state.on,false);assert.equal(h.owner.current,true);assert.doesNotMatch(body,/6000|setInterval|getRadioState/)})
test('pause keeps native ownership and uses pause instead of destructive stop/hide',async()=>{const h=harness({on:true});await h.run();assert.deepEqual(h.calls,['web.pause','native.pause']);assert.equal(h.owner.current,true);assert.equal(h.state.loading,false)})
test('cancel connecting stops ownership and pending source resolution cannot start later',async()=>{let resolve;const h=harness({urls:()=>new Promise(r=>resolve=r)});const p=h.run();h.attempt.current++;resolve(['https://fixture.invalid/live']);await p;assert.deepEqual(h.calls,[])})
test('native notification keeps resumable controls and cancels stale redirect workers',()=>{const java=readFileSync('android-src/eg/rafeeq/app/RafeeqAudioService.java','utf8');assert.match(java,/generation == playbackGeneration/);assert.match(java,/playbackGeneration\+\+/);assert.match(java,/destroyed = true/);assert.match(java,/\.setOngoing\(true\)/);assert.match(java,/ACT_SET_PAUSE/);assert.match(source,/Cancel connection/);assert.doesNotMatch(source.slice(source.indexOf("if (state === 'failed')"),source.indexOf("listen('mediaAction'")),/a\.play\(/)})

test('paused native resume does not stop or re-resolve the stream',async()=>{const h=harness({paused:true,urls:async()=>{throw Error('must not reload')}});await h.run();assert.deepEqual(h.calls,['native.resume']);assert.equal(h.owner.current,true)})
