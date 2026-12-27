/* =========================================================
   CTR THUMBNAIL DESIGN STUDIO — HEADER, STATUS & POPOVERS
   Multi-Ratio Switcher (16:9 / 9:16 / 1:1), Font Library,
   Guides/Project Menus, Mobile Quick-Edit Strip & Readouts
   ========================================================= */

import {
  ASPECT_RATIO_LIST,
  getAspectRatio,
  getGuides,
  getLayers,
  getLogicalSize,
  getProject,
  getResolutionDimensions,
  getSelectedId,
  getSelectedLayer,
  getUi,
  getZoom,
  canRedo,
  canUndo,
  redo,
  setAspectRatio,
  setProjectTitle,
  setResolution,
  setZoom,
  subscribe,
  toggleGuide,
  undo
} from '../core/state.js';
import { getIconSvg } from '../data/assets.js';
import { getLang, t, toggleLang } from '../core/i18n.js';
import { getTheme, toggleTheme } from '../core/theme.js';
import { isMotionEnabled, toggleMotion } from '../core/motion.js';
import { YT_MAX_BYTES } from '../core/export.js';
import { evaluateCtr } from '../core/ctr-analyzer.js';
import { exportProjectJson, saveCurrentAsDraft } from '../core/storage.js';
import {
  fitCanvasToViewport,
  handleLayerAction,
  openInlineTextEditor
} from '../core/interactions.js';
import { openFontLibraryModal } from './font-library.js';
import { clearEl, debounce, el, formatBytes, icon } from './dom.js';
import { showToast } from './toast.js';

const ZOOM_STEPS = [0.5, 0.75, 1, 1.25, 1.5];

let callbacks = {};
let activePopover = null;
let activePopoverAnchor = null;
let lastRenderedRatio = '';

function getRatioIcon(ratioId) {
  if (ratioId === '9:16') return 'smartphone';
  if (ratioId === '1:1') return 'grid';
  return 'monitor';
}

function getSafeZoneChipLabel(ratio) {
  if (ratio === '9:16') return 'Shorts Safe';
  return t('guide_timestamp');
}

function formatSavedTime(ts) {
  if (!ts) return t('status_saved');
  try {
    const d = new Date(ts);
    const timeStr = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    return `${t('status_saved')} • ${timeStr}`;
  } catch {
    return t('status_saved');
  }
}

/* ==================== RATIO SWITCH ACTION ==================== */
function selectAspectRatio(nextRatio) {
  const changed = setAspectRatio(nextRatio, { reflow: true });
  closePopover();
  if (changed) {
    const size = getLogicalSize(nextRatio);
    const dims = getResolutionDimensions(getProject().resolution, nextRatio);
    fitCanvasToViewport();
    showToast(`${size.label} (${size.desc}) • ${dims.width} × ${dims.height} px`, 'success', 2200);
  }
}

/* ==================== POPOVER MANAGEMENT ==================== */
export function closePopover() {
  const layer = document.getElementById('popover-layer');
  if (layer) clearEl(layer);
  if (activePopoverAnchor) {
    activePopoverAnchor.setAttribute('aria-expanded', 'false');
    activePopoverAnchor = null;
  }
  activePopover = null;
}

function positionPopover(popoverEl, anchorEl) {
  const rect = anchorEl.getBoundingClientRect();
  const pw = popoverEl.offsetWidth || 240;
  const ph = popoverEl.offsetHeight || 220;
  const vw = window.innerWidth;
  const vh = window.innerHeight;

  let left = rect.left;
  if (left + pw > vw - 8) left = rect.right - pw;
  left = Math.max(8, Math.min(left, vw - pw - 8));

  let top = rect.bottom + 6;
  if (top + ph > vh - 8) {
    top = Math.max(8, rect.top - ph - 6);
  }
  popoverEl.style.left = `${Math.round(left)}px`;
  popoverEl.style.top = `${Math.round(top)}px`;
}

function openPopover(anchorEl, id, contentBuilder) {
  if (!anchorEl) return;
  if (activePopover === id && activePopoverAnchor === anchorEl) {
    closePopover();
    return;
  }
  closePopover();

  const layer = document.getElementById('popover-layer');
  if (!layer) return;

  const pop = el('div', {
    className: 'popover',
    role: 'menu',
    dataset: { popoverId: id }
  });
  contentBuilder(pop);
  layer.appendChild(pop);
  positionPopover(pop, anchorEl);

  anchorEl.setAttribute('aria-expanded', 'true');
  activePopover = id;
  activePopoverAnchor = anchorEl;
}

function createPopoverItem({ label, iconName = '', rightNode = null, danger = false, onClick }) {
  return el(
    'button',
    {
      type: 'button',
      className: danger ? 'popover__item popover__item--danger' : 'popover__item',
      role: 'menuitem',
      onClick: () => {
        onClick();
      }
    },
    el('span', { className: 'popover__item-main' }, iconName ? icon(iconName) : null, el('span', { text: label })),
    rightNode || null
  );
}

function createCheckBadge(active) {
  return el(
    'span',
    { className: active ? 'badge badge--primary' : 'badge badge--neutral' },
    el('span', { text: active ? 'ON' : 'OFF' })
  );
}

function buildRatioPopover(pop) {
  const activeRatio = getAspectRatio();
  pop.appendChild(el('div', { className: 'popover__heading', text: 'Canvas Aspect Ratio' }));
  ASPECT_RATIO_LIST.forEach((item) => {
    const isActive = item.id === activeRatio;
    pop.appendChild(
      createPopoverItem({
        label: `${item.label} • ${item.desc}`,
        iconName: getRatioIcon(item.id),
        rightNode: createCheckBadge(isActive),
        onClick: () => selectAspectRatio(item.id)
      })
    );
  });
}

function buildRatioChipStrip() {
  const activeRatio = getAspectRatio();
  return el(
    'div',
    {
      style: {
        display: 'flex',
        gap: '6px',
        padding: '4px 8px 6px'
      },
      role: 'group',
      'aria-label': 'Select canvas aspect ratio'
    },
    ASPECT_RATIO_LIST.map((item) =>
      el('button', {
        type: 'button',
        className: item.id === activeRatio ? 'chip is-active' : 'chip',
        style: { flex: '1 1 0', justifyContent: 'center', minHeight: '30px', paddingInline: '6px' },
        'aria-pressed': String(item.id === activeRatio),
        title: `${item.label} — ${item.desc}`,
        text: item.label,
        onClick: () => selectAspectRatio(item.id)
      })
    )
  );
}

function buildGuidesPopover(pop) {
  const g = getGuides();
  const ratio = getAspectRatio();
  pop.appendChild(el('div', { className: 'popover__heading', text: t('guides') }));
  if (ratio !== '1:1') {
    pop.appendChild(
      createPopoverItem({
        label: getSafeZoneChipLabel(ratio),
        iconName: 'clock',
        rightNode: createCheckBadge(g.timestamp),
        onClick: () => {
          toggleGuide('timestamp');
          closePopover();
        }
      })
    );
  }
  pop.appendChild(
    createPopoverItem({
      label: t('guide_thirds'),
      iconName: 'grid',
      rightNode: createCheckBadge(g.thirds),
      onClick: () => {
        toggleGuide('thirds');
        closePopover();
      }
    })
  );
  pop.appendChild(
    createPopoverItem({
      label: t('guide_margin'),
      iconName: 'maximize',
      rightNode: createCheckBadge(g.safeMargin),
      onClick: () => {
        toggleGuide('safeMargin');
        closePopover();
      }
    })
  );
  pop.appendChild(
    createPopoverItem({
      label: t('guide_snap'),
      iconName: 'magnet',
      rightNode: createCheckBadge(g.snap),
      onClick: () => {
        toggleGuide('snap');
        closePopover();
      }
    })
  );
  pop.appendChild(el('div', { className: 'popover__divider' }));
  pop.appendChild(
    createPopoverItem({
      label: `${t('fit_canvas')} (${ratio})`,
      iconName: 'refresh-cw',
      onClick: () => {
        setZoom('fit');
        fitCanvasToViewport();
        closePopover();
      }
    })
  );
}

function buildProjectPopover(pop, { includeMobileControls = false } = {}) {
  const proj = getProject();
  const ratio = getAspectRatio();
  const dims = getResolutionDimensions(proj.resolution, ratio);
  const g = getGuides();

  pop.appendChild(el('div', { className: 'popover__heading', text: 'Canvas Ratio' }));
  pop.appendChild(buildRatioChipStrip());
  pop.appendChild(el('div', { className: 'popover__divider' }));

  pop.appendChild(el('div', { className: 'popover__heading', text: 'Project' }));
  pop.appendChild(
    createPopoverItem({
      label: 'New / Templates',
      iconName: 'layout-template',
      onClick: () => {
        closePopover();
        callbacks.onOpenQuickStart?.();
      }
    })
  );
  pop.appendChild(
    createPopoverItem({
      label: t('font_library'),
      iconName: 'type',
      onClick: () => {
        closePopover();
        openFontLibraryModal();
      }
    })
  );
  pop.appendChild(
    createPopoverItem({
      label: t('save_draft_btn'),
      iconName: 'save',
      onClick: () => {
        closePopover();
        const res = saveCurrentAsDraft();
        if (res.ok) {
          showToast(t('toast_draft_saved'), 'success');
          callbacks.onDraftSaved?.();
        } else {
          showToast('Storage quota reached. Delete older drafts first.', 'warning');
        }
      }
    })
  );
  pop.appendChild(
    createPopoverItem({
      label: 'Export Backup (.json)',
      iconName: 'file-json',
      onClick: () => {
        closePopover();
        exportProjectJson();
        showToast(t('toast_json_exported'), 'success');
      }
    })
  );
  pop.appendChild(
    createPopoverItem({
      label: 'Import Backup (.json)',
      iconName: 'folder-open',
      onClick: () => {
        closePopover();
        document.getElementById('input-json-import')?.click();
      }
    })
  );

  if (includeMobileControls) {
    pop.appendChild(el('div', { className: 'popover__divider' }));
    pop.appendChild(el('div', { className: 'popover__heading', text: 'Preview & Tools' }));
    pop.appendChild(
      createPopoverItem({
        label: 'YouTube Preview',
        iconName: 'play-square',
        onClick: () => {
          closePopover();
          callbacks.onOpenPreview?.();
        }
      })
    );
    pop.appendChild(
      createPopoverItem({
        label: 'A/B Compare',
        iconName: 'columns',
        onClick: () => {
          closePopover();
          callbacks.onOpenAbCompare?.();
        }
      })
    );
    if (ratio !== '1:1') {
      pop.appendChild(
        createPopoverItem({
          label: getSafeZoneChipLabel(ratio),
          iconName: 'clock',
          rightNode: createCheckBadge(g.timestamp),
          onClick: () => {
            toggleGuide('timestamp');
            closePopover();
          }
        })
      );
    }
    pop.appendChild(
      createPopoverItem({
        label: t('guide_thirds'),
        iconName: 'grid',
        rightNode: createCheckBadge(g.thirds),
        onClick: () => {
          toggleGuide('thirds');
          closePopover();
        }
      })
    );
    pop.appendChild(
      createPopoverItem({
        label: t('guide_snap'),
        iconName: 'magnet',
        rightNode: createCheckBadge(g.snap),
        onClick: () => {
          toggleGuide('snap');
          closePopover();
        }
      })
    );
    pop.appendChild(
      createPopoverItem({
        label: `Resolution (${dims.label})`,
        iconName: 'monitor',
        rightNode: el('span', { className: 'badge badge--neutral mono', text: dims.label }),
        onClick: () => {
          setResolution(proj.resolution === '720p' ? '1080p' : '720p');
          closePopover();
        }
      })
    );
    pop.appendChild(
      createPopoverItem({
        label: getTheme() === 'dark' ? 'Light Theme' : 'Dark Theme',
        iconName: getTheme() === 'dark' ? 'sun' : 'moon',
        onClick: () => {
          toggleTheme();
          closePopover();
        }
      })
    );
    pop.appendChild(
      createPopoverItem({
        label: getLang() === 'en' ? 'Language: ଓଡ଼ିଆ' : 'Language: English',
        iconName: 'globe',
        onClick: () => {
          toggleLang();
          closePopover();
        }
      })
    );
  }
pop.appendChild(el('div', { className: 'popover__divider' }));
pop.appendChild(
  createPopoverItem({
    label: 'Animations / Motion',
    iconName: 'sparkles',
    rightNode: createCheckBadge(isMotionEnabled()),
    onClick: () => {
      const active = toggleMotion();
      closePopover();
      showToast(active ? 'Animations enabled' : 'Animations paused', 'info', 1600);
    }
  })
);
pop.appendChild(
  createPopoverItem({
    label: 'Project Settings & Shortcuts',
    iconName: 'help-circle',
    onClick: () => {
      closePopover();
      callbacks.onOpenShortcuts?.();
    }
  })
);
  pop.appendChild(el('div', { className: 'popover__divider' }));
  pop.appendChild(
    createPopoverItem({
      
      label: 'Project Settings & Shortcuts',
      iconName: 'help-circle',
      onClick: () => {
        closePopover();
        callbacks.onOpenShortcuts?.();
      }
    })
  );
}

/* ==================== DESKTOP RATIO CHIP ==================== */
function ensureDesktopRatioChip() {
  const safeChip = document.getElementById('chip-safe-zone');
  if (!safeChip || !safeChip.parentNode) return null;
  let btn = document.getElementById('chip-aspect-ratio');
  if (!btn) {
    btn = el(
      'button',
      {
        id: 'chip-aspect-ratio',
        type: 'button',
        className: 'chip chip--accent',
        'aria-haspopup': 'menu',
        'aria-expanded': 'false',
        title: 'Switch canvas aspect ratio (16:9 / 9:16 / 1:1)',
        onClick: (e) => {
          openPopover(e.currentTarget, 'ratio', buildRatioPopover);
        }
      },
      icon(getRatioIcon(getAspectRatio())),
      el('span', { id: 'chip-aspect-ratio-label', text: getAspectRatio() })
    );
    safeChip.parentNode.insertBefore(btn, safeChip);
  }
  return btn;
}

/* ==================== SYNC FUNCTIONS ==================== */
export function updateCtrBadge(evaluation = null) {
  const result = evaluation || evaluateCtr(getProject());
  const ratio = getAspectRatio();
  const btn = document.getElementById('btn-ctr-badge');
  const valEl = document.getElementById('ctr-badge-value');
  if (valEl) valEl.textContent = String(result.score);
  if (btn) {
    btn.classList.remove('badge--success', 'badge--warning', 'badge--danger');
    btn.classList.add(result.badgeClass);
    btn.title = `CTR Readiness (${ratio}): ${result.score}/100 (${t(result.labelKey)})`;
  }
}

function syncHeader() {
  const proj = getProject();
  const ratio = getAspectRatio();
  const titleInput = document.getElementById('project-title-input');
  if (titleInput && document.activeElement !== titleInput && titleInput.value !== proj.title) {
    titleInput.value = proj.title;
  }

  const undoBtn = document.getElementById('btn-undo');
  const redoBtn = document.getElementById('btn-redo');
  if (undoBtn) undoBtn.disabled = !canUndo();
  if (redoBtn) redoBtn.disabled = !canRedo();

  const resBtn = document.getElementById('btn-resolution-toggle');
  const resLabel = document.getElementById('resolution-label');
  const dims = getResolutionDimensions(proj.resolution, ratio);
  if (resLabel) resLabel.textContent = dims.label;
  if (resBtn) resBtn.title = `${ratio} • ${dims.width} × ${dims.height} px`;

  const ui = getUi();
  const dot = document.getElementById('unsaved-dot');
  if (dot) dot.hidden = ui.saveStatus !== 'dirty';
}

function syncGuideChips() {
  const g = getGuides();
  const ratio = getAspectRatio();

  const ratioChip = ensureDesktopRatioChip();
  if (ratioChip) {
    const labelEl = ratioChip.querySelector('#chip-aspect-ratio-label');
    const iconSlot = ratioChip.querySelector('[data-icon]');
    if (labelEl) labelEl.textContent = ratio;
    if (iconSlot) {
      const iconName = getRatioIcon(ratio);
      iconSlot.setAttribute('data-icon', iconName);
      iconSlot.innerHTML = getIconSvg(iconName);
    }
  }

  const safeNode = document.getElementById('chip-safe-zone');
  if (safeNode) {
    safeNode.hidden = ratio === '1:1';
    safeNode.classList.toggle('is-active', Boolean(g.timestamp));
    safeNode.setAttribute('aria-pressed', String(Boolean(g.timestamp)));
    const labelSpan = safeNode.querySelector('span:last-child');
    if (labelSpan && !labelSpan.hasAttribute('data-icon')) {
      labelSpan.textContent = getSafeZoneChipLabel(ratio);
    }
  }

  const setChip = (id, active) => {
    const node = document.getElementById(id);
    if (!node) return;
    node.classList.toggle('is-active', Boolean(active));
    node.setAttribute('aria-pressed', String(Boolean(active)));
  };
  setChip('chip-thirds', g.thirds);
  setChip('chip-snap', g.snap);

  const zoom = getZoom();
  const zoomSelect = document.getElementById('zoom-select');
  if (zoomSelect) {
    const val = zoom === 'fit' ? 'fit' : String(zoom);
    if (Array.from(zoomSelect.options).some((o) => o.value === val)) {
      zoomSelect.value = val;
    }
  }
  const statusZoom = document.getElementById('status-zoom');
  if (statusZoom) {
    statusZoom.textContent = zoom === 'fit' ? 'Fit' : `${Math.round(Number(zoom) * 100)}%`;
  }
}

function syncStatusBar() {
  const ui = getUi();
  const proj = getProject();
  const ratio = getAspectRatio();
  const dims = getResolutionDimensions(proj.resolution, ratio);

  const dot = document.getElementById('save-status-dot');
  const text = document.getElementById('save-status-text');
  if (dot) {
    dot.className = 'status-dot';
    if (ui.saveStatus === 'dirty') dot.classList.add('status-dot--dirty');
    else if (ui.saveStatus === 'error') dot.classList.add('status-dot--error');
    else dot.classList.add('status-dot--saved');
  }
  if (text) {
    if (ui.saveStatus === 'dirty') text.textContent = t('status_dirty');
    else if (ui.saveStatus === 'error') text.textContent = t('status_error');
    else text.textContent = formatSavedTime(ui.lastSavedAt);
  }

  const dimEl = document.getElementById('status-dimensions');
  if (dimEl) dimEl.textContent = `${dims.width} × ${dims.height} px • ${ratio}`;

  const sizeEl = document.getElementById('status-filesize');
  if (sizeEl) {
    const bytes = ui.estimatedBytes || 0;
    sizeEl.textContent = bytes > 0 ? `JPG ~${formatBytes(bytes)} / 2 MB` : 'JPG ~-- KB / 2 MB';
    sizeEl.className = 'badge mono tabular-nums';
    if (bytes > YT_MAX_BYTES) sizeEl.classList.add('badge--danger');
    else if (bytes > YT_MAX_BYTES * 0.85) sizeEl.classList.add('badge--warning');
    else if (bytes > 0) sizeEl.classList.add('badge--success');
    else sizeEl.classList.add('badge--neutral');
  }

  const layerInfo = document.getElementById('status-layer-info');
  if (layerInfo) {
    const selected = getSelectedLayer();
    const layers = getLayers();
    if (!selected) {
      layerInfo.textContent = t('status_canvas_selected');
    } else {
      const idx = layers.findIndex((l) => l.id === selected.id);
      layerInfo.textContent = `X:${Math.round(selected.x)} Y:${Math.round(selected.y)} • L${idx + 1}/${layers.length}`;
    }
  }
}

function renderMobileActionStrip() {
  const strip = document.getElementById('mobile-action-strip');
  if (!strip) return;
  clearEl(strip);

  const ratio = getAspectRatio();
  const selected = getSelectedLayer();

  if (!selected) {
    const g = getGuides();
    strip.appendChild(
      el(
        'button',
        {
          type: 'button',
          className: 'chip chip--accent',
          'aria-haspopup': 'menu',
          'aria-expanded': 'false',
          onClick: (e) => openPopover(e.currentTarget, 'mobile-ratio', buildRatioPopover)
        },
        icon(getRatioIcon(ratio)),
        el('span', { text: ratio })
      )
    );
    strip.appendChild(
      el(
        'button',
        {
          type: 'button',
          className: 'chip',
          onClick: () => callbacks.onOpenPreview?.()
        },
        icon('play-square'),
        el('span', { text: t('yt_preview') })
      )
    );
    strip.appendChild(
      el(
        'button',
        {
          type: 'button',
          className: 'chip',
          onClick: () => callbacks.onOpenAbCompare?.()
        },
        icon('columns'),
        el('span', { text: 'A/B' })
      )
    );
    strip.appendChild(
      el(
        'button',
        {
          type: 'button',
          className: 'chip',
          onClick: () => openFontLibraryModal()
        },
        icon('type'),
        el('span', { text: 'Fonts' })
      )
    );
    if (ratio !== '1:1') {
      strip.appendChild(
        el(
          'button',
          {
            type: 'button',
            className: g.timestamp ? 'chip is-active' : 'chip',
            'aria-pressed': String(g.timestamp),
            onClick: () => toggleGuide('timestamp')
          },
          icon('clock'),
          el('span', { text: ratio === '9:16' ? 'Shorts' : '12:43' })
        )
      );
    }
    strip.appendChild(
      el(
        'button',
        {
          type: 'button',
          className: g.thirds ? 'chip is-active' : 'chip',
          'aria-pressed': String(g.thirds),
          onClick: () => toggleGuide('thirds')
        },
        icon('grid'),
        el('span', { text: 'Grid' })
      )
    );
    return;
  }

  // Prominent direct text edit & font buttons when a text layer is selected on mobile
  if (selected.type === 'text' && !selected.locked) {
    strip.appendChild(
      el(
        'button',
        {
          type: 'button',
          className: 'chip chip--accent',
          onClick: () => openInlineTextEditor(selected.id)
        },
        icon('edit-3'),
        el('span', { text: t('edit_text') })
      )
    );
    strip.appendChild(
      el(
        'button',
        {
          type: 'button',
          className: 'chip',
          onClick: () => openFontLibraryModal()
        },
        icon('type'),
        el('span', { text: 'Fonts' })
      )
    );
  }

  const actions = [
    { id: 'bring-forward', iconName: 'arrow-up', label: 'Fwd' },
    { id: 'send-backward', iconName: 'arrow-down', label: 'Bwd' },
    { id: 'center-h', iconName: 'align-center-h', label: 'Center' },
    { id: 'flip-h', iconName: 'flip-h', label: 'Flip' },
    { id: 'duplicate', iconName: 'copy', label: 'Dup' },
    { id: 'toggle-lock', iconName: selected.locked ? 'unlock' : 'lock', label: selected.locked ? 'Unlock' : 'Lock' },
    { id: 'delete', iconName: 'trash', label: 'Del', danger: true }
  ];

  actions.forEach((act) => {
    strip.appendChild(
      el(
        'button',
        {
          type: 'button',
          className: 'chip',
          style: act.danger ? { color: 'var(--color-danger-text)' } : null,
          onClick: () => handleLayerAction(act.id, selected.id)
        },
        icon(act.iconName),
        el('span', { text: act.label })
      )
    );
  });
}

function stepZoom(delta) {
  const cur = getZoom();
  let numeric = 1;
  if (cur === 'fit') {
    const frame = document.getElementById('canvas-frame');
    const size = getLogicalSize(getAspectRatio());
    numeric = frame ? frame.getBoundingClientRect().width / size.w : 1;
  } else {
    numeric = Number(cur) || 1;
  }
  if (delta > 0) {
    const next = ZOOM_STEPS.find((s) => s > numeric + 0.04) ?? ZOOM_STEPS[ZOOM_STEPS.length - 1];
    setZoom(next);
  } else {
    const rev = [...ZOOM_STEPS].reverse();
    const next = rev.find((s) => s < numeric - 0.04) ?? ZOOM_STEPS[0];
    setZoom(next);
  }
}

/* ==================== INITIALIZATION ==================== */
export function initHeaderStatus(userCallbacks = {}) {
  callbacks = userCallbacks;

  const titleInput = document.getElementById('project-title-input');
  if (titleInput) {
    titleInput.addEventListener('change', (e) => setProjectTitle(e.target.value));
    titleInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        titleInput.blur();
      }
    });
  }

  document.getElementById('btn-undo')?.addEventListener('click', () => undo());
  document.getElementById('btn-redo')?.addEventListener('click', () => redo());

  document.getElementById('btn-zoom-out')?.addEventListener('click', () => stepZoom(-1));
  document.getElementById('btn-zoom-in')?.addEventListener('click', () => stepZoom(1));
  document.getElementById('zoom-select')?.addEventListener('change', (e) => {
    setZoom(e.target.value === 'fit' ? 'fit' : Number(e.target.value));
  });

  document.getElementById('btn-resolution-toggle')?.addEventListener('click', () => {
    const proj = getProject();
    const ratio = getAspectRatio();
    setResolution(proj.resolution === '720p' ? '1080p' : '720p');
    const dims = getResolutionDimensions(getProject().resolution, ratio);
    showToast(`Canvas set to ${dims.width} × ${dims.height} (${dims.ratio})`, 'info', 2000);
  });

  document.getElementById('btn-guides')?.addEventListener('click', (e) => {
    openPopover(e.currentTarget, 'guides', buildGuidesPopover);
  });

  document.getElementById('btn-project-menu')?.addEventListener('click', (e) => {
    openPopover(e.currentTarget, 'project', (pop) =>
      buildProjectPopover(pop, { includeMobileControls: window.innerWidth < 1024 })
    );
  });

  document.getElementById('btn-mobile-menu')?.addEventListener('click', (e) => {
    openPopover(e.currentTarget, 'mobile-menu', (pop) =>
      buildProjectPopover(pop, { includeMobileControls: true })
    );
  });

  document.getElementById('btn-ctr-badge')?.addEventListener('click', () => {
    callbacks.onOpenCtrAudit?.();
  });

  document.getElementById('btn-ab-compare')?.addEventListener('click', () => {
    callbacks.onOpenAbCompare?.();
  });

  document.getElementById('btn-yt-preview')?.addEventListener('click', () => {
    callbacks.onOpenPreview?.();
  });

  document.getElementById('btn-theme-toggle')?.addEventListener('click', () => toggleTheme());
  document.getElementById('btn-lang-toggle')?.addEventListener('click', () => toggleLang());

  document.getElementById('btn-export-primary')?.addEventListener('click', () => {
    callbacks.onOpenExport?.();
  });

  document.getElementById('btn-shortcuts')?.addEventListener('click', () => {
    callbacks.onOpenShortcuts?.();
  });

  // Quick toggle chips below stage
  document.getElementById('chip-safe-zone')?.addEventListener('click', () => toggleGuide('timestamp'));
  document.getElementById('chip-thirds')?.addEventListener('click', () => toggleGuide('thirds'));
  document.getElementById('chip-snap')?.addEventListener('click', () => toggleGuide('snap'));
  document.getElementById('chip-fit')?.addEventListener('click', () => {
    setZoom('fit');
    fitCanvasToViewport();
  });

  // Close popovers on outside click / Escape
  document.addEventListener('click', (e) => {
    if (!activePopover) return;
    const popLayer = document.getElementById('popover-layer');
    if (popLayer?.contains(e.target)) return;
    if (activePopoverAnchor?.contains(e.target)) return;
    closePopover();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && activePopover) {
      e.stopPropagation();
      closePopover();
    }
  });

  window.addEventListener('resize', () => {
    if (activePopover) closePopover();
  });

  window.addEventListener('studio:langchange', () => {
    syncStatusBar();
    syncGuideChips();
    updateCtrBadge();
    renderMobileActionStrip();
  });

  const debouncedCtr = debounce(() => updateCtrBadge(), 140);

  subscribe(['project', 'layers', 'history', 'save'], () => {
    const ratio = getAspectRatio();
    syncHeader();
    syncStatusBar();
    if (ratio !== lastRenderedRatio) {
      lastRenderedRatio = ratio;
      syncGuideChips();
      renderMobileActionStrip();
    }
  });
  subscribe(['project', 'layers'], debouncedCtr);
  subscribe(['selection'], () => {
    syncStatusBar();
    renderMobileActionStrip();
  });
  subscribe(['guides'], () => {
    syncGuideChips();
    renderMobileActionStrip();
  });

  const themeBtnIcon = document.querySelector('#btn-theme-toggle [data-icon]');
  if (themeBtnIcon) {
    themeBtnIcon.innerHTML = getIconSvg(getTheme() === 'dark' ? 'sun' : 'moon');
  }

  lastRenderedRatio = getAspectRatio();
  ensureDesktopRatioChip();
  syncHeader();
  syncGuideChips();
  syncStatusBar();
  renderMobileActionStrip();
  updateCtrBadge();

  return {
    hasSelectedLayer: () => Boolean(getSelectedId())
  };
}