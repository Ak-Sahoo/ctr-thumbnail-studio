/* =========================================================
   CTR THUMBNAIL DESIGN STUDIO — MOTION & MICRO-INTERACTIONS
   Standalone GPU-Friendly Animations, Fixed-Overlay Ripples,
   Ratio-Switch Pulse, CTR Score Feedback & Reduced-Motion API
   ========================================================= */

const MOTION_STORAGE_KEY = 'ctr-studio-motion';
const STYLE_ID = 'ctr-motion-styles';
const FX_LAYER_ID = 'motion-fx-layer';

const INTERACTIVE_SELECTOR = [
  '.btn',
  '.icon-btn',
  '.chip',
  '.rail-tab',
  '.mobile-nav-btn',
  '.thumb-card',
  '.element-tile',
  '.hook-card',
  '.bg-preset',
  '.quick-text-item',
  '.popover__item'
].join(', ');

const MOTION_CSS = `
/* ---------- Global Motion Guard ---------- */
body[data-motion="off"] *,
body[data-motion="off"] *::before,
body[data-motion="off"] *::after {
  animation-duration: 0.001ms !important;
  animation-iteration-count: 1 !important;
  transition-duration: 0.001ms !important;
  scroll-behavior: auto !important;
}

/* ---------- Keyframes (ctr-motion-* prefixed) ---------- */
@keyframes ctr-motion-ripple {
  from {
    transform: translate(-50%, -50%) scale(0);
    opacity: 0.42;
  }
  to {
    transform: translate(-50%, -50%) scale(1);
    opacity: 0;
  }
}

@keyframes ctr-motion-spark {
  0% {
    transform: translate(-50%, -50%) translate(0, 0) scale(1);
    opacity: 1;
  }
  100% {
    transform: translate(-50%, -50%) translate(var(--dx, 0px), var(--dy, -24px)) scale(0.15);
    opacity: 0;
  }
}

@keyframes ctr-motion-fade-in {
  from { opacity: 0; }
  to { opacity: 1; }
}

@keyframes ctr-motion-modal-in {
  from {
    opacity: 0;
    transform: translateY(12px) scale(0.965);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

@keyframes ctr-motion-popover-in {
  from {
    opacity: 0;
    transform: translateY(-6px) scale(0.97);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

@keyframes ctr-motion-card-in {
  from {
    opacity: 0;
    transform: translateY(7px) scale(0.985);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

@keyframes ctr-motion-ratio-morph {
  0% {
    opacity: 0.84;
    transform: scale(0.955);
  }
  65% {
    opacity: 1;
    transform: scale(1.012);
  }
  100% {
    opacity: 1;
    transform: scale(1);
  }
}

@keyframes ctr-motion-ctr-up {
  0% { transform: scale(1); }
  40% { transform: scale(1.16); }
  100% { transform: scale(1); }
}

@keyframes ctr-motion-ctr-down {
  0%, 100% { transform: translateX(0); }
  25% { transform: translateX(-2px); }
  75% { transform: translateX(2px); }
}

@keyframes ctr-motion-dot-breathe {
  0%, 100% { transform: scale(1); opacity: 1; }
  50% { transform: scale(1.25); opacity: 0.72; }
}

@keyframes ctr-motion-save-pop {
  0% { transform: scale(0.85); }
  50% { transform: scale(1.3); }
  100% { transform: scale(1); }
}

@keyframes ctr-motion-inline-in {
  from {
    opacity: 0;
    transform: scale(0.97);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}

/* ---------- Fixed Non-Intrusive FX Overlay ---------- */
#${FX_LAYER_ID} {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 9999;
  overflow: hidden;
}

.ctr-ripple-clip {
  position: fixed;
  pointer-events: none;
  overflow: hidden;
}

.ctr-ripple-dot {
  position: absolute;
  border-radius: 50%;
  background: currentColor;
  pointer-events: none;
  will-change: transform, opacity;
  animation: ctr-motion-ripple 480ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
}

.ctr-spark {
  position: fixed;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  pointer-events: none;
  will-change: transform, opacity;
  animation: ctr-motion-spark 620ms cubic-bezier(0.16, 1, 0.3, 1) forwards;
}

/* ---------- Subtle Press & Hover Feedback ---------- */
body[data-motion="on"] :is(.btn, .icon-btn, .chip, .rail-tab, .mobile-nav-btn, .thumb-card, .element-tile, .hook-card, .bg-preset, .quick-text-item) {
  transition: transform 140ms cubic-bezier(0.22, 1, 0.36, 1),
              background-color 160ms ease,
              border-color 160ms ease,
              color 160ms ease,
              box-shadow 180ms ease;
}

body[data-motion="on"] :is(.btn, .icon-btn, .chip, .rail-tab, .mobile-nav-btn):not(:disabled):active {
  transform: scale(0.95);
}

body[data-motion="on"] :is(.thumb-card, .element-tile, .hook-card, .bg-preset, .quick-text-item):active {
  transform: scale(0.975);
}

@media (hover: hover) {
  body[data-motion="on"] #btn-export-primary:not(:disabled):hover {
    transform: translateY(-1px);
    box-shadow: 0 6px 18px rgba(99, 102, 241, 0.38);
  }
  body[data-motion="on"] :is(.thumb-card, .element-tile, .hook-card, .bg-preset):hover {
    transform: translateY(-2px);
  }
}

/* ---------- Modals, Popovers, Sheets & Inline Editor ---------- */
body[data-motion="on"] #modal-layer .modal-backdrop {
  animation: ctr-motion-fade-in 180ms ease-out backwards;
}

body[data-motion="on"] #modal-layer .modal {
  animation: ctr-motion-modal-in 240ms cubic-bezier(0.22, 1, 0.36, 1) backwards;
}

body[data-motion="on"] #popover-layer .popover {
  animation: ctr-motion-popover-in 170ms cubic-bezier(0.22, 1, 0.36, 1) backwards;
}

body[data-motion="on"] .inline-text-editor,
body[data-motion="on"] .inline-text-hint {
  animation: ctr-motion-inline-in 160ms cubic-bezier(0.22, 1, 0.36, 1) backwards;
}

/* ---------- Smooth CTR Meter & Save Status ---------- */
body[data-motion="on"] .ctr-meter__fill {
  transition: width 360ms cubic-bezier(0.22, 1, 0.36, 1), background-color 240ms ease;
}

body[data-motion="on"] #btn-ctr-badge.is-ctr-up {
  animation: ctr-motion-ctr-up 340ms cubic-bezier(0.22, 1, 0.36, 1);
}

body[data-motion="on"] #btn-ctr-badge.is-ctr-down {
  animation: ctr-motion-ctr-down 260ms ease;
}

body[data-motion="on"] #save-status-dot.status-dot--dirty {
  animation: ctr-motion-dot-breathe 1.4s ease-in-out infinite;
}

body[data-motion="on"] #save-status-dot.is-save-pop {
  animation: ctr-motion-save-pop 320ms cubic-bezier(0.22, 1, 0.36, 1);
}

/* ---------- Ratio-Switch Canvas Pulse ---------- */
body[data-motion="on"] #canvas-frame.is-ratio-morphing {
  animation: ctr-motion-ratio-morph 280ms cubic-bezier(0.22, 1, 0.36, 1);
}

/* ---------- Subtle Staggered Entrance for Gallery Cards ---------- */
body[data-motion="on"] .is-motion-enter {
  animation: ctr-motion-card-in 240ms cubic-bezier(0.22, 1, 0.36, 1) backwards;
  animation-delay: var(--stagger, 0ms);
}

/* ---------- OS Reduced Motion Safety ---------- */
@media (prefers-reduced-motion: reduce) {
  body[data-motion] *,
  body[data-motion] *::before,
  body[data-motion] *::after {
    animation-duration: 0.001ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.001ms !important;
  }
}
`;

let initialized = false;
let motionEnabled = true;
let bootTimestamp = 0;
let lastCtrScore = null;
let lastCanvasRatio = '';
let lastSaveDirty = false;
let observers = [];

function prefersOsReducedMotion() {
  return typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function readStoredMotionPreference() {
  try {
    const val = localStorage.getItem(MOTION_STORAGE_KEY);
    if (val === 'off') return false;
    if (val === 'on') return true;
  } catch {
    /* ignore storage restrictions */
  }
  return !prefersOsReducedMotion();
}

function applyMotionState() {
  if (!document.body) return;
  const active = motionEnabled && !prefersOsReducedMotion();
  document.body.dataset.motion = active ? 'on' : 'off';
}

function ensureStyleTag() {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = MOTION_CSS;
  document.head.appendChild(style);
}

function ensureFxLayer() {
  let layer = document.getElementById(FX_LAYER_ID);
  if (!layer) {
    layer = document.createElement('div');
    layer.id = FX_LAYER_ID;
    layer.setAttribute('aria-hidden', 'true');
    document.body.appendChild(layer);
  }
  return layer;
}

function canAnimate() {
  return motionEnabled && !prefersOsReducedMotion() && document.body?.dataset.motion === 'on';
}

/* ==================== PUBLIC FX HELPERS ==================== */
export function isMotionEnabled() {
  return motionEnabled && !prefersOsReducedMotion();
}

export function setMotionEnabled(enabled) {
  motionEnabled = Boolean(enabled);
  try {
    localStorage.setItem(MOTION_STORAGE_KEY, motionEnabled ? 'on' : 'off');
  } catch {
    /* ignore */
  }
  applyMotionState();
  window.dispatchEvent(new CustomEvent('studio:motionchange', { detail: { enabled: isMotionEnabled() } }));
  return isMotionEnabled();
}

export function toggleMotion() {
  return setMotionEnabled(!motionEnabled);
}

/** Play a subtle pulse on #canvas-frame (never disrupts drag/resize width or height) */
export function triggerRatioPulse() {
  if (!canAnimate()) return;
  const frame = document.getElementById('canvas-frame');
  if (!frame) return;
  frame.classList.remove('is-ratio-morphing');
  void frame.offsetWidth; // force reflow to replay animation cleanly
  frame.classList.add('is-ratio-morphing');
  const cleanup = () => frame.classList.remove('is-ratio-morphing');
  frame.addEventListener('animationend', cleanup, { once: true });
  setTimeout(cleanup, 360);
}

/** Lightweight radial spark burst anchored to any button/badge */
export function playSparkBurst(anchorEl, palette = 'gold') {
  if (!canAnimate() || !anchorEl) return;
  const rect = anchorEl.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return;

  const fxLayer = ensureFxLayer();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const colors = palette === 'cyan'
    ? ['#00E5FF', '#818CF8', '#FFFFFF', '#38BDF8']
    : ['#FFE500', '#F59E0B', '#FFFFFF', '#34D399'];

  const count = 8;
  for (let i = 0; i < count; i++) {
    const angle = (i * Math.PI * 2) / count + (Math.random() - 0.5) * 0.35;
    const dist = 24 + Math.random() * 18;
    const dot = document.createElement('span');
    dot.className = 'ctr-spark';
    dot.style.left = `${Math.round(cx)}px`;
    dot.style.top = `${Math.round(cy)}px`;
    dot.style.background = colors[i % colors.length];
    dot.style.setProperty('--dx', `${Math.round(Math.cos(angle) * dist)}px`);
    dot.style.setProperty('--dy', `${Math.round(Math.sin(angle) * dist)}px`);
    fxLayer.appendChild(dot);

    const removeDot = () => dot.remove();
    dot.addEventListener('animationend', removeDot, { once: true });
    setTimeout(removeDot, 720);
  }
}

/* ==================== NON-INTRUSIVE OVERLAY RIPPLE ==================== */
function spawnRipple(target, clientX, clientY) {
  if (!canAnimate() || !target) return;
  const rect = target.getBoundingClientRect();
  if (rect.width < 12 || rect.height < 12) return;

  const cs = window.getComputedStyle(target);
  const fxLayer = ensureFxLayer();

  const clip = document.createElement('div');
  clip.className = 'ctr-ripple-clip';
  clip.style.left = `${rect.left}px`;
  clip.style.top = `${rect.top}px`;
  clip.style.width = `${rect.width}px`;
  clip.style.height = `${rect.height}px`;
  clip.style.borderRadius = cs.borderRadius || '8px';
  clip.style.color = cs.color || '#FFFFFF';

  const size = Math.max(rect.width, rect.height) * 2.1;
  const dot = document.createElement('span');
  dot.className = 'ctr-ripple-dot';
  dot.style.width = `${Math.round(size)}px`;
  dot.style.height = `${Math.round(size)}px`;
  dot.style.left = `${Math.round(clientX - rect.left)}px`;
  dot.style.top = `${Math.round(clientY - rect.top)}px`;

  clip.appendChild(dot);
  fxLayer.appendChild(clip);

  const removeClip = () => clip.remove();
  dot.addEventListener('animationend', removeClip, { once: true });
  setTimeout(removeClip, 560);
}

function bindGlobalRipples() {
  document.addEventListener(
    'pointerdown',
    (e) => {
      if (!canAnimate()) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      const target = e.target?.closest?.(INTERACTIVE_SELECTOR);
      if (!target) return;
      if (target.disabled || target.getAttribute('aria-disabled') === 'true') return;
      spawnRipple(target, e.clientX, e.clientY);
    },
    { passive: true }
  );
}

/* ==================== OBSERVERS (RATIO, CTR, SAVE, STAGGER) ==================== */
function staggerCards(container) {
  if (!canAnimate() || !container) return;
  const cards = container.querySelectorAll('.thumb-card, .element-tile, .hook-card, .bg-preset, .audit-card');
  const limit = Math.min(cards.length, 10);
  for (let i = 0; i < limit; i++) {
    const card = cards[i];
    card.style.setProperty('--stagger', `${i * 28}ms`);
    card.classList.remove('is-motion-enter');
    void card.offsetWidth;
    card.classList.add('is-motion-enter');
    const clearCls = () => {
      card.classList.remove('is-motion-enter');
      card.style.removeProperty('--stagger');
    };
    card.addEventListener('animationend', clearCls, { once: true });
    setTimeout(clearCls, 340 + i * 28);
  }
}

function bindObservers() {
  // 1. Canvas aspect-ratio morph pulse
  const frame = document.getElementById('canvas-frame');
  if (frame) {
    lastCanvasRatio = frame.dataset.ratio || '';
    const ratioObs = new MutationObserver(() => {
      const next = frame.dataset.ratio || '';
      if (next && lastCanvasRatio && next !== lastCanvasRatio) {
        triggerRatioPulse();
      }
      lastCanvasRatio = next;
    });
    ratioObs.observe(frame, { attributes: true, attributeFilter: ['data-ratio'] });
    observers.push(ratioObs);
  }

  // 2. CTR badge score pop & celebration sparks on crossing 80+
  const ctrVal = document.getElementById('ctr-badge-value');
  const ctrBtn = document.getElementById('btn-ctr-badge');
  if (ctrVal && ctrBtn) {
    const initialNum = parseInt(ctrVal.textContent || '', 10);
    lastCtrScore = Number.isFinite(initialNum) ? initialNum : null;

    const ctrObs = new MutationObserver(() => {
      const nextNum = parseInt(ctrVal.textContent || '', 10);
      if (!Number.isFinite(nextNum)) return;
      if (lastCtrScore !== null && nextNum !== lastCtrScore && Date.now() - bootTimestamp > 1400) {
        const cls = nextNum > lastCtrScore ? 'is-ctr-up' : 'is-ctr-down';
        ctrBtn.classList.remove('is-ctr-up', 'is-ctr-down');
        void ctrBtn.offsetWidth;
        ctrBtn.classList.add(cls);
        const clear = () => ctrBtn.classList.remove(cls);
        ctrBtn.addEventListener('animationend', clear, { once: true });
        setTimeout(clear, 420);

        if (nextNum >= 80 && lastCtrScore < 80) {
          playSparkBurst(ctrBtn, 'gold');
        }
      }
      lastCtrScore = nextNum;
    });
    ctrObs.observe(ctrVal, { childList: true, characterData: true, subtree: true });
    observers.push(ctrObs);
  }

  // 3. Save indicator subtle pop when dirty -> saved
  const saveDot = document.getElementById('save-status-dot');
  if (saveDot) {
    lastSaveDirty = saveDot.classList.contains('status-dot--dirty');
    const saveObs = new MutationObserver(() => {
      const isDirty = saveDot.classList.contains('status-dot--dirty');
      const isSaved = saveDot.classList.contains('status-dot--saved');
      if (lastSaveDirty && isSaved && canAnimate()) {
        saveDot.classList.remove('is-save-pop');
        void saveDot.offsetWidth;
        saveDot.classList.add('is-save-pop');
        setTimeout(() => saveDot.classList.remove('is-save-pop'), 380);
      }
      lastSaveDirty = isDirty;
    });
    saveObs.observe(saveDot, { attributes: true, attributeFilter: ['class'] });
    observers.push(saveObs);
  }

  // 4. Staggered card entrance inside gallery & CTR Audit views (skips live slider rebuilds)
  ['drawer-body', 'sheet-body', 'inspector-ctr-view'].forEach((id) => {
    const host = document.getElementById(id);
    if (!host) return;
    let timer = null;
    const panelObs = new MutationObserver((mutations) => {
      const hasAddedElements = mutations.some((m) => m.addedNodes && m.addedNodes.length > 0);
      if (!hasAddedElements) return;
      clearTimeout(timer);
      timer = setTimeout(() => staggerCards(host), 12);
    });
    panelObs.observe(host, { childList: true });
    observers.push(panelObs);
  });
}

/* ==================== INITIALIZATION ==================== */
export function initMotionEngine() {
  if (initialized) return;
  initialized = true;
  bootTimestamp = Date.now();

  ensureStyleTag();
  motionEnabled = readStoredMotionPreference();
  applyMotionState();
  ensureFxLayer();

  bindGlobalRipples();
  bindObservers();

  if (typeof window.matchMedia === 'function') {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', () => applyMotionState());
    }
  }
}