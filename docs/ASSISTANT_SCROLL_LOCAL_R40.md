# Assistant scroll recovery, local r40

User report: after opening and closing the assistant, the Android app sometimes would not scroll. Other apparently random freezes were reported too. This proof does not establish that every freeze has the same cause.

## Reproduced mechanism

The assistant used both the shared modal hook and an extra effect that wrote the same body overflow property. The hook first saved the unlocked value and set hidden. The assistant effect then saved that already-hidden value. On close, cleanup restored the unlocked value and then restored hidden again.

Before editing, a browser rendered the actual assistant component on a long synthetic page. Opening and closing it left `body.style.overflow` as hidden. A real injected wheel input left the page stuck at scroll position 600. This was a reproduced defect, not just a source-code hypothesis.

## Fix

- One shared scroll-lock manager now owns html/body overflow and body overscroll behavior for all dialogs using the modal hook.
- Ownership is token-based and release is idempotent. Overlapping dialogs can close in either order without restoring scrolling too early or leaving it locked.
- The last owner restores the original property values and priorities.
- The assistant's duplicate effect is removed.
- Only a visible, available assistant holds a lock. Switching to hidden routes, disabling the feature or unmounting releases it.

## Executed checks

The actual component passed close button, Escape, browser Back, backdrop close, 20 repeated open/close cycles, two overlapping-modal close orders, vault/worship hiding, feature disable and unmount. Chat content scrolled inside the open dialog without moving the background. After close, wheel input moved the page from 600 to 1150, and an injected touch swipe moved it from 600 to 1149. The screenshots were inspected. The harness runs in StrictMode as an additional setup/cleanup check.

Seven helper/regression tests cover restoration, overlap, duplicate cleanup, original important priorities, repeated setup/cleanup, separate documents and the visible-only assistant owner. The older structural guard was updated to follow the shared lock rather than require the defective duplicate writer; its background-lock requirement remains, and actual input tests were added.

Combined r40 suite: 552/552. Lint and production build pass. Company-card wording also now follows the latest short red-label request, with source/category detail on tap; conditional and unknown states remain distinct. Logo coverage remains 27/56.

Local web-component proof only. No physical-phone validation or claim that every random app freeze is fixed. No intermediate publication; this stays in the accumulated final batch.
