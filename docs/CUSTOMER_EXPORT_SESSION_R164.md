# Customer export session lifecycle, r164

24 November 2026. Private B1 operation repair, not an all-export/all-dashboard acceptance.

## Finding and change

The client checked account identity before a page request, but not after the response. A delayed page could therefore become a downloadable file after account switch. Prepared Blob links, cursor state and recent-auth state were not explicitly cleared when the account changed while the component remained mounted.

- Each operation captures an authenticated session generation. Account change, switch-away-and-back and unmount invalidate it.
- Responses are checked before serialization/write; file-picker and writable-stream boundaries are checked too. An invalidated direct-file stream is aborted. A stale response cannot create a new download or success status.
- Account changes revoke the in-memory Blob URL and clear resume, audit, recent-auth and status state. Same-account auth events do not unnecessarily erase a working export.
- Audit and reauthentication responses use the same session check.
- In-progress exports block dashboard navigation; unfinished multipart exports use the existing discard-confirmation boundary. Resume copy explicitly says that it retains the original scope/format even if selectors were changed afterward.

## Proof

877 regular tests, lint and production build pass. Existing bundle-size warning remains. No server/API/rules changes.

Actual AdminCustomerExport component with synthetic auth/API/file services: generated JSON parsed with one expected record and correct summary; account switch removed its ready link and fresh-auth grant; late response was discarded after another switch; recovery exported successfully; a direct-file stub was aborted with zero writes after switch during a held response. Unit tests cover switch-away-and-back, disposed generation, signed-out and same-account behavior. Inspected actual component 320px light/dark screenshots, including visible completed status and download action.

This is a real component test with fake service boundaries, not a real Google reauthentication, real customer-data export, browser-native file picker or full large-count/resume proof. Existing server owner-only, fresh Google authentication, signed cursors, audit-before-release and sensitive-field exclusions remain unchanged. No permission widening or actual customer records accessed. Already downloaded files cannot be recalled. A file already committed before an account change remains on disk; session fencing cannot undo a completed download. Original B1/B2 and frozen 66.67% score remain partial/unchanged. No APK/deployment.
