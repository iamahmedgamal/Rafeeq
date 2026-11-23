# Native radio redirect cancellation r125, pending verification

23 November 2026. Private candidate only, no publication. A2 and A13 remain unchanged.

Source inspection found a redirect worker in RafeeqAudioService.startUrl which can finish after pause, stop, switch or service destruction. Removing handler callbacks cannot remove a callback not yet posted. A late worker could create a new player after those transitions.

Minimal repair: a playback generation is invalidated by releasePlayer and pausePlayback. startUrl captures it after releasing the prior player; its handler callback checks the generation immediately before startResolvedUrl. All writes/checks occur on the existing service/handler main-thread path, not the redirect worker. The worker may finish its bounded network work, but stale completion cannot create a player. Existing MediaPlayer instance checks remain. Package, signer, foreground service and stream identities unchanged.

Two source-shape regression tests cover guard placement and pause/release/stop/destroy invalidation. These are not Java execution tests. Local JDK/Android SDK unavailable. Existing authenticated private repository and staging workflow path recovered from successful run https://github.com/iamahmedgamal/Rafeeq/actions/runs/45155919390. New staging dispatch must use publish=false and artifact-only verification. Compile and emulator outcomes will be recorded separately after completion. Existing offline navigation smoke does not prove this network timing race or audible radio output, even if it passes.
