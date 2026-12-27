/* =========================================================
   CTR THUMBNAIL DESIGN STUDIO — STATE STORE & HISTORY
   Single Source of Truth, Multi-Ratio (16:9 / 9:16 / 1:1),
   Brand Signature Bar, Optional Series Part Badge,
   Image Edge-Feather & Soft Side Fade, Auto-Reflow,
   Layer Factories & Coalesced Undo/Redo
   ========================================================= */

import { getElementById } from '../data/assets.js';

/** Default 16:9 reference dimensions (kept exported for legacy imports) */
export const LOGICAL_W = 1280;
export const LOGICAL_H = 720;

/** Supported canvas aspect ratios and export resolutions */
export const ASPECT_RATIOS = {
  '16:9': {
    id: '16:9',
    label: '16:9',
    desc: 'YouTube Video',
    w: 1280,
    h: 720,
    res: {
      '720p': { width: 1280, height: 720, scale: 1, label: '720p' },
      '1080p': { width: 1920, height: 1080, scale: 1.5, label: '1080p' }
    }
  },
  '9:16': {
    id: '9:16',
    label: '9:16',
    desc: 'Shorts / Reels',
    w: 720,
    h: 1280,
    res: {
      '720p': { width: 720, height: 1280, scale: 1, label: '720p' },
      '1080p': { width: 1080, height: 1920, scale: 1.5, label: '1080p' }
    }
  },
  '1:1': {
    id: '1:1',
    label: '1:1',
    desc: 'Square / Post',
    w: 1080,
    h: 1080,
    res: {
      '720p': { width: 720, height: 720, scale: 720 / 1080, label: '720p' },
      '1080p': { width: 1080, height: 1080, scale: 1, label: '1080p' }
    }
  }
};

export const ASPECT_RATIO_LIST = [
  ASPECT_RATIOS['16:9'],
  ASPECT_RATIOS['9:16'],
  ASPECT_RATIOS['1:1']
];

const MAX_HISTORY = 45;
const MAX_SESSION_UPLOADS = 24;
const MAX_LAYER_DIM = 2400;

const VALID_SCRIM_SIDES = new Set(['left', 'right', 'top', 'bottom', 'full']);
const VALID_BG_TYPES = new Set(['solid', 'gradient', 'image', 'transparent']);
const VALID_BRAND_POSITIONS = new Set(['top-left', 'top-right', 'bottom-left']);
const VALID_BRAND_STYLES = new Set(['pill', 'minimal', 'bar']);
const VALID_PART_POSITIONS = new Set(['top-right', 'top-left', 'bottom-left']);
const VALID_IMAGE_FADE_SIDES = new Set(['none', 'left', 'right', 'top', 'bottom', 'horizontal', 'vertical']);
const ODIA_DIGITS = ['୦', '୧', '୨', '୩', '୪', '୫', '୬', '୭', '୮', '୯'];

let idCounter = 0;

export function createId(prefix = 'lyr') {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  idCounter += 1;
  return `${prefix}-${Date.now().toString(36)}-${idCounter}`;
}

export function deepClone(value) {
  if (value === null || typeof value !== 'object') return value;
  if (typeof structuredClone === 'function') {
    try {
      return structuredClone(value);
    } catch {
      /* fallback below */
    }
  }
  return JSON.parse(JSON.stringify(value));
}

function clamp(val, min, max) {
  return Math.min(Math.max(val, min), max);
}

function safeNum(val, fallback) {
  const n = Number(val);
  return Number.isFinite(n) ? n : fallback;
}

function sanitizeHex(val, fallback) {
  return typeof val === 'string' && /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(val.trim())
    ? val.trim().toUpperCase()
    : fallback;
}

export function toOdiaDigits(num) {
  return String(Math.max(0, Math.round(safeNum(num, 0))))
    .split('')
    .map((ch) => ODIA_DIGITS[Number(ch)] ?? ch)
    .join('');
}

export function formatPartBadgeText(branding) {
  const b = branding && typeof branding === 'object' ? branding : createDefaultBranding();
  if (b.partMode === 'custom') {
    const custom = String(b.partCustomText ?? '').trim().slice(0, 28);
    return custom || 'ଶେଷ ଭାଗ';
  }
  const prefix = String(b.partPrefix ?? 'ଭାଗ').trim().slice(0, 18) || 'ଭାଗ';
  const n = clamp(Math.round(safeNum(b.partNumber, 1)), 1, 999);
  const numStr = b.partOdiaDigits !== false ? toOdiaDigits(n) : String(n);
  const sep = /^[\x00-\x7F]+$/.test(prefix) ? ' ' : ' - ';
  return `${prefix}${sep}${numStr}`;
}

export function normalizeAspectRatio(ratio) {
  return typeof ratio === 'string' && Object.prototype.hasOwnProperty.call(ASPECT_RATIOS, ratio)
    ? ratio
    : '16:9';
}

/* ==================== INTERNAL STORE STATE ==================== */
const state = {
  project: {
    version: 1,
    title: 'Untitled Thumbnail',
    aspectRatio: '16:9',
    resolution: '720p',
    background: createDefaultBackground(),
    branding: createDefaultBranding(),
    layers: [],
    updatedAt: Date.now()
  },
  selectedId: null,
  guides: {
    timestamp: true,
    thirds: false,
    safeMargin: false,
    snap: true
  },
  zoom: 'fit',
  ui: {
    activeTool: 'templates',
    drawerOpen: true,
    inspectorTab: 'props',
    inspectorOpen: false,
    mobileSheetOpen: false,
    mobileSheetExpanded: false,
    mobileTab: null,
    saveStatus: 'saved', // 'saved' | 'dirty' | 'error'
    lastSavedAt: null,
    estimatedBytes: 0,
    previewMeta: {
      title: 'ହେ ଈଶ୍ୱର ମତେ କ୍ଷମା କର | New Odia Bhajan | Full Video',
      channel: 'YourChannel',
      duration: '05:35',
      views: '48K views • 2 hours ago',
      mode: 'mobile',
      ytTheme: 'dark',
      blur: 0,
      grayscale: false
    }
  },
  abSlots: {
    A: null,
    B: null
  },
  sessionUploads: []
};

/** Return active (or requested) logical canvas dimensions */
export function getLogicalSize(aspectRatio = null) {
  const key = normalizeAspectRatio(aspectRatio ?? state.project.aspectRatio);
  const cfg = ASPECT_RATIOS[key];
  return {
    w: cfg.w,
    h: cfg.h,
    width: cfg.w,
    height: cfg.h,
    ratio: key,
    label: cfg.label,
    desc: cfg.desc
  };
}

/** Return export pixel dimensions for active (or requested) aspect ratio */
export function getResolutionDimensions(resolution = '720p', aspectRatio = null) {
  const ratioKey = normalizeAspectRatio(aspectRatio ?? state.project.aspectRatio);
  const resKey = resolution === '1080p' ? '1080p' : '720p';
  const cfg = ASPECT_RATIOS[ratioKey].res[resKey];
  return { ...cfg, ratio: ratioKey };
}

/** Default background config matching templates.js & COLOR_MOODS schema */
export function createDefaultBackground() {
  return {
    type: 'gradient',
    color: '#111827',
    gradType: 'radial',
    gradStart: '#1E293B',
    gradMid: '#0F172A',
    gradEnd: '#090D16',
    gradAngle: 135,
    texture: 'noise',
    vignette: 36,
    brightness: 100,
    contrast: 100,
    saturation: 100,
    warmth: 0,
    blur: 0,
    tintColor: '#000000',
    tintOpacity: 0,
    scrimEnabled: false,
    scrimSide: 'right',
    scrimColor: '#120502',
    scrimOpacity: 0.56,
    imageSrc: null,
    imageFit: 'cover'
  };
}

/** Default Channel Brand Signature Bar & Optional Series Part Badge config */
export function createDefaultBranding() {
  return {
    // Channel signature bar (default OFF so existing thumbnails stay untouched)
    brandEnabled: false,
    brandText: 'YourChannel',
    brandPosition: 'bottom-left', // 'top-left' | 'top-right' | 'bottom-left' (avoids 12:43 timestamp)
    brandStyle: 'pill',           // 'pill' | 'minimal' | 'bar'
    brandBgColor: '#0B0D12',
    brandTextColor: '#FFFFFF',
    brandAccentColor: '#F59E0B',
    brandOpacity: 0.92,
    brandScale: 1,
    // Optional Series Part Badge (default OFF — only for multi-part stories)
    partEnabled: false,
    partMode: 'auto',             // 'auto' (prefix + number) | 'custom'
    partPrefix: 'ଭାଗ',
    partNumber: 1,
    partOdiaDigits: true,
    partCustomText: 'ଶେଷ ଭାଗ',
    partPosition: 'top-right',    // 'top-right' | 'top-left' | 'bottom-left'
    partBgColor: '#DC2626',
    partTextColor: '#FFFFFF',
    partAccentColor: '#FFE500',
    partScale: 1,
    // Auto-hide overlays when exporting Transparent PNG (keeps CapCut stickers clean)
    hideOnTransparent: true
  };
}

/** Reusable layer factory: Text (with curve & optional 3D Extrude shadow) */
export function createTextLayer(overrides = {}) {
  const size = getLogicalSize();
  return {
    id: createId('txt'),
    type: 'text',
    name: 'Headline',
    text: 'ମହା ରହସ୍ୟ!',
    x: size.w / 2,
    y: size.h / 2,
    w: Math.min(760, size.w - 60),
    h: 160,
    rotation: 0,
    opacity: 1,
    flipH: false,
    flipV: false,
    blendMode: 'source-over',
    visible: true,
    locked: false,
    fontFamily: "'Baloo Bhaina 2', 'Noto Sans Odia', sans-serif",
    fontSize: 108,
    fontWeight: 800,
    fontStyle: 'normal',
    lineHeight: 1.15,
    letterSpacing: 0,
    align: 'center',
    skewX: 0,
    curve: 0,
    fillType: 'solid',
    color: '#FFE500',
    gradStart: '#FFF59D',
    gradEnd: '#FF8F00',
    strokeEnabled: true,
    strokeColor: '#0B0D12',
    strokeWidth: 14,
    extrudeEnabled: false,
    extrudeDepth: 6,
    extrudeColor: '#2A0A04',
    shadowEnabled: true,
    shadowColor: 'rgba(0,0,0,0.85)',
    shadowBlur: 18,
    shadowX: 0,
    shadowY: 8,
    glowEnabled: false,
    glowColor: '#F59E0B',
    glowBlur: 26,
    pillEnabled: false,
    pillColor: '#DC2626',
    pillPaddingX: 28,
    pillPaddingY: 14,
    pillRadius: 18,
    ...overrides
  };
}

/** Reusable layer factory: Uploaded Image / Cutout PNG (with Edge-Feather & Soft Side Fade) */
export function createImageLayer(overrides = {}) {
  const size = getLogicalSize();
  const naturalW = Number(overrides.naturalW) || 500;
  const naturalH = Number(overrides.naturalH) || 500;
  const maxDim = Math.round(Math.min(480, size.w * 0.68, size.h * 0.68));
  const ratio = Math.min(maxDim / naturalW, maxDim / naturalH, 1);
  return {
    id: createId('img'),
    type: 'image',
    name: 'Subject Image',
    src: '',
    naturalW,
    naturalH,
    x: size.w * (size.w >= size.h ? 0.68 : 0.5),
    y: size.h * 0.52,
    w: Math.round(naturalW * ratio),
    h: Math.round(naturalH * ratio),
    rotation: 0,
    opacity: 1,
    flipH: false,
    flipV: false,
    blendMode: 'source-over',
    visible: true,
    locked: false,
    mask: 'none', // 'none' | 'rounded' | 'circle'
    maskRadius: 28,
    edgeFeather: 0, // 0..100 soft all-edge feather
    fadeSide: 'none', // 'none' | 'left' | 'right' | 'top' | 'bottom' | 'horizontal' | 'vertical'
    fadeAmount: 45, // 0..100 soft fade depth
    brightness: 100,
    contrast: 106,
    saturation: 108,
    warmth: 0,
    blur: 0,
    rimGlowEnabled: false,
    rimGlowColor: '#FFE500',
    rimGlowSize: 8,
    rimGlowBlur: 12,
    shadowEnabled: true,
    shadowColor: 'rgba(0,0,0,0.65)',
    shadowBlur: 20,
    ...overrides
  };
}

/** Reusable layer factory: Vector Element (editable badgeText & thickness) */
export function createElementLayer(elementId, overrides = {}) {
  const size = getLogicalSize();
  const def = getElementById(elementId);
  const badgeText = overrides.badgeText !== undefined
    ? String(overrides.badgeText)
    : (def?.hasText ? def.defaultText || '' : '');
  const thickness = overrides.thickness !== undefined
    ? Number(overrides.thickness)
    : (def?.hasThickness ? Number(def.defaultThickness) : undefined);

  let defaultW = def ? def.defaultW : 220;
  let defaultH = def ? def.defaultH : 220;
  if (elementId === 'frame-glow-border') {
    defaultW = size.w - 36;
    defaultH = size.h - 36;
  } else if (elementId === 'frame-corners') {
    defaultW = size.w - 70;
    defaultH = size.h - 70;
  }

  const base = {
    id: createId('elm'),
    type: 'element',
    elementId,
    name: def ? def.label : elementId,
    x: size.w / 2,
    y: size.h / 2,
    w: defaultW,
    h: defaultH,
    rotation: 0,
    opacity: 1,
    flipH: false,
    flipV: false,
    blendMode: 'source-over',
    visible: true,
    locked: false,
    fillColor: def ? def.defaultFill : '#FFE500',
    accentColor: def ? def.defaultAccent : '#FFFFFF',
    glowEnabled: false,
    glowColor: def ? def.defaultFill : '#FFE500',
    glowBlur: 20,
    shadowEnabled: false,
    shadowColor: 'rgba(0,0,0,0.75)',
    shadowBlur: 14,
    shadowY: 6,
    ...overrides,
    badgeText
  };

  if (Number.isFinite(thickness)) {
    base.thickness = clamp(thickness, 0, 60);
  }
  return base;
}

export function sanitizeBackground(bg) {
  const merged = {
    ...createDefaultBackground(),
    ...(bg && typeof bg === 'object' ? deepClone(bg) : {})
  };
  merged.type = VALID_BG_TYPES.has(merged.type) ? merged.type : 'gradient';
  merged.scrimEnabled = Boolean(merged.scrimEnabled);
  merged.scrimSide = VALID_SCRIM_SIDES.has(merged.scrimSide) ? merged.scrimSide : 'right';
  merged.scrimColor = typeof merged.scrimColor === 'string' && merged.scrimColor
    ? merged.scrimColor
    : '#120502';
  merged.scrimOpacity = clamp(safeNum(merged.scrimOpacity, 0.56), 0, 0.95);
  merged.vignette = clamp(safeNum(merged.vignette, 36), 0, 100);
  merged.tintOpacity = clamp(safeNum(merged.tintOpacity, 0), 0, 1);
  return merged;
}

export function sanitizeBranding(branding) {
  const def = createDefaultBranding();
  const merged = {
    ...def,
    ...(branding && typeof branding === 'object' ? deepClone(branding) : {})
  };

  merged.brandEnabled = Boolean(merged.brandEnabled);
  merged.brandText = typeof merged.brandText === 'string'
    ? merged.brandText.slice(0, 40)
    : def.brandText;
  merged.brandPosition = VALID_BRAND_POSITIONS.has(merged.brandPosition)
    ? merged.brandPosition
    : def.brandPosition;
  merged.brandStyle = VALID_BRAND_STYLES.has(merged.brandStyle)
    ? merged.brandStyle
    : def.brandStyle;
  merged.brandBgColor = sanitizeHex(merged.brandBgColor, def.brandBgColor);
  merged.brandTextColor = sanitizeHex(merged.brandTextColor, def.brandTextColor);
  merged.brandAccentColor = sanitizeHex(merged.brandAccentColor, def.brandAccentColor);
  merged.brandOpacity = clamp(safeNum(merged.brandOpacity, def.brandOpacity), 0.25, 1);
  merged.brandScale = clamp(safeNum(merged.brandScale, def.brandScale), 0.7, 1.4);

  merged.partEnabled = Boolean(merged.partEnabled);
  merged.partMode = merged.partMode === 'custom' ? 'custom' : 'auto';
  merged.partPrefix = typeof merged.partPrefix === 'string'
    ? merged.partPrefix.slice(0, 18)
    : def.partPrefix;
  merged.partNumber = clamp(Math.round(safeNum(merged.partNumber, 1)), 1, 999);
  merged.partOdiaDigits = merged.partOdiaDigits !== false;
  merged.partCustomText = typeof merged.partCustomText === 'string'
    ? merged.partCustomText.slice(0, 28)
    : def.partCustomText;
  merged.partPosition = VALID_PART_POSITIONS.has(merged.partPosition)
    ? merged.partPosition
    : def.partPosition;
  merged.partBgColor = sanitizeHex(merged.partBgColor, def.partBgColor);
  merged.partTextColor = sanitizeHex(merged.partTextColor, def.partTextColor);
  merged.partAccentColor = sanitizeHex(merged.partAccentColor, def.partAccentColor);
  merged.partScale = clamp(safeNum(merged.partScale, def.partScale), 0.7, 1.4);

  merged.hideOnTransparent = merged.hideOnTransparent !== false;
  return merged;
}

export function sanitizeLayer(layer) {
  if (!layer || typeof layer !== 'object') return null;
  const type = layer.type;
  if (type === 'text') {
    const clean = createTextLayer(deepClone(layer));
    clean.id = layer.id || createId('txt');
    clean.text = typeof layer.text === 'string' ? layer.text : '';
    clean.fontSize = clamp(Number(clean.fontSize) || 96, 16, 260);
    clean.opacity = clamp(Number(clean.opacity ?? 1), 0, 1);
    clean.curve = clamp(Math.round(safeNum(clean.curve, 0)), -100, 100);
    clean.extrudeEnabled = Boolean(clean.extrudeEnabled);
    clean.extrudeDepth = clamp(Math.round(Number(clean.extrudeDepth) || 6), 0, 20);
    clean.extrudeColor = typeof clean.extrudeColor === 'string' && clean.extrudeColor
      ? clean.extrudeColor
      : '#2A0A04';
    return clean;
  }
  if (type === 'image') {
    if (typeof layer.src !== 'string' || !layer.src) return null;
    const clean = createImageLayer(deepClone(layer));
    clean.id = layer.id || createId('img');
    clean.opacity = clamp(Number(clean.opacity ?? 1), 0, 1);
    clean.w = clamp(Number(clean.w) || 240, 24, MAX_LAYER_DIM);
    clean.h = clamp(Number(clean.h) || 240, 24, MAX_LAYER_DIM);
    clean.edgeFeather = clamp(Math.round(safeNum(clean.edgeFeather, 0)), 0, 100);
    clean.fadeSide = VALID_IMAGE_FADE_SIDES.has(clean.fadeSide) ? clean.fadeSide : 'none';
    clean.fadeAmount = clamp(Math.round(safeNum(clean.fadeAmount, 45)), 0, 100);
    return clean;
  }
  if (type === 'element') {
    if (!getElementById(layer.elementId)) return null;
    const clean = createElementLayer(layer.elementId, deepClone(layer));
    clean.id = layer.id || createId('elm');
    clean.opacity = clamp(Number(clean.opacity ?? 1), 0, 1);
    clean.w = clamp(Number(clean.w) || 200, 20, MAX_LAYER_DIM);
    clean.h = clamp(Number(clean.h) || 100, 20, MAX_LAYER_DIM);
    clean.badgeText = typeof clean.badgeText === 'string' ? clean.badgeText.slice(0, 60) : '';
    clean.shadowBlur = clamp(Number(clean.shadowBlur ?? 14), 0, 60);
    clean.shadowY = clamp(Number(clean.shadowY ?? 6), -40, 40);
    if (clean.thickness !== undefined && Number.isFinite(Number(clean.thickness))) {
      clean.thickness = clamp(Number(clean.thickness), 0, 60);
    }
    return clean;
  }
  return null;
}

export function createEmptyProject(title = 'Untitled Thumbnail', aspectRatio = null) {
  const ratio = normalizeAspectRatio(aspectRatio ?? state.project.aspectRatio);
  return {
    version: 1,
    title: String(title || 'Untitled Thumbnail').slice(0, 60),
    aspectRatio: ratio,
    resolution: '720p',
    background: createDefaultBackground(),
    branding: createDefaultBranding(),
    layers: [],
    updatedAt: Date.now()
  };
}

function createProjectSnapshot(project) {
  return deepClone({
    title: project.title,
    aspectRatio: normalizeAspectRatio(project.aspectRatio),
    resolution: project.resolution,
    background: project.background,
    branding: project.branding || createDefaultBranding(),
    layers: project.layers
  });
}

/* ==================== MULTI-RATIO AUTO-REFLOW ==================== */
/**
 * Reposition and proportionally scale layers when switching between
 * 16:9 (1280×720), 9:16 (720×1280), and 1:1 (1080×1080).
 * Full-frame borders adapt to the new edges; wide elements stay inside bounds.
 */
export function reflowLayersForRatio(layers, oldRatio, newRatio) {
  const srcList = Array.isArray(layers) ? deepClone(layers) : [];
  const oldSize = getLogicalSize(oldRatio);
  const newSize = getLogicalSize(newRatio);
  if (oldSize.w === newSize.w && oldSize.h === newSize.h) {
    return srcList;
  }

  const scaleX = newSize.w / oldSize.w;
  const scaleY = newSize.h / oldSize.h;
  // Minimum-side ratio keeps text bold between 16:9 ↔ 9:16 and avoids double-shrinking
  const baseScale = Math.min(newSize.w, newSize.h) / Math.min(oldSize.w, oldSize.h);
  const padX = 24;
  const padY = 24;
  const maxContentW = Math.max(120, newSize.w - padX * 2);

  return srcList.map((layer) => {
    if (!layer || typeof layer !== 'object') return layer;

    // 1. Adapt decorative full-frame borders cleanly to the new canvas perimeter
    if (layer.type === 'element' && layer.elementId === 'frame-glow-border') {
      layer.x = newSize.w / 2;
      layer.y = newSize.h / 2;
      layer.w = Math.max(80, newSize.w - 36);
      layer.h = Math.max(80, newSize.h - 36);
      if (Number.isFinite(Number(layer.thickness))) {
        layer.thickness = Math.round(clamp(Number(layer.thickness) * baseScale, 2, 48));
      }
      return layer;
    }
    if (layer.type === 'element' && layer.elementId === 'frame-corners') {
      layer.x = newSize.w / 2;
      layer.y = newSize.h / 2;
      layer.w = Math.max(80, newSize.w - 70);
      layer.h = Math.max(80, newSize.h - 70);
      if (Number.isFinite(Number(layer.thickness))) {
        layer.thickness = Math.round(clamp(Number(layer.thickness) * baseScale, 2, 48));
      }
      return layer;
    }

    // 2. Proportional center mapping
    let nextX = (Number(layer.x) || oldSize.w / 2) * scaleX;
    let nextY = (Number(layer.y) || oldSize.h / 2) * scaleY;

    if (layer.type === 'text') {
      const rawW = (Number(layer.w) || 760) * baseScale;
      const overflowFit = rawW > maxContentW ? maxContentW / rawW : 1;
      const effScale = baseScale * overflowFit;

      const nextW = Math.round(clamp(rawW * overflowFit, 120, maxContentW));
      const nextFont = Math.round(clamp((Number(layer.fontSize) || 96) * effScale, 16, 260));

      layer.w = nextW;
      layer.fontSize = nextFont;
      if (Number.isFinite(Number(layer.strokeWidth))) {
        layer.strokeWidth = Math.round(clamp(Number(layer.strokeWidth) * effScale, 0, 36));
      }
      if (Number.isFinite(Number(layer.extrudeDepth))) {
        layer.extrudeDepth = Math.round(clamp(Number(layer.extrudeDepth) * effScale, 0, 20));
      }
      if (Number.isFinite(Number(layer.shadowBlur))) {
        layer.shadowBlur = Math.round(clamp(Number(layer.shadowBlur) * effScale, 0, 48));
      }
      if (Number.isFinite(Number(layer.shadowY))) {
        layer.shadowY = Math.round(clamp(Number(layer.shadowY) * effScale, -32, 32));
      }
      if (Number.isFinite(Number(layer.glowBlur))) {
        layer.glowBlur = Math.round(clamp(Number(layer.glowBlur) * effScale, 0, 60));
      }
      if (Number.isFinite(Number(layer.pillPaddingX))) {
        layer.pillPaddingX = Math.round(clamp(Number(layer.pillPaddingX) * effScale, 4, 72));
      }
      if (Number.isFinite(Number(layer.pillPaddingY))) {
        layer.pillPaddingY = Math.round(clamp(Number(layer.pillPaddingY) * effScale, 4, 48));
      }
      if (Number.isFinite(Number(layer.pillRadius))) {
        layer.pillRadius = Math.round(clamp(Number(layer.pillRadius) * effScale, 0, 64));
      }

      const halfW = nextW / 2;
      if (nextW <= maxContentW) {
        nextX = clamp(nextX, padX + halfW, newSize.w - padX - halfW);
      } else {
        nextX = newSize.w / 2;
      }
      nextY = clamp(nextY, padY + nextFont * 0.6, newSize.h - padY - nextFont * 0.6);

      layer.x = Math.round(nextX);
      layer.y = Math.round(nextY);
      return layer;
    }

    if (layer.type === 'image') {
      const origW = Number(layer.w) || 320;
      const origH = Number(layer.h) || 320;
      // Full-canvas image layers stay covering the frame on ratio changes
      const isFullCover = origW >= oldSize.w * 0.88 && origH >= oldSize.h * 0.88;
      if (isFullCover) {
        const coverScale = Math.max(scaleX, scaleY);
        layer.w = Math.round(clamp(origW * coverScale, 24, MAX_LAYER_DIM));
        layer.h = Math.round(clamp(origH * coverScale, 24, MAX_LAYER_DIM));
        layer.x = Math.round(newSize.w / 2);
        layer.y = Math.round(newSize.h / 2);
      } else {
        const rawW = origW * baseScale;
        const rawH = origH * baseScale;
        const fit = Math.min(1, (newSize.w * 0.96) / rawW, (newSize.h * 0.96) / rawH);
        layer.w = Math.round(clamp(rawW * fit, 24, MAX_LAYER_DIM));
        layer.h = Math.round(clamp(rawH * fit, 24, MAX_LAYER_DIM));
        layer.x = Math.round(clamp(nextX, 30, newSize.w - 30));
        layer.y = Math.round(clamp(nextY, 30, newSize.h - 30));
      }
      return layer;
    }

    if (layer.type === 'element') {
      const origW = Number(layer.w) || 220;
      const origH = Number(layer.h) || 120;
      const isFlare = typeof layer.elementId === 'string' && layer.elementId.startsWith('flare-');
      const rawW = origW * baseScale;
      const rawH = origH * baseScale;
      const fit = isFlare ? 1 : Math.min(1, maxContentW / rawW);
      const effScale = baseScale * fit;

      const nextW = Math.round(clamp(rawW * fit, 20, MAX_LAYER_DIM));
      const nextH = Math.round(clamp(rawH * fit, 20, MAX_LAYER_DIM));
      layer.w = nextW;
      layer.h = nextH;

      if (Number.isFinite(Number(layer.thickness))) {
        layer.thickness = Math.round(clamp(Number(layer.thickness) * effScale, 0, 60));
      }
      if (Number.isFinite(Number(layer.glowBlur))) {
        layer.glowBlur = Math.round(clamp(Number(layer.glowBlur) * effScale, 0, 50));
      }
      if (Number.isFinite(Number(layer.shadowBlur))) {
        layer.shadowBlur = Math.round(clamp(Number(layer.shadowBlur) * effScale, 0, 50));
      }

      if (!isFlare && nextW <= maxContentW) {
        const halfW = nextW / 2;
        nextX = clamp(nextX, padX + halfW, newSize.w - padX - halfW);
      } else {
        nextX = clamp(nextX, 0, newSize.w);
      }
      if (!isFlare && nextH <= newSize.h - padY * 2) {
        const halfH = nextH / 2;
        nextY = clamp(nextY, padY + halfH, newSize.h - padY - halfH);
      } else {
        nextY = clamp(nextY, 0, newSize.h);
      }

      layer.x = Math.round(nextX);
      layer.y = Math.round(nextY);
      return layer;
    }

    return layer;
  });
}

/* ==================== UNDO / REDO HISTORY ==================== */
let undoStack = [];
let redoStack = [];
let lastSnapshotJson = '';

function recordSnapshot(force = false) {
  const snap = createProjectSnapshot(state.project);
  const serialized = JSON.stringify(snap);
  if (!force && serialized === lastSnapshotJson) return false;
  if (lastSnapshotJson) {
    undoStack.push(JSON.parse(lastSnapshotJson));
    if (undoStack.length > MAX_HISTORY) undoStack.shift();
  }
  lastSnapshotJson = serialized;
  redoStack = [];
  return true;
}

function resetHistoryBaseline() {
  undoStack = [];
  redoStack = [];
  lastSnapshotJson = JSON.stringify(createProjectSnapshot(state.project));
}

resetHistoryBaseline();

/* ==================== SUBSCRIPTIONS ==================== */
const listeners = new Map();

export function subscribe(topics, listener) {
  const list = Array.isArray(topics) ? topics : [topics];
  list.forEach((topic) => {
    if (!listeners.has(topic)) listeners.set(topic, new Set());
    listeners.get(topic).add(listener);
  });
  return () => {
    list.forEach((topic) => listeners.get(topic)?.delete(listener));
  };
}

export function emit(topics) {
  const list = Array.isArray(topics) ? topics : [topics];
  const fired = new Set();
  const runSet = (set) => {
    if (!set) return;
    set.forEach((fn) => {
      if (!fired.has(fn)) {
        fired.add(fn);
        fn(state, list);
      }
    });
  };
  list.forEach((topic) => runSet(listeners.get(topic)));
  runSet(listeners.get('*'));
}

function markDirty() {
  state.project.updatedAt = Date.now();
  state.ui.saveStatus = 'dirty';
}

/* ==================== GETTERS ==================== */
export function getState() {
  return state;
}

export function getProject() {
  return state.project;
}

export function getAspectRatio() {
  return normalizeAspectRatio(state.project.aspectRatio);
}

export function getBackground() {
  return state.project.background;
}

export function getBranding() {
  return state.project.branding || createDefaultBranding();
}

export function getLayers() {
  return state.project.layers;
}

export function getSelectedId() {
  return state.selectedId;
}

export function getSelectedLayer() {
  if (!state.selectedId) return null;
  return state.project.layers.find((l) => l.id === state.selectedId) || null;
}

export function getGuides() {
  return state.guides;
}

export function getZoom() {
  return state.zoom;
}

export function getUi() {
  return state.ui;
}

export function getAbSlots() {
  return state.abSlots;
}

export function getSessionUploads() {
  return state.sessionUploads;
}

export function canUndo() {
  return undoStack.length > 0;
}

export function canRedo() {
  return redoStack.length > 0;
}

/* ==================== HISTORY ACTIONS ==================== */
export function commitHistory() {
  if (recordSnapshot(false)) {
    emit(['history']);
  }
}

export function undo() {
  if (!undoStack.length) return false;
  redoStack.push(JSON.parse(lastSnapshotJson));
  const prev = undoStack.pop();
  lastSnapshotJson = JSON.stringify(prev);
  state.project = {
    version: 1,
    title: prev.title,
    aspectRatio: normalizeAspectRatio(prev.aspectRatio),
    resolution: prev.resolution || '720p',
    background: sanitizeBackground(prev.background),
    branding: sanitizeBranding(prev.branding),
    layers: (prev.layers || []).map(sanitizeLayer).filter(Boolean),
    updatedAt: Date.now()
  };
  if (state.selectedId && !state.project.layers.some((l) => l.id === state.selectedId)) {
    state.selectedId = null;
  }
  state.ui.saveStatus = 'dirty';
  emit(['project', 'layers', 'selection', 'history', 'save']);
  return true;
}

export function redo() {
  if (!redoStack.length) return false;
  undoStack.push(JSON.parse(lastSnapshotJson));
  const next = redoStack.pop();
  lastSnapshotJson = JSON.stringify(next);
  state.project = {
    version: 1,
    title: next.title,
    aspectRatio: normalizeAspectRatio(next.aspectRatio),
    resolution: next.resolution || '720p',
    background: sanitizeBackground(next.background),
    branding: sanitizeBranding(next.branding),
    layers: (next.layers || []).map(sanitizeLayer).filter(Boolean),
    updatedAt: Date.now()
  };
  if (state.selectedId && !state.project.layers.some((l) => l.id === state.selectedId)) {
    state.selectedId = null;
  }
  state.ui.saveStatus = 'dirty';
  emit(['project', 'layers', 'selection', 'history', 'save']);
  return true;
}

/* ==================== PROJECT MUTATIONS ==================== */
export function setProjectTitle(title) {
  const clean = String(title ?? '').trim().slice(0, 60) || 'Untitled Thumbnail';
  if (clean === state.project.title) return;
  state.project.title = clean;
  markDirty();
  recordSnapshot(false);
  emit(['project', 'history', 'save']);
}

export function setAspectRatio(nextRatio, { reflow = true } = {}) {
  const target = normalizeAspectRatio(nextRatio);
  const current = normalizeAspectRatio(state.project.aspectRatio);
  if (target === current) return false;

  if (reflow && state.project.layers.length > 0) {
    state.project.layers = reflowLayersForRatio(state.project.layers, current, target)
      .map(sanitizeLayer)
      .filter(Boolean);
  }

  state.project.aspectRatio = target;
  markDirty();
  recordSnapshot(false);
  emit(['project', 'layers', 'selection', 'history', 'save']);
  return true;
}

export function setResolution(resolution) {
  const next = resolution === '1080p' ? '1080p' : '720p';
  if (next === state.project.resolution) return;
  state.project.resolution = next;
  markDirty();
  recordSnapshot(false);
  emit(['project', 'history', 'save']);
}

export function updateBackground(patch, { recordHistory = true } = {}) {
  state.project.background = sanitizeBackground({
    ...state.project.background,
    ...patch
  });
  markDirty();
  if (recordHistory) recordSnapshot(false);
  emit(['project', 'history', 'save']);
}

export function updateBranding(patch, { recordHistory = true } = {}) {
  state.project.branding = sanitizeBranding({
    ...(state.project.branding || createDefaultBranding()),
    ...patch
  });
  markDirty();
  if (recordHistory) recordSnapshot(false);
  emit(['project', 'history', 'save']);
}

export function applyTemplate(template, { keepRatio = true } = {}) {
  if (!template) return;
  const tplRatio = normalizeAspectRatio(template.aspectRatio || '16:9');
  const activeRatio = keepRatio ? normalizeAspectRatio(state.project.aspectRatio) : tplRatio;

  let layers = (template.layers || []).map((l) => ({
    ...deepClone(l),
    id: createId(l.type === 'text' ? 'txt' : 'elm')
  }));

  if (tplRatio !== activeRatio) {
    layers = reflowLayersForRatio(layers, tplRatio, activeRatio);
  }

  state.project.title = template.title || state.project.title;
  state.project.aspectRatio = activeRatio;
  state.project.background = sanitizeBackground(template.background);
  state.project.branding = template.branding
    ? sanitizeBranding({ ...(state.project.branding || createDefaultBranding()), ...template.branding })
    : sanitizeBranding(state.project.branding);
  state.project.layers = layers.map(sanitizeLayer).filter(Boolean);
  state.selectedId = null;
  markDirty();
  recordSnapshot(false);
  emit(['project', 'layers', 'selection', 'history', 'save']);
}

export function resetProject({ title = 'Untitled Thumbnail', aspectRatio = null } = {}) {
  const ratio = normalizeAspectRatio(aspectRatio ?? state.project.aspectRatio);
  state.project = createEmptyProject(title, ratio);
  state.selectedId = null;
  state.ui.saveStatus = 'dirty';
  resetHistoryBaseline();
  emit(['project', 'layers', 'selection', 'history', 'save']);
}

export function loadProjectData(raw, { resetHistory = true } = {}) {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Invalid project data');
  }
  const project = {
    version: 1,
    title: String(raw.title || 'Untitled Thumbnail').slice(0, 60),
    aspectRatio: normalizeAspectRatio(raw.aspectRatio),
    resolution: raw.resolution === '1080p' ? '1080p' : '720p',
    background: sanitizeBackground(raw.background),
    branding: sanitizeBranding(raw.branding),
    layers: Array.isArray(raw.layers) ? raw.layers.map(sanitizeLayer).filter(Boolean) : [],
    updatedAt: Number(raw.updatedAt) || Date.now()
  };
  state.project = project;
  state.selectedId = null;
  state.ui.saveStatus = 'saved';
  if (resetHistory) {
    resetHistoryBaseline();
  } else {
    recordSnapshot(false);
  }
  emit(['project', 'layers', 'selection', 'history', 'save']);
  return project;
}

export function serializeProject() {
  return createProjectSnapshot(state.project);
}

/* ==================== LAYER MUTATIONS ==================== */
export function selectLayer(id) {
  const validId = id && state.project.layers.some((l) => l.id === id) ? id : null;
  if (validId === state.selectedId) return;
  state.selectedId = validId;
  emit(['selection']);
}

export function addLayer(layer, { select = true, recordHistory = true } = {}) {
  const clean = sanitizeLayer(layer);
  if (!clean) return null;
  state.project.layers.push(clean);
  if (select) state.selectedId = clean.id;
  markDirty();
  if (recordHistory) recordSnapshot(false);
  emit(['layers', 'selection', 'history', 'save']);
  return clean;
}

export function updateLayer(id, patch, { recordHistory = true } = {}) {
  const idx = state.project.layers.findIndex((l) => l.id === id);
  if (idx === -1) return null;
  const current = state.project.layers[idx];
  const updated = { ...current, ...patch };
  if (typeof updated.opacity === 'number') {
    updated.opacity = clamp(updated.opacity, 0, 1);
  }
  if (updated.type === 'text') {
    if (typeof updated.fontSize === 'number') {
      updated.fontSize = clamp(updated.fontSize, 16, 260);
    }
    if (typeof updated.extrudeDepth === 'number') {
      updated.extrudeDepth = clamp(Math.round(updated.extrudeDepth), 0, 20);
    }
    if (typeof updated.curve === 'number') {
      updated.curve = clamp(Math.round(Number(updated.curve) || 0), -100, 100);
    }
  }
  if (updated.type === 'element' || updated.type === 'image') {
    if (typeof updated.w === 'number') updated.w = clamp(updated.w, 20, MAX_LAYER_DIM);
    if (typeof updated.h === 'number') updated.h = clamp(updated.h, 20, MAX_LAYER_DIM);
  }
  if (updated.type === 'image') {
    if (patch && Object.prototype.hasOwnProperty.call(patch, 'edgeFeather')) {
      updated.edgeFeather = clamp(Math.round(safeNum(updated.edgeFeather, 0)), 0, 100);
    }
    if (patch && Object.prototype.hasOwnProperty.call(patch, 'fadeSide')) {
      updated.fadeSide = VALID_IMAGE_FADE_SIDES.has(updated.fadeSide) ? updated.fadeSide : 'none';
    }
    if (patch && Object.prototype.hasOwnProperty.call(patch, 'fadeAmount')) {
      updated.fadeAmount = clamp(Math.round(safeNum(updated.fadeAmount, 45)), 0, 100);
    }
  }
  if (updated.type === 'element') {
    if (typeof updated.thickness === 'number') {
      updated.thickness = clamp(updated.thickness, 0, 60);
    }
    if (typeof updated.badgeText === 'string') {
      updated.badgeText = updated.badgeText.slice(0, 60);
    }
  }
  state.project.layers[idx] = updated;
  markDirty();
  if (recordHistory) recordSnapshot(false);
  emit(['layers', 'history', 'save']);
  return updated;
}

export function removeLayer(id) {
  const idx = state.project.layers.findIndex((l) => l.id === id);
  if (idx === -1) return false;
  state.project.layers.splice(idx, 1);
  if (state.selectedId === id) state.selectedId = null;
  markDirty();
  recordSnapshot(false);
  emit(['layers', 'selection', 'history', 'save']);
  return true;
}

export function duplicateLayer(id) {
  const size = getLogicalSize();
  const idx = state.project.layers.findIndex((l) => l.id === id);
  if (idx === -1) return null;
  const src = state.project.layers[idx];
  const copy = deepClone(src);
  copy.id = createId(src.type === 'text' ? 'txt' : src.type === 'image' ? 'img' : 'elm');
  copy.name = `${src.name} Copy`.slice(0, 48);
  copy.locked = false;
  copy.x = clamp(src.x + 28, 40, size.w - 40);
  copy.y = clamp(src.y + 28, 40, size.h - 40);
  state.project.layers.splice(idx + 1, 0, copy);
  state.selectedId = copy.id;
  markDirty();
  recordSnapshot(false);
  emit(['layers', 'selection', 'history', 'save']);
  return copy;
}

export function reorderLayer(fromIndex, toIndex) {
  const list = state.project.layers;
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= list.length ||
    toIndex >= list.length ||
    fromIndex === toIndex
  ) {
    return false;
  }
  const [item] = list.splice(fromIndex, 1);
  list.splice(toIndex, 0, item);
  markDirty();
  recordSnapshot(false);
  emit(['layers', 'history', 'save']);
  return true;
}

export function moveLayerStep(id, direction) {
  const idx = state.project.layers.findIndex((l) => l.id === id);
  if (idx === -1) return false;
  const last = state.project.layers.length - 1;
  let target = idx;
  if (direction === 'forward') target = Math.min(last, idx + 1);
  else if (direction === 'backward') target = Math.max(0, idx - 1);
  else if (direction === 'front') target = last;
  else if (direction === 'back') target = 0;
  return reorderLayer(idx, target);
}

export function alignLayer(id, mode, bounds = null) {
  const size = getLogicalSize();
  const layer = state.project.layers.find((l) => l.id === id);
  if (!layer || layer.locked) return;
  const w = bounds?.w ?? layer.w ?? 200;
  const h = bounds?.h ?? layer.h ?? 100;
  const margin = 48;
  const patch = {};
  if (mode === 'left') patch.x = margin + w / 2;
  else if (mode === 'center-h') patch.x = size.w / 2;
  else if (mode === 'right') patch.x = size.w - margin - w / 2;
  else if (mode === 'top') patch.y = margin + h / 2;
  else if (mode === 'center-v') patch.y = size.h / 2;
  else if (mode === 'bottom') patch.y = size.h - margin - h / 2;
  if (Object.keys(patch).length) {
    updateLayer(id, patch, { recordHistory: true });
  }
}

/* ==================== GUIDES, ZOOM & UI STATE ==================== */
export function setGuide(key, value) {
  if (!(key in state.guides)) return;
  state.guides[key] = Boolean(value);
  emit(['guides']);
}

export function toggleGuide(key) {
  if (!(key in state.guides)) return;
  state.guides[key] = !state.guides[key];
  emit(['guides']);
}

export function setZoom(zoom) {
  state.zoom = zoom === 'fit' ? 'fit' : clamp(Number(zoom) || 1, 0.25, 2.5);
  emit(['guides']);
}

export function setUi(patch) {
  state.ui = { ...state.ui, ...patch };
  emit(['ui', 'save']);
}

export function updatePreviewMeta(patch) {
  state.ui.previewMeta = { ...state.ui.previewMeta, ...patch };
  emit(['ui']);
}

export function setSaveMeta(status, lastSavedAt = state.ui.lastSavedAt) {
  state.ui.saveStatus = status;
  state.ui.lastSavedAt = lastSavedAt;
  emit(['save']);
}

export function setEstimatedBytes(bytes) {
  state.ui.estimatedBytes = Number(bytes) || 0;
  emit(['save']);
}

/* ==================== A/B SLOTS & SESSION UPLOADS ==================== */
export function setAbSlot(slot, payload) {
  if (slot !== 'A' && slot !== 'B') return;
  state.abSlots[slot] = payload ? deepClone(payload) : null;
  emit(['ab']);
}

export function addSessionUpload(item) {
  if (!item || !item.src) return null;
  const entry = {
    id: item.id || createId('upl'),
    name: String(item.name || 'Uploaded Image').slice(0, 48),
    src: item.src,
    naturalW: Number(item.naturalW) || 640,
    naturalH: Number(item.naturalH) || 480,
    createdAt: Date.now()
  };
  state.sessionUploads.unshift(entry);
  if (state.sessionUploads.length > MAX_SESSION_UPLOADS) {
    state.sessionUploads.pop();
  }
  emit(['assets']);
  return entry;
}

export function removeSessionUpload(id) {
  const before = state.sessionUploads.length;
  state.sessionUploads = state.sessionUploads.filter((item) => item.id !== id);
  if (state.sessionUploads.length !== before) {
    emit(['assets']);
  }
}