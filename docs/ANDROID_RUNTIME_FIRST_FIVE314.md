# First-five Android radio execution candidate 314

Based only on immutable delivered313 plus r214 off-main radio open fix. No paused6+ changes, no public release or reward activation.

The signed release is upgraded in place over exact delivered313, hash and signer checked, then its critical screens run with all non-loopback emulator egress rejected. No production Firebase access or synthetic owner records.

The separately debug-signed `.runtime` test package compiles the exact same service source. Android's real MediaPlayer opens loopback HTTP relaying the existing live Radiojar MP3 stream. This executes platform decode/start, background, screen-off, pause and resume, with all other emulator egress still rejected. It is not a mock player. It does not establish direct Android Internet DNS/TLS, release UI bridge behavior, physical speaker audibility, stream identity by ear, OEM battery survival or real-phone closure. Debug instrumentation is not shipped in the signed candidate.

The runtime stream relay is bounded, read-only, and is not exposed beyond runner loopback. Evidence includes its byte count, test output and Android logcat. No paid capacity, public hosting or policy changes.
