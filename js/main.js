/* =========================================================
   CTR THUMBNAIL DESIGN STUDIO — APPLICATION BOOTSTRAP
   Wires Core Engines, Font Library, Inline Text Editor,
   UI Shell, File Inputs, Flicker-Free Startup & PWA Support
   ========================================================= */

import { getIconSvg, hydrateIcons } from './data/assets.js';
import { TEMPLATES } from './data/templates.js';
import { initI18n, t } from './core/i18n.js';
import { initTheme } from './core/theme.js';
import { initFontManager } from './core/font-manager.js';
import { initMotionEngine } from './core/motion.js';
import { ensureProjectImagesLoaded } from './core/renderer.js';
import {
  addLayer,
  addSessionUpload,
  applyTemplate,
  createImageLayer,
  getProject,
  updateBackground
} from './core/state.js';
import {
  hasAutosave,
  hydrateAbSlots,
  importProjectJsonFile,
  initAutosave,
  loadAutosave,
  readImageFile
} from './core/storage.js';
import { initLiveSizeEstimator } from './core/export.js';
import {
  fitCanvasToViewport,
  initInteractions,
  openInlineTextEditor,
  requestRender
} from './core/interactions.js';
import { initHeaderStatus } from './ui/header-status.js';
import {
  closeAllOverlays,
  initToolPanels,
  openMobileEditSheet,
  refreshDraftsPanel,
  refreshTemplateThumbnails
} from './ui/tool-panels.js';
import { initInspector, switchInspectorTab } from './ui/inspector.js';
import {
  openAbCompareModal,
  openExportModal,
  openProjectShortcutsModal,
  openQuickStartModal,
  openYouTubePreviewModal
} from './ui/modals.js';
import { hideLoading, showLoading, showToast } from './ui/toast.js';

const BOOT_IMAGE_WAIT_MS = 450;
const PWA_DISMISS_KEY = 'ctr_studio_pwa_dismissed';

let appRevealed = false;
let deferredInstallPrompt = null;
let installPillEl = null;

function insertImageAsset(asset, mode = 'subject') {
  if (!asset?.src) return;
  if (mode === 'bg') {
    updateBackground({
      type: 'image',
      imageSrc: asset.src,
      imageFit: 'cover'
    });
    showToast('Background image updated', 'success', 2200);
    return;
  }

  addLayer(
    createImageLayer({
      name: asset.name || 'Subject Image',
      src: asset.src,
      naturalW: asset.naturalW,
      naturalH: asset.naturalH
    })
  );
  showToast('Image added to canvas', 'success', 2000);
}

async function handleImageFile(file, mode = 'subject') {
  if (!file) return;
  showLoading('Optimizing image…');
  try {
    const asset = await readImageFile(file);
    addSessionUpload(asset);
    insertImageAsset(asset, mode);
  } catch (err) {
    showToast(err?.message || 'Could not load image file.', 'danger', 4000);
  } finally {
    hideLoading();
  }
}

function bindHiddenFileInputs() {
  const bgInput = document.getElementById('input-bg-upload');
  const subjectInput = document.getElementById('input-subject-upload');
  const jsonInput = document.getElementById('input-json-import');

  if (bgInput) {
    bgInput.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (file) handleImageFile(file, 'bg');
    });
  }

  if (subjectInput) {
    subjectInput.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (file) handleImageFile(file, 'subject');
    });
  }

  if (jsonInput) {
    jsonInput.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file) return;
      showLoading('Loading project…');
      try {
        await importProjectJsonFile(file);
        closeAllOverlays();
        showToast(t('toast_json_imported'), 'success');
      } catch (err) {
        showToast(err?.message || 'Invalid project JSON file.', 'danger', 4000);
      } finally {
        hideLoading();
      }
    });
  }
}

function bindCollapseIconSync() {
  const shell = document.getElementById('workspace-shell');
  const collapseBtn = document.getElementById('btn-rail-collapse');
  if (!shell || !collapseBtn) return;

  const updateIcon = () => {
    const collapsed = shell.classList.contains('is-drawer-collapsed');
    const slot = collapseBtn.querySelector('[data-icon]');
    const iconName = collapsed ? 'chevron-right' : 'chevron-left';
    if (slot) {
      slot.setAttribute('data-icon', iconName);
      slot.innerHTML = getIconSvg(iconName);
    }
  };

  const obs = new MutationObserver(updateIcon);
  obs.observe(shell, { attributes: true, attributeFilter: ['class'] });
  updateIcon();
}

function bindGlobalErrorSafety() {
  window.addEventListener('error', (e) => {
    if (e.message && !e.message.includes('ResizeObserver')) {
      showToast('Unexpected error occurred. Try reloading if canvas stalls.', 'danger', 4000);
    }
  });
  window.addEventListener('unhandledrejection', () => {
    showToast('Operation could not complete. Please retry.', 'warning', 3500);
  });
}

/* ==================== PWA INSTALL PILL & SERVICE WORKER ==================== */
function isStandaloneMode() {
  try {
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      window.navigator.standalone === true
    );
  } catch {
    return false;
  }
}

function isInstallDismissed() {
  try {
    return sessionStorage.getItem(PWA_DISMISS_KEY) === '1';
  } catch {
    return false;
  }
}

function setInstallDismissed() {
  try {
    sessionStorage.setItem(PWA_DISMISS_KEY, '1');
  } catch {
    /* ignore storage errors */
  }
}

function positionInstallPill() {
  if (!installPillEl) return;
  const isMobile = window.innerWidth < 768;
  if (isMobile) {
    installPillEl.style.left = '50%';
    installPillEl.style.right = 'auto';
    installPillEl.style.bottom = 'calc(var(--mobile-nav-h, 64px) + 56px + env(safe-area-inset-bottom, 0px))';
    installPillEl.style.transform = 'translateX(-50%)';
  } else {
    installPillEl.style.left = 'auto';
    installPillEl.style.right = '16px';
    installPillEl.style.bottom = 'calc(var(--status-h, 30px) + 14px)';
    installPillEl.style.transform = 'none';
  }
}

function removeInstallPill() {
  if (installPillEl && installPillEl.parentNode) {
    installPillEl.parentNode.removeChild(installPillEl);
  }
  installPillEl = null;
}

function makeSizedIcon(iconName, px) {
  const wrap = document.createElement('span');
  wrap.setAttribute('aria-hidden', 'true');
  Object.assign(wrap.style, {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: `${px}px`,
    height: `${px}px`,
    flexShrink: '0'
  });
  wrap.innerHTML = getIconSvg(iconName);
  const svg = wrap.querySelector('svg');
  if (svg) {
    svg.style.width = `${px}px`;
    svg.style.height = `${px}px`;
  }
  return wrap;
}

function ensureInstallPill() {
  if (installPillEl) return installPillEl;
  if (!document.body) return null;

  const pill = document.createElement('div');
  pill.id = 'pwa-install-pill';
  pill.setAttribute('role', 'region');
  pill.setAttribute('aria-label', 'Install CTR Studio app');
  Object.assign(pill.style, {
    position: 'fixed',
    zIndex: '950',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    padding: '5px 6px 5px 8px',
    borderRadius: '999px',
    background: 'var(--bg-surface, #1A1E2B)',
    color: 'var(--text-primary, #F3F5FA)',
    border: '1px solid var(--border-strong, rgba(129, 140, 248, 0.45))',
    boxShadow: '0 10px 28px rgba(0, 0, 0, 0.42)',
    fontSize: '12px',
    fontWeight: '700',
    whiteSpace: 'nowrap',
    maxWidth: 'calc(100vw - 24px)'
  });

  const actionBtn = document.createElement('button');
  actionBtn.type = 'button';
  Object.assign(actionBtn.style, {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    padding: '6px 12px',
    border: '0',
    borderRadius: '999px',
    background: 'var(--color-primary, #4F46E5)',
    color: '#FFFFFF',
    fontSize: '12px',
    fontWeight: '700',
    cursor: 'pointer',
    lineHeight: '1.2'
  });

  const label = document.createElement('span');
  label.textContent = 'Install App';
  actionBtn.appendChild(makeSizedIcon('download', 14));
  actionBtn.appendChild(label);

  actionBtn.addEventListener('click', async () => {
    if (!deferredInstallPrompt) {
      removeInstallPill();
      return;
    }
    const promptEvent = deferredInstallPrompt;
    deferredInstallPrompt = null;
    try {
      promptEvent.prompt();
      const choice = await promptEvent.userChoice;
      if (choice?.outcome === 'accepted') {
        showToast('Installing CTR Studio…', 'success', 2200);
      }
    } catch {
      /* ignore prompt dismissal/cancellation */
    } finally {
      removeInstallPill();
    }
  });

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.setAttribute('aria-label', 'Dismiss install prompt');
  Object.assign(closeBtn.style, {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '28px',
    height: '28px',
    padding: '0',
    border: '0',
    borderRadius: '50%',
    background: 'transparent',
    color: 'var(--text-secondary, #94A3B8)',
    cursor: 'pointer'
  });
  closeBtn.appendChild(makeSizedIcon('x', 14));

  closeBtn.addEventListener('click', () => {
    setInstallDismissed();
    removeInstallPill();
  });

  pill.appendChild(actionBtn);
  pill.appendChild(closeBtn);
  document.body.appendChild(pill);
  installPillEl = pill;
  positionInstallPill();
  return pill;
}

function syncInstallPill() {
  if (!deferredInstallPrompt || !appRevealed || isStandaloneMode() || isInstallDismissed()) {
    removeInstallPill();
    return;
  }
  ensureInstallPill();
  positionInstallPill();
}

function initPwaInstallPrompt() {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    if (isStandaloneMode() || isInstallDismissed()) return;
    deferredInstallPrompt = e;
    syncInstallPill();
  });

  window.addEventListener('appinstalled', () => {
    deferredInstallPrompt = null;
    removeInstallPill();
    showToast('CTR Studio installed on your device!', 'success', 2600);
  });

  window.addEventListener('resize', positionInstallPill);
}

function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  const { protocol, hostname } = window.location;
  const isLocalHost =
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname === '[::1]';
  if (protocol !== 'https:' && !isLocalHost) return;

  const doRegister = () => {
    navigator.serviceWorker
      .register('./sw.js', { scope: './' })
      .then((reg) => {
        if (!reg) return;
        reg.addEventListener('updatefound', () => {
          const installing = reg.installing;
          if (!installing) return;
          installing.addEventListener('statechange', () => {
            if (installing.state === 'installed' && navigator.serviceWorker.controller) {
              showToast('New version ready — reload to update', 'info', 4000);
            }
          });
        });
      })
      .catch(() => {
        /* ignore SW registration errors in restricted preview shells */
      });
  };

  if (document.readyState === 'complete') {
    doRegister();
  } else {
    window.addEventListener('load', doRegister, { once: true });
  }
}

/* ==================== FLICKER-FREE STARTUP ==================== */
async function revealAppWhenReady({ bootSucceeded = false, restoredExisting = false } = {}) {
  try {
    if (bootSucceeded) {
      await Promise.race([
        ensureProjectImagesLoaded(getProject()),
        new Promise((resolve) => window.setTimeout(resolve, BOOT_IMAGE_WAIT_MS))
      ]);
    }
  } catch {
    /* proceed to reveal even if an image fails to load */
  }

  if (bootSucceeded) {
    try {
      fitCanvasToViewport();
      requestRender();
    } catch {
      /* keep revealing UI */
    }
  }

  const finishReveal = () => {
    if (appRevealed) return;
    appRevealed = true;
    if (document.body) {
      document.body.classList.remove('app-loading');
    }
    syncInstallPill();
    if (!bootSucceeded) return;
    if (restoredExisting) {
      showToast('Restored your last saved session', 'info', 2500);
    } else {
      window.setTimeout(() => openQuickStartModal({ showRestore: false }), 120);
    }
  };

  if (typeof window.requestAnimationFrame === 'function') {
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(finishReveal);
    });
  } else {
    finishReveal();
  }
}

function bootstrap() {
  let bootSucceeded = false;
  let restoredExisting = false;

  try {
    initI18n();
    initTheme();
    hydrateIcons(document);
    hydrateAbSlots();

    // Restore saved custom fonts from IndexedDB and re-render once ready
    initFontManager()
      .then(() => {
        requestRender();
        refreshTemplateThumbnails();
      })
      .catch(() => {});

    restoredExisting = hasAutosave();
    if (restoredExisting) {
      try {
        loadAutosave();
      } catch {
        applyTemplate(TEMPLATES[0]);
      }
    } else {
      applyTemplate(TEMPLATES[0]);
    }

    initInspector();

    initToolPanels({
      onSwitchInspectorTab: (tab) => switchInspectorTab(tab),
      onOpenAbCompare: () => openAbCompareModal(),
      onImageUploaded: (asset, mode) => {
        addSessionUpload(asset);
        insertImageAsset(asset, mode);
      },
      onInsertSessionAsset: (asset, mode) => insertImageAsset(asset, mode)
    });

    initHeaderStatus({
      onOpenQuickStart: () => openQuickStartModal({ showRestore: true }),
      onOpenPreview: () => openYouTubePreviewModal(),
      onOpenAbCompare: () => openAbCompareModal(),
      onOpenExport: () => openExportModal(),
      onOpenShortcuts: () => openProjectShortcutsModal(),
      onOpenCtrAudit: () => {
        if (window.innerWidth < 1024) {
          openMobileEditSheet('ctr');
        } else {
          switchInspectorTab('ctr');
        }
      },
      onDraftSaved: () => refreshDraftsPanel()
    });

    initInteractions({
      onImageFileDrop: (file) => handleImageFile(file, 'subject'),
      onOpenShortcuts: () => openProjectShortcutsModal(),
      onEditTextLayer: (layerOrId) => {
        const id = typeof layerOrId === 'string' ? layerOrId : layerOrId?.id;
        openInlineTextEditor(id);
      }
    });

    bindHiddenFileInputs();
    bindCollapseIconSync();
    bindGlobalErrorSafety();
    initPwaInstallPrompt();
    registerServiceWorker();

    initAutosave();
    initLiveSizeEstimator(getProject);
    initMotionEngine();

    bootSucceeded = true;
  } finally {
    revealAppWhenReady({ bootSucceeded, restoredExisting });
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}