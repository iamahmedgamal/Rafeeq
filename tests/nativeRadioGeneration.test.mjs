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
 assert.match(src,/private void pausePlayback\(\) \{\s*playbackGeneration\+\+;/)
 assert.match(src,/private void stopPlayer\(\) \{\s*releasePlayer\(\);/)
 assert.match(src,/private void shutdownService\(\) \{\s*stopPlayer\(\);/)
 assert.match(src,/public void onDestroy\(\) \{\s*stopPlayer\(\);/)
})

test('redirect resolution remains preparing before async work and caller session update',()=>{
 const start=src.slice(src.indexOf('private void startUrl('),src.indexOf('private void startResolvedUrl('))
 assert.match(start,/preparing = true;\s*updateSessionState\(\);\s*showNotification\(\);\s*try \{\s*final String targetUrl/)
})
