/* =========================================================
   CTR THUMBNAIL DESIGN STUDIO — TOAST, LOADING & CONFIRM
   Accessible Non-Blocking Alerts & Layered Confirm Dialog
   ========================================================= */

import { el, buildButton, icon } from './dom.js';

const MAX_TOASTS = 3;

function getToastIcon(type) {
  if (type === 'success') return 'check';
  if (type === 'warning') return 'alert-triangle';
  if (type === 'danger') return 'alert-triangle';
  return 'sparkles';
}

export function showToast(message, type = 'info', duration = 3000) {
  const container = document.getElementById('toast-container');
  if (!container || !message) return;
  
  while (container.children.length >= MAX_TOASTS) {
    container.removeChild(container.firstChild);
  }
  
  const toast = el(
    'div',
    {
      className: `toast toast--${type}`,
      role: type === 'danger' ? 'alert' : 'status',
      title: 'Click to dismiss'
    },
    icon(getToastIcon(type)),
    el('span', { text: String(message) })
  );
  
  let timer = null;
  const dismiss = () => {
    clearTimeout(timer);
    if (toast.parentNode) toast.parentNode.removeChild(toast);
  };
  
  toast.addEventListener('click', dismiss);
  container.appendChild(toast);
  if (duration > 0) {
    timer = setTimeout(dismiss, duration);
  }
}

export function showLoading(text = 'Processing…') {
  const overlay = document.getElementById('loading-overlay');
  const label = document.getElementById('loading-text');
  if (label) label.textContent = text;
  if (overlay) overlay.hidden = false;
}

export function hideLoading() {
  const overlay = document.getElementById('loading-overlay');
  if (overlay) overlay.hidden = true;
}

/**
 * Accessible confirm prompt mounted on its own z-index layer
 * so confirming inside an open modal does not close the parent modal.
 */
export function showConfirm({
  title = 'Confirm Action',
  message = 'Are you sure you want to continue?',
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  danger = false
} = {}) {
  return new Promise((resolve) => {
    const prevFocus = document.activeElement;
    let resolved = false;
    
    const layer = el('div', {
      className: 'modal-layer',
      style: { zIndex: 'var(--z-toast)' }
    });
    
    const cleanup = (answer) => {
      if (resolved) return;
      resolved = true;
      document.removeEventListener('keydown', onKeyDown, true);
      if (layer.parentNode) layer.parentNode.removeChild(layer);
      if (prevFocus && typeof prevFocus.focus === 'function') {
        try {
          prevFocus.focus();
        } catch {
          /* ignore focus restore failure */
        }
      }
      resolve(answer);
    };
    
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        cleanup(false);
      }
    };
    
    const cancelBtn = buildButton({
      label: cancelLabel,
      variant: 'secondary',
      size: 'sm',
      onClick: () => cleanup(false)
    });
    
    const confirmBtn = buildButton({
      label: confirmLabel,
      variant: danger ? 'danger-solid' : 'primary',
      size: 'sm',
      onClick: () => cleanup(true)
    });
    
    const titleId = `cfm-${Math.random().toString(36).slice(2, 8)}`;
    const dialog = el(
      'div',
      {
        className: 'modal modal--sm',
        role: 'alertdialog',
        'aria-modal': 'true',
        'aria-labelledby': titleId
      },
      el('div', { className: 'modal__header' }, el('h2', { id: titleId, className: 'modal__title', text: title })),
      el('div', { className: 'modal__body' }, el('p', { className: 'confirm-message', text: message })),
      el('div', { className: 'modal__footer' }, cancelBtn, confirmBtn)
    );
    
    layer.addEventListener('click', (e) => {
      if (e.target === layer) cleanup(false);
    });
    layer.appendChild(dialog);
    document.body.appendChild(layer);
    document.addEventListener('keydown', onKeyDown, true);
    setTimeout(() => confirmBtn.focus(), 10);
  });
}