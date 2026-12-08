/* ============================================================================
   Rafeeq — motion runtime (v2, 2026-12-07)
   No dependencies, no build step, no library. One import.

   v1 guessed. It watched the DOM and decided that a button whose first line
   read "الفجر" inside a grid of five was a prayer tile, that any element with
   aria-pressed=true had been acknowledged, that a node matching div.fixed.inset-0
   with z-index >= 40 was a sheet. Every one of those was a guess that could
   misfire, and each guess cost a MutationObserver pass over the whole tree.

   v2 is told. A screen says what happened, and the runtime answers inside one
   frame. Nothing here reads the DOM for meaning, and there is no observer.

   The numbers are one spec:
     press     100-160 ms, scale .97, ease-out cubic-bezier(.23,1,.32,1)
     screen    300 ms
     sheet     400 ms, emphasized decelerate
     stagger   30-80 ms between items, decorative only
     haptic    10-20 ms (the actuator rings another 20-50 ms, so one shot)
   Two rules sit above the numbers:
     1. Animate only what changes by itself: a countdown, a counter, a tick.
     2. A tap gets its response inside 100 ms, before any transition starts.

   And two about what the runtime is allowed to decide:
     - It sets an attribute whether or not the system asks for reduced motion. motion.css
       decides whether that means a transform or a ring that only fades. A motionOn() gate
       in here made the reduce-motion branches of motion.css unreachable.
     - It never fires the actuator itself: src/utils/haptics.js owns the one haptic path,
       so the level the user chose (including إيقاف) applies to every buzz in the app.

   Usage, two lines on a screen:
     import { motion } from '../motion/motion.js'
     onClick={(e) => { motion.done(e.currentTarget, { haptic: false }); doTheThing() }}
   ========================================================================== */

import { haptic as deviceHaptic } from '../utils/haptics.js';

const REDUCE = window.matchMedia('(prefers-reduced-motion: reduce)');
const motionOn = () => !REDUCE.matches;

const HAPTIC_MIN = 10;
const HAPTIC_MAX = 20;

/* One short shot, through the app's one haptic path, so the level the user picked
   (خفيف/متوسط/قوي/إيقاف), the native actuator on Android and the "already buzzed"
   throttle all apply. Anything under 10 ms the actuator swallows; anything over 20 ms
   it rings into the next one and two taps read as mush.
   Not gated on reduce-motion: that setting is about what moves on screen, and a hand
   still wants to know the tap landed. */
function haptic(ms = 12) {
  deviceHaptic(Math.max(HAPTIC_MIN, Math.min(HAPTIC_MAX, Math.round(ms))));
}

function mark(el, attr, ms) {
  if (!el || !el.setAttribute) return;
  el.setAttribute(attr, '');
  window.setTimeout(() => el.removeAttribute && el.removeAttribute(attr), ms);
}

export const motion = {
  haptic,

  /* A control acknowledged the press itself. Rarely needed: :active already
     covers the press. Use it when the control is not a button. */
  press(el) {
    mark(el, 'data-m-press', 160);
  },

  /* The screen did what the tap asked. opts.haptic:false when the screen
     already vibrates, so the phone does not buzz twice. */
  done(el, opts = {}) {
    if (!el) return;
    mark(el, 'data-m-done', 700);
    if (opts && opts.haptic !== false) haptic(opts.haptic || 12);
  },

  /* A number that changed value in place. */
  roll(el) {
    mark(el, 'data-m-roll', 420);
  },

  /* A counter that changes by itself (a countdown, a total). Same animation as
     roll, named for the reason it is being called. */
  count(el) {
    mark(el, 'data-m-roll', 420);
  },

  /* The selected tab's icon lifts once. Called when selection changes, not
     derived from a class name. */
  pop(el) {
    mark(el, 'data-m-tab-pop', 320);
  },

  /* A screen arriving. dir: 'forward' | 'back' | undefined (rise). */
  enter(el, dir) {
    if (!el) return;
    if (dir === 'forward' || dir === 'back') el.setAttribute('data-m-dir', dir);
    else el.removeAttribute('data-m-dir');
  },

  /* A dialog or sheet that has no arrival class of its own. */
  sheet(el) {
    if (el && el.setAttribute) el.setAttribute('data-m-modal', '');
  },

  /* v1 name, kept so a screen that already calls it keeps working. */
  modal(el) {
    motion.sheet(el);
  },

  /* A refreshed surface: one thin sweep, no loop. */
  sweep(el) {
    mark(el, 'data-m-sweep', 460);
  },

  /* Opt-in entrance for a short row of chips or tiles. Decorative only: never
     put this on a list of cards the user came to read. */
  stagger(el) {
    if (el && el.classList) el.classList.add('rf-stagger');
  },

  /* True when the system asks for reduced motion. Transforms are already off
     in CSS; this is for a screen that wants to skip a JS-driven step. */
  reduce() {
    return !motionOn();
  },

  init,
};

/* Nothing to observe. Kept so main.jsx and any screen already calling init()
   keep working, and so a reduce-motion change clears the transient attributes
   that a transform would have used. */
let started = false;
export function init() {
  if (started) return;
  started = true;
  REDUCE.addEventListener('change', () => {
    document.querySelectorAll('[data-m-done],[data-m-roll],[data-m-sweep],[data-m-tab-pop],[data-m-press]').forEach((el) => {
      el.removeAttribute('data-m-done');
      el.removeAttribute('data-m-roll');
      el.removeAttribute('data-m-sweep');
      el.removeAttribute('data-m-tab-pop');
      el.removeAttribute('data-m-press');
    });
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init, { once: true });
} else {
  init();
}
