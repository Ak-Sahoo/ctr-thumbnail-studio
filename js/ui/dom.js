/* =========================================================
   CTR THUMBNAIL DESIGN STUDIO — DOM HELPERS & SHARED BUILDERS
   XSS-Safe Element Factory & Schema-Driven Inspector Controls
   ========================================================= */

import { getIconSvg, CTR_SWATCHES } from '../data/assets.js';

const BOOL_ATTRS = new Set(['disabled', 'checked', 'hidden', 'selected', 'readOnly', 'required', 'multiple']);
const accordionMemory = new Map();

export function clamp(val, min, max) {
  return Math.min(Math.max(val, min), max);
}

export function debounce(fn, wait = 250) {
  let timer = null;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), wait);
  };
}

export function formatBytes(bytes = 0) {
  const n = Number(bytes) || 0;
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

export function normalizeHex(raw, fallback = '#FFFFFF') {
  if (typeof raw !== 'string') return fallback;
  const s = raw.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(s)) return s.toUpperCase();
  if (/^#[0-9a-fA-F]{3}$/.test(s)) {
    const r = s[1];
    const g = s[2];
    const b = s[3];
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  return fallback;
}

export function clearEl(node) {
  while (node && node.firstChild) {
    node.removeChild(node.firstChild);
  }
}

/**
 * XSS-safe DOM builder: text strings always use textContent.
 */
export function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  if (attrs && typeof attrs === 'object') {
    Object.entries(attrs).forEach(([key, val]) => {
      if (val === undefined || val === null || val === false) return;
      if (key === 'className' || key === 'class') {
        node.className = String(val);
      } else if (key === 'text') {
        node.textContent = String(val);
      } else if (key === 'for' || key === 'htmlFor') {
        node.htmlFor = String(val);
      } else if (key === 'style' && typeof val === 'object') {
        Object.entries(val).forEach(([sk, sv]) => {
          if (sk.startsWith('--')) node.style.setProperty(sk, String(sv));
          else node.style[sk] = String(sv);
        });
      } else if (key === 'dataset' && typeof val === 'object') {
        Object.entries(val).forEach(([dk, dv]) => {
          if (dv !== undefined && dv !== null) node.dataset[dk] = String(dv);
        });
      } else if (key.startsWith('on') && typeof val === 'function') {
        node.addEventListener(key.slice(2).toLowerCase(), val);
      } else if (BOOL_ATTRS.has(key)) {
        node[key] = Boolean(val);
      } else {
        node.setAttribute(key, String(val));
      }
    });
  }

  const appendChild = (child) => {
    if (child === null || child === undefined || child === false) return;
    if (Array.isArray(child)) {
      child.forEach(appendChild);
    } else if (child instanceof Node) {
      node.appendChild(child);
    } else {
      node.appendChild(document.createTextNode(String(child)));
    }
  };
  children.forEach(appendChild);
  return node;
}

/** Return inline SVG icon wrapper from internal registry */
export function icon(name, extraClass = '') {
  const wrap = el('span', { className: extraClass, 'data-icon': name, 'aria-hidden': 'true' });
  wrap.innerHTML = getIconSvg(name);
  return wrap;
}

/* ==================== SHARED UI PRIMITIVES ==================== */
export function buildButton({
  label = '',
  iconName = '',
  variant = 'secondary',
  size = '',
  block = false,
  className = '',
  title = '',
  ariaLabel = '',
  disabled = false,
  type = 'button',
  onClick = null,
  attrs = {}
}) {
  const cls = ['btn', `btn--${variant}`];
  if (size) cls.push(`btn--${size}`);
  if (block) cls.push('btn--block');
  if (className) cls.push(className);
  return el(
    'button',
    {
      type,
      className: cls.join(' '),
      title: title || undefined,
      'aria-label': ariaLabel || undefined,
      disabled,
      onClick,
      ...attrs
    },
    iconName ? icon(iconName) : null,
    label ? el('span', { className: 'btn__label', text: label }) : null
  );
}

export function buildIconButton({
  iconName,
  ariaLabel,
  title = '',
  size = '',
  danger = false,
  pressed = null,
  className = '',
  disabled = false,
  onClick = null,
  attrs = {}
}) {
  const cls = ['icon-btn'];
  if (size) cls.push(`icon-btn--${size}`);
  if (danger) cls.push('icon-btn--danger');
  if (className) cls.push(className);
  return el(
    'button',
    {
      type: 'button',
      className: cls.join(' '),
      'aria-label': ariaLabel,
      title: title || ariaLabel,
      'aria-pressed': pressed === null ? undefined : String(Boolean(pressed)),
      disabled,
      onClick,
      ...attrs
    },
    icon(iconName)
  );
}

export function buildField({ id = '', label = '', hint = '', error = '', control, inline = false }) {
  const wrap = el('div', { className: inline ? 'field field--inline' : 'field' });
  if (label && !inline) {
    wrap.appendChild(
      el(
        'div',
        { className: 'field__header' },
        el('label', { className: 'field__label', htmlFor: id || undefined, text: label }),
        hint ? el('span', { className: 'field__hint', text: hint }) : null
      )
    );
  } else if (label && inline) {
    wrap.appendChild(el('label', { className: 'field__label', htmlFor: id || undefined, text: label }));
  }
  if (control) wrap.appendChild(control);
  if (error) {
    wrap.appendChild(
      el('div', { className: 'field__error', role: 'alert' }, icon('alert-triangle'), el('span', { text: error }))
    );
  }
  return wrap;
}

function syncSliderTrack(input) {
  const min = Number(input.min) || 0;
  const max = Number(input.max) || 100;
  const val = Number(input.value) || 0;
  const pct = max > min ? ((val - min) / (max - min)) * 100 : 0;
  input.style.background = `linear-gradient(to right, var(--color-primary) 0%, var(--color-primary) ${pct}%, var(--border-strong) ${pct}%, var(--border-strong) 100%)`;
}

export function buildSlider({
  id = '',
  label = '',
  min = 0,
  max = 100,
  step = 1,
  value = 0,
  unit = '',
  formatValue = null,
  onInput = null,
  onCommit = null
}) {
  const safeId = id || `sld-${Math.random().toString(36).slice(2, 8)}`;
  const fmt = (v) => (formatValue ? formatValue(v) : `${v}${unit}`);
  const readout = el('span', { className: 'slider__value', text: fmt(value) });
  const input = el('input', {
    id: safeId,
    className: 'slider',
    type: 'range',
    min: String(min),
    max: String(max),
    step: String(step),
    value: String(value),
    onInput: (e) => {
      const v = Number(e.target.value);
      readout.textContent = fmt(v);
      syncSliderTrack(e.target);
      if (onInput) onInput(v);
    },
    onChange: (e) => {
      const v = Number(e.target.value);
      if (onCommit) onCommit(v);
    }
  });
  syncSliderTrack(input);
  return buildField({
    id: safeId,
    label,
    control: el('div', { className: 'slider-row' }, input, readout)
  });
}

export function buildToggle({ id = '', label = '', checked = false, onChange = null }) {
  const safeId = id || `tgl-${Math.random().toString(36).slice(2, 8)}`;
  const input = el('input', {
    id: safeId,
    className: 'switch__input',
    type: 'checkbox',
    checked: Boolean(checked),
    onChange: (e) => onChange && onChange(Boolean(e.target.checked))
  });
  return el(
    'label',
    { className: 'switch', htmlFor: safeId },
    input,
    el('span', { className: 'switch__track', 'aria-hidden': 'true' }, el('span', { className: 'switch__thumb' })),
    label ? el('span', { className: 'switch__label', text: label }) : null
  );
}

export function buildSelect({ id = '', label = '', options = [], value = '', onChange = null, compact = false }) {
  const safeId = id || `sel-${Math.random().toString(36).slice(2, 8)}`;
  const selectEl = el(
    'select',
    {
      id: safeId,
      className: compact ? 'select select--compact' : 'select',
      onChange: (e) => onChange && onChange(e.target.value)
    },
    options.map((opt) =>
      el('option', {
        value: opt.value,
        text: opt.label,
        selected: String(opt.value) === String(value)
      })
    )
  );
  return label ? buildField({ id: safeId, label, control: selectEl }) : selectEl;
}

export function buildTextInput({
  id = '',
  label = '',
  value = '',
  placeholder = '',
  maxLength = 160,
  multiline = false,
  rows = 3,
  onInput = null,
  onCommit = null
}) {
  const safeId = id || `inp-${Math.random().toString(36).slice(2, 8)}`;
  const tag = multiline ? 'textarea' : 'input';
  const attrs = {
    id: safeId,
    className: multiline ? 'textarea' : 'input',
    value,
    placeholder,
    maxLength: String(maxLength),
    onInput: (e) => onInput && onInput(e.target.value),
    onChange: (e) => onCommit && onCommit(e.target.value)
  };
  if (multiline) {
    attrs.rows = String(rows);
  } else {
    attrs.type = 'text';
  }
  const control = el(tag, attrs);
  if (multiline) control.value = value;
  return label ? buildField({ id: safeId, label, control }) : control;
}

export function buildColorPicker({
  id = '',
  label = '',
  value = '#FFFFFF',
  swatches = CTR_SWATCHES,
  showSwatches = true,
  onInput = null,
  onCommit = null
}) {
  const safeId = id || `clr-${Math.random().toString(36).slice(2, 8)}`;
  const currentHex = normalizeHex(value, '#FFFFFF');
  const swatchBtns = [];

  const colorInput = el('input', {
    id: safeId,
    className: 'color-native',
    type: 'color',
    value: currentHex,
    'aria-label': label || 'Choose color'
  });
  const hexInput = el('input', {
    className: 'input mono',
    type: 'text',
    value: currentHex,
    maxLength: '7',
    spellcheck: 'false',
    'aria-label': `${label || 'Color'} hex value`
  });

  const syncSwatches = (hex) => {
    const upper = normalizeHex(hex, '');
    swatchBtns.forEach((btn) => {
      btn.classList.toggle('is-selected', btn.dataset.color === upper);
    });
  };

  colorInput.addEventListener('input', (e) => {
    const hex = normalizeHex(e.target.value, currentHex);
    hexInput.value = hex;
    syncSwatches(hex);
    if (onInput) onInput(hex);
  });
  colorInput.addEventListener('change', (e) => {
    const hex = normalizeHex(e.target.value, currentHex);
    if (onCommit) onCommit(hex);
  });

  hexInput.addEventListener('input', (e) => {
    const raw = e.target.value.trim();
    if (/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(raw)) {
      const hex = normalizeHex(raw);
      colorInput.value = hex;
      hexInput.classList.remove('is-error');
      syncSwatches(hex);
      if (onInput) onInput(hex);
    } else {
      hexInput.classList.add('is-error');
    }
  });
  hexInput.addEventListener('change', (e) => {
    const raw = e.target.value.trim();
    if (/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(raw)) {
      const hex = normalizeHex(raw);
      hexInput.value = hex;
      hexInput.classList.remove('is-error');
      if (onCommit) onCommit(hex);
    }
  });

  const container = el('div', { className: 'field' });
  container.appendChild(el('div', { className: 'color-row' }, colorInput, hexInput));

  if (showSwatches && swatches?.length) {
    const grid = el('div', { className: 'swatch-grid', role: 'group', 'aria-label': 'Preset color swatches' });
    swatches.forEach((hex) => {
      const upper = normalizeHex(hex);
      const btn = el('button', {
        type: 'button',
        className: upper === currentHex ? 'swatch is-selected' : 'swatch',
        title: upper,
        'aria-label': `Color ${upper}`,
        dataset: { color: upper },
        style: { backgroundColor: upper },
        onClick: () => {
          colorInput.value = upper;
          hexInput.value = upper;
          hexInput.classList.remove('is-error');
          syncSwatches(upper);
          if (onInput) onInput(upper);
          if (onCommit) onCommit(upper);
        }
      });
      swatchBtns.push(btn);
      grid.appendChild(btn);
    });
    container.appendChild(grid);
  }

  return buildField({ id: safeId, label, control: container });
}

export function buildAccordion({ storageKey = '', title = '', open = true, children = [] }) {
  const isOpen = storageKey && accordionMemory.has(storageKey)
    ? accordionMemory.get(storageKey)
    : Boolean(open);
  const panelId = `acc-${Math.random().toString(36).slice(2, 8)}`;
  const panel = el('div', { id: panelId, className: 'accordion__panel', hidden: !isOpen }, children);
  const trigger = el(
    'button',
    {
      type: 'button',
      className: 'accordion__trigger',
      'aria-expanded': String(isOpen),
      'aria-controls': panelId,
      onClick: () => {
        const next = trigger.getAttribute('aria-expanded') !== 'true';
        trigger.setAttribute('aria-expanded', String(next));
        panel.hidden = !next;
        if (storageKey) accordionMemory.set(storageKey, next);
      }
    },
    el('span', { text: title }),
    icon('chevron-down', 'accordion__chevron')
  );
  return el('section', { className: 'accordion' }, trigger, panel);
}

export function buildEmptyState({ iconName = 'sparkles', title = '', message = '', actionBtn = null }) {
  return el(
    'div',
    { className: 'empty-state' },
    icon(iconName),
    title ? el('p', { className: 'empty-state__title', text: title }) : null,
    message ? el('p', { text: message }) : null,
    actionBtn || null
  );
}