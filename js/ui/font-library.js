/* =========================================================
   CTR THUMBNAIL DESIGN STUDIO — FONT LIBRARY MODAL UI
   Browse Odia / Hindi / English Fonts, Live Previews & Upload
   ========================================================= */

import {
  ensureFontsForScript,
  ensureGoogleFontLoaded,
  getAllFonts,
  removeCustomFont,
  uploadCustomFontFile
} from '../core/font-manager.js';
import { getSelectedLayer, updateLayer } from '../core/state.js';
import {
  buildButton,
  buildEmptyState,
  buildIconButton,
  clearEl,
  el,
  icon
} from './dom.js';
import { hideLoading, showLoading, showToast } from './toast.js';

const FONT_TABS = [
  { id: 'all', label: 'All' },
  { id: 'or', label: 'ଓଡ଼ିଆ' },
  { id: 'hi', label: 'हिन्दी' },
  { id: 'en', label: 'English' },
  { id: 'custom', label: 'Custom' }
];

/**
 * Open the interactive Font Library modal.
 * Works standalone (on top of workspace or editor) without circular imports.
 */
export function openFontLibraryModal({ onSelectFont = null } = {}) {
  let activeScript = 'all';
  let query = '';
  const prevFocus = document.activeElement;

  const fileInput = el('input', {
    type: 'file',
    className: 'sr-only',
    accept: '.ttf,.otf,.woff,.woff2'
  });

  const layer = el('div', {
    className: 'modal-layer',
    style: { zIndex: 'calc(var(--z-modal) + 5)' }
  });

  const close = () => {
    document.removeEventListener('keydown', onKeyDown, true);
    window.removeEventListener('studio:fontschange', renderGrid);
    if (layer.parentNode) layer.parentNode.removeChild(layer);
    if (prevFocus && typeof prevFocus.focus === 'function') {
      try {
        prevFocus.focus();
      } catch {
        /* ignore */
      }
    }
  };

  const onKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      close();
    }
  };

  fileInput.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    showLoading('Installing font…');
    try {
      const added = await uploadCustomFontFile(file);
      activeScript = 'custom';
      syncTabs();
      renderGrid();
      showToast(`Font added: ${added.label}`, 'success', 2800);
      applyFont(added);
    } catch (err) {
      showToast(err?.message || 'Font upload failed', 'danger', 4000);
    } finally {
      hideLoading();
    }
  });

  const applyFont = async (fontObj) => {
    showLoading(`Loading ${fontObj.label}…`);
    try {
      await ensureGoogleFontLoaded(fontObj);
      if (onSelectFont) {
        onSelectFont(fontObj);
      } else {
        const selected = getSelectedLayer();
        if (selected && selected.type === 'text') {
          updateLayer(selected.id, { fontFamily: fontObj.cssValue });
        }
      }
      showToast(`Font applied: ${fontObj.label}`, 'success', 1800);
      close();
    } finally {
      hideLoading();
    }
  };

  const searchInput = el('input', {
    type: 'text',
    className: 'input',
    placeholder: 'Search fonts (e.g. Baloo, Anton, Noto, Khand)…',
    'aria-label': 'Search font library',
    onInput: (e) => {
      query = e.target.value.trim().toLowerCase();
      renderGrid();
    }
  });

  const chipRow = el('div', { className: 'chip-row', role: 'tablist', 'aria-label': 'Filter fonts by language' });
  const chipButtons = FONT_TABS.map((tab) => {
    const btn = el('button', {
      type: 'button',
      role: 'tab',
      className: tab.id === activeScript ? 'chip is-active' : 'chip',
      'aria-selected': String(tab.id === activeScript),
      text: tab.label,
      onClick: () => {
        activeScript = tab.id;
        syncTabs();
        if (activeScript !== 'custom') ensureFontsForScript(activeScript);
        renderGrid();
      }
    });
    chipRow.appendChild(btn);
    return { id: tab.id, btn };
  });

  const syncTabs = () => {
    chipButtons.forEach(({ id, btn }) => {
      const act = id === activeScript;
      btn.classList.toggle('is-active', act);
      btn.setAttribute('aria-selected', String(act));
    });
  };

  const gridEl = el('div', { className: 'font-lib-grid' });

  const renderGrid = () => {
    clearEl(gridEl);
    const selected = getSelectedLayer();
    const currentCss = selected?.type === 'text' ? String(selected.fontFamily || '').toLowerCase() : '';
    const customSampleText = selected?.type === 'text' && selected.text
      ? selected.text.replace(/\s+/g, ' ').slice(0, 22)
      : '';

    const items = getAllFonts().filter((f) => {
      if (activeScript !== 'all' && f.script !== activeScript) return false;
      if (query) {
        const hay = `${f.label} ${f.script} ${f.tag || ''}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });

    if (!items.length) {
      gridEl.appendChild(
        buildEmptyState({
          iconName: 'type',
          title: activeScript === 'custom' ? 'No custom fonts yet' : 'No matching fonts',
          message: activeScript === 'custom'
            ? 'Upload your own .ttf, .otf, or .woff2 font (Odia, Hindi, or English).'
            : 'Try a different keyword or script tab.',
          actionBtn: buildButton({
            label: 'Upload Font File',
            iconName: 'upload',
            variant: 'primary',
            size: 'sm',
            onClick: () => fileInput.click()
          })
        })
      );
      return;
    }

    items.forEach((fontObj) => {
      const isSelected = currentCss && currentCss === fontObj.cssValue.toLowerCase();
      const sampleText =
        fontObj.script === 'custom'
          ? (customSampleText || fontObj.sample)
          : (customSampleText && fontObj.script === 'en' && /^[A-Za-z0-9\s!?.,'-]+$/.test(customSampleText)
              ? customSampleText
              : fontObj.sample);

      const card = el(
        'div',
        { className: isSelected ? 'font-card is-active' : 'font-card' },
        el(
          'button',
          {
            type: 'button',
            className: 'font-card__trigger',
            onClick: () => applyFont(fontObj)
          },
          el(
            'div',
            { className: 'font-card__top' },
            el('span', { className: 'font-card__name', text: fontObj.label }),
            el('span', {
              className: fontObj.script === 'custom' ? 'badge badge--accent' : 'badge badge--neutral',
              text: fontObj.tag || fontObj.script.toUpperCase()
            })
          ),
          el('div', {
            className: 'font-card__sample',
            style: { fontFamily: fontObj.cssValue },
            text: sampleText
          })
        ),
        fontObj.script === 'custom'
          ? el(
              'button',
              {
                type: 'button',
                className: 'font-card__delete',
                title: `Remove ${fontObj.label}`,
                'aria-label': `Delete custom font ${fontObj.label}`,
                onClick: async (e) => {
                  e.stopPropagation();
                  await removeCustomFont(fontObj.id);
                  showToast('Custom font removed', 'info', 1800);
                }
              },
              icon('trash')
            )
          : null
      );

      gridEl.appendChild(card);
    });
  };

  const uploadBtn = buildButton({
    label: 'Upload .TTF / .OTF / .WOFF2',
    iconName: 'upload',
    variant: 'primary',
    size: 'sm',
    onClick: () => fileInput.click()
  });

  const toolbar = el(
    'div',
    { className: 'font-lib-toolbar' },
    searchInput,
    el('div', { className: 'font-lib-bar' }, chipRow, uploadBtn)
  );

  const titleId = `fontlib-${Date.now().toString(36)}`;
  const dialog = el(
    'div',
    {
      className: 'modal modal--wide',
      role: 'dialog',
      'aria-modal': 'true',
      'aria-labelledby': titleId
    },
    el(
      'div',
      { className: 'modal__header' },
      el('h2', { id: titleId, className: 'modal__title', text: 'Font Library (ଓଡ଼ିଆ / हिन्दी / English)' }),
      buildIconButton({ iconName: 'x', ariaLabel: 'Close font library', size: 'sm', onClick: close })
    ),
    el('div', { className: 'modal__body' }, toolbar, gridEl, fileInput),
    el(
      'div',
      { className: 'modal__footer' },
      el('span', {
        className: 'panel-note',
        style: { marginRight: 'auto' },
        text: 'Custom uploaded fonts stay saved in your browser (IndexedDB).'
      }),
      buildButton({ label: 'Close', variant: 'secondary', size: 'sm', onClick: close })
    )
  );

  layer.addEventListener('click', (e) => {
    if (e.target === layer) close();
  });
  layer.appendChild(dialog);
  document.body.appendChild(layer);
  document.addEventListener('keydown', onKeyDown, true);
  window.addEventListener('studio:fontschange', renderGrid);

  ensureFontsForScript('or');
  renderGrid();
  setTimeout(() => searchInput.focus(), 20);
}