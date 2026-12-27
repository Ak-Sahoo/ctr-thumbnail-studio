/* =========================================================
   CTR THUMBNAIL DESIGN STUDIO — INTERACTIONS & STAGE ENGINE
   Multi-Ratio (16:9 / 9:16 / 1:1), Dynamic Canvas Buffer,
   Shorts Safe-Zone Guide, Inline Text Editor, Drag/Scale/Rotate
   ========================================================= */

import {
  alignLayer,
  commitHistory,
  duplicateLayer,
  getGuides,
  getLogicalSize,
  getProject,
  getSelectedId,
  getSelectedLayer,
  getZoom,
  moveLayerStep,
  redo,
  removeLayer,
  selectLayer,
  subscribe,
  undo,
  updateLayer
} from './state.js';
import {
  getLayerBounds,
  hitTestLayers,
  renderScene,
  setOnAssetReady
} from './renderer.js';
import { getIconSvg } from '../data/assets.js';
import { clamp } from '../ui/dom.js';

const SNAP_THRESHOLD = 10;
const MAX_LAYER_DIM = 2400;

let dom = {};
let callbacks = {};
let rafPending = false;
let currentFrameW = 640;
let currentFrameH = 360;
let lastAspectRatio = '';
let activeGesture = null;
let dragDepth = 0;
let lastTap = { id: null, time: 0 };
let pendingInlineEditId = null;
let resizeObserver = null;

/* Active on-canvas inline editor state */
let inlineEditor = null; // { layerId, origText, textarea, hint, closing }

function getActiveSize() {
  return getLogicalSize(getProject()?.aspectRatio);
}

function isEditableTarget(el) {
  if (!el) return false;
  const tag = el.tagName;
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    el.isContentEditable
  );
}

function isModalOpen() {
  const modalLayer = document.getElementById('modal-layer');
  return Boolean(modalLayer && !modalLayer.hidden);
}

function hideSnapLines() {
  if (dom.snapX) dom.snapX.hidden = true;
  if (dom.snapY) dom.snapY.hidden = true;
}

/* ==================== DYNAMIC CANVAS BUFFER & SHORTS GUIDE ==================== */
function syncCanvasBuffer() {
  const size = getActiveSize();
  if (!dom.canvas) return size;
  if (dom.canvas.width !== size.w || dom.canvas.height !== size.h) {
    dom.canvas.width = size.w;
    dom.canvas.height = size.h;
  }
  return size;
}

function ensureShortsSafeGuide() {
  if (dom.guideShorts) return dom.guideShorts;
  const host = dom.guideTimestamp?.parentNode || dom.frame;
  if (!host) return null;

  const existing = document.getElementById('guide-shorts-safe');
  if (existing) {
    dom.guideShorts = existing;
    return existing;
  }

  const wrap = document.createElement('div');
  wrap.id = 'guide-shorts-safe';
  wrap.setAttribute('aria-hidden', 'true');
  wrap.hidden = true;
  Object.assign(wrap.style, {
    position: 'absolute',
    inset: '0',
    pointerEvents: 'none',
    zIndex: '4'
  });

  const makeZone = (styles, labelText) => {
    const box = document.createElement('div');
    Object.assign(box.style, {
      position: 'absolute',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'rgba(239, 68, 68, 0.14)',
      border: '1px dashed rgba(248, 113, 113, 0.85)',
      color: 'rgba(255, 255, 255, 0.92)',
      fontSize: '10px',
      fontWeight: '700',
      letterSpacing: '0.03em',
      textAlign: 'center',
      padding: '2px',
      boxSizing: 'border-box',
      textShadow: '0 1px 2px rgba(0, 0, 0, 0.85)',
      ...styles
    });
    box.textContent = labelText;
    return box;
  };

  // Matches getSafeZoneConfig('9:16') inside js/core/ctr-analyzer.js
  wrap.appendChild(
    makeZone({ left: '82%', right: '0', top: '44%', bottom: '12%' }, 'UI')
  );
  wrap.appendChild(
    makeZone({ left: '0', right: '0', top: '82%', bottom: '0' }, 'Shorts UI • Title / Audio')
  );

  host.appendChild(wrap);
  dom.guideShorts = wrap;
  return wrap;
}

/* ==================== DIRECT ON-CANVAS INLINE TEXT EDITOR ==================== */
function positionInlineEditor() {
  if (!inlineEditor || !dom.frame) return;
  const layer = getProject().layers.find((l) => l.id === inlineEditor.layerId);
  if (!layer) {
    closeInlineTextEditor({ commit: false });
    return;
  }

  const size = getActiveSize();
  const bounds = getLayerBounds(layer);
  const scaleX = currentFrameW / size.w;
  const scaleY = currentFrameH / size.h;

  const boxW = clamp(Math.round(Math.max(bounds.w * scaleX + 36, 170)), 140, Math.max(140, currentFrameW - 12));
  const boxH = clamp(Math.round(Math.max(bounds.h * scaleY + 20, 56)), 48, Math.max(48, currentFrameH - 12));

  const cx = layer.x * scaleX;
  const cy = layer.y * scaleY;
  const left = clamp(Math.round(cx - boxW / 2), 6, Math.max(6, currentFrameW - boxW - 6));
  const top = clamp(Math.round(cy - boxH / 2), 6, Math.max(6, currentFrameH - boxH - 6));

  const ta = inlineEditor.textarea;
  ta.style.left = `${left}px`;
  ta.style.top = `${top}px`;
  ta.style.width = `${boxW}px`;
  ta.style.height = `${boxH}px`;
  ta.style.fontFamily = layer.fontFamily || 'var(--font-ui)';
  ta.style.textAlign = layer.align || 'center';
  // Keep font >= 16px to prevent iOS mobile auto-zoom
  const scaledFs = Math.round(clamp((Number(layer.fontSize) || 96) * scaleY * 0.62, 16, 40));
  ta.style.fontSize = `${scaledFs}px`;

  if (inlineEditor.hint) {
    const hintTop = top > 28 ? top - 24 : Math.min(currentFrameH - 22, top + boxH + 4);
    inlineEditor.hint.style.left = `${left}px`;
    inlineEditor.hint.style.top = `${hintTop}px`;
  }
}

export function closeInlineTextEditor({ commit = true } = {}) {
  if (!inlineEditor || inlineEditor.closing) return;
  inlineEditor.closing = true;
  const { layerId, origText, textarea, hint } = inlineEditor;
  inlineEditor = null;

  if (commit) {
    const current = getProject().layers.find((l) => l.id === layerId);
    if (current && current.text !== origText) {
      commitHistory();
    }
  } else {
    updateLayer(layerId, { text: origText }, { recordHistory: false });
  }

  if (textarea?.parentNode) textarea.parentNode.removeChild(textarea);
  if (hint?.parentNode) hint.parentNode.removeChild(hint);
  syncTransformOverlay();
  requestRender();
}

export function openInlineTextEditor(layerId = null) {
  const id = layerId || getSelectedId();
  if (!id || !dom.frame) return false;
  const layer = getProject().layers.find((l) => l.id === id);
  if (!layer || layer.type !== 'text' || layer.locked) return false;

  if (inlineEditor) {
    if (inlineEditor.layerId === id) {
      inlineEditor.textarea.focus();
      return true;
    }
    closeInlineTextEditor({ commit: true });
  }

  selectLayer(id);

  const textarea = document.createElement('textarea');
  textarea.className = 'inline-text-editor';
  textarea.value = layer.text || '';
  textarea.rows = 2;
  textarea.maxLength = 160;
  textarea.setAttribute('aria-label', 'Edit thumbnail text directly on canvas');
  textarea.spellcheck = false;

  const hint = document.createElement('div');
  hint.className = 'inline-text-hint';
  hint.textContent = window.innerWidth < 768
    ? 'Tap outside = Done'
    : 'Ctrl+Enter / Click outside = Done • Esc = Cancel';

  inlineEditor = {
    layerId: id,
    origText: layer.text || '',
    textarea,
    hint,
    closing: false
  };

  textarea.addEventListener('pointerdown', (e) => e.stopPropagation());
  textarea.addEventListener('click', (e) => e.stopPropagation());
  textarea.addEventListener('input', () => {
    updateLayer(id, { text: textarea.value }, { recordHistory: false });
    positionInlineEditor();
  });
  textarea.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key === 'Escape') {
      e.preventDefault();
      closeInlineTextEditor({ commit: false });
    } else if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      closeInlineTextEditor({ commit: true });
    }
  });
  textarea.addEventListener('blur', () => {
    setTimeout(() => {
      if (inlineEditor && inlineEditor.textarea === textarea) {
        closeInlineTextEditor({ commit: true });
      }
    }, 0);
  });

  dom.frame.appendChild(textarea);
  dom.frame.appendChild(hint);
  if (dom.transformOverlay) dom.transformOverlay.hidden = true;
  positionInlineEditor();

  setTimeout(() => {
    textarea.focus();
    textarea.select();
  }, 10);
  return true;
}

/* ==================== RENDER LOOP & OVERLAYS ==================== */
export function requestRender() {
  if (rafPending) return;
  rafPending = true;
  requestAnimationFrame(() => {
    rafPending = false;
    drawFrame();
  });
}

function drawFrame() {
  if (!dom.ctx) return;
  const size = syncCanvasBuffer();
  if (size.ratio !== lastAspectRatio) {
    lastAspectRatio = size.ratio;
    fitCanvasToViewport();
    syncGuidesOverlay();
  }
  renderScene(dom.ctx, getProject(), {
    width: size.w,
    height: size.h,
    aspectRatio: size.ratio,
    updateBounds: true
  });
  syncTransformOverlay();
  if (inlineEditor) positionInlineEditor();
}

export function fitCanvasToViewport() {
  if (!dom.viewport || !dom.frame) return;
  const size = getActiveSize();
  const zoom = getZoom();
  const availW = Math.max(dom.viewport.clientWidth - 16, 180);
  const availH = Math.max(dom.viewport.clientHeight - 16, 102);

  let scale;
  if (zoom === 'fit') {
    scale = Math.min(availW / size.w, availH / size.h, 1.25);
  } else {
    scale = clamp(Number(zoom) || 1, 0.25, 2.5);
  }

  currentFrameW = Math.max(90, Math.round(size.w * scale));
  currentFrameH = Math.max(90, Math.round(size.h * scale));
  dom.frame.style.width = `${currentFrameW}px`;
  dom.frame.style.height = `${currentFrameH}px`;
  dom.frame.style.aspectRatio = `${size.w} / ${size.h}`;
  dom.frame.dataset.ratio = size.ratio;

  syncTransformOverlay();
  if (inlineEditor) positionInlineEditor();
}

function syncGuidesOverlay() {
  const g = getGuides();
  const ratio = getActiveSize().ratio;
  if (dom.guideThirds) dom.guideThirds.hidden = !g.thirds;
  if (dom.guideSafeMargin) dom.guideSafeMargin.hidden = !g.safeMargin;

  // 16:9 shows 12:43 timestamp box; 9:16 shows Shorts UI rail/bar; 1:1 hides both
  if (dom.guideTimestamp) {
    dom.guideTimestamp.hidden = !(g.timestamp && ratio === '16:9');
  }
  const shortsEl = ensureShortsSafeGuide();
  if (shortsEl) {
    shortsEl.hidden = !(g.timestamp && ratio === '9:16');
  }
}

function ensureEditTextMiniBtn() {
  if (!dom.miniBar) return null;
  let btn = dom.miniBar.querySelector('[data-action="edit-text"]');
  if (!btn) {
    btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn btn--primary btn--xs';
    btn.dataset.action = 'edit-text';
    btn.setAttribute('aria-label', 'Edit text on canvas');
    btn.title = 'Edit text directly on canvas';
    const ic = document.createElement('span');
    ic.dataset.icon = 'edit-3';
    ic.innerHTML = getIconSvg('edit-3');
    const lbl = document.createElement('span');
    lbl.className = 'btn__label';
    lbl.textContent = 'Edit';
    btn.appendChild(ic);
    btn.appendChild(lbl);
    dom.miniBar.insertBefore(btn, dom.miniBar.firstChild);
  }
  return btn;
}

function syncTransformOverlay() {
  const layer = getSelectedLayer();
  const isMobile = window.innerWidth < 768;

  if (!layer || layer.visible === false || !dom.transformOverlay || !dom.transformBox) {
    if (dom.transformOverlay) dom.transformOverlay.hidden = true;
    if (dom.miniBar) dom.miniBar.hidden = true;
    return;
  }

  if (dom.miniBar) {
    dom.miniBar.hidden = isMobile;
    const editBtn = ensureEditTextMiniBtn();
    if (editBtn) {
      editBtn.hidden = layer.type !== 'text' || Boolean(layer.locked);
    }
    const lockBtn = dom.miniBar.querySelector('[data-action="toggle-lock"]');
    if (lockBtn) {
      lockBtn.setAttribute('aria-pressed', String(Boolean(layer.locked)));
      const iconSlot = lockBtn.querySelector('[data-icon]');
      if (iconSlot) {
        iconSlot.innerHTML = getIconSvg(layer.locked ? 'unlock' : 'lock');
      }
      lockBtn.title = layer.locked ? 'Unlock layer' : 'Lock layer';
    }
  }

  if (layer.locked || (inlineEditor && inlineEditor.layerId === layer.id)) {
    dom.transformOverlay.hidden = true;
    return;
  }

  const size = getActiveSize();
  const bounds = getLayerBounds(layer);
  const scaleX = currentFrameW / size.w;
  const scaleY = currentFrameH / size.h;
  const bw = Math.max(18, bounds.w * scaleX);
  const bh = Math.max(18, bounds.h * scaleY);
  const cx = layer.x * scaleX;
  const cy = layer.y * scaleY;

  dom.transformBox.style.left = `${cx - bw / 2}px`;
  dom.transformBox.style.top = `${cy - bh / 2}px`;
  dom.transformBox.style.width = `${bw}px`;
  dom.transformBox.style.height = `${bh}px`;
  dom.transformBox.style.transform = `rotate(${Number(layer.rotation) || 0}deg)`;
  dom.transformOverlay.hidden = false;
}

function clientToLogical(clientX, clientY) {
  const rect = dom.canvas.getBoundingClientRect();
  const size = getActiveSize();
  return {
    x: ((clientX - rect.left) / Math.max(1, rect.width)) * size.w,
    y: ((clientY - rect.top) / Math.max(1, rect.height)) * size.h
  };
}

/* ==================== LAYER QUICK ACTIONS ==================== */
export function handleLayerAction(action, targetId = null) {
  const id = targetId || getSelectedId();
  if (!id) return false;
  const layer = getProject().layers.find((l) => l.id === id);
  if (!layer) return false;

  switch (action) {
    case 'edit-text':
      if (layer.type === 'text' && !layer.locked) {
        return openInlineTextEditor(layer.id);
      }
      return false;
    case 'bring-forward':
      return moveLayerStep(id, 'forward');
    case 'send-backward':
      return moveLayerStep(id, 'backward');
    case 'bring-front':
      return moveLayerStep(id, 'front');
    case 'send-back':
      return moveLayerStep(id, 'back');
    case 'center-h':
      alignLayer(id, 'center-h', getLayerBounds(layer));
      return true;
    case 'center-v':
      alignLayer(id, 'center-v', getLayerBounds(layer));
      return true;
    case 'flip-h':
      updateLayer(id, { flipH: !layer.flipH });
      return true;
    case 'flip-v':
      updateLayer(id, { flipV: !layer.flipV });
      return true;
    case 'duplicate':
      return Boolean(duplicateLayer(id));
    case 'toggle-lock':
      updateLayer(id, { locked: !layer.locked });
      syncTransformOverlay();
      return true;
    case 'toggle-visible':
      updateLayer(id, { visible: layer.visible === false });
      return true;
    case 'delete':
      if (inlineEditor?.layerId === id) closeInlineTextEditor({ commit: false });
      return removeLayer(id);
    default:
      return false;
  }
}

/* ==================== POINTER GESTURES ==================== */
function onCanvasPointerDown(e) {
  if (e.button !== 0 && e.pointerType === 'mouse') return;
  if (inlineEditor) {
    closeInlineTextEditor({ commit: true });
  }

  const pt = clientToLogical(e.clientX, e.clientY);
  const hit = hitTestLayers(getProject(), pt.x, pt.y);

  if (!hit) {
    selectLayer(null);
    return;
  }

  selectLayer(hit.id);

  // Detect double-click / double-tap on text layers and defer opening editor until pointerup
  const now = Date.now();
  if (hit.type === 'text' && lastTap.id === hit.id && now - lastTap.time < 360) {
    lastTap = { id: null, time: 0 };
    pendingInlineEditId = hit.id;
    return;
  }
  lastTap = { id: hit.id, time: now };

  activeGesture = {
    mode: 'drag',
    pointerId: e.pointerId,
    layerId: hit.id,
    startX: pt.x,
    startY: pt.y,
    origX: hit.x,
    origY: hit.y,
    moved: false
  };
  try {
    dom.canvas.setPointerCapture(e.pointerId);
  } catch {
    /* ignore unsupported pointer capture */
  }
}

function onHandlePointerDown(e) {
  const handleEl = e.target.closest('[data-handle]');
  if (!handleEl) return;
  const layer = getSelectedLayer();
  if (!layer || layer.locked) return;

  if (inlineEditor) closeInlineTextEditor({ commit: true });

  e.preventDefault();
  e.stopPropagation();

  const size = getActiveSize();
  const handle = handleEl.dataset.handle;
  const rect = dom.frame.getBoundingClientRect();
  const centerX = rect.left + (layer.x / size.w) * rect.width;
  const centerY = rect.top + (layer.y / size.h) * rect.height;
  const bounds = getLayerBounds(layer);

  if (handle === 'rotate') {
    const startAngle = Math.atan2(e.clientY - centerY, e.clientX - centerX);
    activeGesture = {
      mode: 'rotate',
      pointerId: e.pointerId,
      captureEl: handleEl,
      layerId: layer.id,
      centerX,
      centerY,
      startAngle,
      origRotation: Number(layer.rotation) || 0,
      moved: false
    };
  } else {
    const startDist = Math.max(10, Math.hypot(e.clientX - centerX, e.clientY - centerY));
    activeGesture = {
      mode: 'scale',
      pointerId: e.pointerId,
      captureEl: handleEl,
      layerId: layer.id,
      centerX,
      centerY,
      startDist,
      origType: layer.type,
      origW: Number(layer.w) || bounds.w,
      origH: Number(layer.h) || bounds.h,
      origFontSize: Number(layer.fontSize) || 96,
      moved: false
    };
  }

  try {
    handleEl.setPointerCapture(e.pointerId);
  } catch {
    /* ignore */
  }
}

function onPointerMove(e) {
  if (!activeGesture || e.pointerId !== activeGesture.pointerId) return;
  const layer = getProject().layers.find((l) => l.id === activeGesture.layerId);
  if (!layer) return;

  const size = getActiveSize();

  if (activeGesture.mode === 'drag') {
    const pt = clientToLogical(e.clientX, e.clientY);
    const dx = pt.x - activeGesture.startX;
    const dy = pt.y - activeGesture.startY;
    if (Math.abs(dx) > 1 || Math.abs(dy) > 1) activeGesture.moved = true;

    let nextX = clamp(activeGesture.origX + dx, -240, size.w + 240);
    let nextY = clamp(activeGesture.origY + dy, -240, size.h + 240);

    let snapX = false;
    let snapY = false;
    if (getGuides().snap && !e.altKey) {
      if (Math.abs(nextX - size.w / 2) <= SNAP_THRESHOLD) {
        nextX = size.w / 2;
        snapX = true;
      }
      if (Math.abs(nextY - size.h / 2) <= SNAP_THRESHOLD) {
        nextY = size.h / 2;
        snapY = true;
      }
    }
    if (dom.snapX) dom.snapX.hidden = !snapX;
    if (dom.snapY) dom.snapY.hidden = !snapY;

    updateLayer(layer.id, { x: Math.round(nextX), y: Math.round(nextY) }, { recordHistory: false });
  } else if (activeGesture.mode === 'rotate') {
    const curAngle = Math.atan2(e.clientY - activeGesture.centerY, e.clientX - activeGesture.centerX);
    let deg = activeGesture.origRotation + ((curAngle - activeGesture.startAngle) * 180) / Math.PI;
    if (e.shiftKey) deg = Math.round(deg / 15) * 15;
    deg = ((deg + 180) % 360) - 180;
    activeGesture.moved = true;
    updateLayer(layer.id, { rotation: Math.round(deg) }, { recordHistory: false });
  } else if (activeGesture.mode === 'scale') {
    const curDist = Math.max(8, Math.hypot(e.clientX - activeGesture.centerX, e.clientY - activeGesture.centerY));
    const ratio = clamp(curDist / activeGesture.startDist, 0.25, 3.8);
    activeGesture.moved = true;

    if (activeGesture.origType === 'text') {
      const nextFont = Math.round(clamp(activeGesture.origFontSize * ratio, 16, 260));
      const maxWrap = Math.max(160, size.w - 32);
      const nextWrap = Math.round(clamp(activeGesture.origW * ratio, 160, maxWrap));
      updateLayer(layer.id, { fontSize: nextFont, w: nextWrap }, { recordHistory: false });
    } else {
      const nextW = Math.round(clamp(activeGesture.origW * ratio, 28, MAX_LAYER_DIM));
      const nextH = Math.round(clamp(activeGesture.origH * ratio, 28, MAX_LAYER_DIM));
      updateLayer(layer.id, { w: nextW, h: nextH }, { recordHistory: false });
    }
  }
}

function onPointerUp(e) {
  if (pendingInlineEditId) {
    const editId = pendingInlineEditId;
    pendingInlineEditId = null;
    activeGesture = null;
    hideSnapLines();
    if (callbacks.onEditTextLayer) {
      callbacks.onEditTextLayer(editId);
    } else {
      openInlineTextEditor(editId);
    }
    return;
  }

  if (!activeGesture || e.pointerId !== activeGesture.pointerId) return;
  const didMove = activeGesture.moved;
  activeGesture = null;
  hideSnapLines();
  if (didMove) {
    commitHistory();
  }
}

/* ==================== EXTERNAL FILE DRAG & DROP ==================== */
function bindStageDrop() {
  if (!dom.stage) return;

  const hasFiles = (e) => e.dataTransfer && Array.from(e.dataTransfer.types || []).includes('Files');

  dom.stage.addEventListener('dragenter', (e) => {
    if (!hasFiles(e)) return;
    e.preventDefault();
    dragDepth += 1;
    if (dom.dropOverlay) dom.dropOverlay.hidden = false;
  });

  dom.stage.addEventListener('dragover', (e) => {
    if (!hasFiles(e)) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
  });

  dom.stage.addEventListener('dragleave', (e) => {
    if (!hasFiles(e)) return;
    dragDepth = Math.max(0, dragDepth - 1);
    if (dragDepth === 0 && dom.dropOverlay) dom.dropOverlay.hidden = true;
  });

  dom.stage.addEventListener('drop', (e) => {
    if (!hasFiles(e)) return;
    e.preventDefault();
    dragDepth = 0;
    if (dom.dropOverlay) dom.dropOverlay.hidden = true;
    const file = e.dataTransfer.files?.[0];
    if (file && callbacks.onImageFileDrop) {
      callbacks.onImageFileDrop(file);
    }
  });
}

/* ==================== KEYBOARD SHORTCUTS ==================== */
function onKeyDown(e) {
  if (isModalOpen()) return;
  const editing = isEditableTarget(e.target);
  const mod = e.ctrlKey || e.metaKey;

  if (mod && e.key.toLowerCase() === 'z' && !editing) {
    e.preventDefault();
    if (e.shiftKey) redo();
    else undo();
    return;
  }

  if (mod && e.key.toLowerCase() === 'y' && !editing) {
    e.preventDefault();
    redo();
    return;
  }

  if (editing) return;

  if (mod && e.key.toLowerCase() === 'd') {
    const id = getSelectedId();
    if (id) {
      e.preventDefault();
      duplicateLayer(id);
    }
    return;
  }

  if (e.key === '?' && callbacks.onOpenShortcuts) {
    e.preventDefault();
    callbacks.onOpenShortcuts();
    return;
  }

  if (e.key === 'Escape') {
    if (inlineEditor) closeInlineTextEditor({ commit: false });
    else if (getSelectedId()) selectLayer(null);
    return;
  }

  const layer = getSelectedLayer();
  if (!layer) return;

  // Enter on a selected text layer opens inline editing quickly
  if (e.key === 'Enter' && layer.type === 'text' && !layer.locked) {
    e.preventDefault();
    openInlineTextEditor(layer.id);
    return;
  }

  if ((e.key === 'Delete' || e.key === 'Backspace') && !layer.locked) {
    e.preventDefault();
    removeLayer(layer.id);
    return;
  }

  if (e.key === '[') {
    e.preventDefault();
    moveLayerStep(layer.id, 'backward');
    return;
  }

  if (e.key === ']') {
    e.preventDefault();
    moveLayerStep(layer.id, 'forward');
    return;
  }

  const step = e.shiftKey ? 12 : 2;
  if (!layer.locked) {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      updateLayer(layer.id, { x: Math.round(layer.x - step) });
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      updateLayer(layer.id, { x: Math.round(layer.x + step) });
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      updateLayer(layer.id, { y: Math.round(layer.y - step) });
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      updateLayer(layer.id, { y: Math.round(layer.y + step) });
    }
  }
}

/* ==================== INITIALIZATION ==================== */
export function initInteractions(userCallbacks = {}) {
  callbacks = userCallbacks;
  dom = {
    stage: document.getElementById('canvas-stage'),
    viewport: document.getElementById('canvas-viewport'),
    frame: document.getElementById('canvas-frame'),
    canvas: document.getElementById('thumbnail-canvas'),
    ctx: document.getElementById('thumbnail-canvas')?.getContext('2d'),
    dropOverlay: document.getElementById('stage-drop-overlay'),
    miniBar: document.getElementById('floating-mini-bar'),
    guideThirds: document.getElementById('guide-thirds'),
    guideSafeMargin: document.getElementById('guide-safe-margin'),
    guideTimestamp: document.getElementById('guide-timestamp'),
    guideShorts: null,
    snapX: document.getElementById('guide-snap-x'),
    snapY: document.getElementById('guide-snap-y'),
    transformOverlay: document.getElementById('transform-overlay'),
    transformBox: document.getElementById('transform-box')
  };

  if (!dom.canvas || !dom.ctx) return;

  setOnAssetReady(() => requestRender());
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => requestRender()).catch(() => {});
  }
  window.addEventListener('studio:fontschange', () => requestRender());

  dom.canvas.addEventListener('pointerdown', onCanvasPointerDown);
  if (dom.transformBox) {
    dom.transformBox.addEventListener('pointerdown', onHandlePointerDown);
  }
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerUp);
  window.addEventListener('keydown', onKeyDown);

  if (dom.miniBar) {
    dom.miniBar.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      handleLayerAction(btn.dataset.action);
    });
  }

  bindStageDrop();

  if (typeof ResizeObserver !== 'undefined' && dom.viewport) {
    resizeObserver = new ResizeObserver(() => fitCanvasToViewport());
    resizeObserver.observe(dom.viewport);
  }
  window.addEventListener('resize', () => fitCanvasToViewport());

  subscribe(['project', 'layers'], () => {
    const nextRatio = getActiveSize().ratio;
    if (nextRatio !== lastAspectRatio) {
      lastAspectRatio = nextRatio;
      syncCanvasBuffer();
      fitCanvasToViewport();
      syncGuidesOverlay();
    }
    requestRender();
  });
  subscribe(['selection'], () => {
    if (inlineEditor && inlineEditor.layerId !== getSelectedId()) {
      closeInlineTextEditor({ commit: true });
    }
    syncTransformOverlay();
  });
  subscribe(['guides'], () => {
    syncGuidesOverlay();
    fitCanvasToViewport();
  });

  lastAspectRatio = getActiveSize().ratio;
  syncCanvasBuffer();
  syncGuidesOverlay();
  fitCanvasToViewport();
  requestRender();
}