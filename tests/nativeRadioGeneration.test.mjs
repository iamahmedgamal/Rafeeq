import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const src=readFileSync('android-src/eg/rafeeq/app/RafeeqAudioService.java','utf8')
test('native redirect completion checks the captured playback generation on the player handler',()=>{
 assert.match(src,/stopPlayer\(\);\s*final long generation = playbackGeneration;/)
 assert.match(src,/handler\.post\(\(\) -> \{\s*if \(generation != playbackGeneration\) return;\s*startResolvedUrl\(finalUrl\);/)
})
test('native stop, pause, switch and destroy invalidate pending redirect work through release or explicit pause',()=>{
 assert.match(src,/private void releasePlayer\(\) \{\s*playbackGeneration\+\+;/)
 assert.match(src,/private void pausePlayback\(\) \{\s*diagnoseRadio\("paused", ""\);\s*playbackGeneration\+\+;/)
 assert.match(src,/private void stopPlayer\(\) \{\s*releasePlayer\(\);/)
 assert.match(src,/private void shutdownService\(\) \{\s*stopPlayer\(\);/)
 assert.match(src,/public void onDestroy\(\) \{\s*stopPlayer\(\);/)
})

test('redirect resolution remains preparing before async work and caller session update',()=>{
 const start=src.slice(src.indexOf('private void startUrl('),src.indexOf('private void startResolvedUrl('))
 assert.match(start,/preparing = true;\s*updateSessionState\(\);\s*showNotification\(\);\s*handler.postDelayed\(prepareTimeout, 12000\);\s*try \{\s*final String targetUrl/)
})

test('native preparation timeout includes redirect resolution and focus loss pauses without destroying the session',()=>{
 const start=src.slice(src.indexOf('private void startUrl('),src.indexOf('private void startResolvedUrl('))
 assert.ok(start.includes('handler.postDelayed(prepareTimeout, 12000)'))
 const focus=src.slice(src.indexOf('AUDIOFOCUS_LOSS)'),src.indexOf('AUDIOFOCUS_LOSS_TRANSIENT)'))
 assert.match(focus,/pausePlayback\(\)/);assert.doesNotMatch(focus,/shutdownService/)
})
test('Android path never silently falls back to a browser engine and user pause preserves native session',()=>{
 const worship=readFileSync('src/components/Worship.jsx','utf8'),plugin=readFileSync('android-src/eg/rafeeq/app/MediaNotifPlugin.java','utf8')
 const native=worship.slice(worship.indexOf('if (isAndroidNative && urls[0])'),worship.indexOf('const webUrls'))
 assert.doesNotMatch(native,/okNative|setInterval|syncMediaPlaybackNotif\(false\)/)
 assert.match(worship,/pauseNative\(\)/);assert.match(plugin,/public void pauseNative/);assert.match(plugin,/setAction\(RafeeqAudioService.ACT_PAUSE_ONLY\)/)
 const explicit=src.slice(src.indexOf('if (ACT_PAUSE_ONLY.equals(action))'),src.indexOf('if (ACT_PAUSE.equals(action))'))
 assert.match(explicit,/pausePlayback\(\)/);assert.doesNotMatch(explicit,/resumePlayback/)
 assert.match(worship,/radio-engine/)
 assert.match(worship,/if \(initialRead && radioConnectingRef.current/)
 assert.match(worship,/reflectRadioState\(state, true\)/)
})
test('network data-source opening stays off service looper and late candidates cannot replace canceled generation',()=>{
 const source=readFileSync(new URL('../android-src/eg/rafeeq/app/RafeeqAudioService.java',import.meta.url),'utf8')
 assert.ok(source.includes('"RafeeqAudioOpen").start()'))
 assert.ok(source.includes('configurePlayerDataSource(candidate, url)'))
 assert.ok(source.includes('if (generation != playbackGeneration) { releaseCandidate(ready); return; }'))
})
