/* =========================================================
   CTR THUMBNAIL DESIGN STUDIO — TOOL RAIL, DRAWER & PANELS
   Shared Desktop/Mobile Host + 6 Panels (Templates, Uploads,
   Text + Font Library, Elements, Layers, Drafts & A/B Slots)
   ========================================================= */

import {
  LOGICAL_W,
  LOGICAL_H,
  addLayer,
  applyTemplate,
  createElementLayer,
  createTextLayer,
  duplicateLayer,
  getAbSlots,
  getLayers,
  getProject,
  getSelectedId,
  getSelectedLayer,
  getSessionUploads,
  moveLayerStep,
  removeLayer,
  removeSessionUpload,
  reorderLayer,
  selectLayer,
  serializeProject,
  setAbSlot,
  setUi,
  subscribe,
  updateBackground,
  updateLayer,
  loadProjectData
} from '../core/state.js';
import {
  BG_PRESETS,
  ELEMENTS,
  ELEMENT_CATEGORIES,
  getElementById
} from '../data/assets.js';
import {
  HOOK_TEXT_PRESETS,
  TEMPLATE_CATEGORIES,
  TEMPLATES
} from '../data/templates.js';
import { renderToDataUrl } from '../core/renderer.js';
import { openInlineTextEditor } from '../core/interactions.js';
import { evaluateCtr } from '../core/ctr-analyzer.js';
import {
  deleteDraftById,
  listDrafts,
  openDraftById,
  persistAbSlots,
  readImageFile,
  saveCurrentAsDraft
} from '../core/storage.js';
import { t } from '../core/i18n.js';
import { openFontLibraryModal } from './font-library.js';
import { buildButton, buildEmptyState, buildIconButton, clearEl, el, icon } from './dom.js';
import { showConfirm, showToast } from './toast.js';

const TOOL_TITLE_KEYS = {
  templates: 'tab_templates',
  uploads: 'tab_uploads',
  text: 'tab_text',
  elements: 'tab_elements',
  layers: 'tab_layers',
  drafts: 'tab_drafts',
  edit: 'tab_properties'
};

let callbacks = {};
let activeTool = 'templates';
let drawerOpen = true;
let inspectorOpen = false;
let mobileSheetOpen = false;
let mobileTab = null;

let templateCategory = 'all';
let elementCategory = 'all';
let templateThumbCache = new Map();
let renamingLayerId = null;
let draggingLayerIdx = null;
let sheetDragStartY = null;

let hostEls = {};

function isMobileView() {
  return window.innerWidth < 768;
}

function isDesktopWide() {
  return window.innerWidth >= 1280;
}

function isTabletView() {
  return window.innerWidth >= 768 && window.innerWidth < 1280;
}

/* ==================== TEMPLATE PREVIEW CACHE ==================== */
export function buildTemplateThumbUrl(template) {
  if (!template) return '';
  if (templateThumbCache.has(template.id)) {
    return templateThumbCache.get(template.id);
  }
  const fakeProject = {
    background: template.background,
    layers: (template.layers || []).map((l, idx) => ({ ...l, id: `tpl-${template.id}-${idx}` }))
  };
  let url = '';
  try {
    url = renderToDataUrl(fakeProject, {
      width: 320,
      height: 180,
      mime: 'image/jpeg',
      quality: 0.72
    });
  } catch {
    url = '';
  }
  templateThumbCache.set(template.id, url);
  return url;
}

export function refreshTemplateThumbnails() {
  templateThumbCache.clear();
  if (activeTool === 'templates' || (isMobileView() && mobileTab === 'templates')) {
    renderActivePanel();
  }
}

/* ==================== PANEL RENDERERS ==================== */
function renderTemplatesPanel(container) {
  const wrap = el('div', { className: 'panel-stack' });

  const chipRow = el('div', { className: 'chip-row', role: 'group', 'aria-label': 'Template categories' });
  TEMPLATE_CATEGORIES.forEach((cat) => {
    const isActive = cat.id === templateCategory;
    chipRow.appendChild(
      el('button', {
        type: 'button',
        className: isActive ? 'chip is-active' : 'chip',
        'aria-pressed': String(isActive),
        text: t(cat.labelKey),
        onClick: () => {
          templateCategory = cat.id;
          renderTemplatesPanel(container);
        }
      })
    );
  });
  wrap.appendChild(chipRow);

  const list = templateCategory === 'all'
    ? TEMPLATES
    : TEMPLATES.filter((tpl) => tpl.category === templateCategory);

  const grid = el('div', { className: 'template-grid' });
  list.forEach((tpl) => {
    const imgUrl = buildTemplateThumbUrl(tpl);
    grid.appendChild(
      el(
        'button',
        {
          type: 'button',
          className: 'thumb-card',
          onClick: () => {
            applyTemplate(tpl);
            showToast(`${t('toast_template_applied')}: ${tpl.title}`, 'success');
            if (isMobileView()) closeAllOverlays();
          }
        },
        el(
          'div',
          { className: 'thumb-card__media' },
          el('img', { src: imgUrl, alt: `${tpl.title} template preview`, loading: 'lazy' })
        ),
        el('div', { className: 'thumb-card__meta' }, el('span', { className: 'thumb-card__title', text: tpl.title }))
      )
    );
  });
  wrap.appendChild(grid);

  clearEl(container);
  container.appendChild(wrap);
}

function renderUploadsPanel(container) {
  const wrap = el('div', { className: 'panel-stack' });

  const dropzone = el(
    'div',
    { className: 'upload-dropzone' },
    icon('image-plus'),
    el('p', { className: 'upload-dropzone__title', text: t('upload_title') }),
    el('p', { className: 'upload-dropzone__sub', text: t('upload_sub') }),
    el(
      'div',
      { className: 'upload-actions' },
      buildButton({
        label: t('upload_bg'),
        iconName: 'image',
        variant: 'secondary',
        size: 'sm',
        onClick: () => document.getElementById('input-bg-upload')?.click()
      }),
      buildButton({
        label: t('upload_subject'),
        iconName: 'upload',
        variant: 'primary',
        size: 'sm',
        onClick: () => document.getElementById('input-subject-upload')?.click()
      })
    )
  );

  dropzone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropzone.classList.add('is-dragover');
  });
  dropzone.addEventListener('dragleave', () => dropzone.classList.remove('is-dragover'));
  dropzone.addEventListener('drop', async (e) => {
    e.preventDefault();
    dropzone.classList.remove('is-dragover');
    const file = e.dataTransfer?.files?.[0];
    if (!file) return;
    try {
      const asset = await readImageFile(file);
      callbacks.onImageUploaded?.(asset, 'subject');
    } catch (err) {
      showToast(err.message || 'Image upload failed', 'danger');
    }
  });
  wrap.appendChild(dropzone);

  // Session uploads grid
  const uploads = getSessionUploads();
  const uploadsSec = el('div', { className: 'panel-section' });
  uploadsSec.appendChild(
    el('div', { className: 'panel-section__head' }, el('span', { className: 'panel-section__title', text: t('recent_uploads') }))
  );

  if (!uploads.length) {
    uploadsSec.appendChild(el('p', { className: 'panel-note', text: t('no_uploads') }));
  } else {
    const grid = el('div', { className: 'asset-grid' });
    uploads.forEach((asset) => {
      const card = el(
        'div',
        { className: 'asset-card' },
        el(
          'button',
          {
            type: 'button',
            className: 'asset-card__trigger',
            title: 'Click to add as subject layer',
            onClick: () => {
              callbacks.onInsertSessionAsset?.(asset, 'subject');
              if (isMobileView()) closeAllOverlays();
            }
          },
          el('img', { src: asset.src, alt: asset.name })
        ),
        el(
          'button',
          {
            type: 'button',
            className: 'asset-card__remove',
            'aria-label': `Remove ${asset.name}`,
            title: 'Remove from session list',
            onClick: (e) => {
              e.stopPropagation();
              removeSessionUpload(asset.id);
            }
          },
          icon('x')
        ),
        el(
          'div',
          { className: 'asset-card__meta' },
          el('span', { className: 'asset-card__name', text: asset.name }),
          el('button', {
            type: 'button',
            className: 'btn btn--ghost btn--xs',
            text: 'BG',
            title: 'Use as canvas background',
            onClick: () => {
              updateBackground({ type: 'image', imageSrc: asset.src, imageFit: 'cover' });
              showToast('Background updated', 'success', 1800);
              if (isMobileView()) closeAllOverlays();
            }
          })
        )
      );
      grid.appendChild(card);
    });
    uploadsSec.appendChild(grid);
  }
  wrap.appendChild(uploadsSec);

  // Built-in studio gradient presets
  const bgSec = el('div', { className: 'panel-section' });
  bgSec.appendChild(
    el('div', { className: 'panel-section__head' }, el('span', { className: 'panel-section__title', text: t('bg_presets') }))
  );
  const bgGrid = el('div', { className: 'bg-preset-grid' });
  BG_PRESETS.forEach((p) => {
    const cssGrad = p.gradType === 'radial'
      ? `radial-gradient(circle, ${p.gradStart}, ${p.gradMid || p.gradEnd}, ${p.gradEnd})`
      : `linear-gradient(${((Number(p.gradAngle) || 0) + 90) % 360}deg, ${p.gradStart}, ${p.gradMid || p.gradEnd}, ${p.gradEnd})`;
    bgGrid.appendChild(
      el(
        'button',
        {
          type: 'button',
          className: 'bg-preset',
          title: p.label,
          'aria-label': `Apply ${p.label} gradient`,
          style: { background: cssGrad },
          onClick: () => {
            updateBackground({
              type: 'gradient',
              gradType: p.gradType,
              gradStart: p.gradStart,
              gradMid: p.gradMid,
              gradEnd: p.gradEnd,
              gradAngle: p.gradAngle,
              texture: p.texture,
              vignette: p.vignette
            });
            showToast(`${p.label} applied`, 'info', 1600);
          }
        },
        el('span', { className: 'bg-preset__label', text: p.label })
      )
    );
  });
  bgSec.appendChild(bgGrid);
  wrap.appendChild(bgSec);

  clearEl(container);
  container.appendChild(wrap);
}

function renderTextPanel(container) {
  const wrap = el('div', { className: 'panel-stack' });

  wrap.appendChild(
    el(
      'div',
      { className: 'text-quick-actions' },
      buildButton({
        label: t('add_headline'),
        variant: 'primary',
        size: 'sm',
        onClick: () => {
          const offset = (getLayers().length % 4) * 20;
          const added = addLayer(
            createTextLayer({
              name: 'Headline',
              text: 'ମହା ରହସ୍ୟ!',
              x: LOGICAL_W / 2,
              y: LOGICAL_H / 2 - 40 + offset,
              fontSize: 112
            })
          );
          if (isMobileView()) closeAllOverlays();
          if (added) openInlineTextEditor(added.id);
        }
      }),
      buildButton({
        label: t('add_subtext'),
        variant: 'secondary',
        size: 'sm',
        onClick: () => {
          const offset = (getLayers().length % 4) * 18;
          const added = addLayer(
            createTextLayer({
              name: 'Subtext Pill',
              text: 'ପୂରା ସତ୍ୟ ଜାଣନ୍ତୁ',
              x: LOGICAL_W / 2,
              y: LOGICAL_H / 2 + 95 + offset,
              fontFamily: "'Noto Sans Odia', 'Baloo Bhaina 2', sans-serif",
              fontSize: 54,
              color: '#FFFFFF',
              strokeEnabled: false,
              pillEnabled: true,
              pillColor: '#DC2626'
            })
          );
          if (isMobileView()) closeAllOverlays();
          if (added) openInlineTextEditor(added.id);
        }
      })
    )
  );

  // Direct Font Library & Custom Font Upload button inside Text Panel
  wrap.appendChild(
    buildButton({
      label: `${t('font_library')} (ଓଡ଼ିଆ / हिन्दी / EN + Upload)`,
      iconName: 'type',
      variant: 'secondary',
      size: 'sm',
      block: true,
      onClick: () =>
        openFontLibraryModal({
          onSelectFont: (fontObj) => {
            const sel = getSelectedLayer();
            if (sel && sel.type === 'text') {
              updateLayer(sel.id, { fontFamily: fontObj.cssValue });
            } else {
              const sample = fontObj.script === 'or'
                ? 'ମହା ରହସ୍ୟ!'
                : fontObj.script === 'hi'
                  ? 'असली सच!'
                  : 'HEADLINE';
              const created = addLayer(
                createTextLayer({
                  name: fontObj.label,
                  text: sample,
                  fontFamily: fontObj.cssValue
                })
              );
              if (created) openInlineTextEditor(created.id);
            }
            if (isMobileView()) closeAllOverlays();
          }
        })
    })
  );

  const sec = el('div', { className: 'panel-section' });
  sec.appendChild(
    el('div', { className: 'panel-section__head' }, el('span', { className: 'panel-section__title', text: t('hook_presets') }))
  );

  const list = el('div', { className: 'hook-list' });
  HOOK_TEXT_PRESETS.forEach((preset) => {
    const sampleEl = el('span', { className: 'hook-card__sample', text: preset.sample });
    if (preset.previewStyle) {
      sampleEl.setAttribute('style', preset.previewStyle);
    }
    list.appendChild(
      el(
        'button',
        {
          type: 'button',
          className: 'hook-card',
          onClick: () => {
            const offset = (getLayers().length % 5) * 18;
            const cfg = preset.layer();
            const added = addLayer(
              createTextLayer({
                ...cfg,
                x: LOGICAL_W / 2,
                y: LOGICAL_H / 2 - 20 + offset
              })
            );
            if (isMobileView()) closeAllOverlays();
            if (added) openInlineTextEditor(added.id);
          }
        },
        sampleEl,
        el('span', { className: 'hook-card__label', text: preset.label })
      )
    );
  });
  sec.appendChild(list);
  wrap.appendChild(sec);

  clearEl(container);
  container.appendChild(wrap);
}

function renderElementsPanel(container) {
  const wrap = el('div', { className: 'panel-stack' });

  const chipRow = el('div', { className: 'chip-row', role: 'group', 'aria-label': 'Element categories' });
  ELEMENT_CATEGORIES.forEach((cat) => {
    const isActive = cat.id === elementCategory;
    chipRow.appendChild(
      el('button', {
        type: 'button',
        className: isActive ? 'chip is-active' : 'chip',
        'aria-pressed': String(isActive),
        text: t(cat.labelKey),
        onClick: () => {
          elementCategory = cat.id;
          renderElementsPanel(container);
        }
      })
    );
  });
  wrap.appendChild(chipRow);

  const list = elementCategory === 'all'
    ? ELEMENTS
    : ELEMENTS.filter((item) => item.category === elementCategory);

  const grid = el('div', { className: 'element-grid' });
  list.forEach((item) => {
    const preview = el('div', { className: 'element-tile__preview', 'aria-hidden': 'true' });
    preview.innerHTML = item.previewSvg(item.defaultFill, item.defaultAccent, {
      badgeText: item.defaultText
    });

    grid.appendChild(
      el(
        'button',
        {
          type: 'button',
          className: 'element-tile',
          title: `Add ${item.label}`,
          onClick: () => {
            const isFrame = item.category === 'frames';
            const offset = isFrame ? 0 : (getLayers().length % 5) * 18;
            addLayer(
              createElementLayer(item.id, {
                x: LOGICAL_W / 2 + offset,
                y: LOGICAL_H / 2 + offset
              })
            );
            if (isMobileView()) closeAllOverlays();
          }
        },
        preview,
        el('span', { className: 'element-tile__label', text: item.label })
      )
    );
  });
  wrap.appendChild(grid);

  clearEl(container);
  container.appendChild(wrap);
}

function getLayerThumbNode(layer) {
  if (layer.type === 'text') {
    return el('div', { className: 'layer-row__thumb', text: 'T', style: { color: layer.color || '#FFE500' } });
  }
  if (layer.type === 'image') {
    return el('div', { className: 'layer-row__thumb' }, el('img', { src: layer.src, alt: '' }));
  }
  const def = getElementById(layer.elementId);
  const box = el('div', { className: 'layer-row__thumb' });
  if (def) {
    box.innerHTML = def.previewSvg(
      layer.fillColor || def.defaultFill,
      layer.accentColor || def.defaultAccent,
      { badgeText: layer.badgeText }
    );
  }
  return box;
}

function renderLayersPanel(container) {
  const wrap = el('div', { className: 'panel-stack' });
  const layers = getLayers();
  const selectedId = getSelectedId();

  if (!layers.length) {
    wrap.appendChild(
      buildEmptyState({
        iconName: 'layers',
        title: 'No layers yet',
        message: t('layers_empty'),
        actionBtn: buildButton({
          label: t('add_headline'),
          variant: 'primary',
          size: 'sm',
          onClick: () => openToolPanel('text')
        })
      })
    );
    clearEl(container);
    container.appendChild(wrap);
    return;
  }

  wrap.appendChild(el('p', { className: 'panel-note', text: t('layers_hint') }));

  const list = el('div', { className: 'layer-list', role: 'list' });

  for (let i = layers.length - 1; i >= 0; i--) {
    const layer = layers[i];
    const isSelected = layer.id === selectedId;
    const isRenaming = renamingLayerId === layer.id;

    let titleNode;
    if (isRenaming) {
      const inp = el('input', {
        className: 'input',
        type: 'text',
        value: layer.name,
        maxLength: '48',
        style: { minHeight: '28px', padding: '2px 6px', fontSize: '12px' }
      });
      const finishRename = (save) => {
        if (renamingLayerId !== layer.id) return;
        renamingLayerId = null;
        if (save) {
          const next = inp.value.trim();
          if (next) updateLayer(layer.id, { name: next });
        }
        renderLayersPanel(container);
      };
      inp.addEventListener('click', (e) => e.stopPropagation());
      inp.addEventListener('keydown', (e) => {
        e.stopPropagation();
        if (e.key === 'Enter') finishRename(true);
        else if (e.key === 'Escape') finishRename(false);
      });
      inp.addEventListener('blur', () => finishRename(true));
      titleNode = inp;
      setTimeout(() => {
        inp.focus();
        inp.select();
      }, 0);
    } else {
      titleNode = el('span', {
        className: 'layer-row__title',
        text: layer.type === 'text' && layer.text ? layer.text.replace(/\s+/g, ' ').slice(0, 32) : layer.name,
        title: 'Double-click to rename',
        onDblclick: (e) => {
          e.stopPropagation();
          renamingLayerId = layer.id;
          renderLayersPanel(container);
        }
      });
    }

    const row = el(
      'div',
      {
        className: `layer-row${isSelected ? ' is-selected' : ''}${layer.visible === false ? ' is-hidden' : ''}`,
        role: 'listitem',
        draggable: !isRenaming,
        dataset: { layerId: layer.id, layerIndex: String(i) },
        onClick: () => selectLayer(layer.id)
      },
      el('span', { className: 'layer-row__drag', 'aria-hidden': 'true' }, icon('grip-vertical')),
      getLayerThumbNode(layer),
      el(
        'div',
        { className: 'layer-row__info' },
        titleNode,
        el('span', { className: 'layer-row__type', text: layer.type })
      ),
      el(
        'div',
        { className: 'layer-row__actions' },
        buildIconButton({
          iconName: layer.visible === false ? 'eye-off' : 'eye',
          ariaLabel: layer.visible === false ? 'Show layer' : 'Hide layer',
          size: 'sm',
          onClick: (e) => {
            e.stopPropagation();
            updateLayer(layer.id, { visible: layer.visible === false });
          }
        }),
        buildIconButton({
          iconName: layer.locked ? 'lock' : 'unlock',
          ariaLabel: layer.locked ? 'Unlock layer' : 'Lock layer',
          size: 'sm',
          pressed: Boolean(layer.locked),
          onClick: (e) => {
            e.stopPropagation();
            updateLayer(layer.id, { locked: !layer.locked });
          }
        }),
        buildIconButton({
          iconName: 'trash',
          ariaLabel: `Delete ${layer.name}`,
          size: 'sm',
          danger: true,
          onClick: (e) => {
            e.stopPropagation();
            removeLayer(layer.id);
          }
        })
      )
    );

    row.addEventListener('dragstart', (e) => {
      draggingLayerIdx = i;
      row.classList.add('is-dragging');
      if (e.dataTransfer) {
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', String(i));
      }
    });
    row.addEventListener('dragend', () => {
      draggingLayerIdx = null;
      list.querySelectorAll('.is-drag-over, .is-dragging').forEach((n) => {
        n.classList.remove('is-drag-over', 'is-dragging');
      });
    });
    row.addEventListener('dragover', (e) => {
      if (draggingLayerIdx === null || draggingLayerIdx === i) return;
      e.preventDefault();
      row.classList.add('is-drag-over');
    });
    row.addEventListener('dragleave', () => row.classList.remove('is-drag-over'));
    row.addEventListener('drop', (e) => {
      e.preventDefault();
      row.classList.remove('is-drag-over');
      if (draggingLayerIdx !== null && draggingLayerIdx !== i) {
        reorderLayer(draggingLayerIdx, i);
      }
      draggingLayerIdx = null;
    });

    list.appendChild(row);
  }

  wrap.appendChild(list);

  const selected = getSelectedLayer();
  wrap.appendChild(
    el(
      'div',
      { className: 'layer-order-strip' },
      buildButton({
        label: t('move_up'),
        iconName: 'arrow-up',
        size: 'sm',
        disabled: !selected,
        onClick: () => selected && moveLayerStep(selected.id, 'forward')
      }),
      buildButton({
        label: t('move_down'),
        iconName: 'arrow-down',
        size: 'sm',
        disabled: !selected,
        onClick: () => selected && moveLayerStep(selected.id, 'backward')
      })
    )
  );
  if (selected) {
    wrap.appendChild(
      buildButton({
        label: 'Duplicate Selected Layer',
        iconName: 'copy',
        variant: 'secondary',
        size: 'sm',
        block: true,
        onClick: () => {
          duplicateLayer(selected.id);
          showToast(t('toast_copied_layer'), 'info', 1600);
        }
      })
    );
  }

  clearEl(container);
  container.appendChild(wrap);
}

function captureSlot(slot) {
  const proj = getProject();
  let thumb = '';
  try {
    thumb = renderToDataUrl(proj, { width: 480, height: 270, mime: 'image/jpeg', quality: 0.78 });
  } catch {
    thumb = '';
  }
  const ctr = evaluateCtr(proj);
  setAbSlot(slot, {
    title: proj.title,
    thumb,
    score: ctr.score,
    badgeClass: ctr.badgeClass,
    savedAt: Date.now(),
    project: serializeProject()
  });
  const ok = persistAbSlots(getAbSlots());
  if (ok) {
    showToast(t('toast_ab_saved', { slot }), 'success');
  } else {
    showToast('Captured for session (local storage full).', 'warning');
  }
}

function renderDraftsPanel(container) {
  const wrap = el('div', { className: 'panel-stack' });
  const abSlots = getAbSlots();

  const abSec = el('div', { className: 'panel-section' });
  abSec.appendChild(
    el('div', { className: 'panel-section__head' }, el('span', { className: 'panel-section__title', text: t('ab_slots_title') }))
  );
  const abGrid = el('div', { className: 'ab-slots' });

  ['A', 'B'].forEach((slot) => {
    const data = abSlots[slot];
    abGrid.appendChild(
      el(
        'div',
        { className: 'ab-slot' },
        el(
          'div',
          { className: 'ab-slot__head' },
          el('span', { className: 'badge badge--primary', text: `Ver ${slot}` }),
          data
            ? el('span', { className: `badge ${data.badgeClass || 'badge--neutral'} mono`, text: String(data.score ?? '--') })
            : null
        ),
        el(
          'div',
          { className: 'ab-slot__media' },
          data?.thumb
            ? el('img', { src: data.thumb, alt: `Version ${slot} thumbnail` })
            : el('span', { className: 'ab-slot__empty', text: t('ab_empty') })
        ),
        el(
          'div',
          { className: 'ab-slot__actions' },
          buildButton({
            label: t('ab_capture'),
            variant: 'primary',
            size: 'xs',
            onClick: () => captureSlot(slot)
          }),
          buildButton({
            label: t('ab_load'),
            variant: 'secondary',
            size: 'xs',
            disabled: !data?.project,
            onClick: () => {
              if (data?.project) {
                loadProjectData(data.project, { resetHistory: true });
                showToast(`Loaded Version ${slot}`, 'info');
              }
            }
          })
        )
      )
    );
  });
  abSec.appendChild(abGrid);
  abSec.appendChild(
    buildButton({
      label: t('ab_compare_btn'),
      iconName: 'columns',
      variant: 'secondary',
      size: 'sm',
      block: true,
      onClick: () => callbacks.onOpenAbCompare?.()
    })
  );
  wrap.appendChild(abSec);

  const draftsSec = el('div', { className: 'panel-section' });
  draftsSec.appendChild(
    el(
      'div',
      { className: 'panel-section__head' },
      el('span', { className: 'panel-section__title', text: t('drafts_title') }),
      buildButton({
        label: t('save_draft_btn'),
        iconName: 'save',
        variant: 'primary',
        size: 'xs',
        onClick: () => {
          const res = saveCurrentAsDraft();
          if (res.ok) {
            showToast(t('toast_draft_saved'), 'success');
            renderDraftsPanel(container);
          } else {
            showToast('Storage quota reached. Remove old drafts first.', 'warning');
          }
        }
      })
    )
  );

  const drafts = listDrafts();
  if (!drafts.length) {
    draftsSec.appendChild(el('p', { className: 'panel-note', text: t('no_drafts') }));
  } else {
    const dList = el('div', { className: 'draft-list' });
    drafts.forEach((draft) => {
      const dateStr = draft.savedAt
        ? new Date(draft.savedAt).toLocaleDateString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
        : '';
      dList.appendChild(
        el(
          'div',
          { className: 'draft-row' },
          el(
            'div',
            { className: 'draft-row__thumb' },
            draft.thumb ? el('img', { src: draft.thumb, alt: draft.title }) : null
          ),
          el(
            'div',
            { className: 'draft-row__info' },
            el('span', { className: 'draft-row__title', text: draft.title || 'Untitled' }),
            el('span', { className: 'draft-row__date', text: dateStr })
          ),
          el(
            'div',
            { className: 'draft-row__actions' },
            buildButton({
              label: t('draft_open'),
              variant: 'secondary',
              size: 'xs',
              onClick: () => {
                openDraftById(draft.id);
                showToast('Draft loaded', 'info');
                if (isMobileView()) closeAllOverlays();
              }
            }),
            buildIconButton({
              iconName: 'trash',
              ariaLabel: `Delete draft ${draft.title}`,
              size: 'sm',
              danger: true,
              onClick: async () => {
                const ok = await showConfirm({
                  title: 'Delete Draft?',
                  message: `Remove "${draft.title}" from local saved drafts?`,
                  confirmLabel: 'Delete',
                  danger: true
                });
                if (ok) {
                  deleteDraftById(draft.id);
                  renderDraftsPanel(container);
                }
              }
            })
          )
        )
      );
    });
    draftsSec.appendChild(dList);
  }
  wrap.appendChild(draftsSec);

  clearEl(container);
  container.appendChild(wrap);
}

function renderActivePanel(target = null) {
  const container = target || (isMobileView() && mobileSheetOpen && mobileTab !== 'edit' ? hostEls.sheetBody : hostEls.drawerBody);
  if (!container) return;

  const tool = isMobileView() && mobileSheetOpen ? mobileTab : activeTool;
  if (tool === 'templates') renderTemplatesPanel(container);
  else if (tool === 'uploads') renderUploadsPanel(container);
  else if (tool === 'text') renderTextPanel(container);
  else if (tool === 'elements') renderElementsPanel(container);
  else if (tool === 'layers') renderLayersPanel(container);
  else if (tool === 'drafts') renderDraftsPanel(container);
}

export function refreshDraftsPanel() {
  if (activeTool === 'drafts' || (isMobileView() && mobileTab === 'drafts')) {
    renderActivePanel();
  }
}

/* ==================== SHARED INSPECTOR SLOT REPARENTING ==================== */
function mountInspectorIntoSheet() {
  if (!hostEls.sheetBody || !hostEls.inspectorTabs || !hostEls.propsView || !hostEls.ctrView) return;
  clearEl(hostEls.sheetBody);
  hostEls.inspectorTabs.style.marginBottom = 'var(--space-3)';
  hostEls.sheetBody.appendChild(hostEls.inspectorTabs);
  hostEls.sheetBody.appendChild(hostEls.propsView);
  hostEls.sheetBody.appendChild(hostEls.ctrView);
}

function restoreInspectorToPanel() {
  if (!hostEls.inspectorHeader || !hostEls.inspectorBody || !hostEls.inspectorTabs || !hostEls.propsView || !hostEls.ctrView) return;
  hostEls.inspectorTabs.style.marginBottom = '';
  if (hostEls.inspectorTabs.parentNode !== hostEls.inspectorHeader) {
    hostEls.inspectorHeader.insertBefore(hostEls.inspectorTabs, hostEls.inspectorCloseBtn || null);
  }
  if (hostEls.propsView.parentNode !== hostEls.inspectorBody) {
    hostEls.inspectorBody.appendChild(hostEls.propsView);
  }
  if (hostEls.ctrView.parentNode !== hostEls.inspectorBody) {
    hostEls.inspectorBody.appendChild(hostEls.ctrView);
  }
}

/* ==================== SHELL STATE SYNC ==================== */
function syncRailButtons() {
  document.querySelectorAll('.rail-tab[data-tool]').forEach((btn) => {
    const isAct = btn.dataset.tool === activeTool && drawerOpen;
    btn.classList.toggle('is-active', isAct);
    btn.setAttribute('aria-pressed', String(isAct));
  });

  document.querySelectorAll('.mobile-nav-btn[data-mobile-tab]').forEach((btn) => {
    const isAct = mobileSheetOpen && btn.dataset.mobileTab === mobileTab;
    btn.classList.toggle('is-active', isAct);
    btn.setAttribute('aria-pressed', String(isAct));
  });
}

function syncPanelsLayout() {
  if (isMobileView()) {
    hostEls.drawerBackdrop.hidden = true;
    hostEls.mobileSheet.classList.toggle('is-open', mobileSheetOpen);
    hostEls.mobileSheet.setAttribute('aria-hidden', String(!mobileSheetOpen));
    hostEls.mobileSheetBackdrop.hidden = !mobileSheetOpen;

    if (mobileSheetOpen) {
      hostEls.sheetTitle.textContent = t(TOOL_TITLE_KEYS[mobileTab] || 'tab_templates');
      if (mobileTab === 'edit') {
        mountInspectorIntoSheet();
      } else {
        restoreInspectorToPanel();
        renderActivePanel(hostEls.sheetBody);
      }
    } else {
      restoreInspectorToPanel();
    }
  } else {
    mobileSheetOpen = false;
    restoreInspectorToPanel();
    hostEls.mobileSheet.classList.remove('is-open', 'is-expanded');
    hostEls.mobileSheet.setAttribute('aria-hidden', 'true');
    hostEls.mobileSheetBackdrop.hidden = true;

    hostEls.drawerTitle.textContent = t(TOOL_TITLE_KEYS[activeTool] || 'tab_templates');
    hostEls.toolDrawer.classList.toggle('is-open', drawerOpen);
    hostEls.workspaceShell.classList.toggle('is-drawer-collapsed', !drawerOpen);

    if (hostEls.railCollapseBtn) {
      hostEls.railCollapseBtn.setAttribute('aria-expanded', String(drawerOpen));
      hostEls.railCollapseBtn.querySelector('[data-icon]')?.setAttribute('data-icon', drawerOpen ? 'chevron-left' : 'chevron-right');
    }

    if (isTabletView()) {
      hostEls.inspectorPanel.classList.toggle('is-open', inspectorOpen);
      hostEls.drawerBackdrop.hidden = !(drawerOpen || inspectorOpen);
    } else {
      inspectorOpen = false;
      hostEls.inspectorPanel.classList.remove('is-open');
      hostEls.drawerBackdrop.hidden = true;
    }

    if (drawerOpen) {
      renderActivePanel(hostEls.drawerBody);
    }
  }

  syncRailButtons();
  setUi({
    activeTool,
    drawerOpen,
    inspectorOpen,
    mobileSheetOpen,
    mobileTab
  });
}

/* ==================== PUBLIC NAVIGATION API ==================== */
export function openToolPanel(toolName) {
  if (!TOOL_TITLE_KEYS[toolName] || toolName === 'edit') return;
  if (isMobileView()) {
    if (mobileSheetOpen && mobileTab === toolName) {
      closeAllOverlays();
      return;
    }
    mobileTab = toolName;
    activeTool = toolName;
    mobileSheetOpen = true;
  } else {
    if (activeTool === toolName && drawerOpen && !isDesktopWide()) {
      drawerOpen = false;
    } else {
      activeTool = toolName;
      drawerOpen = true;
      if (isTabletView()) inspectorOpen = false;
    }
  }
  syncPanelsLayout();
}

export function openMobileEditSheet(inspectorTab = 'props') {
  callbacks.onSwitchInspectorTab?.(inspectorTab);
  if (isMobileView()) {
    mobileTab = 'edit';
    mobileSheetOpen = true;
    syncPanelsLayout();
  } else if (isTabletView()) {
    inspectorOpen = true;
    drawerOpen = false;
    syncPanelsLayout();
  }
}

export function closeAllOverlays() {
  if (isMobileView()) {
    mobileSheetOpen = false;
    hostEls.mobileSheet?.classList.remove('is-expanded');
    hostEls.sheetExpandBtn?.setAttribute('aria-expanded', 'false');
  } else if (isTabletView()) {
    drawerOpen = false;
    inspectorOpen = false;
  } else if (!isDesktopWide()) {
    drawerOpen = false;
  }
  syncPanelsLayout();
}

/* ==================== INITIALIZATION ==================== */
export function initToolPanels(userCallbacks = {}) {
  callbacks = userCallbacks;
  hostEls = {
    workspaceShell: document.getElementById('workspace-shell'),
    toolDrawer: document.getElementById('tool-drawer'),
    drawerTitle: document.getElementById('drawer-title'),
    drawerBody: document.getElementById('drawer-body'),
    drawerBackdrop: document.getElementById('drawer-backdrop'),
    railCollapseBtn: document.getElementById('btn-rail-collapse'),
    inspectorPanel: document.getElementById('inspector-panel'),
    inspectorHeader: document.querySelector('#inspector-panel .inspector-header'),
    inspectorTabs: document.getElementById('inspector-tabs'),
    inspectorCloseBtn: document.getElementById('btn-inspector-close'),
    inspectorBody: document.getElementById('inspector-body'),
    propsView: document.getElementById('inspector-props-view'),
    ctrView: document.getElementById('inspector-ctr-view'),
    mobileSheet: document.getElementById('mobile-bottom-sheet'),
    mobileSheetBackdrop: document.getElementById('mobile-sheet-backdrop'),
    sheetTitle: document.getElementById('sheet-title'),
    sheetBody: document.getElementById('sheet-body'),
    sheetExpandBtn: document.getElementById('btn-sheet-expand'),
    sheetDragHandle: document.getElementById('sheet-drag-handle')
  };

  drawerOpen = isDesktopWide();

  document.querySelectorAll('.rail-tab[data-tool]').forEach((btn) => {
    btn.addEventListener('click', () => openToolPanel(btn.dataset.tool));
  });

  document.querySelectorAll('.mobile-nav-btn[data-mobile-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tab = btn.dataset.mobileTab;
      if (tab === 'edit') {
        if (mobileSheetOpen && mobileTab === 'edit') {
          closeAllOverlays();
        } else {
          openMobileEditSheet('props');
        }
      } else {
        openToolPanel(tab);
      }
    });
  });

  hostEls.railCollapseBtn?.addEventListener('click', () => {
    drawerOpen = !drawerOpen;
    if (isTabletView() && drawerOpen) inspectorOpen = false;
    syncPanelsLayout();
  });

  document.getElementById('btn-drawer-close')?.addEventListener('click', () => {
    drawerOpen = false;
    syncPanelsLayout();
  });

  document.getElementById('btn-tablet-inspector')?.addEventListener('click', () => {
    inspectorOpen = !inspectorOpen;
    if (inspectorOpen && isTabletView()) drawerOpen = false;
    syncPanelsLayout();
  });

  hostEls.inspectorCloseBtn?.addEventListener('click', () => {
    inspectorOpen = false;
    syncPanelsLayout();
  });

  hostEls.drawerBackdrop?.addEventListener('click', () => closeAllOverlays());
  hostEls.mobileSheetBackdrop?.addEventListener('click', () => closeAllOverlays());

  document.getElementById('btn-sheet-close')?.addEventListener('click', () => closeAllOverlays());

  hostEls.sheetExpandBtn?.addEventListener('click', () => {
    const expanded = hostEls.mobileSheet.classList.toggle('is-expanded');
    hostEls.sheetExpandBtn.setAttribute('aria-expanded', String(expanded));
  });

  hostEls.sheetDragHandle?.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) return;
    sheetDragStartY = e.clientY;
  });
  window.addEventListener('pointerup', (e) => {
    if (sheetDragStartY === null) return;
    const dy = e.clientY - sheetDragStartY;
    sheetDragStartY = null;
    if (Math.abs(dy) < 28) return;
    if (dy > 55) {
      if (hostEls.mobileSheet.classList.contains('is-expanded')) {
        hostEls.mobileSheet.classList.remove('is-expanded');
        hostEls.sheetExpandBtn?.setAttribute('aria-expanded', 'false');
      } else {
        closeAllOverlays();
      }
    } else if (dy < -45) {
      hostEls.mobileSheet.classList.add('is-expanded');
      hostEls.sheetExpandBtn?.setAttribute('aria-expanded', 'true');
    }
  });

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => refreshTemplateThumbnails()).catch(() => {});
  }

  let wasMobile = isMobileView();
  let wasWide = isDesktopWide();
  window.addEventListener('resize', () => {
    const nowMobile = isMobileView();
    const nowWide = isDesktopWide();
    if (nowMobile !== wasMobile || nowWide !== wasWide) {
      wasMobile = nowMobile;
      wasWide = nowWide;
      if (nowWide) drawerOpen = true;
      else if (!nowMobile) drawerOpen = false;
      syncPanelsLayout();
    }
  });

  window.addEventListener('studio:langchange', () => {
    syncPanelsLayout();
  });

  subscribe(['layers', 'selection'], () => {
    const tool = isMobileView() ? mobileTab : activeTool;
    if (tool === 'layers' && renamingLayerId === null) {
      if ((isMobileView() && mobileSheetOpen) || (!isMobileView() && drawerOpen)) {
        renderLayersPanel(isMobileView() ? hostEls.sheetBody : hostEls.drawerBody);
      }
    }
  });

  subscribe(['assets'], () => {
    const tool = isMobileView() ? mobileTab : activeTool;
    if (tool === 'uploads') {
      if ((isMobileView() && mobileSheetOpen) || (!isMobileView() && drawerOpen)) {
        renderUploadsPanel(isMobileView() ? hostEls.sheetBody : hostEls.drawerBody);
      }
    }
  });

  subscribe(['ab'], () => {
    const tool = isMobileView() ? mobileTab : activeTool;
    if (tool === 'drafts') {
      if ((isMobileView() && mobileSheetOpen) || (!isMobileView() && drawerOpen)) {
        renderDraftsPanel(isMobileView() ? hostEls.sheetBody : hostEls.drawerBody);
      }
    }
  });

  syncPanelsLayout();
}