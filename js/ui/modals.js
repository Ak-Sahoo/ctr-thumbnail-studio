/* =========================================================
   CTR THUMBNAIL DESIGN STUDIO — MODALS CONTROLLER
   Multi-Ratio (16:9 / 9:16 / 1:1) Quick Start, Export Size
   Meter (Auto-PNG for Transparent Canvas), YouTube/Shorts
   Feed Preview + Offline & BYOK Gemini AI Script Import,
   Full YouTube Pack (Hooks / Titles / Desc / Hashtags),
   A/B Compare & Project Settings
   ========================================================= */

import {
  ASPECT_RATIO_LIST,
  addLayer,
  applyTemplate,
  createTextLayer,
  getAbSlots,
  getAspectRatio,
  getLayers,
  getLogicalSize,
  getProject,
  getResolutionDimensions,
  getSelectedLayer,
  getUi,
  loadProjectData,
  resetProject,
  serializeProject,
  setAbSlot,
  setAspectRatio,
  setResolution,
  updateLayer,
  updatePreviewMeta
} from '../core/state.js';
import {
  ensureProjectImagesLoaded,
  renderScene,
  renderToDataUrl
} from '../core/renderer.js';
import { evaluateCtr } from '../core/ctr-analyzer.js';
import { YT_MAX_BYTES } from '../core/export.js';
import {
  exportProjectJson,
  hasAutosave,
  loadAutosave,
  persistAbSlots
} from '../core/storage.js';
import {
  analyzeTitleSynergy,
  copyTextToClipboard,
  suggestHighCtrTitles
} from '../core/title-suggester.js';
import {
  MAX_SCRIPT_CHARS,
  clearApiKey,
  extractTextFromScriptFile,
  fetchAvailableGeminiModels,
  generateAiTitles,
  generateAiYoutubePack,
  getMaskedApiKey,
  getModelId,
  hasApiKey,
  saveApiKey,
  saveModelId
} from '../core/gemini-title.js';
import { TEMPLATES } from '../data/templates.js';
import { t } from '../core/i18n.js';
import { fitCanvasToViewport } from '../core/interactions.js';
import { buildTemplateThumbUrl } from './tool-panels.js';
import {
  buildButton,
  buildIconButton,
  buildSelect,
  buildSlider,
  buildTextInput,
  buildToggle,
  clearEl,
  el,
  formatBytes,
  icon
} from './dom.js';
import { hideLoading, showConfirm, showLoading, showToast } from './toast.js';

const CHECKERBOARD_BG =
  'repeating-conic-gradient(rgba(148,163,184,0.28) 0% 25%, rgba(15,23,42,0.55) 0% 50%) 50% / 16px 16px';

let activeEscHandler = null;
let prevFocusEl = null;
let activePreviewObjectUrl = null;
let exportRenderSeq = 0;

function revokeActiveObjectUrl() {
  if (activePreviewObjectUrl) {
    try {
      URL.revokeObjectURL(activePreviewObjectUrl);
    } catch {
      /* ignore */
    }
    activePreviewObjectUrl = null;
  }
}

function sanitizeFileBase(title, ratio) {
  const base = String(title || 'thumbnail')
    .trim()
    .replace(/[\\/:*?"<>|]+/g, '-')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48) || 'thumbnail';
  const ratioTag = String(ratio || '16:9').replace(':', 'x');
  return `${base}-${ratioTag}`;
}

function setBtnLabel(btn, text) {
  if (!btn) return;
  const lbl = btn.querySelector('.btn__label') || btn.querySelector('span:last-child');
  if (lbl) lbl.textContent = text;
}

export function closeModal() {
  const layer = document.getElementById('modal-layer');
  if (layer) {
    clearEl(layer);
    layer.hidden = true;
  }
  if (activeEscHandler) {
    window.removeEventListener('keydown', activeEscHandler, true);
    activeEscHandler = null;
  }
  revokeActiveObjectUrl();
  if (prevFocusEl && typeof prevFocusEl.focus === 'function' && document.contains(prevFocusEl)) {
    prevFocusEl.focus();
  }
  prevFocusEl = null;
}

function openModalShell({ title, subtitle = '', maxWidth = '760px', bodyNodes = [], footerNodes = [] }) {
  closeModal();
  const layer = document.getElementById('modal-layer');
  if (!layer) return null;

  prevFocusEl = document.activeElement;

  const backdrop = el('div', {
    className: 'modal-backdrop',
    style: {
      position: 'fixed',
      inset: '0',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '12px',
      background: 'rgba(2, 6, 23, 0.78)',
      backdropFilter: 'blur(4px)',
      zIndex: '1200'
    },
    onClick: (e) => {
      if (e.target === backdrop) closeModal();
    }
  });

  const dialog = el('div', {
    className: 'modal',
    role: 'dialog',
    'aria-modal': 'true',
    'aria-label': title,
    style: {
      width: '100%',
      maxWidth,
      maxHeight: '90vh',
      display: 'flex',
      flexDirection: 'column',
      background: 'var(--bg-surface, #11131A)',
      color: 'var(--text-primary, #F8FAFC)',
      border: '1px solid var(--border-default, rgba(148,163,184,0.22))',
      borderRadius: 'var(--radius-lg, 14px)',
      boxShadow: '0 24px 60px rgba(0,0,0,0.55)',
      overflow: 'hidden'
    },
    onClick: (e) => e.stopPropagation()
  });

  const closeBtn = buildIconButton({
    iconName: 'x',
    ariaLabel: 'Close dialog',
    size: 'sm',
    onClick: () => closeModal()
  });

  const header = el(
    'div',
    {
      className: 'modal__header',
      style: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '10px',
        padding: '12px 14px',
        borderBottom: '1px solid var(--border-default, rgba(148,163,184,0.18))'
      }
    },
    el(
      'div',
      { style: { minWidth: '0', display: 'flex', flexDirection: 'column', gap: '2px' } },
      el('h2', {
        text: title,
        style: { margin: '0', fontSize: '15px', fontWeight: '700', lineHeight: '1.25' }
      }),
      subtitle
        ? el('span', {
            className: 'panel-note',
            text: subtitle,
            style: { margin: '0', fontSize: '11.5px', opacity: '0.8' }
          })
        : null
    ),
    closeBtn
  );

  const body = el(
    'div',
    {
      className: 'modal__body',
      style: {
        padding: '14px',
        overflowY: 'auto',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
        flex: '1 1 auto'
      }
    },
    bodyNodes
  );

  dialog.appendChild(header);
  dialog.appendChild(body);

  if (footerNodes.length > 0) {
    dialog.appendChild(
      el(
        'div',
        {
          className: 'modal__footer',
          style: {
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-end',
            flexWrap: 'wrap',
            gap: '8px',
            padding: '10px 14px',
            borderTop: '1px solid var(--border-default, rgba(148,163,184,0.18))'
          }
        },
        footerNodes
      )
    );
  }

  backdrop.appendChild(dialog);
  layer.appendChild(backdrop);
  layer.hidden = false;

  activeEscHandler = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      closeModal();
    }
  };
  window.addEventListener('keydown', activeEscHandler, true);
  setTimeout(() => closeBtn.focus(), 10);

  return { dialog, body };
}

function buildRatioChipBar(activeRatio, onPick) {
  return el(
    'div',
    {
      role: 'group',
      'aria-label': 'Canvas aspect ratio',
      style: { display: 'flex', flexWrap: 'wrap', gap: '6px' }
    },
    ASPECT_RATIO_LIST.map((item) =>
      el(
        'button',
        {
          type: 'button',
          className: item.id === activeRatio ? 'chip is-active' : 'chip',
          'aria-pressed': String(item.id === activeRatio),
          style: { flex: '1 1 92px', justifyContent: 'center' },
          onClick: () => onPick(item.id)
        },
        icon(item.id === '9:16' ? 'smartphone' : item.id === '1:1' ? 'grid' : 'monitor'),
        el('span', { text: `${item.label} ${item.desc}` })
      )
    )
  );
}

/* ==================== 1. QUICK START / TEMPLATES MODAL ==================== */
export function openQuickStartModal({ showRestore = false } = {}) {
  const ratioWrap = el('div', { style: { display: 'flex', flexDirection: 'column', gap: '6px' } });

  const renderRatioSection = () => {
    clearEl(ratioWrap);
    ratioWrap.appendChild(
      el('span', {
        style: { fontSize: '11.5px', fontWeight: '600', opacity: '0.82' },
        text: 'Select Canvas Ratio'
      })
    );
    ratioWrap.appendChild(
      buildRatioChipBar(getAspectRatio(), (nextRatio) => {
        setAspectRatio(nextRatio, { reflow: true });
        fitCanvasToViewport();
        renderRatioSection();
      })
    );
  };
  renderRatioSection();

  const actionsRow = el(
    'div',
    { style: { display: 'flex', flexWrap: 'wrap', gap: '8px' } },
    buildButton({
      label: 'Blank Canvas',
      iconName: 'plus',
      variant: 'secondary',
      size: 'sm',
      onClick: () => {
        const r = getAspectRatio();
        resetProject({ title: 'Untitled Thumbnail', aspectRatio: r });
        fitCanvasToViewport();
        closeModal();
        showToast(`New ${r} blank canvas ready`, 'info', 1800);
      }
    })
  );

  if (showRestore && hasAutosave()) {
    actionsRow.appendChild(
      buildButton({
        label: 'Restore Last Autosave',
        iconName: 'rotate-cw',
        variant: 'secondary',
        size: 'sm',
        onClick: () => {
          try {
            loadAutosave();
            fitCanvasToViewport();
            closeModal();
            showToast('Restored last autosave', 'success', 2000);
          } catch {
            showToast('Could not restore autosave.', 'danger');
          }
        }
      })
    );
  }

  const grid = el('div', {
    style: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))',
      gap: '10px'
    }
  });

  TEMPLATES.forEach((tpl) => {
    const thumb = buildTemplateThumbUrl(tpl);
    grid.appendChild(
      el(
        'button',
        {
          type: 'button',
          className: 'thumb-card',
          style: { textAlign: 'left' },
          onClick: () => {
            applyTemplate(tpl, { keepRatio: true });
            fitCanvasToViewport();
            closeModal();
            const r = getAspectRatio();
            showToast(`${t('toast_template_applied')}: ${tpl.title} (${r})`, 'success', 2200);
          }
        },
        el(
          'div',
          { className: 'thumb-card__media' },
          el('img', {
            src: thumb,
            alt: tpl.title,
            loading: 'lazy',
            style: { width: '100%', height: '100%', objectFit: 'contain' }
          })
        ),
        el('div', { className: 'thumb-card__meta' }, el('span', { className: 'thumb-card__title', text: tpl.title }))
      )
    );
  });

  openModalShell({
    title: 'Quick Start Studio',
    subtitle: 'Pick a ratio (16:9, 9:16, 1:1) and start with a blank canvas or template',
    maxWidth: '780px',
    bodyNodes: [ratioWrap, actionsRow, grid],
    footerNodes: [
      buildButton({
        label: 'Continue Editing',
        variant: 'primary',
        size: 'sm',
        onClick: () => closeModal()
      })
    ]
  });
}

/* ==================== 2. EXPORT MODAL (EXACT BLOB SIZE METER) ==================== */
export function openExportModal() {
  const proj = getProject();
  const isTransparent = proj.background?.type === 'transparent';
  let selFormat = isTransparent ? 'image/png' : 'image/jpeg';
  let selQuality = 0.92;
  let selResolution = proj.resolution || '720p';
  let currentBlob = null;
  let currentDims = getResolutionDimensions(selResolution, getAspectRatio());
  let fileBase = sanitizeFileBase(proj.title, getAspectRatio());

  const previewImg = el('img', {
    alt: 'Export thumbnail preview',
    style: {
      maxWidth: '100%',
      maxHeight: '220px',
      borderRadius: '8px',
      objectFit: 'contain',
      display: 'block',
      margin: '0 auto',
      background: isTransparent && selFormat !== 'image/jpeg' ? CHECKERBOARD_BG : 'transparent',
      boxShadow: '0 8px 24px rgba(0,0,0,0.45)'
    }
  });

  const previewStage = el(
    'div',
    {
      style: {
        background: 'rgba(2,6,23,0.45)',
        border: '1px solid var(--border-default, rgba(148,163,184,0.18))',
        borderRadius: '10px',
        padding: '10px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '8px'
      }
    },
    previewImg
  );

  const dimsBadge = el('span', { className: 'badge badge--neutral mono tabular-nums', text: `${currentDims.width} × ${currentDims.height} px` });
  const sizeBadge = el('span', { className: 'badge badge--neutral mono tabular-nums', text: 'Measuring…' });
  const meterFill = el('div', {
    style: {
      height: '100%',
      width: '0%',
      borderRadius: '999px',
      background: '#10B981',
      transition: 'width 0.2s ease'
    }
  });
  const limitNote = el('p', {
    className: 'panel-note',
    style: { margin: '0', fontSize: '11.5px' },
    text: isTransparent
      ? 'Transparent background active — PNG/WebP preserves transparency.'
      : 'Exact file size measured from actual canvas output vs YouTube 2 MB limit.'
  });

  const ratioWrap = el('div', { style: { display: 'flex', flexDirection: 'column', gap: '6px' } });
  const qualityHost = el('div');

  const downloadBtn = buildButton({
    label: 'Download File',
    iconName: 'download',
    variant: 'primary',
    size: 'sm',
    disabled: true,
    onClick: () => {
      if (!currentBlob) return;
      const ext = selFormat === 'image/png' ? 'png' : selFormat === 'image/webp' ? 'webp' : 'jpg';
      const cleanName = (fileBase || sanitizeFileBase(getProject().title, getAspectRatio()))
        .replace(/[\\/:*?"<>|]+/g, '-')
        .trim() || 'thumbnail';
      const url = URL.createObjectURL(currentBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${cleanName}.${ext}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      showToast(`${t('toast_exported')} (${formatBytes(currentBlob.size)})`, 'success');
      if (currentBlob.size > YT_MAX_BYTES && getAspectRatio() === '16:9') {
        showToast(t('toast_limit_warn'), 'warning', 3200);
      }
    }
  });

  const updateQualityControl = () => {
    clearEl(qualityHost);
    if (selFormat === 'image/png') {
      qualityHost.appendChild(
        el('p', {
          className: 'panel-note',
          style: { margin: '0', fontSize: '11.5px' },
          text: isTransparent
            ? 'PNG preserves your transparent background cleanly (lossless).'
            : 'PNG is lossless (larger files). Switch to JPG or WebP if YouTube rejects > 2 MB.'
        })
      );
      return;
    }
    if (isTransparent && selFormat === 'image/jpeg') {
      qualityHost.appendChild(
        el('p', {
          className: 'panel-note',
          style: { margin: '0 0 6px', fontSize: '11.5px', color: '#FCD34D' },
          text: 'JPG removes transparency (transparent areas turn solid). Choose PNG or WebP to keep transparency.'
        })
      );
    }
    qualityHost.appendChild(
      buildSlider({
        label: 'Compression Quality',
        min: 50,
        max: 100,
        value: Math.round(selQuality * 100),
        unit: '%',
        onInput: (v) => {
          selQuality = v / 100;
        },
        onCommit: (v) => {
          selQuality = v / 100;
          measureExport();
        }
      })
    );
  };

  async function measureExport() {
    const seq = ++exportRenderSeq;
    const latestProj = getProject();
    const activeIsTransparent = latestProj.background?.type === 'transparent';
    const ratio = getAspectRatio();
    currentDims = getResolutionDimensions(selResolution, ratio);
    dimsBadge.textContent = `${currentDims.width} × ${currentDims.height} px • ${ratio}`;
    sizeBadge.textContent = 'Measuring…';
    sizeBadge.className = 'badge badge--neutral mono tabular-nums';
    downloadBtn.disabled = true;

    try {
      await ensureProjectImagesLoaded(latestProj);
      if (seq !== exportRenderSeq) return;

      const off = document.createElement('canvas');
      off.width = currentDims.width;
      off.height = currentDims.height;
      const ctx = off.getContext('2d');
      renderScene(ctx, latestProj, {
        width: currentDims.width,
        height: currentDims.height,
        aspectRatio: ratio,
        updateBounds: false
      });

      const blob = await new Promise((resolve) => {
        off.toBlob((b) => resolve(b), selFormat, selFormat === 'image/png' ? undefined : selQuality);
      });
      if (seq !== exportRenderSeq || !blob) return;

      currentBlob = blob;
      revokeActiveObjectUrl();
      activePreviewObjectUrl = URL.createObjectURL(blob);
      previewImg.style.background =
        activeIsTransparent && selFormat !== 'image/jpeg' ? CHECKERBOARD_BG : 'transparent';
      previewImg.src = activePreviewObjectUrl;

      const pct = Math.min(100, Math.round((blob.size / YT_MAX_BYTES) * 100));
      meterFill.style.width = `${pct}%`;
      sizeBadge.textContent = `${formatBytes(blob.size)} / 2 MB`;

      if (blob.size > YT_MAX_BYTES) {
        sizeBadge.className = 'badge badge--danger mono tabular-nums';
        meterFill.style.background = '#EF4444';
        limitNote.textContent = 'Exceeds YouTube 2 MB limit — lower quality or switch to WebP/JPG.';
      } else if (activeIsTransparent && selFormat === 'image/jpeg') {
        sizeBadge.className = 'badge badge--warning mono tabular-nums';
        meterFill.style.background = '#F59E0B';
        limitNote.textContent = 'JPG removes transparency — switch to PNG or WebP to keep transparent canvas.';
      } else if (blob.size > YT_MAX_BYTES * 0.85) {
        sizeBadge.className = 'badge badge--warning mono tabular-nums';
        meterFill.style.background = '#F59E0B';
        limitNote.textContent = 'Close to YouTube 2 MB limit — safe, or trim quality slightly.';
      } else {
        sizeBadge.className = 'badge badge--success mono tabular-nums';
        meterFill.style.background = '#10B981';
        limitNote.textContent = activeIsTransparent
          ? 'Transparent background ready for upload/overlay (under 2 MB limit).'
          : ratio === '16:9'
            ? 'Ready for YouTube upload (under 2 MB limit).'
            : `Ready for ${ratio} Shorts/Reels/Post upload.`;
      }

      downloadBtn.disabled = false;
    } catch {
      if (seq === exportRenderSeq) {
        sizeBadge.textContent = 'Export error';
        sizeBadge.className = 'badge badge--danger mono';
        showToast('Could not render export image (check cross-origin images).', 'danger');
      }
    }
  }

  const renderRatioSection = () => {
    clearEl(ratioWrap);
    ratioWrap.appendChild(
      buildRatioChipBar(getAspectRatio(), (nextRatio) => {
        setAspectRatio(nextRatio, { reflow: true });
        fitCanvasToViewport();
        fileBase = sanitizeFileBase(getProject().title, nextRatio);
        const nameInput = document.getElementById('export-filename-input');
        if (nameInput) nameInput.value = fileBase;
        renderRatioSection();
        measureExport();
      })
    );
  };
  renderRatioSection();
  updateQualityControl();

  const statsBar = el(
    'div',
    { style: { display: 'flex', flexDirection: 'column', gap: '6px' } },
    el(
      'div',
      { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' } },
      dimsBadge,
      sizeBadge
    ),
    el(
      'div',
      {
        style: {
          width: '100%',
          height: '8px',
          borderRadius: '999px',
          background: 'rgba(148,163,184,0.2)',
          overflow: 'hidden'
        }
      },
      meterFill
    ),
    limitNote
  );

  const controls = el(
    'div',
    { style: { display: 'flex', flexDirection: 'column', gap: '10px' } },
    el(
      'div',
      { className: 'field__row' },
      buildSelect({
        label: 'Format',
        options: isTransparent
          ? [
              { label: 'PNG (Transparent / Best)', value: 'image/png' },
              { label: 'WebP (Transparent / Small)', value: 'image/webp' },
              { label: 'JPG (No Transparency)', value: 'image/jpeg' }
            ]
          : [
              { label: 'JPG (Smallest / Recommended)', value: 'image/jpeg' },
              { label: 'WebP (High Quality)', value: 'image/webp' },
              { label: 'PNG (Lossless)', value: 'image/png' }
            ],
        value: selFormat,
        onChange: (v) => {
          selFormat = v;
          updateQualityControl();
          measureExport();
        }
      }),
      buildSelect({
        label: 'Resolution',
        options: [
          { label: '720p (Standard)', value: '720p' },
          { label: '1080p (Full HD)', value: '1080p' }
        ],
        value: selResolution,
        onChange: (v) => {
          selResolution = v;
          setResolution(v);
          measureExport();
        }
      })
    ),
    qualityHost,
    buildTextInput({
      id: 'export-filename-input',
      label: 'File Name (without extension)',
      value: fileBase,
      maxLength: 60,
      onInput: (val) => {
        fileBase = val;
      }
    })
  );

  openModalShell({
    title: isTransparent ? 'Export Transparent Image' : 'Export Thumbnail',
    subtitle: isTransparent
      ? 'PNG & WebP keep transparency — measured against 2 MB limit'
      : 'Client-side JPG, WebP, or PNG export with exact 2 MB check',
    maxWidth: '620px',
    bodyNodes: [ratioWrap, previewStage, statsBar, controls],
    footerNodes: [
      buildButton({ label: 'Cancel', variant: 'ghost', size: 'sm', onClick: () => closeModal() }),
      downloadBtn
    ]
  });

  measureExport();
}

/* ==================== 3. YOUTUBE / SHORTS PREVIEW + SCRIPT IMPORT & FULL AI PACK ==================== */
export async function openYouTubePreviewModal() {
  const initialProj = getProject();
  const ratio = getAspectRatio();
  const meta = { ...getUi().previewMeta };
  let currentTitle = meta.title || initialProj.title || '';
  let mode = ratio === '9:16' ? 'shorts' : (meta.mode === 'shorts' ? 'mobile' : (meta.mode || 'mobile'));
  let ytTheme = meta.ytTheme === 'light' ? 'light' : 'dark';
  let blur = Number(meta.blur) || 0;
  let grayscale = Boolean(meta.grayscale);

  let suggesterOpen = false;
  let sugSource = 'offline'; // 'offline' | 'ai' | 'ai-pack'
  let sugScript = 'auto';
  let sugCategory = 'auto';
  let sugTopic = '';
  let sugStorySummary = '';
  let sugScriptText = '';
  let scriptMeta = null; // { fileName, kind, rawChars, usedChars, trimmed }
  let aiResultCache = null;
  let aiPackCache = null;
  let loadedModels = [];
  let keySettingsOpen = !hasApiKey();
  let keyInputVisible = false;
  let aiReqSeq = 0;
  let modelReqSeq = 0;

  const getTitleRatio = () => (mode === 'shorts' ? '9:16' : getAspectRatio());

  const capturePreviewUrl = async () => {
    const proj = getProject();
    const isTransparent = proj.background?.type === 'transparent';
    const curRatio = getAspectRatio();
    await ensureProjectImagesLoaded(proj);
    return renderToDataUrl(proj, {
      maxEdge: 720,
      aspectRatio: curRatio,
      mime: isTransparent ? 'image/png' : 'image/jpeg',
      quality: isTransparent ? undefined : 0.88
    });
  };

  showLoading('Rendering preview…');
  let imgUrl = '';
  try {
    imgUrl = await capturePreviewUrl();
  } catch {
    showToast('Could not generate preview image.', 'danger');
    hideLoading();
    return;
  }
  hideLoading();

  const previewHost = el('div');
  const synergyHost = el('div');
  const sugListHost = el('div', { style: { display: 'flex', flexDirection: 'column', gap: '8px' } });
  const aiBoxHost = el('div');
  const aiStatusEl = el('div', {
    hidden: true,
    style: {
      fontSize: '11.5px',
      lineHeight: '1.35',
      padding: '6px 8px',
      borderRadius: '6px',
      wordBreak: 'break-word'
    }
  });

  const setAiStatus = (message, tone = 'info') => {
    if (!message) {
      aiStatusEl.hidden = true;
      aiStatusEl.textContent = '';
      return;
    }
    aiStatusEl.hidden = false;
    aiStatusEl.textContent = message;
    if (tone === 'error') {
      aiStatusEl.style.background = 'rgba(239, 68, 68, 0.14)';
      aiStatusEl.style.color = '#FCA5A5';
      aiStatusEl.style.border = '1px solid rgba(239, 68, 68, 0.35)';
    } else if (tone === 'success') {
      aiStatusEl.style.background = 'rgba(16, 185, 129, 0.14)';
      aiStatusEl.style.color = '#6EE7B7';
      aiStatusEl.style.border = '1px solid rgba(16, 185, 129, 0.35)';
    } else {
      aiStatusEl.style.background = 'rgba(99, 102, 241, 0.14)';
      aiStatusEl.style.color = '#C7D2FE';
      aiStatusEl.style.border = '1px solid rgba(99, 102, 241, 0.35)';
    }
  };

  const getImgFilter = () => {
    const parts = [];
    if (blur > 0) parts.push(`blur(${blur}px)`);
    if (grayscale) parts.push('grayscale(100%)');
    return parts.length ? parts.join(' ') : 'none';
  };

  const applyTitle = (newTitle, { notify = false } = {}) => {
    currentTitle = String(newTitle || '');
    meta.title = currentTitle;
    updatePreviewMeta({ title: currentTitle });
    const titleInp = document.getElementById('preview-title-input');
    if (titleInp && titleInp.value !== currentTitle) {
      titleInp.value = currentTitle;
    }
    renderPreviewFrame();
    renderSynergyCard();
    if (notify) {
      showToast('Title applied to preview', 'success', 1600);
    }
  };

  const applyHookToCanvas = async (hookText, { addNew = false } = {}) => {
    const cleanHook = String(hookText || '').trim();
    if (!cleanHook) return;

    let actionLabel = 'Hook added as new text layer';
    if (addNew) {
      addLayer(createTextLayer({ text: cleanHook }), { select: true, recordHistory: true });
    } else {
      const sel = getSelectedLayer();
      const target =
        sel && sel.type === 'text' && !sel.locked
          ? sel
          : getLayers().find((l) => l && l.type === 'text' && !l.locked);

      if (target) {
        updateLayer(target.id, { text: cleanHook }, { recordHistory: true });
        actionLabel = 'Hook applied to canvas (Ctrl+Z to undo)';
      } else {
        addLayer(createTextLayer({ text: cleanHook }), { select: true, recordHistory: true });
      }
    }

    try {
      imgUrl = await capturePreviewUrl();
      renderPreviewFrame();
      renderSynergyCard();
      if (suggesterOpen) renderSuggestionsList();
    } catch {
      /* canvas still updated */
    }
    showToast(actionLabel, 'success', 2200);
  };

  const renderPreviewFrame = () => {
    clearEl(previewHost);
    const proj = getProject();
    const isTransparent = proj.background?.type === 'transparent';
    const curRatio = getAspectRatio();
    const isLight = ytTheme === 'light';
    const bg = isLight ? '#FFFFFF' : '#0F0F0F';
    const fg = isLight ? '#0F0F0F' : '#F1F1F1';
    const sub = isLight ? '#606060' : '#AAAAAA';
    const skel = isLight ? '#E5E7EB' : '#272727';

    const stageBox = el('div', {
      style: {
        background: bg,
        color: fg,
        borderRadius: '12px',
        padding: '14px',
        border: '1px solid var(--border-default, rgba(148,163,184,0.22))',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '12px'
      }
    });

    if (mode === 'shorts') {
      const card = el(
        'div',
        {
          style: {
            position: 'relative',
            width: '100%',
            maxWidth: '250px',
            aspectRatio: '9 / 16',
            borderRadius: '14px',
            overflow: 'hidden',
            background: isTransparent ? CHECKERBOARD_BG : '#000',
            boxShadow: '0 10px 28px rgba(0,0,0,0.45)'
          }
        },
        el('img', {
          src: imgUrl,
          alt: 'Shorts thumbnail preview',
          style: {
            width: '100%',
            height: '100%',
            objectFit: curRatio === '9:16' ? 'cover' : 'contain',
            filter: getImgFilter()
          }
        }),
        el(
          'div',
          {
            style: {
              position: 'absolute',
              right: '8px',
              bottom: '68px',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
              alignItems: 'center',
              color: '#fff',
              fontSize: '9px',
              fontWeight: '700',
              textShadow: '0 1px 3px rgba(0,0,0,0.9)'
            }
          },
          el('div', { style: { width: '32px', height: '32px', borderRadius: '50%', background: 'rgba(0,0,0,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center' }, text: '👍' }),
          el('div', { style: { width: '32px', height: '32px', borderRadius: '50%', background: 'rgba(0,0,0,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center' }, text: '💬' }),
          el('div', { style: { width: '32px', height: '32px', borderRadius: '50%', background: 'rgba(0,0,0,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center' }, text: '↗' })
        ),
        el(
          'div',
          {
            style: {
              position: 'absolute',
              left: '0',
              right: '0',
              bottom: '0',
              padding: '28px 46px 10px 10px',
              background: 'linear-gradient(to top, rgba(0,0,0,0.88), rgba(0,0,0,0))',
              color: '#fff'
            }
          },
          el('div', { style: { fontSize: '11px', fontWeight: '700', marginBottom: '2px' }, text: `@${meta.channel || 'channel'}` }),
          el('div', { style: { fontSize: '11px', lineHeight: '1.25', display: '-webkit-box', WebkitLineClamp: '2', WebkitBoxOrient: 'vertical', overflow: 'hidden' }, text: currentTitle || proj.title })
        )
      );
      stageBox.appendChild(card);
    } else if (mode === 'suggested') {
      const row = el(
        'div',
        { style: { display: 'flex', gap: '8px', width: '100%', maxWidth: '380px', alignItems: 'flex-start' } },
        el(
          'div',
          {
            style: {
              position: 'relative',
              width: '168px',
              height: '94px',
              flexShrink: '0',
              borderRadius: '6px',
              overflow: 'hidden',
              background: isTransparent ? CHECKERBOARD_BG : '#000'
            }
          },
          el('img', {
            src: imgUrl,
            alt: 'Suggested thumbnail 168x94',
            style: {
              width: '100%',
              height: '100%',
              objectFit: curRatio === '16:9' ? 'cover' : 'contain',
              filter: getImgFilter()
            }
          }),
          el('span', {
            text: meta.duration || '05:35',
            style: {
              position: 'absolute',
              right: '4px',
              bottom: '4px',
              padding: '1px 4px',
              borderRadius: '3px',
              background: 'rgba(0,0,0,0.84)',
              color: '#fff',
              fontSize: '10px',
              fontWeight: '700'
            }
          })
        ),
        el(
          'div',
          { style: { flex: '1', minWidth: '0' } },
          el('div', { style: { fontSize: '12px', fontWeight: '600', lineHeight: '1.3' }, text: currentTitle || proj.title }),
          el('div', { style: { fontSize: '11px', color: sub, marginTop: '4px' }, text: meta.channel || '' }),
          el('div', { style: { fontSize: '11px', color: sub }, text: meta.views || '' })
        )
      );
      stageBox.appendChild(row);
      stageBox.appendChild(
        el('div', { style: { fontSize: '11px', color: sub }, text: 'Actual 168×94 px Suggested Sidebar Test' })
      );
    } else {
      const cardMaxW = mode === 'desktop' ? '340px' : '390px';
      const card = el(
        'div',
        { style: { width: '100%', maxWidth: cardMaxW, display: 'flex', flexDirection: 'column', gap: '8px' } },
        el(
          'div',
          {
            style: {
              position: 'relative',
              width: '100%',
              aspectRatio: curRatio === '1:1' ? '1 / 1' : '16 / 9',
              borderRadius: mode === 'desktop' ? '12px' : '8px',
              overflow: 'hidden',
              background: isTransparent ? CHECKERBOARD_BG : '#000'
            }
          },
          el('img', {
            src: imgUrl,
            alt: 'YouTube feed preview',
            style: {
              width: '100%',
              height: '100%',
              objectFit: curRatio === '9:16' ? 'contain' : 'cover',
              filter: getImgFilter()
            }
          }),
          curRatio === '16:9'
            ? el('span', {
                text: meta.duration || '05:35',
                style: {
                  position: 'absolute',
                  right: '6px',
                  bottom: '6px',
                  padding: '2px 5px',
                  borderRadius: '4px',
                  background: 'rgba(0,0,0,0.85)',
                  color: '#fff',
                  fontSize: '11px',
                  fontWeight: '700'
                }
              })
            : null
        ),
        el(
          'div',
          { style: { display: 'flex', gap: '10px', alignItems: 'flex-start' } },
          el('div', { style: { width: '34px', height: '34px', borderRadius: '50%', background: '#F59E0B', flexShrink: '0', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#000', fontWeight: '800', fontSize: '13px' }, text: String(meta.channel || 'C')[0].toUpperCase() }),
          el(
            'div',
            { style: { minWidth: '0', flex: '1' } },
            el('div', { style: { fontSize: '13.5px', fontWeight: '600', lineHeight: '1.3' }, text: currentTitle || proj.title }),
            el('div', { style: { fontSize: '11.5px', color: sub, marginTop: '3px' }, text: `${meta.channel || ''} • ${meta.views || ''}` })
          )
        ),
        el(
          'div',
          { style: { display: 'flex', gap: '8px', alignItems: 'center', opacity: '0.55', marginTop: '4px' } },
          el('div', { style: { width: '80px', height: '45px', borderRadius: '6px', background: skel, flexShrink: '0' } }),
          el('div', { style: { flex: '1', display: 'flex', flexDirection: 'column', gap: '5px' } },
            el('div', { style: { height: '10px', width: '85%', borderRadius: '4px', background: skel } }),
            el('div', { style: { height: '8px', width: '55%', borderRadius: '4px', background: skel } })
          )
        )
      );
      stageBox.appendChild(card);
    }

    previewHost.appendChild(stageBox);
  };

  const renderSynergyCard = () => {
    clearEl(synergyHost);
    const analysis = analyzeTitleSynergy(currentTitle, getProject(), { ratio: getTitleRatio() });
    const tipText = analysis.tips[0] || '';

    const card = el(
      'div',
      {
        style: {
          display: 'flex',
          flexDirection: 'column',
          gap: '5px',
          padding: '8px 10px',
          borderRadius: '8px',
          border: '1px solid var(--border-default, rgba(148,163,184,0.22))',
          background: 'rgba(148,163,184,0.07)'
        }
      },
      el(
        'div',
        {
          style: {
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '6px'
          }
        },
        el(
          'div',
          { style: { display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' } },
          el('span', { className: `badge ${analysis.badgeClass} mono tabular-nums`, text: `${analysis.score}/100 • ${analysis.label}` }),
          el('span', { className: 'badge badge--neutral mono tabular-nums', text: `${analysis.overlapPct}% repeat` })
        ),
        el('span', {
          className: 'mono tabular-nums',
          style: { fontSize: '11px', opacity: '0.8' },
          text: `${analysis.charCount}/100 chars`
        })
      ),
      analysis.charCount > analysis.mobileLimit
        ? el('div', {
            style: { fontSize: '11px', opacity: '0.88', lineHeight: '1.3' },
            text: `Mobile cut (~${analysis.mobileLimit} chars): "${analysis.mobilePreview}"`
          })
        : null,
      tipText
        ? el('div', {
            style: { fontSize: '11px', opacity: '0.82', lineHeight: '1.35' },
            text: tipText
          })
        : null
    );
    synergyHost.appendChild(card);
  };

  const renderTitleCards = (items) => {
    items.forEach((item, idx) => {
      const card = el(
        'div',
        {
          style: {
            display: 'flex',
            flexDirection: 'column',
            gap: '6px',
            padding: '9px 10px',
            borderRadius: '10px',
            border: '1px solid var(--border-default, rgba(148,163,184,0.20))',
            background: 'rgba(148,163,184,0.06)'
          }
        },
        el(
          'div',
          { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' } },
          el(
            'div',
            { style: { display: 'flex', alignItems: 'center', gap: '5px', flexWrap: 'wrap' } },
            el('span', { className: 'badge badge--primary', text: idx === 0 ? `Top • ${item.angle}` : item.angle }),
            el('span', { className: `badge ${item.badgeClass} mono tabular-nums`, text: `${item.score}/100` }),
            el('span', { className: 'mono tabular-nums', style: { fontSize: '10.5px', opacity: '0.75' }, text: `${item.overlapPct}% repeat • ${item.charCount}ch` })
          )
        ),
        el('div', {
          style: { fontSize: '13px', fontWeight: '600', lineHeight: '1.38', wordBreak: 'break-word' },
          text: item.title
        }),
        item.charCount > item.mobileLimit
          ? el('div', {
              style: { fontSize: '10.5px', opacity: '0.75', lineHeight: '1.3' },
              text: `Mobile: ${item.mobilePreview}`
            })
          : null,
        el(
          'div',
          { style: { display: 'flex', flexWrap: 'wrap', gap: '6px' } },
          buildButton({
            label: 'Use in Preview',
            iconName: 'check',
            variant: 'primary',
            size: 'xs',
            onClick: () => applyTitle(item.title, { notify: true })
          }),
          buildButton({
            label: 'Copy Title',
            iconName: 'copy',
            variant: 'secondary',
            size: 'xs',
            onClick: async () => {
              const ok = await copyTextToClipboard(item.title);
              if (ok) showToast('Title copied to clipboard', 'success', 1600);
              else showToast('Copy blocked — select and copy from Title box.', 'warning', 2400);
            }
          })
        )
      );
      sugListHost.appendChild(card);
    });
  };

  const renderPackSections = (pack) => {
    const descText = pack.descriptionText || (pack.descriptionLines || []).join('\n');
    const tagsList = Array.isArray(pack.hashtags) ? pack.hashtags : [];
    const tagsText = tagsList.join(' ');

    // 1. Thumbnail Hooks (1-click apply onto canvas)
    if (Array.isArray(pack.hooks) && pack.hooks.length > 0) {
      const hookBox = el(
        'div',
        {
          style: {
            display: 'flex',
            flexDirection: 'column',
            gap: '7px',
            padding: '10px',
            borderRadius: '10px',
            border: '1px solid rgba(245, 158, 11, 0.35)',
            background: 'rgba(245, 158, 11, 0.08)'
          }
        },
        el(
          'div',
          { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px', flexWrap: 'wrap' } },
          el('span', { style: { fontSize: '12px', fontWeight: '700' }, text: '3 Thumbnail Hooks (1-Click Canvas)' }),
          el('span', { className: 'badge badge--warning', text: '2–4 words' })
        )
      );

      pack.hooks.forEach((hookText) => {
        hookBox.appendChild(
          el(
            'div',
            {
              style: {
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '8px',
                padding: '7px 9px',
                borderRadius: '8px',
                background: 'rgba(15, 23, 42, 0.45)',
                border: '1px solid var(--border-default, rgba(148,163,184,0.18))'
              }
            },
            el('span', {
              text: hookText,
              style: {
                fontSize: '13.5px',
                fontWeight: '700',
                fontFamily: "'Baloo Bhaina 2', 'Noto Sans Odia', 'Noto Sans Devanagari', 'Inter', sans-serif",
                wordBreak: 'break-word',
                flex: '1 1 130px'
              }
            }),
            el(
              'div',
              { style: { display: 'flex', gap: '5px', flexWrap: 'wrap' } },
              buildButton({
                label: 'Use on Canvas',
                iconName: 'check',
                variant: 'primary',
                size: 'xs',
                onClick: () => applyHookToCanvas(hookText, { addNew: false })
              }),
              buildButton({
                label: '+ New',
                iconName: 'plus',
                variant: 'secondary',
                size: 'xs',
                onClick: () => applyHookToCanvas(hookText, { addNew: true })
              }),
              buildButton({
                label: 'Copy',
                iconName: 'copy',
                variant: 'ghost',
                size: 'xs',
                onClick: async () => {
                  const ok = await copyTextToClipboard(hookText);
                  if (ok) showToast('Hook copied', 'success', 1500);
                  else showToast('Copy blocked on this browser.', 'warning', 2200);
                }
              })
            )
          )
        );
      });

      sugListHost.appendChild(hookBox);
    }

    // 2. Description Opening Lines + Hashtags
    if (descText || tagsText) {
      const metaBox = el(
        'div',
        {
          style: {
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
            padding: '10px',
            borderRadius: '10px',
            border: '1px solid var(--border-default, rgba(148,163,184,0.22))',
            background: 'rgba(15, 23, 42, 0.36)'
          }
        }
      );

      if (descText) {
        metaBox.appendChild(
          el('span', { style: { fontSize: '12px', fontWeight: '700' }, text: 'Description Opening (2 Lines)' })
        );
        metaBox.appendChild(
          el('div', {
            text: descText,
            style: {
              fontSize: '12px',
              lineHeight: '1.45',
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-word',
              padding: '7px 9px',
              borderRadius: '7px',
              background: 'rgba(148,163,184,0.08)'
            }
          })
        );
      }

      if (tagsList.length > 0) {
        metaBox.appendChild(
          el('span', { style: { fontSize: '12px', fontWeight: '700' }, text: `Hashtags (${tagsList.length})` })
        );
        metaBox.appendChild(
          el(
            'div',
            { style: { display: 'flex', flexWrap: 'wrap', gap: '5px' } },
            tagsList.map((tag) =>
              el('span', {
                className: 'badge badge--neutral',
                style: { fontSize: '11px', wordBreak: 'break-word' },
                text: tag
              })
            )
          )
        );
      }

      metaBox.appendChild(
        el(
          'div',
          { style: { display: 'flex', flexWrap: 'wrap', gap: '6px' } },
          descText
            ? buildButton({
                label: 'Copy Description',
                iconName: 'copy',
                variant: 'secondary',
                size: 'xs',
                onClick: async () => {
                  const ok = await copyTextToClipboard(descText);
                  if (ok) showToast('Description lines copied', 'success', 1600);
                  else showToast('Copy blocked on this browser.', 'warning', 2200);
                }
              })
            : null,
          tagsText
            ? buildButton({
                label: 'Copy Hashtags',
                iconName: 'copy',
                variant: 'secondary',
                size: 'xs',
                onClick: async () => {
                  const ok = await copyTextToClipboard(tagsText);
                  if (ok) showToast('Hashtags copied', 'success', 1600);
                  else showToast('Copy blocked on this browser.', 'warning', 2200);
                }
              })
            : null,
          descText && tagsText
            ? buildButton({
                label: 'Copy Desc + Tags',
                iconName: 'check',
                variant: 'primary',
                size: 'xs',
                onClick: async () => {
                  const ok = await copyTextToClipboard(`${descText}\n\n${tagsText}`);
                  if (ok) showToast('Description & hashtags copied', 'success', 1600);
                  else showToast('Copy blocked on this browser.', 'warning', 2200);
                }
              })
            : null
        )
      );

      sugListHost.appendChild(metaBox);
    }
  };

  const renderSuggestionsList = () => {
    clearEl(sugListHost);
    const activeRatio = getTitleRatio();
    const curProj = getProject();

    if (sugSource === 'ai-pack' && aiPackCache) {
      const trimNote = aiPackCache.scriptTrimmed
        ? ` • Script auto-trimmed (${aiPackCache.scriptRawChars}ch → excerpt)`
        : '';
      sugListHost.appendChild(
        el('div', {
          style: { fontSize: '11px', opacity: '0.8', lineHeight: '1.35' },
          text: `Gemini Full Pack (${aiPackCache.modelId}) • ${aiPackCache.script.toUpperCase()} • ${activeRatio}${trimNote}`
        })
      );

      renderPackSections(aiPackCache);

      if (aiPackCache.suggestions?.length) {
        sugListHost.appendChild(
          el('div', {
            style: { fontSize: '12px', fontWeight: '700', marginTop: '2px' },
            text: `${aiPackCache.suggestions.length} High-CTR Title Options`
          })
        );
        const scoredTitles = aiPackCache.suggestions
          .map((item) => ({
            ...item,
            ...analyzeTitleSynergy(item.title, curProj, { ratio: activeRatio })
          }))
          .sort((a, b) => b.score - a.score);
        renderTitleCards(scoredTitles);
      }
      return;
    }

    let headerText = '';
    let items = [];

    if (sugSource === 'ai' && aiResultCache?.suggestions?.length) {
      headerText = `Gemini AI (${aiResultCache.modelId}) • ${aiResultCache.script.toUpperCase()} • ${activeRatio} (guide only; real CTR% depends on audience & timing)`;
      items = aiResultCache.suggestions
        .map((item) => ({
          ...item,
          ...analyzeTitleSynergy(item.title, curProj, { ratio: activeRatio })
        }))
        .sort((a, b) => b.score - a.score);
    } else {
      sugSource = 'offline';
      const result = suggestHighCtrTitles(curProj, {
        ratio: activeRatio,
        script: sugScript,
        category: sugCategory,
        topicHint: sugTopic,
        channelName: meta.channel || ''
      });
      headerText = `Offline Formulas • ${result.script.toUpperCase()} • ${result.category} • ${result.ratio} (guide only; real CTR% depends on topic & audience)`;
      items = result.suggestions;
    }

    sugListHost.appendChild(
      el('div', {
        style: { fontSize: '11px', opacity: '0.78', lineHeight: '1.35' },
        text: headerText
      })
    );

    renderTitleCards(items);
  };

  /* ---------- BYOK Gemini AI Control Box + Script Importer ---------- */
  const renderAiBox = () => {
    clearEl(aiBoxHost);
    const keySaved = hasApiKey();
    const savedModel = getModelId();

    const headerRow = el(
      'div',
      {
        style: {
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '6px'
        }
      },
      el(
        'div',
        { style: { display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' } },
        icon('sparkles'),
        el('span', { style: { fontSize: '12px', fontWeight: '700' }, text: 'Gemini AI & Script Pack (BYOK)' }),
        el('span', {
          className: keySaved ? 'badge badge--success mono' : 'badge badge--neutral',
          text: keySaved ? getMaskedApiKey() : 'No Key'
        })
      ),
      buildButton({
        label: keySettingsOpen ? 'Hide Key' : (keySaved ? 'Key / Model' : 'Add Key'),
        iconName: 'lock',
        variant: 'ghost',
        size: 'xs',
        onClick: () => {
          keySettingsOpen = !keySettingsOpen;
          renderAiBox();
        }
      })
    );

    const wrap = el(
      'div',
      {
        style: {
          display: 'flex',
          flexDirection: 'column',
          gap: '8px',
          padding: '9px 10px',
          borderRadius: '9px',
          border: '1px solid var(--border-default, rgba(148,163,184,0.22))',
          background: 'rgba(99, 102, 241, 0.07)'
        }
      },
      headerRow
    );

    if (keySettingsOpen) {
      const keyInput = el('input', {
        id: 'gemini-api-key-input',
        className: 'input',
        type: keyInputVisible ? 'text' : 'password',
        autocomplete: 'off',
        spellcheck: 'false',
        placeholder: keySaved ? 'Paste new key to replace saved key' : 'Paste Google AI Studio API Key',
        style: { flex: '1 1 160px', minWidth: '0', fontSize: '12.5px' }
      });

      const eyeBtn = el(
        'button',
        {
          type: 'button',
          className: 'icon-btn icon-btn--sm',
          'aria-label': keyInputVisible ? 'Hide API key text' : 'Show API key text',
          title: keyInputVisible ? 'Hide key' : 'Show key',
          onClick: () => {
            keyInputVisible = !keyInputVisible;
            keyInput.type = keyInputVisible ? 'text' : 'password';
            eyeBtn.setAttribute('aria-label', keyInputVisible ? 'Hide API key text' : 'Show API key text');
            clearEl(eyeBtn);
            eyeBtn.appendChild(icon(keyInputVisible ? 'eye-off' : 'eye'));
          }
        },
        icon(keyInputVisible ? 'eye-off' : 'eye')
      );

      const modelInput = el('input', {
        id: 'gemini-model-id-input',
        className: 'input mono',
        type: 'text',
        autocomplete: 'off',
        spellcheck: 'false',
        placeholder: 'Tap "Load Models" or enter Model ID',
        style: { flex: '1 1 150px', minWidth: '0', fontSize: '12px' },
        onChange: () => {
          const val = modelInput.value.trim();
          if (val) saveModelId(val);
        }
      });
      modelInput.value = savedModel;

      const loadModelsBtn = buildButton({
        label: 'Load Models',
        iconName: 'refresh-cw',
        variant: 'secondary',
        size: 'xs',
        disabled: !keySaved,
        onClick: async () => {
          const seq = ++modelReqSeq;
          const typedKey = keyInput.value.trim();
          loadModelsBtn.disabled = true;
          setBtnLabel(loadModelsBtn, 'Loading…');
          setAiStatus('Fetching active Gemini models…', 'info');
          try {
            const list = await fetchAvailableGeminiModels(typedKey || '');
            if (seq !== modelReqSeq || !document.body.contains(aiBoxHost)) return;
            loadedModels = list;
            if (!list.length) {
              setAiStatus('No generateContent Gemini models found for this key.', 'error');
            } else {
              if (!getModelId()) saveModelId(list[0].id);
              setAiStatus(`Loaded ${list.length} active model(s). Selected: ${getModelId()}`, 'success');
              renderAiBox();
            }
          } catch (err) {
            if (seq === modelReqSeq && document.body.contains(aiBoxHost)) {
              setAiStatus(err?.message || 'Could not load models.', 'error');
            }
          } finally {
            if (seq === modelReqSeq && document.body.contains(loadModelsBtn)) {
              loadModelsBtn.disabled = !hasApiKey();
              setBtnLabel(loadModelsBtn, 'Load Models');
            }
          }
        }
      });

      const keyControls = el(
        'div',
        { style: { display: 'flex', flexDirection: 'column', gap: '6px' } },
        el('div', { style: { display: 'flex', alignItems: 'center', gap: '6px' } }, keyInput, eyeBtn),
        el(
          'div',
          { style: { display: 'flex', flexWrap: 'wrap', gap: '6px' } },
          buildButton({
            label: 'Save Key',
            iconName: 'check',
            variant: 'primary',
            size: 'xs',
            onClick: () => {
              const res = saveApiKey(keyInput.value);
              if (!res.ok) {
                setAiStatus(res.error || 'Could not save key.', 'error');
                return;
              }
              keyInput.value = '';
              keyInputVisible = false;
              setAiStatus('API key saved in this browser localStorage. Tap "Load Models" next.', 'success');
              showToast('Gemini API key saved locally', 'success', 1800);
              renderAiBox();
            }
          }),
          keySaved
            ? buildButton({
                label: 'Clear Key',
                iconName: 'trash',
                variant: 'danger',
                size: 'xs',
                onClick: () => {
                  clearApiKey();
                  loadedModels = [];
                  setAiStatus('Saved API key removed from this browser.', 'info');
                  showToast('Gemini API key cleared', 'info', 1600);
                  renderAiBox();
                }
              })
            : null
        ),
        el('div', {
          style: { fontSize: '10.5px', opacity: '0.78', lineHeight: '1.35' },
          text: 'Stored only in this browser (localStorage) — not hardcoded in app files. Avoid saving on shared devices; clear when done.'
        }),
        el(
          'div',
          { style: { display: 'flex', flexDirection: 'column', gap: '5px', marginTop: '2px' } },
          el('span', { style: { fontSize: '11px', fontWeight: '600', opacity: '0.85' }, text: 'Gemini Model ID' }),
          loadedModels.length > 0
            ? buildSelect({
                label: '',
                options: loadedModels.map((m) => ({
                  label: m.label && m.label !== m.id ? `${m.id} (${m.label})` : m.id,
                  value: m.id
                })),
                value: loadedModels.some((m) => m.id === savedModel) ? savedModel : loadedModels[0].id,
                onChange: (v) => {
                  saveModelId(v);
                  modelInput.value = v;
                  setAiStatus(`Model set to ${v}`, 'info');
                }
              })
            : null,
          el('div', { style: { display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' } }, modelInput, loadModelsBtn)
        )
      );

      wrap.appendChild(keyControls);
    }

    // Script file import (.txt / .json / .md / .srt / .vtt) + editable paste box
    const scriptFileInput = el('input', {
      type: 'file',
      accept: '.txt,.json,.md,.srt,.vtt,text/plain,application/json',
      style: { display: 'none' },
      onChange: async (e) => {
        const file = e.target.files?.[0];
        e.target.value = '';
        if (!file) return;
        setAiStatus(`Reading ${file.name}…`, 'info');
        const parsed = await extractTextFromScriptFile(file);
        if (!document.body.contains(aiBoxHost)) return;
        if (!parsed.ok) {
          setAiStatus(parsed.error || 'Could not import script file.', 'error');
          return;
        }
        sugScriptText = parsed.text;
        scriptMeta = {
          fileName: parsed.fileName,
          kind: parsed.kind,
          rawChars: parsed.rawChars,
          usedChars: parsed.usedChars,
          trimmed: parsed.trimmed
        };
        setAiStatus(
          parsed.trimmed
            ? `Loaded ${parsed.fileName} (${parsed.rawChars} → ${parsed.usedChars} chars excerpt). Tap "Generate Full Pack".`
            : `Loaded ${parsed.fileName} (${parsed.usedChars} chars). Tap "Generate Full Pack".`,
          'success'
        );
        renderAiBox();
      }
    });

    const scriptCharCountEl = el('span', {
      className: 'mono tabular-nums',
      style: { fontSize: '10.5px', opacity: '0.78' },
      text: `${Array.from(sugScriptText).length} chars`
    });

    const scriptMetaRow = el(
      'div',
      { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' } },
      el(
        'div',
        { style: { display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' } },
        buildButton({
          label: 'Import Script (.txt / .json)',
          iconName: 'upload',
          variant: 'secondary',
          size: 'xs',
          onClick: () => scriptFileInput.click()
        }),
        sugScriptText
          ? buildButton({
              label: 'Clear',
              iconName: 'trash',
              variant: 'ghost',
              size: 'xs',
              onClick: () => {
                sugScriptText = '';
                scriptMeta = null;
                setAiStatus('Script cleared.', 'info');
                renderAiBox();
              }
            })
          : null
      ),
      scriptCharCountEl
    );

    wrap.appendChild(scriptFileInput);
    wrap.appendChild(scriptMetaRow);

    if (scriptMeta) {
      wrap.appendChild(
        el(
          'div',
          { style: { display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '5px' } },
          el('span', { className: 'badge badge--primary', text: `${scriptMeta.fileName} (${scriptMeta.kind.toUpperCase()})` }),
          scriptMeta.trimmed
            ? el('span', {
                className: 'badge badge--warning mono tabular-nums',
                text: `Trimmed ${scriptMeta.rawChars} → ${scriptMeta.usedChars}ch`
              })
            : null
        )
      );
    }

    const scriptInput = buildTextInput({
      id: 'preview-ai-script',
      label: 'Script / Story Excerpt (Optional — auto-trimmed for AI)',
      value: sugScriptText,
      placeholder: 'Import .txt/.json/.srt above or paste your Odia/Hindi/English story script here…',
      multiline: true,
      rows: 3,
      maxLength: 20000,
      onInput: (val) => {
        sugScriptText = val;
        const len = Array.from(val).length;
        scriptCharCountEl.textContent = len > MAX_SCRIPT_CHARS
          ? `${len}ch (auto-trim to ${MAX_SCRIPT_CHARS})`
          : `${len} chars`;
      }
    });
    wrap.appendChild(scriptInput);

    const summaryInput = buildTextInput({
      id: 'preview-ai-summary',
      label: 'Short Story Summary (Optional)',
      value: sugStorySummary,
      placeholder: '1–2 lines about the plot or climax…',
      multiline: true,
      rows: 2,
      maxLength: 400,
      onInput: (val) => {
        sugStorySummary = val;
      }
    });
    wrap.appendChild(summaryInput);

    let genPackBtn;
    let genTitlesBtn;

    const setBusyState = (busy, which = 'pack') => {
      if (genPackBtn) genPackBtn.disabled = busy;
      if (genTitlesBtn) genTitlesBtn.disabled = busy;
      if (genPackBtn) setBtnLabel(genPackBtn, busy && which === 'pack' ? 'Building Pack…' : 'Generate Full Pack');
      if (genTitlesBtn) setBtnLabel(genTitlesBtn, busy && which === 'titles' ? 'Generating…' : 'Titles Only (AI)');
    };

    genPackBtn = buildButton({
      label: 'Generate Full Pack',
      iconName: 'sparkles',
      variant: 'primary',
      size: 'xs',
      onClick: async () => {
        if (!hasApiKey()) {
          keySettingsOpen = true;
          setAiStatus('Save your Google AI Studio API key first.', 'error');
          renderAiBox();
          return;
        }
        const seq = ++aiReqSeq;
        setBusyState(true, 'pack');
        setAiStatus('Generating 3 Hooks, 6 Titles, Description & Hashtags…', 'info');
        try {
          const modelEl = document.getElementById('gemini-model-id-input');
          const manualModel = modelEl ? modelEl.value.trim() : '';
          const res = await generateAiYoutubePack(getProject(), {
            ratio: getTitleRatio(),
            script: sugScript,
            category: sugCategory,
            topicHint: sugTopic,
            storySummary: sugStorySummary,
            scriptText: sugScriptText,
            channelName: meta.channel || '',
            modelId: manualModel || getModelId()
          });
          if (seq !== aiReqSeq || !document.body.contains(sugListHost)) return;
          aiPackCache = res;
          sugSource = 'ai-pack';
          setAiStatus(
            `Pack ready via ${res.modelId}: ${res.hooks.length} hooks, ${res.suggestions.length} titles, desc & ${res.hashtags.length} tags.`,
            'success'
          );
          renderSuggestionsList();
        } catch (err) {
          if (seq === aiReqSeq && document.body.contains(aiBoxHost)) {
            setAiStatus(err?.message || 'AI pack generation failed.', 'error');
          }
        } finally {
          if (seq === aiReqSeq && document.body.contains(aiBoxHost)) {
            setBusyState(false);
          }
        }
      }
    });

    genTitlesBtn = buildButton({
      label: 'Titles Only (AI)',
      iconName: 'type',
      variant: 'secondary',
      size: 'xs',
      onClick: async () => {
        if (!hasApiKey()) {
          keySettingsOpen = true;
          setAiStatus('Save your Google AI Studio API key first.', 'error');
          renderAiBox();
          return;
        }
        const seq = ++aiReqSeq;
        setBusyState(true, 'titles');
        setAiStatus('Calling Gemini API for titles…', 'info');
        try {
          const modelEl = document.getElementById('gemini-model-id-input');
          const manualModel = modelEl ? modelEl.value.trim() : '';
          const res = await generateAiTitles(getProject(), {
            ratio: getTitleRatio(),
            script: sugScript,
            category: sugCategory,
            topicHint: sugTopic,
            storySummary: sugStorySummary,
            scriptText: sugScriptText,
            channelName: meta.channel || '',
            modelId: manualModel || getModelId()
          });
          if (seq !== aiReqSeq || !document.body.contains(sugListHost)) return;
          aiResultCache = res;
          sugSource = 'ai';
          setAiStatus(`Generated ${res.suggestions.length} title ideas via ${res.modelId}.`, 'success');
          renderSuggestionsList();
        } catch (err) {
          if (seq === aiReqSeq && document.body.contains(aiBoxHost)) {
            setAiStatus(err?.message || 'AI title generation failed.', 'error');
          }
        } finally {
          if (seq === aiReqSeq && document.body.contains(aiBoxHost)) {
            setBusyState(false);
          }
        }
      }
    });

    const offlineBtn = buildButton({
      label: 'Offline Formulas',
      variant: sugSource === 'offline' ? 'secondary' : 'ghost',
      size: 'xs',
      onClick: () => {
        sugSource = 'offline';
        setAiStatus('', 'info');
        renderSuggestionsList();
        renderAiBox();
      }
    });

    wrap.appendChild(
      el(
        'div',
        { style: { display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' } },
        genPackBtn,
        genTitlesBtn,
        offlineBtn
      )
    );
    wrap.appendChild(aiStatusEl);

    aiBoxHost.appendChild(wrap);
  };

  const sugPanel = el(
    'div',
    {
      hidden: true,
      style: {
        display: 'flex',
        flexDirection: 'column',
        gap: '10px',
        padding: '10px',
        borderRadius: '10px',
        border: '1px solid var(--border-default, rgba(148,163,184,0.24))',
        background: 'rgba(15,23,42,0.28)'
      }
    },
    el(
      'div',
      { className: 'field__row' },
      buildSelect({
        label: 'Language',
        options: [
          { label: 'Auto Detect', value: 'auto' },
          { label: 'ଓଡ଼ିଆ (Odia)', value: 'or' },
          { label: 'हिन्दी (Hindi)', value: 'hi' },
          { label: 'English', value: 'en' }
        ],
        value: sugScript,
        onChange: (v) => {
          sugScript = v;
          if (sugSource === 'offline') renderSuggestionsList();
        }
      }),
      buildSelect({
        label: 'Video Style',
        options: [
          { label: 'Auto Detect', value: 'auto' },
          { label: 'Bhajan / Devotional', value: 'bhajan' },
          { label: 'Mythology / Story', value: 'mythology' },
          { label: 'Shock / Mystery', value: 'shock' },
          { label: 'VS Comparison', value: 'vs' },
          { label: 'Tutorial / Guide', value: 'tutorial' }
        ],
        value: sugCategory,
        onChange: (v) => {
          sugCategory = v;
          if (sugSource === 'offline') renderSuggestionsList();
        }
      })
    ),
    buildTextInput({
      id: 'preview-sug-topic',
      label: 'Topic / Character Keyword (Optional)',
      value: sugTopic,
      placeholder: 'e.g. ଅଚ୍ୟୁତାନନ୍ଦ ଦାସ, ଶନି ଦେବ, Morning Bhajan',
      maxLength: 50,
      onInput: (val) => {
        sugTopic = val;
        if (sugSource === 'offline') renderSuggestionsList();
      }
    }),
    aiBoxHost,
    sugListHost
  );

  const toggleSugBtn = buildButton({
    label: 'Titles, Hooks & Script Pack (AI)',
    iconName: 'sparkles',
    variant: 'primary',
    size: 'sm',
    block: true,
    onClick: () => {
      suggesterOpen = !suggesterOpen;
      sugPanel.hidden = !suggesterOpen;
      setBtnLabel(toggleSugBtn, suggesterOpen ? 'Hide Title & Pack Studio' : 'Titles, Hooks & Script Pack (AI)');
      if (suggesterOpen) {
        renderAiBox();
        renderSuggestionsList();
        setTimeout(() => {
          sugPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }, 30);
      }
    }
  });

  const modeBar = el(
    'div',
    { style: { display: 'flex', flexWrap: 'wrap', gap: '6px' } },
    [
      { id: 'mobile', label: 'Mobile' },
      { id: 'desktop', label: 'Desktop' },
      { id: 'suggested', label: '168×94' },
      { id: 'shorts', label: 'Shorts (9:16)' }
    ].map((m) =>
      el('button', {
        type: 'button',
        className: mode === m.id ? 'chip is-active' : 'chip',
        text: m.label,
        onClick: (e) => {
          mode = m.id;
          modeBar.querySelectorAll('button').forEach((b) => b.classList.remove('is-active'));
          e.currentTarget.classList.add('is-active');
          updatePreviewMeta({ mode });
          renderPreviewFrame();
          renderSynergyCard();
          if (suggesterOpen) renderSuggestionsList();
        }
      })
    )
  );

  const controls = el(
    'div',
    { style: { display: 'flex', flexDirection: 'column', gap: '10px' } },
    buildTextInput({
      id: 'preview-title-input',
      label: 'Test Video Title',
      value: currentTitle,
      maxLength: 110,
      onInput: (val) => {
        currentTitle = val;
        meta.title = val;
        updatePreviewMeta({ title: val });
        renderPreviewFrame();
        renderSynergyCard();
      }
    }),
    synergyHost,
    toggleSugBtn,
    sugPanel,
    el(
      'div',
      { className: 'field__row' },
      buildSelect({
        label: 'YouTube Theme',
        options: [
          { label: 'Dark Mode', value: 'dark' },
          { label: 'Light Mode', value: 'light' }
        ],
        value: ytTheme,
        onChange: (v) => {
          ytTheme = v;
          updatePreviewMeta({ ytTheme });
          renderPreviewFrame();
        }
      }),
      buildTextInput({
        label: 'Duration Badge',
        value: meta.duration || '05:35',
        maxLength: 10,
        onInput: (val) => {
          meta.duration = val;
          updatePreviewMeta({ duration: val });
          renderPreviewFrame();
        }
      })
    ),
    buildSlider({
      label: 'Squint Blur Test',
      min: 0,
      max: 8,
      value: blur,
      unit: 'px',
      onInput: (v) => {
        blur = v;
        updatePreviewMeta({ blur });
        renderPreviewFrame();
      }
    }),
    buildToggle({
      label: 'Grayscale Contrast Test',
      checked: grayscale,
      onChange: (chk) => {
        grayscale = chk;
        updatePreviewMeta({ grayscale });
        renderPreviewFrame();
      }
    })
  );

  renderPreviewFrame();
  renderSynergyCard();

  openModalShell({
    title: `Feed Preview (${ratio})`,
    subtitle: 'Test readability, UI overlays, Script Import & AI YouTube Pack',
    maxWidth: '660px',
    bodyNodes: [modeBar, previewHost, controls],
    footerNodes: [
      buildButton({
        label: 'Copy Title',
        iconName: 'copy',
        variant: 'secondary',
        size: 'sm',
        onClick: async () => {
          const ok = await copyTextToClipboard(currentTitle);
          if (ok) showToast('Title copied to clipboard', 'success', 1600);
          else showToast('Copy blocked — select and copy from Title box.', 'warning', 2400);
        }
      }),
      buildButton({ label: 'Done', variant: 'primary', size: 'sm', onClick: () => closeModal() })
    ]
  });
}

/* ==================== 4. A/B COMPARE MODAL ==================== */
export function openAbCompareModal() {
  const host = el('div', {
    style: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
      gap: '12px'
    }
  });

  const captureLiveSlot = (slot) => {
    const proj = getProject();
    const isTransparent = proj.background?.type === 'transparent';
    const ratio = getAspectRatio();
    let thumb = '';
    try {
      thumb = renderToDataUrl(proj, {
        maxEdge: 640,
        aspectRatio: ratio,
        mime: isTransparent ? 'image/png' : 'image/jpeg',
        quality: isTransparent ? undefined : 0.82
      });
    } catch {
      thumb = '';
    }
    const ctr = evaluateCtr(proj);
    setAbSlot(slot, {
      title: proj.title,
      aspectRatio: ratio,
      thumb,
      score: ctr.score,
      badgeClass: ctr.badgeClass,
      savedAt: Date.now(),
      project: serializeProject()
    });
    const ok = persistAbSlots(getAbSlots());
    showToast(ok ? t('toast_ab_saved', { slot }) : 'Captured for session (storage full).', ok ? 'success' : 'warning');
    renderSlots();
  };

  const renderSlots = () => {
    clearEl(host);
    const slots = getAbSlots();
    ['A', 'B'].forEach((slot) => {
      const data = slots[slot];
      const slotRatio = data?.aspectRatio || data?.project?.aspectRatio || '';
      const slotIsTransparent = data?.project?.background?.type === 'transparent';
      const card = el(
        'div',
        {
          style: {
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
            padding: '10px',
            borderRadius: '10px',
            border: '1px solid var(--border-default, rgba(148,163,184,0.22))',
            background: 'rgba(15,23,42,0.35)'
          }
        },
        el(
          'div',
          { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' } },
          el('span', { className: 'badge badge--primary', text: slotRatio ? `Slot ${slot} • ${slotRatio}` : `Slot ${slot}` }),
          data
            ? el('span', { className: `badge ${data.badgeClass || 'badge--neutral'} mono`, text: `Score ${data.score ?? '--'}` })
            : el('span', { className: 'badge badge--neutral', text: 'Empty' })
        ),
        el(
          'div',
          {
            style: {
              width: '100%',
              height: '190px',
              borderRadius: '8px',
              background: slotIsTransparent ? CHECKERBOARD_BG : '#05070B',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              overflow: 'hidden'
            }
          },
          data?.thumb
            ? el('img', {
                src: data.thumb,
                alt: `Slot ${slot}`,
                style: { width: '100%', height: '100%', objectFit: 'contain' }
              })
            : el('span', { className: 'panel-note', text: t('ab_empty') })
        ),
        el(
          'div',
          { style: { display: 'flex', flexWrap: 'wrap', gap: '6px' } },
          buildButton({
            label: t('ab_capture'),
            variant: 'primary',
            size: 'xs',
            onClick: () => captureLiveSlot(slot)
          }),
          buildButton({
            label: t('ab_load'),
            variant: 'secondary',
            size: 'xs',
            disabled: !data?.project,
            onClick: () => {
              if (!data?.project) return;
              loadProjectData(data.project, { resetHistory: true });
              fitCanvasToViewport();
              closeModal();
              showToast(`Loaded Version ${slot}`, 'info');
            }
          }),
          buildButton({
            label: 'Clear',
            variant: 'ghost',
            size: 'xs',
            disabled: !data,
            onClick: () => {
              setAbSlot(slot, null);
              persistAbSlots(getAbSlots());
              renderSlots();
            }
          })
        )
      );
      host.appendChild(card);
    });
  };

  renderSlots();

  openModalShell({
    title: 'A/B Visual Compare',
    subtitle: 'Compare two versions side by side (16:9, 9:16, or 1:1)',
    maxWidth: '760px',
    bodyNodes: [
      host,
      el('p', {
        className: 'panel-note',
        style: { margin: '0', fontSize: '11.5px' },
        text: 'Tip: For real audience click data, upload both versions to YouTube Studio "Test & Compare".'
      })
    ],
    footerNodes: [
      buildButton({ label: 'Close', variant: 'primary', size: 'sm', onClick: () => closeModal() })
    ]
  });
}

/* ==================== 5. PROJECT SETTINGS & SHORTCUTS MODAL ==================== */
export function openProjectShortcutsModal() {
  const proj = getProject();
  const ratioWrap = el('div');

  const syncRatioBar = () => {
    clearEl(ratioWrap);
    ratioWrap.appendChild(
      buildRatioChipBar(getAspectRatio(), (nextRatio) => {
        setAspectRatio(nextRatio, { reflow: true });
        fitCanvasToViewport();
        syncRatioBar();
        showToast(`Canvas switched to ${nextRatio}`, 'success', 1800);
      })
    );
  };
  syncRatioBar();

  const shortcuts = [
    ['Ctrl + Z / Ctrl + Y', 'Undo / Redo'],
    ['Ctrl + D', 'Duplicate selected layer'],
    ['Enter (on text)', 'Edit text directly on canvas'],
    ['Arrow / Shift+Arrow', 'Nudge layer (2px / 12px)'],
    ['[ / ]', 'Send backward / Bring forward'],
    ['Delete / Backspace', 'Delete selected layer'],
    ['Esc', 'Close editor or deselect']
  ];

  const scTable = el(
    'div',
    { style: { display: 'flex', flexDirection: 'column', gap: '6px' } },
    shortcuts.map(([k, desc]) =>
      el(
        'div',
        {
          style: {
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '8px',
            fontSize: '12.5px',
            padding: '5px 8px',
            borderRadius: '6px',
            background: 'rgba(148,163,184,0.08)'
          }
        },
        el('span', { className: 'mono', style: { fontWeight: '700' }, text: k }),
        el('span', { style: { opacity: '0.85', textAlign: 'right' }, text: desc })
      )
    )
  );

  openModalShell({
    title: 'Project Settings & Shortcuts',
    subtitle: `${getLogicalSize().label} • ${getResolutionDimensions(proj.resolution, getAspectRatio()).width} × ${getResolutionDimensions(proj.resolution, getAspectRatio()).height} px`,
    maxWidth: '580px',
    bodyNodes: [
      el('div', { style: { fontSize: '12px', fontWeight: '600', opacity: '0.85' }, text: 'Canvas Aspect Ratio' }),
      ratioWrap,
      buildSelect({
        label: 'Export Resolution',
        options: [
          { label: '720p (Standard)', value: '720p' },
          { label: '1080p (Full HD)', value: '1080p' }
        ],
        value: proj.resolution || '720p',
        onChange: (v) => setResolution(v)
      }),
      el(
        'div',
        { style: { display: 'flex', flexWrap: 'wrap', gap: '8px' } },
        buildButton({
          label: 'Backup (.json)',
          iconName: 'file-json',
          variant: 'secondary',
          size: 'sm',
          onClick: () => {
            exportProjectJson();
            showToast(t('toast_json_exported'), 'success');
          }
        }),
        buildButton({
          label: 'Import (.json)',
          iconName: 'folder-open',
          variant: 'secondary',
          size: 'sm',
          onClick: () => {
            closeModal();
            document.getElementById('input-json-import')?.click();
          }
        }),
        buildButton({
          label: 'Reset Canvas',
          iconName: 'trash',
          variant: 'danger',
          size: 'sm',
          onClick: async () => {
            const ok = await showConfirm({
              title: 'Reset Canvas?',
              message: 'Clear all layers and start fresh on the active canvas ratio?',
              confirmLabel: 'Reset',
              danger: true
            });
            if (ok) {
              resetProject({ title: 'Untitled Thumbnail', aspectRatio: getAspectRatio() });
              fitCanvasToViewport();
              closeModal();
              showToast(t('toast_reset'), 'info');
            }
          }
        })
      ),
      el('div', { style: { fontSize: '12px', fontWeight: '600', opacity: '0.85', marginTop: '4px' }, text: 'Keyboard Shortcuts' }),
      scTable
    ],
    footerNodes: [
      buildButton({ label: 'Close', variant: 'primary', size: 'sm', onClick: () => closeModal() })
    ]
  });
}