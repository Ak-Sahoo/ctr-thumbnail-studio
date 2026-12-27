/* =========================================================
   CTR THUMBNAIL DESIGN STUDIO — CONTEXT-AWARE INSPECTOR
   Quick Text List, Color Moods, Brand Signature Bar,
   Optional Series Part Badge, Text-Zone Scrim, Transparent
   PNG Reset, Inline Text, Font Library, Mythology Text
   Presets, Curve/Arch Text, 3D Extrude, Image Edge-Feather
   & Soft Side Fade, and Editable Badge Props
   ========================================================= */

import {
  ASPECT_RATIO_LIST,
  alignLayer,
  commitHistory,
  duplicateLayer,
  formatPartBadgeText,
  getAspectRatio,
  getBackground,
  getBranding,
  getLayers,
  getLogicalSize,
  getProject,
  getSelectedLayer,
  moveLayerStep,
  removeLayer,
  selectLayer,
  setAspectRatio,
  subscribe,
  updateBackground,
  updateBranding,
  updateLayer
} from '../core/state.js';

import { BLEND_MODES, COLOR_MOODS, getElementById } from '../data/assets.js';
import {
  ensureGoogleFontLoaded,
  findFontByCssValue,
  getFontSelectOptions
} from '../core/font-manager.js';
import { getLayerBounds } from '../core/renderer.js';
import { fitCanvasToViewport, openInlineTextEditor } from '../core/interactions.js';
import { applyCtrFix, evaluateCtr } from '../core/ctr-analyzer.js';
import { t } from '../core/i18n.js';
import {
  buildAccordion,
  buildButton,
  buildColorPicker,
  buildIconButton,
  buildSelect,
  buildSlider,
  buildTextInput,
  buildToggle,
  clearEl,
  debounce,
  el,
  normalizeHex
} from './dom.js';
import { openFontLibraryModal } from './font-library.js';
import { updateCtrBadge } from './header-status.js';
import { showToast } from './toast.js';

/* ==================== MYTHOLOGY TEXT STYLE PRESETS ==================== */
const MYTHOLOGY_TEXT_PRESETS = [
  {
    id: 'temple-gold-3d',
    label: 'Temple Gold 3D',
    swatch: 'linear-gradient(180deg, #FFF4B0 0%, #D97706 100%)',
    patch: {
      fillType: 'gradient',
      color: '#FFD54F',
      gradStart: '#FFF4B0',
      gradEnd: '#D97706',
      strokeEnabled: true,
      strokeColor: '#2B0E04',
      strokeWidth: 12,
      extrudeEnabled: true,
      extrudeDepth: 7,
      extrudeColor: '#1E0702',
      shadowEnabled: true,
      shadowColor: 'rgba(0,0,0,0.88)',
      shadowBlur: 20,
      shadowX: 0,
      shadowY: 8,
      glowEnabled: true,
      glowColor: '#F59E0B',
      glowBlur: 22,
      pillEnabled: false
    }
  },
  {
    id: 'agni-miracle',
    label: 'Agni Miracle',
    swatch: 'linear-gradient(180deg, #FFF176 0%, #EA580C 100%)',
    patch: {
      fillType: 'gradient',
      color: '#FFA726',
      gradStart: '#FFF176',
      gradEnd: '#EA580C',
      strokeEnabled: true,
      strokeColor: '#1F0404',
      strokeWidth: 12,
      extrudeEnabled: true,
      extrudeDepth: 6,
      extrudeColor: '#450A0A',
      shadowEnabled: true,
      shadowColor: 'rgba(0,0,0,0.9)',
      shadowBlur: 18,
      shadowX: 0,
      shadowY: 8,
      glowEnabled: true,
      glowColor: '#FF6D00',
      glowBlur: 28,
      pillEnabled: false
    }
  },
  {
    id: 'mystery-crimson',
    label: 'Mystery Crimson',
    swatch: 'linear-gradient(180deg, #FF7A7A 0%, #DC2626 100%)',
    patch: {
      fillType: 'gradient',
      color: '#EF4444',
      gradStart: '#FF7A7A',
      gradEnd: '#DC2626',
      strokeEnabled: true,
      strokeColor: '#09090B',
      strokeWidth: 13,
      extrudeEnabled: true,
      extrudeDepth: 6,
      extrudeColor: '#2A0404',
      shadowEnabled: true,
      shadowColor: 'rgba(0,0,0,0.9)',
      shadowBlur: 20,
      shadowX: 0,
      shadowY: 8,
      glowEnabled: true,
      glowColor: '#EF4444',
      glowBlur: 26,
      pillEnabled: false
    }
  },
  {
    id: 'divine-white-glow',
    label: 'Divine White',
    swatch: 'radial-gradient(circle, #FFFFFF 45%, #FDE68A 100%)',
    patch: {
      fillType: 'solid',
      color: '#FFFFFF',
      strokeEnabled: true,
      strokeColor: '#0F172A',
      strokeWidth: 8,
      extrudeEnabled: false,
      shadowEnabled: true,
      shadowColor: 'rgba(0,0,0,0.82)',
      shadowBlur: 18,
      shadowX: 0,
      shadowY: 6,
      glowEnabled: true,
      glowColor: '#FDE68A',
      glowBlur: 32,
      pillEnabled: false
    }
  },
  {
    id: 'saffron-pill',
    label: 'Saffron Pill',
    swatch: 'linear-gradient(135deg, #FB923C 0%, #C2410C 100%)',
    patch: {
      fillType: 'solid',
      color: '#FFFFFF',
      strokeEnabled: true,
      strokeColor: '#7C2D12',
      strokeWidth: 4,
      extrudeEnabled: false,
      shadowEnabled: true,
      shadowColor: 'rgba(0,0,0,0.72)',
      shadowBlur: 16,
      shadowX: 0,
      shadowY: 6,
      glowEnabled: false,
      pillEnabled: true,
      pillColor: '#EA580C',
      pillPaddingX: 28,
      pillPaddingY: 14,
      pillRadius: 16
    }
  },
  {
    id: 'sindoor-alert',
    label: 'Sindoor Alert',
    swatch: 'linear-gradient(135deg, #DC2626 0%, #7F1D1D 100%)',
    patch: {
      fillType: 'solid',
      color: '#FFE500',
      strokeEnabled: true,
      strokeColor: '#2A0404',
      strokeWidth: 5,
      extrudeEnabled: false,
      shadowEnabled: true,
      shadowColor: 'rgba(0,0,0,0.78)',
      shadowBlur: 18,
      shadowX: 0,
      shadowY: 6,
      glowEnabled: false,
      pillEnabled: true,
      pillColor: '#B91C1C',
      pillPaddingX: 28,
      pillPaddingY: 14,
      pillRadius: 14
    }
  }
];

const IMAGE_FADE_OPTIONS = [
  { label: 'None (Sharp)', value: 'none' },
  { label: 'Left Edge (Blend Left)', value: 'left' },
  { label: 'Right Edge (Blend Right)', value: 'right' },
  { label: 'Top Edge (Blend Top)', value: 'top' },
  { label: 'Bottom Edge (Blend Bottom)', value: 'bottom' },
  { label: 'Left & Right (Horizontal)', value: 'horizontal' },
  { label: 'Top & Bottom (Vertical)', value: 'vertical' }
];

let activeTab = 'props';
let lastContextKey = '';
let suppressNextRebuild = false;
let propsViewEl = null;
let ctrViewEl = null;

function toPickerHex(cssColor, fallback = '#000000') {
  if (typeof cssColor !== 'string') return fallback;
  if (cssColor.startsWith('#')) return normalizeHex(cssColor, fallback);
  const m = cssColor.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/i);
  if (m) {
    const h = (n) => Math.max(0, Math.min(255, Number(n))).toString(16).padStart(2, '0');
    return `#${h(m[1])}${h(m[2])}${h(m[3])}`.toUpperCase();
  }
  return fallback;
}

function patchBgLive(patch) {
  suppressNextRebuild = true;
  updateBackground(patch, { recordHistory: false });
}

function patchBgCommit(patch) {
  suppressNextRebuild = true;
  updateBackground(patch, { recordHistory: true });
}

function patchBrandingLive(patch) {
  suppressNextRebuild = true;
  updateBranding(patch, { recordHistory: false });
}

function patchBrandingCommit(patch) {
  suppressNextRebuild = true;
  updateBranding(patch, { recordHistory: true });
}

function patchLayerLive(id, patch) {
  suppressNextRebuild = true;
  updateLayer(id, patch, { recordHistory: false });
}

function patchLayerCommit(id, patch) {
  suppressNextRebuild = true;
  updateLayer(id, patch, { recordHistory: true });
}

/* ==================== SHARED LAYER TRANSFORM ACCORDION ==================== */
function buildTransformAccordion(layer) {
  const alignButtons = [
    { mode: 'left', iconName: 'align-left', label: 'Align left' },
    { mode: 'center-h', iconName: 'align-center-h', label: 'Center horizontally' },
    { mode: 'right', iconName: 'align-right', label: 'Align right' },
    { mode: 'top', iconName: 'align-top', label: 'Align top' },
    { mode: 'center-v', iconName: 'align-center-v', label: 'Center vertically' },
    { mode: 'bottom', iconName: 'align-bottom', label: 'Align bottom' }
  ];

  const alignRow = el(
    'div',
    { className: 'align-grid', role: 'group', 'aria-label': 'Align layer on canvas' },
    alignButtons.map((b) =>
      buildIconButton({
        iconName: b.iconName,
        ariaLabel: b.label,
        size: 'sm',
        onClick: () => alignLayer(layer.id, b.mode, getLayerBounds(layer))
      })
    )
  );

  const orderRow = el(
    'div',
    { className: 'layer-order-grid' },
    buildButton({
      label: 'Forward',
      iconName: 'arrow-up',
      size: 'sm',
      onClick: () => moveLayerStep(layer.id, 'forward')
    }),
    buildButton({
      label: 'Backward',
      iconName: 'arrow-down',
      size: 'sm',
      onClick: () => moveLayerStep(layer.id, 'backward')
    }),
    buildButton({
      label: 'Flip H',
      iconName: 'flip-h',
      size: 'sm',
      onClick: () => patchLayerCommit(layer.id, { flipH: !layer.flipH })
    }),
    buildButton({
      label: 'Flip V',
      iconName: 'flip-v',
      size: 'sm',
      onClick: () => patchLayerCommit(layer.id, { flipV: !layer.flipV })
    })
  );

  return buildAccordion({
    storageKey: 'transform',
    title: t('transform_title'),
    open: false,
    children: [
      buildSlider({
        label: 'Opacity',
        min: 0,
        max: 100,
        value: Math.round((Number(layer.opacity ?? 1)) * 100),
        unit: '%',
        onInput: (v) => patchLayerLive(layer.id, { opacity: v / 100 }),
        onCommit: () => commitHistory()
      }),
      buildSlider({
        label: 'Rotation',
        min: -180,
        max: 180,
        value: Math.round(Number(layer.rotation) || 0),
        unit: '°',
        onInput: (v) => patchLayerLive(layer.id, { rotation: v }),
        onCommit: () => commitHistory()
      }),
      buildSelect({
        label: 'Blend Mode',
        options: BLEND_MODES,
        value: layer.blendMode || 'source-over',
        onChange: (v) => patchLayerCommit(layer.id, { blendMode: v })
      }),
      alignRow,
      orderRow
    ]
  });
}

function buildLayerBanner(layer) {
  return el(
    'div',
    { className: 'inspector-banner' },
    el(
      'div',
      { className: 'inspector-banner__main' },
      el('span', { className: 'inspector-banner__title', text: layer.name || layer.type }),
      el('span', { className: 'inspector-banner__type', text: `${layer.type} layer` })
    ),
    el(
      'div',
      { className: 'btn-cluster' },
      buildIconButton({
        iconName: 'copy',
        ariaLabel: 'Duplicate layer',
        size: 'sm',
        onClick: () => {
          duplicateLayer(layer.id);
          showToast(t('toast_copied_layer'), 'info', 1600);
        }
      }),
      buildIconButton({
        iconName: 'trash',
        ariaLabel: 'Delete layer',
        size: 'sm',
        danger: true,
        onClick: () => removeLayer(layer.id)
      })
    )
  );
}

/* ==================== CONTEXT FORMS ==================== */
function renderCanvasProps(container) {
  const bg = getBackground();
  const branding = getBranding();
  const isTransparent = bg.type === 'transparent';
  const hideOnTrans = branding.hideOnTransparent !== false;
  const ratio = getAspectRatio();
  const size = getLogicalSize(ratio);
  clearEl(container);

  container.appendChild(
    el(
      'div',
      { className: 'inspector-banner' },
      el(
        'div',
        { className: 'inspector-banner__main' },
        el('span', { className: 'inspector-banner__title', text: 'Canvas Background' }),
        el('span', {
          className: 'inspector-banner__type',
          text: isTransparent
            ? `${ratio} Stage (${size.w}×${size.h}) • Transparent`
            : `${ratio} Stage (${size.w}×${size.h})`
        })
      )
    )
  );

  // Quick-Edit list of text layers so users can jump straight to editing any headline
  const textLayers = getLayers().filter((l) => l && l.type === 'text');
  if (textLayers.length > 0) {
    const quickList = el('div', { className: 'quick-text-list' });
    textLayers.forEach((tl) => {
      const label = (tl.text || tl.name || 'Text').replace(/\s+/g, ' ').slice(0, 28);
      quickList.appendChild(
        el(
          'button',
          {
            type: 'button',
            className: 'quick-text-item',
            title: 'Click to edit this text',
            onClick: () => {
              selectLayer(tl.id);
              if (!tl.locked) {
                openInlineTextEditor(tl.id);
              }
            }
          },
          el('span', { className: 'truncate', text: label }),
          el('span', { className: 'badge badge--primary', text: t('edit_text') })
        )
      );
    });
    container.appendChild(
      buildAccordion({
        storageKey: 'bg-quick-text',
        title: t('quick_text_layers'),
        open: true,
        children: [quickList]
      })
    );
  }

  // One-click Vibrant Color Moods
  const moodGrid = el('div', { className: 'field__row' });
  COLOR_MOODS.forEach((mood) => {
    moodGrid.appendChild(
      el(
        'button',
        {
          type: 'button',
          className: 'btn btn--secondary btn--xs',
          style: { justifyContent: 'flex-start', gap: '8px' },
          onClick: () => {
            const nextPatch = getBackground().type === 'transparent' && !mood.patch?.type
              ? { type: 'gradient', ...mood.patch }
              : mood.patch;
            updateBackground(nextPatch);
            renderPropertiesView(true);
            showToast(`Mood: ${mood.label}`, 'success', 1600);
          }
        },
        el('span', {
          'aria-hidden': 'true',
          style: {
            width: '14px',
            height: '14px',
            borderRadius: '50%',
            flexShrink: '0',
            background: mood.swatch,
            border: '1px solid rgba(255,255,255,0.4)'
          }
        }),
        el('span', { className: 'truncate', text: mood.label })
      )
    );
  });

  container.appendChild(
    buildAccordion({
      storageKey: 'bg-moods',
      title: t('color_moods'),
      open: true,
      children: [moodGrid]
    })
  );

  // Background source controls
  const bgChildren = [
    buildSelect({
      label: 'Canvas Aspect Ratio',
      options: ASPECT_RATIO_LIST.map((r) => ({
        label: `${r.label} • ${r.desc}`,
        value: r.id
      })),
      value: ratio,
      onChange: (v) => {
        setAspectRatio(v, { reflow: true });
        fitCanvasToViewport();
        renderPropertiesView(true);
      }
    }),
    buildSelect({
      label: 'Background Type',
      options: [
        { label: 'Gradient', value: 'gradient' },
        { label: 'Solid Color', value: 'solid' },
        { label: 'Image', value: 'image' },
        { label: 'Transparent (Clear PNG)', value: 'transparent' }
      ],
      value: bg.type || 'gradient',
      onChange: (v) => {
        updateBackground({ type: v });
        renderPropertiesView(true);
      }
    })
  ];

  if (bg.type === 'solid') {
    bgChildren.push(
      buildColorPicker({
        label: 'Solid Color',
        value: bg.color || '#111827',
        onInput: (hex) => patchBgLive({ color: hex }),
        onCommit: (hex) => patchBgCommit({ color: hex })
      })
    );
  } else if (bg.type === 'gradient') {
    bgChildren.push(
      buildSelect({
        label: 'Gradient Style',
        options: [
          { label: 'Radial Glow', value: 'radial' },
          { label: 'Linear Sweep', value: 'linear' }
        ],
        value: bg.gradType || 'radial',
        onChange: (v) => {
          updateBackground({ gradType: v });
          renderPropertiesView(true);
        }
      }),
      buildColorPicker({
        label: 'Start Color',
        value: bg.gradStart || '#1E293B',
        showSwatches: false,
        onInput: (hex) => patchBgLive({ gradStart: hex }),
        onCommit: (hex) => patchBgCommit({ gradStart: hex })
      }),
      buildColorPicker({
        label: 'Middle Color',
        value: bg.gradMid || '#0F172A',
        showSwatches: false,
        onInput: (hex) => patchBgLive({ gradMid: hex }),
        onCommit: (hex) => patchBgCommit({ gradMid: hex })
      }),
      buildColorPicker({
        label: 'End Color',
        value: bg.gradEnd || '#090D16',
        showSwatches: false,
        onInput: (hex) => patchBgLive({ gradEnd: hex }),
        onCommit: (hex) => patchBgCommit({ gradEnd: hex })
      })
    );
    if (bg.gradType === 'linear') {
      bgChildren.push(
        buildSlider({
          label: 'Angle',
          min: 0,
          max: 360,
          value: Math.round(Number(bg.gradAngle) || 135),
          unit: '°',
          onInput: (v) => patchBgLive({ gradAngle: v }),
          onCommit: () => commitHistory()
        })
      );
    }
  } else if (bg.type === 'image') {
    bgChildren.push(
      buildButton({
        label: bg.imageSrc ? 'Replace Background Photo' : 'Upload Background Photo',
        iconName: 'upload',
        variant: 'secondary',
        size: 'sm',
        block: true,
        onClick: () => document.getElementById('input-bg-upload')?.click()
      }),
      buildSelect({
        label: 'Image Fit',
        options: [
          { label: 'Cover (Fill Frame)', value: 'cover' },
          { label: 'Contain (Show All)', value: 'contain' }
        ],
        value: bg.imageFit || 'cover',
        onChange: (v) => patchBgCommit({ imageFit: v })
      })
    );
    if (bg.imageSrc) {
      bgChildren.push(
        buildButton({
          label: 'Remove Background Image',
          iconName: 'trash',
          variant: 'danger',
          size: 'sm',
          block: true,
          onClick: () => {
            updateBackground({ type: 'gradient', imageSrc: null });
            renderPropertiesView(true);
          }
        })
      );
    }
  } else if (isTransparent) {
    bgChildren.push(
      el('p', {
        className: 'panel-note',
        style: { margin: '0', fontSize: '11.5px', lineHeight: '1.4' },
        text: 'Transparent canvas active — export as PNG or WebP to keep transparency (JPG fills with a solid color).'
      }),
      buildButton({
        label: 'Restore Default Gradient',
        iconName: 'rotate-cw',
        variant: 'secondary',
        size: 'sm',
        block: true,
        onClick: () => {
          updateBackground({
            type: 'gradient',
            texture: 'noise',
            vignette: 36
          });
          renderPropertiesView(true);
          showToast('Default gradient background restored', 'info', 1800);
        }
      })
    );
  }

  if (!isTransparent) {
    bgChildren.push(
      buildSelect({
        label: 'Atmospheric Texture',
        options: [
          { label: 'None', value: 'none' },
          { label: 'Divine Rays', value: 'rays' },
          { label: 'Halftone Dots', value: 'dots' },
          { label: 'Tech Grid', value: 'grid' },
          { label: 'Subtle Grain', value: 'noise' }
        ],
        value: bg.texture || 'none',
        onChange: (v) => patchBgCommit({ texture: v })
      }),
      buildButton({
        label: 'Clear Background (Transparent PNG)',
        iconName: 'trash',
        variant: 'danger',
        size: 'sm',
        block: true,
        onClick: () => {
          updateBackground({
            type: 'transparent',
            imageSrc: null,
            texture: 'none',
            vignette: 0,
            brightness: 100,
            contrast: 100,
            saturation: 100,
            warmth: 0,
            blur: 0,
            tintOpacity: 0,
            scrimEnabled: false
          });
          renderPropertiesView(true);
          showToast('Background cleared (Transparent PNG)', 'info', 2000);
        }
      })
    );
  }

  container.appendChild(
    buildAccordion({
      storageKey: 'bg-main',
      title: t('canvas_bg_title'),
      open: true,
      children: bgChildren
    })
  );

  // ==================== CHANNEL BRAND SIGNATURE BAR ====================
  const brandChildren = [
    buildToggle({
      label: 'Enable Brand Signature Bar',
      checked: Boolean(branding.brandEnabled),
      onChange: (chk) => {
        patchBrandingCommit({ brandEnabled: chk });
        renderPropertiesView(true);
      }
    })
  ];

  if (isTransparent && hideOnTrans && branding.brandEnabled) {
    brandChildren.push(
      el('p', {
        className: 'panel-note',
        style: { margin: '0', fontSize: '11px', color: '#FCD34D', lineHeight: '1.35' },
        text: 'Auto-hidden while background is Transparent PNG (keeps CapCut overlays clean).'
      })
    );
  }

  brandChildren.push(
    buildTextInput({
      id: 'insp-brand-text',
      label: 'Channel Name / Handle',
      value: branding.brandText ?? 'YourChannel',
      placeholder: 'YourChannel',
      maxLength: 40,
      onInput: (val) => patchBrandingLive({ brandText: val }),
      onCommit: () => commitHistory()
    }),
    buildSelect({
      label: 'Style',
      options: [
        { label: 'Pill Badge (Dot + Border)', value: 'pill' },
        { label: 'Minimal Line (Clean)', value: 'minimal' },
        { label: 'Edge Strip Bar', value: 'bar' }
      ],
      value: branding.brandStyle || 'pill',
      onChange: (v) => patchBrandingCommit({ brandStyle: v })
    }),
    buildSelect({
      label: 'Position (Timestamp-Safe)',
      options: [
        { label: 'Bottom Left (Safe)', value: 'bottom-left' },
        { label: 'Top Left', value: 'top-left' },
        { label: 'Top Right', value: 'top-right' }
      ],
      value: branding.brandPosition || 'bottom-left',
      onChange: (v) => patchBrandingCommit({ brandPosition: v })
    }),
    el('p', {
      className: 'panel-note',
      style: { margin: '0', fontSize: '11px', lineHeight: '1.35' },
      text: 'Automatically avoids the bottom-right 12:43 YouTube timestamp zone.'
    }),
    buildColorPicker({
      label: 'Bar / Pill Color',
      value: toPickerHex(branding.brandBgColor, '#0B0D12'),
      showSwatches: false,
      onInput: (hex) => patchBrandingLive({ brandBgColor: hex }),
      onCommit: (hex) => patchBrandingCommit({ brandBgColor: hex })
    }),
    buildColorPicker({
      label: 'Text Color',
      value: toPickerHex(branding.brandTextColor, '#FFFFFF'),
      showSwatches: false,
      onInput: (hex) => patchBrandingLive({ brandTextColor: hex }),
      onCommit: (hex) => patchBrandingCommit({ brandTextColor: hex })
    }),
    buildColorPicker({
      label: 'Accent Color',
      value: toPickerHex(branding.brandAccentColor, '#F59E0B'),
      showSwatches: false,
      onInput: (hex) => patchBrandingLive({ brandAccentColor: hex }),
      onCommit: (hex) => patchBrandingCommit({ brandAccentColor: hex })
    }),
    buildSlider({
      label: 'Opacity',
      min: 25,
      max: 100,
      value: Math.round((Number(branding.brandOpacity ?? 0.92)) * 100),
      unit: '%',
      onInput: (v) => patchBrandingLive({ brandOpacity: v / 100 }),
      onCommit: () => commitHistory()
    }),
    buildSlider({
      label: 'Size',
      min: 70,
      max: 140,
      step: 5,
      value: Math.round((Number(branding.brandScale ?? 1)) * 100),
      unit: '%',
      onInput: (v) => patchBrandingLive({ brandScale: v / 100 }),
      onCommit: () => commitHistory()
    }),
    buildToggle({
      label: 'Hide on Transparent PNG',
      checked: hideOnTrans,
      onChange: (chk) => {
        patchBrandingCommit({ hideOnTransparent: chk });
        renderPropertiesView(true);
      }
    })
  );

  container.appendChild(
    buildAccordion({
      storageKey: 'bg-brand',
      title: 'Channel Brand Bar',
      open: Boolean(branding.brandEnabled),
      children: brandChildren
    })
  );

  // ==================== OPTIONAL SERIES PART BADGE ====================
  const partNum = Math.max(1, Math.min(999, Math.round(Number(branding.partNumber) || 1)));
  const partChildren = [
    buildToggle({
      label: 'Enable Series Part Badge (Optional)',
      checked: Boolean(branding.partEnabled),
      onChange: (chk) => {
        patchBrandingCommit({ partEnabled: chk });
        renderPropertiesView(true);
      }
    }),
    el('p', {
      className: 'panel-note',
      style: { margin: '0', fontSize: '11px', lineHeight: '1.35' },
      text: 'Optional — leave OFF for standalone stories, turn ON only for multi-part series.'
    })
  ];

  if (isTransparent && hideOnTrans && branding.partEnabled) {
    partChildren.push(
      el('p', {
        className: 'panel-note',
        style: { margin: '0', fontSize: '11px', color: '#FCD34D', lineHeight: '1.35' },
        text: 'Auto-hidden while background is Transparent PNG (keeps CapCut overlays clean).'
      })
    );
  }

  partChildren.push(
    el(
      'div',
      {
        style: {
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '8px'
        }
      },
      el('span', { style: { fontSize: '11.5px', fontWeight: '600', opacity: '0.82' }, text: 'Live Label' }),
      el('span', {
        id: 'insp-part-preview',
        className: 'badge badge--primary',
        style: {
          fontFamily: "'Baloo Bhaina 2', 'Noto Sans Odia', 'Inter', sans-serif",
          fontSize: '12px',
          fontWeight: '700',
          letterSpacing: '0'
        },
        text: formatPartBadgeText(branding)
      })
    ),
    el(
      'div',
      {
        style: { display: 'flex', gap: '6px', flexWrap: 'wrap' },
        role: 'group',
        'aria-label': 'Part badge presets'
      },
      [
        {
          label: 'ଭାଗ - ୧',
          patch: { partEnabled: true, partMode: 'auto', partPrefix: 'ଭାଗ', partNumber: 1, partOdiaDigits: true }
        },
        {
          label: 'PART 1',
          patch: { partEnabled: true, partMode: 'auto', partPrefix: 'PART', partNumber: 1, partOdiaDigits: false }
        },
        {
          label: 'ଶେଷ ଭାଗ',
          patch: { partEnabled: true, partMode: 'custom', partCustomText: 'ଶେଷ ଭାଗ' }
        }
      ].map((preset) =>
        el('button', {
          type: 'button',
          className: 'btn btn--secondary btn--xs',
          style: { flex: '1 1 70px', justifyContent: 'center' },
          text: preset.label,
          onClick: () => {
            patchBrandingCommit(preset.patch);
            renderPropertiesView(true);
          }
        })
      )
    ),
    buildSelect({
      label: 'Badge Mode',
      options: [
        { label: 'Auto Number (ଭାଗ / PART)', value: 'auto' },
        { label: 'Custom Text (ଶେଷ ଭାଗ / Finale)', value: 'custom' }
      ],
      value: branding.partMode || 'auto',
      onChange: (v) => {
        patchBrandingCommit({ partMode: v });
        renderPropertiesView(true);
      }
    })
  );

  if (branding.partMode === 'custom') {
    partChildren.push(
      buildTextInput({
        id: 'insp-part-custom',
        label: 'Custom Badge Text',
        value: branding.partCustomText ?? 'ଶେଷ ଭାଗ',
        placeholder: 'ଶେଷ ଭାଗ',
        maxLength: 28,
        onInput: (val) => {
          patchBrandingLive({ partCustomText: val });
          const prev = document.getElementById('insp-part-preview');
          if (prev) prev.textContent = formatPartBadgeText(getBranding());
        },
        onCommit: () => commitHistory()
      })
    );
  } else {
    partChildren.push(
      buildTextInput({
        id: 'insp-part-prefix',
        label: 'Prefix',
        value: branding.partPrefix ?? 'ଭାଗ',
        placeholder: 'ଭାଗ or PART',
        maxLength: 18,
        onInput: (val) => {
          patchBrandingLive({ partPrefix: val });
          const prev = document.getElementById('insp-part-preview');
          if (prev) prev.textContent = formatPartBadgeText(getBranding());
        },
        onCommit: () => commitHistory()
      }),
      el(
        'div',
        {
          style: {
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px'
          }
        },
        el('span', { style: { fontSize: '12px', fontWeight: '600', opacity: '0.88' }, text: 'Part Number' }),
        el(
          'div',
          { style: { display: 'flex', alignItems: 'center', gap: '6px' } },
          buildButton({
            label: '−',
            variant: 'secondary',
            size: 'xs',
            disabled: partNum <= 1,
            onClick: () => {
              patchBrandingCommit({ partNumber: Math.max(1, partNum - 1) });
              renderPropertiesView(true);
            }
          }),
          el('span', {
            className: 'badge badge--neutral mono tabular-nums',
            style: { minWidth: '38px', justifyContent: 'center' },
            text: String(partNum)
          }),
          buildButton({
            label: '+',
            variant: 'secondary',
            size: 'xs',
            disabled: partNum >= 999,
            onClick: () => {
              patchBrandingCommit({ partNumber: Math.min(999, partNum + 1) });
              renderPropertiesView(true);
            }
          })
        )
      ),
      buildToggle({
        label: 'Use Odia Digits (୧, ୨, ୩)',
        checked: branding.partOdiaDigits !== false,
        onChange: (chk) => {
          patchBrandingCommit({ partOdiaDigits: chk });
          renderPropertiesView(true);
        }
      })
    );
  }

  partChildren.push(
    buildSelect({
      label: 'Position (Timestamp-Safe)',
      options: [
        { label: 'Top Right (Safe)', value: 'top-right' },
        { label: 'Top Left', value: 'top-left' },
        { label: 'Bottom Left (Safe)', value: 'bottom-left' }
      ],
      value: branding.partPosition || 'top-right',
      onChange: (v) => patchBrandingCommit({ partPosition: v })
    }),
    buildColorPicker({
      label: 'Badge Color',
      value: toPickerHex(branding.partBgColor, '#DC2626'),
      showSwatches: false,
      onInput: (hex) => patchBrandingLive({ partBgColor: hex }),
      onCommit: (hex) => patchBrandingCommit({ partBgColor: hex })
    }),
    buildColorPicker({
      label: 'Text Color',
      value: toPickerHex(branding.partTextColor, '#FFFFFF'),
      showSwatches: false,
      onInput: (hex) => patchBrandingLive({ partTextColor: hex }),
      onCommit: (hex) => patchBrandingCommit({ partTextColor: hex })
    }),
    buildColorPicker({
      label: 'Border Color',
      value: toPickerHex(branding.partAccentColor, '#FFE500'),
      showSwatches: false,
      onInput: (hex) => patchBrandingLive({ partAccentColor: hex }),
      onCommit: (hex) => patchBrandingCommit({ partAccentColor: hex })
    }),
    buildSlider({
      label: 'Badge Size',
      min: 70,
      max: 140,
      step: 5,
      value: Math.round((Number(branding.partScale ?? 1)) * 100),
      unit: '%',
      onInput: (v) => patchBrandingLive({ partScale: v / 100 }),
      onCommit: () => commitHistory()
    }),
    buildToggle({
      label: 'Hide on Transparent PNG',
      checked: hideOnTrans,
      onChange: (chk) => {
        patchBrandingCommit({ hideOnTransparent: chk });
        renderPropertiesView(true);
      }
    })
  );

  container.appendChild(
    buildAccordion({
      storageKey: 'bg-part',
      title: 'Series Part Badge (Optional)',
      open: Boolean(branding.partEnabled),
      children: partChildren
    })
  );

  // Scrim & Color Grade apply only when a visible background is active
  if (!isTransparent) {
    // Text-Zone Dark Scrim Accordion (keeps bright backgrounds readable behind text)
    container.appendChild(
      buildAccordion({
        storageKey: 'bg-scrim',
        title: t('readability_scrim'),
        open: Boolean(bg.scrimEnabled),
        children: [
          buildToggle({
            label: 'Enable Text-Zone Dark Scrim',
            checked: Boolean(bg.scrimEnabled),
            onChange: (chk) => patchBgCommit({ scrimEnabled: chk })
          }),
          buildSelect({
            label: 'Darken Side',
            options: [
              { label: 'Right Side (Left Subject)', value: 'right' },
              { label: 'Left Side (Right Subject)', value: 'left' },
              { label: 'Bottom Half (Top Subject)', value: 'bottom' },
              { label: 'Top Half', value: 'top' },
              { label: 'Full Frame', value: 'full' }
            ],
            value: bg.scrimSide || 'right',
            onChange: (v) => patchBgCommit({ scrimSide: v })
          }),
          buildColorPicker({
            label: 'Scrim Color',
            value: toPickerHex(bg.scrimColor, '#120502'),
            showSwatches: false,
            onInput: (hex) => patchBgLive({ scrimColor: hex }),
            onCommit: (hex) => patchBgCommit({ scrimColor: hex })
          }),
          buildSlider({
            label: 'Scrim Strength',
            min: 10,
            max: 90,
            value: Math.round((Number(bg.scrimOpacity ?? 0.56)) * 100),
            unit: '%',
            onInput: (v) => patchBgLive({ scrimOpacity: v / 100 }),
            onCommit: () => commitHistory()
          })
        ]
      })
    );

    // Color Grade & Vignette Accordion
    container.appendChild(
      buildAccordion({
        storageKey: 'bg-grade',
        title: t('canvas_grade_title'),
        open: false,
        children: [
          buildSlider({
            label: 'Vignette',
            min: 0,
            max: 100,
            value: Math.round(Number(bg.vignette ?? 36)),
            unit: '%',
            onInput: (v) => patchBgLive({ vignette: v }),
            onCommit: () => commitHistory()
          }),
          buildSlider({
            label: 'Brightness',
            min: 40,
            max: 180,
            value: Math.round(Number(bg.brightness ?? 100)),
            unit: '%',
            onInput: (v) => patchBgLive({ brightness: v }),
            onCommit: () => commitHistory()
          }),
          buildSlider({
            label: 'Contrast',
            min: 50,
            max: 200,
            value: Math.round(Number(bg.contrast ?? 100)),
            unit: '%',
            onInput: (v) => patchBgLive({ contrast: v }),
            onCommit: () => commitHistory()
          }),
          buildSlider({
            label: 'Saturation',
            min: 0,
            max: 220,
            value: Math.round(Number(bg.saturation ?? 100)),
            unit: '%',
            onInput: (v) => patchBgLive({ saturation: v }),
            onCommit: () => commitHistory()
          }),
          buildSlider({
            label: 'Warmth / Tone',
            min: -100,
            max: 100,
            value: Math.round(Number(bg.warmth ?? 0)),
            onInput: (v) => patchBgLive({ warmth: v }),
            onCommit: () => commitHistory()
          }),
          buildSlider({
            label: 'Background Blur',
            min: 0,
            max: 24,
            value: Number(bg.blur ?? 0),
            unit: 'px',
            onInput: (v) => patchBgLive({ blur: v }),
            onCommit: () => commitHistory()
          }),
          buildColorPicker({
            label: 'Tint Color',
            value: bg.tintColor || '#000000',
            showSwatches: false,
            onInput: (hex) => patchBgLive({ tintColor: hex }),
            onCommit: (hex) => patchBgCommit({ tintColor: hex })
          }),
          buildSlider({
            label: 'Tint Opacity',
            min: 0,
            max: 85,
            value: Math.round((Number(bg.tintOpacity ?? 0)) * 100),
            unit: '%',
            onInput: (v) => patchBgLive({ tintOpacity: v / 100 }),
            onCommit: () => commitHistory()
          }),
          buildButton({
            label: 'Reset Color Grade',
            iconName: 'rotate-cw',
            variant: 'ghost',
            size: 'sm',
            block: true,
            onClick: () => {
              updateBackground({
                brightness: 100,
                contrast: 100,
                saturation: 100,
                warmth: 0,
                blur: 0,
                vignette: 36,
                tintOpacity: 0,
                scrimEnabled: false
              });
              renderPropertiesView(true);
            }
          })
        ]
      })
    );
  }
}

function renderTextProps(container, layer) {
  clearEl(container);
  container.appendChild(buildLayerBanner(layer));

  // Direct On-Canvas Edit + Font Library quick action row
  container.appendChild(
    el(
      'div',
      { className: 'field__row', style: { marginBottom: 'var(--space-3)' } },
      buildButton({
        label: t('edit_text'),
        iconName: 'edit-3',
        variant: 'primary',
        size: 'sm',
        disabled: Boolean(layer.locked),
        onClick: () => openInlineTextEditor(layer.id)
      }),
      buildButton({
        label: t('font_library'),
        iconName: 'type',
        variant: 'secondary',
        size: 'sm',
        onClick: () =>
          openFontLibraryModal({
            onSelectFont: (fontObj) => {
              updateLayer(layer.id, { fontFamily: fontObj.cssValue });
              renderPropertiesView(true);
            }
          })
      })
    )
  );

  // 1-Click Mythology Text Style Presets (keeps text, font, size & curve intact)
  const presetGrid = el('div', {
    style: {
      display: 'grid',
      gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
      gap: '6px'
    },
    role: 'group',
    'aria-label': 'Mythology text style presets'
  });

  MYTHOLOGY_TEXT_PRESETS.forEach((preset) => {
    presetGrid.appendChild(
      el(
        'button',
        {
          type: 'button',
          className: 'btn btn--secondary btn--xs',
          style: { justifyContent: 'flex-start', gap: '8px', minWidth: '0' },
          onClick: () => {
            patchLayerCommit(layer.id, preset.patch);
            renderPropertiesView(true);
            showToast(`Style: ${preset.label}`, 'success', 1500);
          }
        },
        el('span', {
          'aria-hidden': 'true',
          style: {
            width: '14px',
            height: '14px',
            borderRadius: '50%',
            flexShrink: '0',
            background: preset.swatch,
            border: '1px solid rgba(255,255,255,0.45)'
          }
        }),
        el('span', { className: 'truncate', text: preset.label })
      )
    );
  });

  container.appendChild(
    buildAccordion({
      storageKey: 'txt-presets',
      title: 'Mythology Text Presets',
      open: true,
      children: [
        presetGrid,
        el('p', {
          className: 'panel-note',
          style: { margin: '0', fontSize: '11px', lineHeight: '1.35' },
          text: 'Changes only colors, stroke, 3D depth, glow & pill — keeps your text, font and curve intact.'
        })
      ]
    })
  );

  // Ensure current layer font options include custom/uploaded fonts
  const fontOptions = getFontSelectOptions();
  if (layer.fontFamily && !fontOptions.some((o) => o.value === layer.fontFamily)) {
    fontOptions.unshift({ label: 'Active Layer Font', value: layer.fontFamily });
  }

  // Content & Font Accordion
  container.appendChild(
    buildAccordion({
      storageKey: 'txt-main',
      title: t('text_content_title'),
      open: true,
      children: [
        buildTextInput({
          id: 'insp-text-box',
          label: 'Headline Text (Odia / Hindi / English)',
          value: layer.text || '',
          placeholder: 'Type hook text…',
          multiline: true,
          rows: 3,
          maxLength: 160,
          onInput: (val) => patchLayerLive(layer.id, { text: val }),
          onCommit: () => commitHistory()
        }),
        buildSelect({
          label: 'Font Family',
          options: fontOptions,
          value: layer.fontFamily,
          onChange: async (v) => {
            const meta = findFontByCssValue(v);
            if (meta) await ensureGoogleFontLoaded(meta);
            patchLayerCommit(layer.id, { fontFamily: v });
          }
        }),
        buildButton({
          label: 'Browse Font Library / Upload .TTF',
          iconName: 'upload',
          variant: 'ghost',
          size: 'xs',
          block: true,
          onClick: () =>
            openFontLibraryModal({
              onSelectFont: (fontObj) => {
                updateLayer(layer.id, { fontFamily: fontObj.cssValue });
                renderPropertiesView(true);
              }
            })
        }),
        el(
          'div',
          { className: 'field__row' },
          buildSelect({
            label: 'Weight',
            options: [
              { label: 'SemiBold (600)', value: '600' },
              { label: 'Bold (700)', value: '700' },
              { label: 'ExtraBold (800)', value: '800' },
              { label: 'Black (900)', value: '900' }
            ],
            value: String(layer.fontWeight || 800),
            onChange: (v) => patchLayerCommit(layer.id, { fontWeight: Number(v) })
          }),
          buildSelect({
            label: 'Align',
            options: [
              { label: 'Center', value: 'center' },
              { label: 'Left', value: 'left' },
              { label: 'Right', value: 'right' }
            ],
            value: layer.align || 'center',
            onChange: (v) => patchLayerCommit(layer.id, { align: v })
          })
        ),
        buildSlider({
          label: 'Font Size',
          min: 18,
          max: 240,
          value: Math.round(Number(layer.fontSize) || 96),
          unit: 'px',
          onInput: (v) => patchLayerLive(layer.id, { fontSize: v }),
          onCommit: () => commitHistory()
        }),
        buildSlider({
          label: 'Max Text Width',
          min: 120,
          max: Math.max(680, getLogicalSize().w - 40),
          value: Math.round(Number(layer.w) || 760),
          unit: 'px',
          onInput: (v) => patchLayerLive(layer.id, { w: v }),
          onCommit: () => commitHistory()
        }),
        buildSlider({
          label: 'Line Height',
          min: 0.9,
          max: 1.8,
          step: 0.05,
          value: Number(layer.lineHeight ?? 1.15),
          formatValue: (v) => `${Number(v).toFixed(2)}`,
          onInput: (v) => patchLayerLive(layer.id, { lineHeight: v }),
          onCommit: () => commitHistory()
        }),
        buildSlider({
          label: 'Letter Spacing',
          min: -4,
          max: 24,
          step: 0.5,
          value: Number(layer.letterSpacing ?? 0),
          unit: 'px',
          onInput: (v) => patchLayerLive(layer.id, { letterSpacing: v }),
          onCommit: () => commitHistory()
        }),
        buildSlider({
          label: 'Slant / Skew',
          min: -20,
          max: 20,
          value: Math.round(Number(layer.skewX ?? 0)),
          unit: '°',
          onInput: (v) => patchLayerLive(layer.id, { skewX: v }),
          onCommit: () => commitHistory()
        }),
        buildSlider({
          label: 'Curve / Arch',
          min: -100,
          max: 100,
          step: 1,
          value: Math.round(Number(layer.curve ?? 0)),
          formatValue: (v) => {
            const n = Math.round(Number(v) || 0);
            return n > 0 ? `+${n}` : `${n}`;
          },
          onInput: (v) => patchLayerLive(layer.id, { curve: v }),
          onCommit: () => commitHistory()
        }),
        el(
          'div',
          {
            style: { display: 'flex', gap: '6px', flexWrap: 'wrap' },
            role: 'group',
            'aria-label': 'Curve presets'
          },
          [
            { label: 'Flat', val: 0 },
            { label: 'Arch ↑', val: 35 },
            { label: 'Bowl ↓', val: -35 }
          ].map((preset) =>
            el('button', {
              type: 'button',
              className: 'btn btn--secondary btn--xs',
              style: { flex: '1 1 70px', justifyContent: 'center' },
              text: preset.label,
              onClick: () => {
                updateLayer(layer.id, { curve: preset.val });
                renderPropertiesView(true);
              }
            })
          )
        ),
        el('p', {
          className: 'panel-note',
          style: { margin: '0', fontSize: '11px', lineHeight: '1.35' },
          text: '+ arches upward (ଧନୁ), − bends downward. Check complex Odia conjuncts in preview.'
        })
      ]
    })
  );

  // Fill, Stroke, 3D Extrude, Shadow & Glow Accordion
  const styleChildren = [
    buildSelect({
      label: 'Fill Mode',
      options: [
        { label: 'Solid Color', value: 'solid' },
        { label: 'Vertical Gradient', value: 'gradient' }
      ],
      value: layer.fillType || 'solid',
      onChange: (v) => {
        updateLayer(layer.id, { fillType: v });
        renderPropertiesView(true);
      }
    })
  ];

  if (layer.fillType === 'gradient') {
    styleChildren.push(
      buildColorPicker({
        label: 'Top Color',
        value: layer.gradStart || '#FFF59D',
        showSwatches: false,
        onInput: (hex) => patchLayerLive(layer.id, { gradStart: hex }),
        onCommit: (hex) => patchLayerCommit(layer.id, { gradStart: hex })
      }),
      buildColorPicker({
        label: 'Bottom Color',
        value: layer.gradEnd || '#FF8F00',
        showSwatches: false,
        onInput: (hex) => patchLayerLive(layer.id, { gradEnd: hex }),
        onCommit: (hex) => patchLayerCommit(layer.id, { gradEnd: hex })
      })
    );
  } else {
    styleChildren.push(
      buildColorPicker({
        label: 'Text Color',
        value: layer.color || '#FFE500',
        onInput: (hex) => patchLayerLive(layer.id, { color: hex }),
        onCommit: (hex) => patchLayerCommit(layer.id, { color: hex })
      })
    );
  }

  styleChildren.push(
    buildToggle({
      label: 'Outline / Stroke',
      checked: Boolean(layer.strokeEnabled),
      onChange: (chk) => patchLayerCommit(layer.id, { strokeEnabled: chk })
    }),
    buildColorPicker({
      label: 'Stroke Color',
      value: toPickerHex(layer.strokeColor, '#0B0D12'),
      showSwatches: false,
      onInput: (hex) => patchLayerLive(layer.id, { strokeColor: hex }),
      onCommit: (hex) => patchLayerCommit(layer.id, { strokeColor: hex })
    }),
    buildSlider({
      label: 'Stroke Width',
      min: 0,
      max: 36,
      value: Math.round(Number(layer.strokeWidth ?? 14)),
      unit: 'px',
      onInput: (v) => patchLayerLive(layer.id, { strokeWidth: v }),
      onCommit: () => commitHistory()
    }),
    buildToggle({
      label: '3D Block Depth',
      checked: Boolean(layer.extrudeEnabled),
      onChange: (chk) => patchLayerCommit(layer.id, { extrudeEnabled: chk })
    }),
    buildColorPicker({
      label: '3D Depth Color',
      value: toPickerHex(layer.extrudeColor, '#2A0A04'),
      showSwatches: false,
      onInput: (hex) => patchLayerLive(layer.id, { extrudeColor: hex }),
      onCommit: (hex) => patchLayerCommit(layer.id, { extrudeColor: hex })
    }),
    buildSlider({
      label: '3D Depth Size',
      min: 1,
      max: 20,
      value: Math.round(Number(layer.extrudeDepth ?? 6)),
      unit: 'px',
      onInput: (v) => patchLayerLive(layer.id, { extrudeDepth: v }),
      onCommit: () => commitHistory()
    }),
    buildToggle({
      label: 'Drop Shadow',
      checked: Boolean(layer.shadowEnabled),
      onChange: (chk) => patchLayerCommit(layer.id, { shadowEnabled: chk })
    }),
    buildSlider({
      label: 'Shadow Blur',
      min: 0,
      max: 48,
      value: Math.round(Number(layer.shadowBlur ?? 18)),
      unit: 'px',
      onInput: (v) => patchLayerLive(layer.id, { shadowBlur: v }),
      onCommit: () => commitHistory()
    }),
    buildToggle({
      label: 'Neon Glow',
      checked: Boolean(layer.glowEnabled),
      onChange: (chk) => patchLayerCommit(layer.id, { glowEnabled: chk })
    }),
    buildColorPicker({
      label: 'Glow Color',
      value: toPickerHex(layer.glowColor, '#F59E0B'),
      showSwatches: false,
      onInput: (hex) => patchLayerLive(layer.id, { glowColor: hex }),
      onCommit: (hex) => patchLayerCommit(layer.id, { glowColor: hex })
    }),
    buildSlider({
      label: 'Glow Strength',
      min: 0,
      max: 60,
      value: Math.round(Number(layer.glowBlur ?? 26)),
      unit: 'px',
      onInput: (v) => patchLayerLive(layer.id, { glowBlur: v }),
      onCommit: () => commitHistory()
    })
  );

  container.appendChild(
    buildAccordion({
      storageKey: 'txt-style',
      title: t('text_style_title'),
      open: true,
      children: styleChildren
    })
  );

  // Pill Highlight Background Accordion
  container.appendChild(
    buildAccordion({
      storageKey: 'txt-pill',
      title: t('text_pill_title'),
      open: Boolean(layer.pillEnabled),
      children: [
        buildToggle({
          label: 'Enable Pill Badge',
          checked: Boolean(layer.pillEnabled),
          onChange: (chk) => patchLayerCommit(layer.id, { pillEnabled: chk })
        }),
        buildColorPicker({
          label: 'Pill Color',
          value: toPickerHex(layer.pillColor, '#DC2626'),
          onInput: (hex) => patchLayerLive(layer.id, { pillColor: hex }),
          onCommit: (hex) => patchLayerCommit(layer.id, { pillColor: hex })
        }),
        el(
          'div',
          { className: 'field__row' },
          buildSlider({
            label: 'Pad X',
            min: 4,
            max: 72,
            value: Math.round(Number(layer.pillPaddingX ?? 28)),
            unit: 'px',
            onInput: (v) => patchLayerLive(layer.id, { pillPaddingX: v }),
            onCommit: () => commitHistory()
          }),
          buildSlider({
            label: 'Pad Y',
            min: 4,
            max: 48,
            value: Math.round(Number(layer.pillPaddingY ?? 14)),
            unit: 'px',
            onInput: (v) => patchLayerLive(layer.id, { pillPaddingY: v }),
            onCommit: () => commitHistory()
          })
        ),
        buildSlider({
          label: 'Corner Radius',
          min: 0,
          max: 64,
          value: Math.round(Number(layer.pillRadius ?? 18)),
          unit: 'px',
          onInput: (v) => patchLayerLive(layer.id, { pillRadius: v }),
          onCommit: () => commitHistory()
        })
      ]
    })
  );

  container.appendChild(buildTransformAccordion(layer));
}

function renderImageProps(container, layer) {
  clearEl(container);
  container.appendChild(buildLayerBanner(layer));

  const edgeFeather = Math.round(Number(layer.edgeFeather ?? 0));
  const fadeSide = layer.fadeSide || 'none';
  const fadeAmount = Math.round(Number(layer.fadeAmount ?? 45));

  container.appendChild(
    buildAccordion({
      storageKey: 'img-mask',
      title: t('image_mask_title'),
      open: true,
      children: [
        buildSelect({
          label: 'Shape Mask',
          options: [
            { label: 'None (Cutout / Full)', value: 'none' },
            { label: 'Rounded Box', value: 'rounded' },
            { label: 'Circle / Oval', value: 'circle' }
          ],
          value: layer.mask || 'none',
          onChange: (v) => patchLayerCommit(layer.id, { mask: v })
        }),
        buildSlider({
          label: 'Corner Radius',
          min: 0,
          max: 140,
          value: Math.round(Number(layer.maskRadius ?? 28)),
          unit: 'px',
          onInput: (v) => patchLayerLive(layer.id, { maskRadius: v }),
          onCommit: () => commitHistory()
        }),
        buildToggle({
          label: 'Subject Rim-Glow / Outline',
          checked: Boolean(layer.rimGlowEnabled),
          onChange: (chk) => patchLayerCommit(layer.id, { rimGlowEnabled: chk })
        }),
        buildColorPicker({
          label: 'Rim-Glow Color',
          value: toPickerHex(layer.rimGlowColor, '#FFE500'),
          onInput: (hex) => patchLayerLive(layer.id, { rimGlowColor: hex }),
          onCommit: (hex) => patchLayerCommit(layer.id, { rimGlowColor: hex })
        }),
        buildSlider({
          label: 'Outline Size',
          min: 2,
          max: 24,
          value: Math.round(Number(layer.rimGlowSize ?? 8)),
          unit: 'px',
          onInput: (v) => patchLayerLive(layer.id, { rimGlowSize: v }),
          onCommit: () => commitHistory()
        }),
        buildSlider({
          label: 'Glow Blur',
          min: 0,
          max: 40,
          value: Math.round(Number(layer.rimGlowBlur ?? 12)),
          unit: 'px',
          onInput: (v) => patchLayerLive(layer.id, { rimGlowBlur: v }),
          onCommit: () => commitHistory()
        }),
        buildToggle({
          label: 'Drop Shadow',
          checked: Boolean(layer.shadowEnabled),
          onChange: (chk) => patchLayerCommit(layer.id, { shadowEnabled: chk })
        })
      ]
    })
  );

  // Edge Feather & Soft Side Fade (smoothly blends AI scenes without hard rectangle borders)
  const featherChildren = [
    el(
      'div',
      {
        style: { display: 'flex', gap: '6px', flexWrap: 'wrap' },
        role: 'group',
        'aria-label': 'Quick edge blend presets'
      },
      [
        { label: 'Sharp', patch: { edgeFeather: 0, fadeSide: 'none' } },
        { label: 'Soft All', patch: { edgeFeather: 32, fadeSide: 'none' } },
        { label: 'Fade Left', patch: { fadeSide: 'left', fadeAmount: 48 } },
        { label: 'Fade Right', patch: { fadeSide: 'right', fadeAmount: 48 } },
        { label: 'Fade Bottom', patch: { fadeSide: 'bottom', fadeAmount: 48 } }
      ].map((preset) =>
        el('button', {
          type: 'button',
          className: 'btn btn--secondary btn--xs',
          style: { flex: '1 1 72px', justifyContent: 'center' },
          text: preset.label,
          onClick: () => {
            patchLayerCommit(layer.id, preset.patch);
            renderPropertiesView(true);
          }
        })
      )
    ),
    buildSlider({
      label: 'All-Edge Feather',
      min: 0,
      max: 100,
      value: edgeFeather,
      unit: '%',
      onInput: (v) => patchLayerLive(layer.id, { edgeFeather: v }),
      onCommit: () => commitHistory()
    }),
    buildSelect({
      label: 'Soft Side Fade',
      options: IMAGE_FADE_OPTIONS,
      value: fadeSide,
      onChange: (v) => {
        patchLayerCommit(layer.id, { fadeSide: v });
        renderPropertiesView(true);
      }
    })
  ];

  if (fadeSide !== 'none') {
    featherChildren.push(
      buildSlider({
        label: 'Fade Depth',
        min: 0,
        max: 100,
        value: fadeAmount,
        unit: '%',
        onInput: (v) => patchLayerLive(layer.id, { fadeAmount: v }),
        onCommit: () => commitHistory()
      })
    );
  }

  featherChildren.push(
    el('p', {
      className: 'panel-note',
      style: { margin: '0', fontSize: '11px', lineHeight: '1.35' },
      text: 'Blends two AI scenes softly without hard edges (also supports oval/circle radial feather).'
    })
  );

  if (edgeFeather > 0 || fadeSide !== 'none') {
    featherChildren.push(
      buildButton({
        label: 'Reset Edge Blend',
        iconName: 'rotate-cw',
        variant: 'ghost',
        size: 'sm',
        block: true,
        onClick: () => {
          patchLayerCommit(layer.id, { edgeFeather: 0, fadeSide: 'none', fadeAmount: 45 });
          renderPropertiesView(true);
        }
      })
    );
  }

  container.appendChild(
    buildAccordion({
      storageKey: 'img-feather',
      title: 'Edge Feather & Blend',
      open: true,
      children: featherChildren
    })
  );

  container.appendChild(
    buildAccordion({
      storageKey: 'img-adjust',
      title: t('image_adjust_title'),
      open: true,
      children: [
        buildSlider({
          label: 'Brightness',
          min: 40,
          max: 180,
          value: Math.round(Number(layer.brightness ?? 100)),
          unit: '%',
          onInput: (v) => patchLayerLive(layer.id, { brightness: v }),
          onCommit: () => commitHistory()
        }),
        buildSlider({
          label: 'Contrast',
          min: 50,
          max: 200,
          value: Math.round(Number(layer.contrast ?? 106)),
          unit: '%',
          onInput: (v) => patchLayerLive(layer.id, { contrast: v }),
          onCommit: () => commitHistory()
        }),
        buildSlider({
          label: 'Saturation',
          min: 0,
          max: 220,
          value: Math.round(Number(layer.saturation ?? 108)),
          unit: '%',
          onInput: (v) => patchLayerLive(layer.id, { saturation: v }),
          onCommit: () => commitHistory()
        }),
        buildSlider({
          label: 'Warmth / Tone',
          min: -100,
          max: 100,
          value: Math.round(Number(layer.warmth ?? 0)),
          onInput: (v) => patchLayerLive(layer.id, { warmth: v }),
          onCommit: () => commitHistory()
        }),
        buildSlider({
          label: 'Blur',
          min: 0,
          max: 24,
          value: Number(layer.blur ?? 0),
          unit: 'px',
          onInput: (v) => patchLayerLive(layer.id, { blur: v }),
          onCommit: () => commitHistory()
        }),
        buildButton({
          label: 'Reset Image Adjustments',
          iconName: 'rotate-cw',
          variant: 'ghost',
          size: 'sm',
          block: true,
          onClick: () => {
            updateLayer(layer.id, { brightness: 100, contrast: 100, saturation: 100, warmth: 0, blur: 0 });
            renderPropertiesView(true);
          }
        })
      ]
    })
  );

  container.appendChild(buildTransformAccordion(layer));
}

function renderElementProps(container, layer) {
  const def = getElementById(layer.elementId);
  clearEl(container);
  container.appendChild(buildLayerBanner(layer));

  const styleChildren = [];

  // Editable badge label for all badge elements (PART 1, LIVE, VS, ସତ୍ୟ!, NEW, 4K, Channel Strip)
  if (def?.hasText) {
    styleChildren.push(
      buildTextInput({
        label: t('badge_text_label'),
        value: layer.badgeText ?? def.defaultText ?? '',
        placeholder: 'Enter badge text…',
        maxLength: 48,
        onInput: (val) => patchLayerLive(layer.id, { badgeText: val }),
        onCommit: () => commitHistory()
      })
    );
  }

  styleChildren.push(
    buildColorPicker({
      label: 'Primary Color',
      value: toPickerHex(layer.fillColor, '#FFE500'),
      onInput: (hex) => patchLayerLive(layer.id, { fillColor: hex }),
      onCommit: (hex) => patchLayerCommit(layer.id, { fillColor: hex })
    }),
    buildColorPicker({
      label: 'Accent / Border Color',
      value: toPickerHex(layer.accentColor, '#FFFFFF'),
      showSwatches: false,
      onInput: (hex) => patchLayerLive(layer.id, { accentColor: hex }),
      onCommit: (hex) => patchLayerCommit(layer.id, { accentColor: hex })
    })
  );

  if (def?.hasThickness) {
    styleChildren.push(
      buildSlider({
        label: 'Stroke / Border Thickness',
        min: 0,
        max: 48,
        value: Math.round(Number(layer.thickness ?? def.defaultThickness ?? 6)),
        unit: 'px',
        onInput: (v) => patchLayerLive(layer.id, { thickness: v }),
        onCommit: () => commitHistory()
      })
    );
  }

  styleChildren.push(
    buildToggle({
      label: 'Glow Effect',
      checked: Boolean(layer.glowEnabled),
      onChange: (chk) => patchLayerCommit(layer.id, { glowEnabled: chk })
    }),
    buildColorPicker({
      label: 'Glow Color',
      value: toPickerHex(layer.glowColor || layer.fillColor, '#FFE500'),
      showSwatches: false,
      onInput: (hex) => patchLayerLive(layer.id, { glowColor: hex }),
      onCommit: (hex) => patchLayerCommit(layer.id, { glowColor: hex })
    }),
    buildSlider({
      label: 'Glow Blur',
      min: 0,
      max: 50,
      value: Math.round(Number(layer.glowBlur ?? 20)),
      unit: 'px',
      onInput: (v) => patchLayerLive(layer.id, { glowBlur: v }),
      onCommit: () => commitHistory()
    }),
    buildToggle({
      label: 'Drop Shadow',
      checked: Boolean(layer.shadowEnabled),
      onChange: (chk) => patchLayerCommit(layer.id, { shadowEnabled: chk })
    }),
    buildSlider({
      label: 'Shadow Blur',
      min: 0,
      max: 48,
      value: Math.round(Number(layer.shadowBlur ?? 14)),
      unit: 'px',
      onInput: (v) => patchLayerLive(layer.id, { shadowBlur: v }),
      onCommit: () => commitHistory()
    })
  );

  container.appendChild(
    buildAccordion({
      storageKey: 'elm-style',
      title: t('element_style_title'),
      open: true,
      children: styleChildren
    })
  );

  // Independent Width & Height adjustment for arrows, ornaments, rings & strips
  container.appendChild(
    buildAccordion({
      storageKey: 'elm-dims',
      title: t('element_dims_title'),
      open: false,
      children: [
        buildSlider({
          label: 'Width',
          min: 24,
          max: 1280,
          value: Math.round(Number(layer.w) || def?.defaultW || 220),
          unit: 'px',
          onInput: (v) => patchLayerLive(layer.id, { w: v }),
          onCommit: () => commitHistory()
        }),
        buildSlider({
          label: 'Height',
          min: 20,
          max: 1400,
          value: Math.round(Number(layer.h) || def?.defaultH || 120),
          unit: 'px',
          onInput: (v) => patchLayerLive(layer.id, { h: v }),
          onCommit: () => commitHistory()
        })
      ]
    })
  );

  container.appendChild(buildTransformAccordion(layer));
}

function renderPropertiesView(force = false) {
  if (!propsViewEl) return;
  const layer = getSelectedLayer();
  const branding = getBranding();
  const contextKey = layer
    ? `${layer.id}|${layer.type}`
    : `canvas|bg|${getAspectRatio()}|${getBackground().type || 'gradient'}|${branding.brandEnabled ? 1 : 0}|${branding.partEnabled ? 1 : 0}`;

  if (!force && contextKey === lastContextKey) return;
  lastContextKey = contextKey;

  if (!layer) {
    renderCanvasProps(propsViewEl);
  } else if (layer.type === 'text') {
    renderTextProps(propsViewEl, layer);
  } else if (layer.type === 'image') {
    renderImageProps(propsViewEl, layer);
  } else {
    renderElementProps(propsViewEl, layer);
  }
}

/* ==================== CTR AUDIT VIEW ==================== */
function renderCtrAuditView() {
  if (!ctrViewEl) return;
  const proj = getProject();
  const audit = evaluateCtr(proj);
  updateCtrBadge(audit);

  clearEl(ctrViewEl);

  const scoreCard = el(
    'div',
    { className: 'ctr-score-card' },
    el(
      'div',
      { className: 'ctr-score-card__top' },
      el(
        'div',
        { className: 'ctr-score-readout' },
        el('span', { className: 'ctr-score-num', text: String(audit.score) }),
        el('span', { className: 'ctr-score-max', text: '/ 100' })
      ),
      el('span', { className: `badge ${audit.badgeClass}`, text: t(audit.labelKey) })
    ),
    el(
      'div',
      { className: 'ctr-meter', role: 'progressbar', 'aria-valuenow': String(audit.score), 'aria-valuemin': '0', 'aria-valuemax': '100' },
      el('div', {
        className: `ctr-meter__fill ${audit.meterClass}`,
        style: { width: `${audit.score}%` }
      })
    ),
    el('p', {
      className: 'panel-note',
      text: 'Design readiness guide for mobile scannability, scene contrast, and YouTube UI overlap.'
    })
  );
  ctrViewEl.appendChild(scoreCard);

  const list = el('div', { className: 'audit-list' });
  audit.checks.forEach((chk) => {
    const badgeCls = chk.status === 'pass'
      ? 'badge--success'
      : chk.status === 'warn'
        ? 'badge--warning'
        : 'badge--danger';

    const card = el(
      'div',
      { className: `audit-card audit-card--${chk.status}` },
      el(
        'div',
        { className: 'audit-card__head' },
        el('span', { className: 'audit-card__title', text: chk.title }),
        el('span', { className: `badge ${badgeCls} mono`, text: chk.metric })
      ),
      el('p', { className: 'audit-card__desc', text: chk.description })
    );

    if (chk.fixAction) {
      card.appendChild(
        el(
          'div',
          { className: 'audit-card__footer' },
          buildButton({
            label: chk.fixAction.labelKey ? t(chk.fixAction.labelKey) : (chk.fixAction.label || 'Fix'),
            iconName: 'zap',
            variant: 'primary',
            size: 'xs',
            onClick: () => {
              const applied = applyCtrFix(getProject(), chk.fixAction);
              if (applied) {
                showToast(`Applied: ${chk.title} fix`, 'success', 2000);
                renderPropertiesView(true);
                renderCtrAuditView();
              }
            }
          })
        )
      );
    }

    list.appendChild(card);
  });

  ctrViewEl.appendChild(list);
}

/* ==================== PUBLIC API ==================== */
export function switchInspectorTab(tab = 'props') {
  activeTab = tab === 'ctr' ? 'ctr' : 'props';

  document.querySelectorAll('[data-inspector-tab]').forEach((btn) => {
    const isAct = btn.dataset.inspectorTab === activeTab;
    btn.classList.toggle('is-active', isAct);
    btn.setAttribute('aria-selected', String(isAct));
  });

  if (propsViewEl) propsViewEl.hidden = activeTab !== 'props';
  if (ctrViewEl) ctrViewEl.hidden = activeTab !== 'ctr';

  if (activeTab === 'ctr') renderCtrAuditView();
  else renderPropertiesView(false);
}

export function focusTextEditor() {
  switchInspectorTab('props');
  renderPropertiesView(true);
  setTimeout(() => {
    const box = document.getElementById('insp-text-box');
    if (box) {
      box.focus();
      box.select();
    }
  }, 40);
}

export function refreshInspector() {
  renderPropertiesView(true);
  if (activeTab === 'ctr') renderCtrAuditView();
}

export function initInspector() {
  propsViewEl = document.getElementById('inspector-props-view');
  ctrViewEl = document.getElementById('inspector-ctr-view');

  document.querySelectorAll('[data-inspector-tab]').forEach((btn) => {
    btn.addEventListener('click', () => switchInspectorTab(btn.dataset.inspectorTab));
  });

  const debouncedAudit = debounce(() => {
    if (activeTab === 'ctr') renderCtrAuditView();
  }, 150);

  subscribe(['selection'], () => {
    suppressNextRebuild = false;
    renderPropertiesView(true);
  });

  subscribe(['project', 'layers'], () => {
    if (suppressNextRebuild) {
      suppressNextRebuild = false;
      debouncedAudit();
      return;
    }
    // Rebuild Canvas Quick-Text list if layers were added/removed/edited externally
    if (!getSelectedLayer()) {
      renderPropertiesView(true);
    } else {
      renderPropertiesView(false);
    }
    debouncedAudit();
  });

  // Explicit undo/redo or full project load forces clean control sync
  subscribe(['history'], (_state, topics) => {
    if (topics.includes('project') && topics.includes('selection')) {
      suppressNextRebuild = false;
      renderPropertiesView(true);
      if (activeTab === 'ctr') renderCtrAuditView();
    }
  });

  window.addEventListener('studio:langchange', () => {
    renderPropertiesView(true);
    if (activeTab === 'ctr') renderCtrAuditView();
  });

  window.addEventListener('studio:fontschange', () => {
    renderPropertiesView(true);
  });

  switchInspectorTab('props');
  renderPropertiesView(true);
}