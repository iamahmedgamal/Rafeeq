/* ============================================================================
   Rafeeq — motion runtime (v1, 2026-12-06)
   One import, no dependencies, no build step. It reads the DOM the app already
   renders and adds the acknowledgements the app was missing.

   Preferred integration (robust, 2 lines per screen):
     import { motion } from '../motion/motion.js'   // from a component in src/components
     motion.done(el, event)        // call after a state change the user caused
   Without those calls it still works: it watches the shipped classes and the
   aria/icon state React already flips.
   ========================================================================== */

const REDUCE = window.matchMedia('(prefers-reduced-motion: reduce)');
const motionOn = () => !REDUCE.matches;

const PRAYERS = ['الفجر', 'الظهر', 'العصر', 'المغرب', 'العشاء'];
const TAB_NAMES = ['الرئيسية', 'ورقك', 'مواصلات', 'صلاتك', 'بيتك', 'حسابي'];

let lastPointer = { x: 50, y: 50, el: null };
let lastTabIndex = null;

function vibrate(ms) {
  try { navigator.vibrate && navigator.vibrate(ms); } catch (e) { /* no vibrator */ }
}

function mark(el, attr, ms) {
  if (!el) return;
  el.setAttribute(attr, '');
  window.setTimeout(() => el.removeAttribute(attr), ms);
}

/* --- 1. remember where the finger was, so ink can start there ------------- */
document.addEventListener('pointerdown', (e) => {
  const el = e.target.closest && e.target.closest('button, [role="button"], a');
  if (!el) return;
  const r = el.getBoundingClientRect();
  const x = r.width ? ((e.clientX - r.left) / r.width) * 100 : 50;
  const y = r.height ? ((e.clientY - r.top) / r.height) * 100 : 50;
  el.style.setProperty('--m-x', `${Math.max(0, Math.min(100, x))}%`);
  el.style.setProperty('--m-y', `${Math.max(0, Math.min(100, y))}%`);
  lastPointer = { x, y, el };
}, { capture: true, passive: true });

/* --- 2. acknowledgements -------------------------------------------------- */
function isPrayerTile(el) {
  if (!el || el.tagName !== 'BUTTON') return false;
  const name = (el.innerText || '').trim().split('\n')[0];
  if (!PRAYERS.includes(name)) return false;
  const grid = el.parentElement;
  return !!grid && grid.querySelectorAll('button').length >= 5;
}

// A control that fires its own haptic sets data-m-haptic="self". One press must not
// buzz twice, so this runtime leaves the haptic to the screen that owns the action.
function ownsHaptic(el) {
  return !!(el && el.closest && el.closest('[data-m-haptic="self"]'));
}

function prayerDone(el) {
  if (!motionOn() || el.hasAttribute('data-m-done')) return;
  mark(el, 'data-m-done', 700);
  if (!ownsHaptic(el)) vibrate(12);
  const counter = findCounter(el);
  if (counter) mark(counter, 'data-m-roll', 700);
}

function findCounter(el) {
  let node = el;
  for (let i = 0; i < 4 && node; i++) {
    node = node.parentElement;
    if (!node) break;
    const hit = [...node.querySelectorAll('*')].find(
      (n) => n.children.length === 0 && /^\s*\d+\s*\/\s*\d+/.test(n.textContent || '')
    );
    if (hit) return hit;
  }
  return null;
}

/* numbers that change in place (totals, counters) roll instead of swapping */
function tagNumbers(root) {
  const scope = root && root.querySelectorAll ? root : document;
  scope.querySelectorAll('.tabular-nums, [class*="tabular-nums"]').forEach((el) => {
    if (el.children.length || !/^[\d٠-٩][\d٠-٩.,\s]*$/.test((el.textContent || '').trim())) return;
    if (!el.hasAttribute('data-m-num')) {
      el.setAttribute('data-m-num', '');
      el.dataset.mNum = (el.textContent || '').trim();
      return;
    }
    const now = (el.textContent || '').trim();
    if (now !== el.dataset.mNum) {
      el.dataset.mNum = now;
      if (motionOn()) mark(el, 'data-m-roll', 700);
    }
  });
}

function afterAction(el) {
  if (!motionOn()) return;
  if (isPrayerTile(el) && /(^|\s)bg-brand(\s|$)/.test(el.className || '')) {
    prayerDone(el);
  } else if (el.getAttribute && el.getAttribute('aria-pressed') === 'true') {
    mark(el, 'data-m-done', 700);
    if (!ownsHaptic(el)) vibrate(10);
  }
  tagNumbers(document);
}

document.addEventListener('click', (e) => {
  const el = e.target.closest && e.target.closest('button, [role="button"], a');
  if (!el) return;
  requestAnimationFrame(() => requestAnimationFrame(() => afterAction(el)));
}, { capture: true });

/* --- 3. arrival: direction + first-block stagger -------------------------- */
function currentTabIndex() {
  const tabs = [...document.querySelectorAll('.rf-tabbar button')];
  if (!tabs.length) return null;
  const i = tabs.findIndex((b) => /(^|\s)text-brand(\s|$)/.test(b.className || ''));
  return i < 0 ? null : i;
}

function announcePage(page) {
  if (!page || page.hasAttribute('data-m-dir')) return;
  const idx = currentTabIndex();
  let dir = 'forward';
  if (idx !== null && lastTabIndex !== null) dir = idx > lastTabIndex ? 'forward' : 'back';
  lastTabIndex = idx === null ? lastTabIndex : idx;
  page.setAttribute('data-m-dir', dir);
  tagNumbers(page);
}

/* --- 4. sheets and dialogs ------------------------------------------------ */
function isOverlay(node) {
  if (!node.matches || !node.matches('div.fixed.inset-0')) return false;
  const z = Number(getComputedStyle(node).zIndex);
  return z >= 40 && node.getBoundingClientRect().width > 200;
}

/* --- 5. tab icon pops on selection --------------------------------------- */
function popTab(button) {
  if (!motionOn()) return;
  const i = TAB_NAMES.findIndex((n) => (button.innerText || '').includes(n));
  if (i >= 0 && i !== lastTabIndex) mark(button, 'data-m-tab-pop', 500);
}

/* --- wiring --------------------------------------------------------------- */
const observer = new MutationObserver((records) => {
  for (const rec of records) {
    if (rec.type === 'childList') {
      rec.addedNodes.forEach((node) => {
        if (node.nodeType !== 1) return;
        if (isOverlay(node)) node.setAttribute('data-m-modal', '');
        if (node.matches('.rf-page-enter')) announcePage(node);
        const inner = node.querySelector && node.querySelector('.rf-page-enter');
        if (inner) announcePage(inner);
      });
    } else if (rec.type === 'attributes') {
      const t = rec.target;
      if (t.matches && t.matches('.rf-tabbar button') && /(^|\s)text-brand(\s|$)/.test(t.className || '')) popTab(t);
    }
  }
});

export function init() {
  lastTabIndex = currentTabIndex();
  const page = document.querySelector('.rf-page-enter');
  if (page) announcePage(page);
  tagNumbers(document);
  observer.observe(document.documentElement, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['class'],
  });
}

/* public API for explicit wiring where the DOM alone is ambiguous */
export const motion = {
  /* opts.haptic:false when the screen already vibrates, so the phone does not buzz twice */
  done(el, event, opts = {}) {
    if (!motionOn() || !el) return;
    if (event && event.clientX != null) {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--m-x', `${((event.clientX - r.left) / r.width) * 100}%`);
      el.style.setProperty('--m-y', `${((event.clientY - r.top) / r.height) * 100}%`);
    }
    mark(el, 'data-m-done', 700);
    if (opts.haptic !== false) vibrate(12);
  },
  roll(el) { if (motionOn()) mark(el, 'data-m-roll', 700); },
  sweep(el) { if (motionOn()) mark(el, 'data-m-sweep', 600); },
  modal(el) { el.setAttribute('data-m-modal', ''); },
  init,
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init, { once: true });
} else {
  init();
}
