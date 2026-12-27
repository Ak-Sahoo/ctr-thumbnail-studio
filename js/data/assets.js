/* =========================================================
   CTR THUMBNAIL DESIGN STUDIO — ASSETS & ICON REGISTRY
   Unified Lucide-Style UI Icons, Fonts, Swatches, Color Moods,
   BG Presets & Editable Vector Elements (with Ornaments Pack)
   ========================================================= */

/** High-CTR color swatches used across all color pickers */
export const CTR_SWATCHES = [
  '#FFE500', '#FFCC00', '#FF6B00', '#FF2E2E',
  '#FFFFFF', '#E2E8F0', '#0B0D12', '#18181B',
  '#00E5FF', '#22D3EE', '#3B82F6', '#4F46E5',
  '#A855F7', '#EC4899', '#10B981', '#84CC16'
];

/** Legacy font list kept for backward compatibility (full library lives in font-manager.js) */
export const THUMB_FONTS = [
  { label: 'Baloo Bhaina 2 (ଓଡ଼ିଆ Display)', value: "'Baloo Bhaina 2', 'Noto Sans Odia', sans-serif", script: 'or' },
  { label: 'Noto Sans Odia (ଓଡ଼ିଆ Clean)', value: "'Noto Sans Odia', 'Baloo Bhaina 2', sans-serif", script: 'or' },
  { label: 'Noto Sans Devanagari (हिन्दी)', value: "'Noto Sans Devanagari', 'Hind', sans-serif", script: 'hi' },
  { label: 'Hind Bold (हिन्दी Punch)', value: "'Hind', 'Noto Sans Devanagari', sans-serif", script: 'hi' },
  { label: 'Anton (EN Ultra Impact)', value: "'Anton', 'Montserrat', sans-serif", script: 'en' },
  { label: 'Montserrat (EN Heavy)', value: "'Montserrat', 'Inter', sans-serif", script: 'en' },
  { label: 'Bebas Neue (EN Tall)', value: "'Bebas Neue', 'Anton', sans-serif", script: 'en' },
  { label: 'Inter (EN Clean UI)', value: "'Inter', 'Noto Sans Odia', sans-serif", script: 'en' }
];

/** Blend mode options mapped to Canvas globalCompositeOperation */
export const BLEND_MODES = [
  { label: 'Normal', value: 'source-over' },
  { label: 'Screen (Glow)', value: 'screen' },
  { label: 'Multiply (Darken)', value: 'multiply' },
  { label: 'Overlay', value: 'overlay' },
  { label: 'Soft Light', value: 'soft-light' },
  { label: 'Lighten', value: 'lighten' }
];

/** One-click vibrant Color Mood presets for visual rotation & colorful grading */
export const COLOR_MOODS = [
  {
    id: 'golden-bhakti',
    label: 'Golden Bhakti',
    swatch: 'linear-gradient(135deg, #FFE500, #B45309, #2A0A04)',
    patch: {
      brightness: 108,
      contrast: 120,
      saturation: 132,
      warmth: 32,
      vignette: 42,
      tintColor: '#7C2D12',
      tintOpacity: 0.08,
      scrimEnabled: true,
      scrimColor: '#1E0802',
      scrimOpacity: 0.56
    }
  },
  {
    id: 'mystic-karuna',
    label: 'Mystic Karuna',
    swatch: 'linear-gradient(135deg, #38BDF8, #1E3A8A, #04060E)',
    patch: {
      brightness: 102,
      contrast: 122,
      saturation: 120,
      warmth: -26,
      vignette: 50,
      tintColor: '#0F172A',
      tintOpacity: 0.14,
      scrimEnabled: true,
      scrimColor: '#020617',
      scrimOpacity: 0.62
    }
  },
  {
    id: 'utsav-crimson',
    label: 'Utsav Crimson',
    swatch: 'linear-gradient(135deg, #F59E0B, #DC2626, #180404)',
    patch: {
      brightness: 106,
      contrast: 124,
      saturation: 136,
      warmth: 24,
      vignette: 46,
      tintColor: '#991B1B',
      tintOpacity: 0.10,
      scrimEnabled: true,
      scrimColor: '#140303',
      scrimOpacity: 0.58
    }
  },
  {
    id: 'cyber-vibrant',
    label: 'Tech Vibrant',
    swatch: 'linear-gradient(135deg, #00E5FF, #4F46E5, #090D16)',
    patch: {
      brightness: 106,
      contrast: 118,
      saturation: 128,
      warmth: -18,
      vignette: 38,
      tintColor: '#1E1B4B',
      tintOpacity: 0.10,
      scrimEnabled: true,
      scrimColor: '#050814',
      scrimOpacity: 0.52
    }
  }
];

/** Built-in gradient & atmospheric background presets */
export const BG_PRESETS = [
  { id: 'bg-royal-gold', label: 'Royal Gold', gradType: 'radial', gradStart: '#7C2D12', gradMid: '#450A0A', gradEnd: '#09090B', gradAngle: 135, texture: 'rays', vignette: 48 },
  { id: 'bg-divine-saffron', label: 'Saffron Glow', gradType: 'radial', gradStart: '#F59E0B', gradMid: '#B45309', gradEnd: '#1C0A00', gradAngle: 135, texture: 'rays', vignette: 40 },
  { id: 'bg-shiva-night', label: 'Mystic Blue', gradType: 'radial', gradStart: '#1D4ED8', gradMid: '#0F172A', gradEnd: '#020617', gradAngle: 135, texture: 'rays', vignette: 45 },
  { id: 'bg-alert-red', label: 'Alert Red', gradType: 'linear', gradStart: '#DC2626', gradMid: '#7F1D1D', gradEnd: '#0A0A0C', gradAngle: 120, texture: 'dots', vignette: 52 },
  { id: 'bg-cyber-indigo', label: 'Cyber Indigo', gradType: 'linear', gradStart: '#4F46E5', gradMid: '#1E1B4B', gradEnd: '#090D16', gradAngle: 135, texture: 'grid', vignette: 38 },
  { id: 'bg-emerald-dark', label: 'Tech Emerald', gradType: 'linear', gradStart: '#059669', gradMid: '#064E3B', gradEnd: '#07110D', gradAngle: 135, texture: 'grid', vignette: 40 },
  { id: 'bg-vs-split', label: 'VS Red/Blue', gradType: 'linear', gradStart: '#B91C1C', gradMid: '#111827', gradEnd: '#1D4ED8', gradAngle: 0, texture: 'dots', vignette: 44 },
  { id: 'bg-purple-stage', label: 'Studio Violet', gradType: 'radial', gradStart: '#7E22CE', gradMid: '#2E1065', gradEnd: '#09070F', gradAngle: 135, texture: 'noise', vignette: 46 },
  { id: 'bg-clean-obsidian', label: 'Obsidian', gradType: 'linear', gradStart: '#27272A', gradMid: '#18181B', gradEnd: '#09090B', gradAngle: 145, texture: 'noise', vignette: 35 }
];

/** Unified Lucide-style inline SVG icon registry (stroke 1.75) */
const ICON_PATHS = {
  menu: '<line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="18" x2="20" y2="18"/>',
  undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
  redo: '<path d="m15 14 5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/>',
  minus: '<line x1="5" y1="12" x2="19" y2="12"/>',
  plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
  grid: '<rect x="3" y="3" width="18" height="18" rx="2"/><line x1="9" y1="3" x2="9" y2="21"/><line x1="15" y1="3" x2="15" y2="21"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="3" y1="15" x2="21" y2="15"/>',
  columns: '<rect x="3" y="4" width="18" height="16" rx="2"/><line x1="12" y1="4" x2="12" y2="20"/>',
  'play-square': '<rect x="3" y="5" width="18" height="14" rx="3"/><polygon points="10,9 16,12 10,15" fill="currentColor" stroke="none"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>',
  moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
  'more-vertical': '<circle cx="12" cy="5" r="1.3" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.3" fill="currentColor" stroke="none"/><circle cx="12" cy="19" r="1.3" fill="currentColor" stroke="none"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
  'layout-template': '<rect x="3" y="3" width="18" height="7" rx="1"/><rect x="3" y="14" width="9" height="7" rx="1"/><rect x="16" y="14" width="5" height="7" rx="1"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>',
  type: '<polyline points="4 7 4 4 20 4 20 7"/><line x1="9" y1="20" x2="15" y2="20"/><line x1="12" y1="4" x2="12" y2="20"/>',
  'edit-3': '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z"/>',
  palette: '<circle cx="13.5" cy="6.5" r="1" fill="currentColor" stroke="none"/><circle cx="17.5" cy="10.5" r="1" fill="currentColor" stroke="none"/><circle cx="8.5" cy="7.5" r="1" fill="currentColor" stroke="none"/><circle cx="6.5" cy="12.5" r="1" fill="currentColor" stroke="none"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.9 0 1.6-.7 1.6-1.6 0-.4-.2-.8-.4-1.1-.3-.3-.4-.7-.4-1.1 0-.9.7-1.6 1.6-1.6H16c3.3 0 6-2.7 6-6 0-4.9-4.5-8.6-10-8.6Z"/>',
  sparkles: '<path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"/>',
  layers: '<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>',
  bookmark: '<path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16Z"/>',
  'chevron-left': '<polyline points="15 18 9 12 15 6"/>',
  'chevron-right': '<polyline points="9 18 15 12 9 6"/>',
  'chevron-up': '<polyline points="18 15 12 9 6 15"/>',
  'chevron-down': '<polyline points="6 9 12 15 18 9"/>',
  x: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
  'image-plus': '<rect x="3" y="5" width="16" height="14" rx="2"/><circle cx="8.5" cy="10" r="1.5"/><path d="m19 15-4.5-4.5L5 19"/><line x1="20" y1="3" x2="20" y2="9"/><line x1="17" y1="6" x2="23" y2="6"/>',
  image: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="10" r="1.5"/><path d="m21 15-5-5L5 19"/>',
  'arrow-up': '<line x1="12" y1="19" x2="12" y2="5"/><polyline points="5 12 12 5 19 12"/>',
  'arrow-down': '<line x1="12" y1="5" x2="12" y2="19"/><polyline points="19 12 12 19 5 12"/>',
  'align-center-h': '<line x1="12" y1="3" x2="12" y2="21"/><rect x="5" y="7" width="14" height="4" rx="1"/><rect x="7" y="14" width="10" height="4" rx="1"/>',
  'align-center-v': '<line x1="3" y1="12" x2="21" y2="12"/><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="7" width="4" height="10" rx="1"/>',
  'align-left': '<line x1="4" y1="3" x2="4" y2="21"/><rect x="8" y="6" width="12" height="4" rx="1"/><rect x="8" y="14" width="8" height="4" rx="1"/>',
  'align-right': '<line x1="20" y1="3" x2="20" y2="21"/><rect x="4" y="6" width="12" height="4" rx="1"/><rect x="8" y="14" width="8" height="4" rx="1"/>',
  'align-top': '<line x1="3" y1="4" x2="21" y2="4"/><rect x="6" y="8" width="4" height="12" rx="1"/><rect x="14" y="8" width="4" height="8" rx="1"/>',
  'align-bottom': '<line x1="3" y1="20" x2="21" y2="20"/><rect x="6" y="4" width="4" height="12" rx="1"/><rect x="14" y="8" width="4" height="8" rx="1"/>',
  'flip-h': '<path d="m8 6-5 6 5 6V6Z"/><path d="m16 6 5 6-5 6V6Z"/><line x1="12" y1="3" x2="12" y2="21"/>',
  'flip-v': '<path d="m6 8 6-5 6 5H6Z"/><path d="m6 16 6 5 6-5H6Z"/><line x1="3" y1="12" x2="21" y2="12"/>',
  copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  unlock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.6-1.7"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
  'eye-off': '<path d="m9.9 4.24A9.12 9.12 0 0 1 12 4c6.5 0 10 8 10 8a17.6 17.6 0 0 1-2.6 3.7"/><path d="M6.6 6.6A17.7 17.7 0 0 0 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6"/><line x1="2" y1="2" x2="22" y2="22"/>',
  trash: '<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>',
  clock: '<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/>',
  magnet: '<path d="m6 15-4-4 6.7-6.7a7.5 7.5 0 0 1 10.6 10.6L12.6 21.6l-4-4 6.4-6.4a2 2 0 0 0-2.8-2.8L6 15Z"/>',
  maximize: '<polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/>',
  sliders: '<line x1="4" y1="7" x2="20" y2="7"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="17" x2="20" y2="17"/><circle cx="9" cy="7" r="2" fill="var(--bg-surface)"/><circle cx="15" cy="12" r="2" fill="var(--bg-surface)"/><circle cx="10" cy="17" r="2" fill="var(--bg-surface)"/>',
  'help-circle': '<circle cx="12" cy="12" r="9"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 2.5-3 4"/><circle cx="12" cy="17.5" r="0.8" fill="currentColor" stroke="none"/>',
  'grip-vertical': '<circle cx="9" cy="6" r="1" fill="currentColor" stroke="none"/><circle cx="15" cy="6" r="1" fill="currentColor" stroke="none"/><circle cx="9" cy="12" r="1" fill="currentColor" stroke="none"/><circle cx="15" cy="12" r="1" fill="currentColor" stroke="none"/><circle cx="9" cy="18" r="1" fill="currentColor" stroke="none"/><circle cx="15" cy="18" r="1" fill="currentColor" stroke="none"/>',
  check: '<polyline points="20 6 9 17 4 12"/>',
  'alert-triangle': '<path d="m21.7 18-8-14a2 2 0 0 0-3.4 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.7-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><circle cx="12" cy="17" r="0.7" fill="currentColor" stroke="none"/>',
  'refresh-cw': '<path d="M3 12a9 9 0 0 1 15-6.7L21 8"/><polyline points="21 3 21 8 16 8"/><path d="M21 12a9 9 0 0 1-15 6.7L3 16"/><polyline points="3 21 3 16 8 16"/>',
  'folder-open': '<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>',
  save: '<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2Z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/>',
  'rotate-cw': '<path d="M21 12a9 9 0 1 1-2.6-6.4L21 8"/><polyline points="21 3 21 8 16 8"/>',
  'file-json': '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><polyline points="14 2 14 8 20 8"/>',
  zap: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
  shapes: '<path d="M8.3 10a.7.7 0 0 1-.62-1.02L11.4 3a.7.7 0 0 1 1.24 0l3.7 5.98a.7.7 0 0 1-.62 1.02Z"/><rect x="3" y="14" width="7" height="7" rx="1"/><circle cx="17.5" cy="17.5" r="3.5"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3.6 9h16.8M3.6 15h16.8M12 3a13 13 0 0 1 0 18M12 3a13 13 0 0 0 0 18"/>',
  monitor: '<rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/>',
  smartphone: '<rect x="6" y="2" width="12" height="20" rx="2"/><line x1="12" y1="18" x2="12.01" y2="18"/>'
};

/** Return inline SVG string for UI icons */
export function getIconSvg(name) {
  const body = ICON_PATHS[name] || ICON_PATHS.sparkles;
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}

/** Populate all static [data-icon] slots inside a root node */
export function hydrateIcons(root = document) {
  root.querySelectorAll('[data-icon]').forEach((el) => {
    const name = el.getAttribute('data-icon');
    if (name) el.innerHTML = getIconSvg(name);
  });
}

/* =========================================================
   VECTOR ELEMENT LIBRARY (Editable Text + Thickness + Ornaments)
   Centered coordinate system: (-w/2, -h/2) to (+w/2, +h/2)
   ========================================================= */

function escapeXml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function drawRoundedRectPath(ctx, x, y, w, h, r) {
  const rad = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function drawBadgeLabel(ctx, w, h, label, bg, fg, style = 'pill', opts = {}) {
  if (style === 'skew') {
    ctx.beginPath();
    ctx.moveTo(-w * 0.44, -h * 0.44);
    ctx.lineTo(w * 0.5, -h * 0.44);
    ctx.lineTo(w * 0.44, h * 0.44);
    ctx.lineTo(-w * 0.5, h * 0.44);
    ctx.closePath();
  } else if (style === 'starburst') {
    const spikes = 14;
    const outerR = Math.min(w, h) * 0.48;
    const innerR = outerR * 0.74;
    ctx.beginPath();
    for (let i = 0; i < spikes * 2; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = (i * Math.PI) / spikes - Math.PI / 2;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  } else if (style === 'strip') {
    drawRoundedRectPath(ctx, -w / 2, -h / 2, w, h, h * 0.5);
  } else {
    drawRoundedRectPath(ctx, -w / 2, -h / 2, w, h, h * 0.28);
  }

  ctx.fillStyle = bg;
  ctx.fill();

  const lw = opts.thickness !== undefined ? Math.max(0, Number(opts.thickness)) : Math.max(2, h * 0.055);
  if (lw > 0) {
    ctx.lineWidth = lw;
    ctx.strokeStyle = opts.borderColor || 'rgba(255,255,255,0.9)';
    ctx.stroke();
  }

  const text = String(label ?? '').trim();
  if (!text) return;

  ctx.fillStyle = fg;
  const maxTextW = w * (style === 'starburst' ? 0.60 : style === 'skew' ? 0.76 : style === 'strip' ? 0.88 : 0.84);
  let fSize = Math.round(h * (style === 'starburst' ? 0.31 : style === 'strip' ? 0.45 : 0.44));
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const fontFam = "'Montserrat', 'Baloo Bhaina 2', 'Noto Sans Odia', 'Noto Sans Devanagari', sans-serif";
  ctx.font = `900 ${fSize}px ${fontFam}`;
  while (fSize > 11 && ctx.measureText(text).width > maxTextW) {
    fSize -= 2;
    ctx.font = `900 ${fSize}px ${fontFam}`;
  }
  ctx.fillText(text, 0, style === 'starburst' ? 2 : 1);
}

export const ELEMENT_CATEGORIES = [
  { id: 'all', labelKey: 'cat_all' },
  { id: 'ornaments', labelKey: 'cat_ornaments' },
  { id: 'arrows', labelKey: 'cat_arrows' },
  { id: 'badges', labelKey: 'cat_badges' },
  { id: 'shapes', labelKey: 'cat_shapes' },
  { id: 'flares', labelKey: 'cat_flares' },
  { id: 'frames', labelKey: 'cat_frames' }
];

export const ELEMENTS = [
  /* ---------- ORNAMENTS (Devotional / Poster Flourishes) ---------- */
  {
    id: 'ornament-swish-pair',
    category: 'ornaments',
    label: 'Side Swish',
    defaultW: 480,
    defaultH: 52,
    defaultFill: '#FFE500',
    defaultAccent: '#FFFFFF',
    hasThickness: true,
    defaultThickness: 6,
    previewSvg: (f, a) => `<svg viewBox="0 0 120 40"><path d="M8 20h28M84 20h28" stroke="${f}" stroke-width="6" stroke-linecap="round"/><polygon points="44,20 36,12 39,20 36,28" fill="${a}"/><polygon points="76,20 84,12 81,20 84,28" fill="${a}"/><circle cx="14" cy="20" r="3" fill="${a}"/><circle cx="106" cy="20" r="3" fill="${a}"/></svg>`,
    draw: (ctx, w, h, f, a, opts = {}) => {
      const lw = Math.max(2, Number(opts.thickness ?? 6));
      const innerGap = w * 0.28;
      ctx.strokeStyle = f;
      ctx.lineWidth = lw;
      ctx.lineCap = 'round';
      // Left & right tapered swishes
      [-1, 1].forEach((dir) => {
        ctx.beginPath();
        ctx.moveTo(dir * innerGap, 0);
        ctx.lineTo(dir * w * 0.48, 0);
        ctx.stroke();

        // Pointed chevron tips next to word
        ctx.fillStyle = a;
        ctx.beginPath();
        ctx.moveTo(dir * (innerGap - w * 0.045), 0);
        ctx.lineTo(dir * (innerGap + w * 0.015), -h * 0.34);
        ctx.lineTo(dir * (innerGap + w * 0.002), 0);
        ctx.lineTo(dir * (innerGap + w * 0.015), h * 0.34);
        ctx.closePath();
        ctx.fill();

        // Outer small glowing diamond
        const dx = dir * w * 0.45;
        const dr = Math.min(h * 0.22, lw * 1.45);
        ctx.beginPath();
        ctx.moveTo(dx, -dr);
        ctx.lineTo(dx + dr, 0);
        ctx.lineTo(dx, dr);
        ctx.lineTo(dx - dr, 0);
        ctx.closePath();
        ctx.fill();
      });
    }
  },
  {
    id: 'ornament-divider-diamond',
    category: 'ornaments',
    label: 'Gold Divider',
    defaultW: 520,
    defaultH: 36,
    defaultFill: '#FFE500',
    defaultAccent: '#FFFFFF',
    hasThickness: true,
    defaultThickness: 4,
    previewSvg: (f, a) => `<svg viewBox="0 0 120 30"><line x1="6" y1="15" x2="114" y2="15" stroke="${f}" stroke-width="4" stroke-linecap="round"/><polygon points="60,4 70,15 60,26 50,15" fill="${a}" stroke="${f}" stroke-width="2.5"/></svg>`,
    draw: (ctx, w, h, f, a, opts = {}) => {
      const lw = Math.max(1.5, Number(opts.thickness ?? 4));
      const grad = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
      grad.addColorStop(0, 'rgba(255,255,255,0)');
      grad.addColorStop(0.25, f);
      grad.addColorStop(0.5, a);
      grad.addColorStop(0.75, f);
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(-w * 0.49, 0);
      ctx.lineTo(w * 0.49, 0);
      ctx.stroke();

      const dr = Math.min(h * 0.42, w * 0.045);
      ctx.fillStyle = a;
      ctx.strokeStyle = f;
      ctx.lineWidth = Math.max(1.5, lw * 0.65);
      ctx.beginPath();
      ctx.moveTo(0, -dr);
      ctx.lineTo(dr * 1.15, 0);
      ctx.lineTo(0, dr);
      ctx.lineTo(-dr * 1.15, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  },
  {
    id: 'ornament-crown-arch',
    category: 'ornaments',
    label: 'Arch Accent',
    defaultW: 320,
    defaultH: 56,
    defaultFill: '#F59E0B',
    defaultAccent: '#FFFBEB',
    hasThickness: true,
    defaultThickness: 5,
    previewSvg: (f, a) => `<svg viewBox="0 0 120 40"><path d="M12 30 Q60 4 108 30" fill="none" stroke="${f}" stroke-width="5" stroke-linecap="round"/><polygon points="60,4 66,14 60,24 54,14" fill="${a}"/></svg>`,
    draw: (ctx, w, h, f, a, opts = {}) => {
      const lw = Math.max(2, Number(opts.thickness ?? 5));
      ctx.strokeStyle = f;
      ctx.lineWidth = lw;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-w * 0.46, h * 0.30);
      ctx.quadraticCurveTo(0, -h * 0.56, w * 0.46, h * 0.30);
      ctx.stroke();
      const dr = Math.min(h * 0.28, 18);
      ctx.fillStyle = a;
      ctx.beginPath();
      ctx.moveTo(0, -h * 0.48);
      ctx.lineTo(dr * 0.72, -h * 0.48 + dr);
      ctx.lineTo(0, -h * 0.48 + dr * 2);
      ctx.lineTo(-dr * 0.72, -h * 0.48 + dr);
      ctx.closePath();
      ctx.fill();
    }
  },

  /* ---------- ARROWS ---------- */
  {
    id: 'arrow-bold-right',
    category: 'arrows',
    label: 'Bold Arrow',
    defaultW: 220,
    defaultH: 100,
    defaultFill: '#FF2E2E',
    defaultAccent: '#FFFFFF',
    hasThickness: true,
    defaultThickness: 7,
    previewSvg: (f, a) => `<svg viewBox="0 0 120 60"><path d="M8 20h62V6l42 24-42 24V40H8z" fill="${f}" stroke="${a}" stroke-width="5" stroke-linejoin="round"/></svg>`,
    draw: (ctx, w, h, f, a, opts = {}) => {
      ctx.beginPath();
      ctx.moveTo(-w * 0.47, -h * 0.22);
      ctx.lineTo(w * 0.08, -h * 0.22);
      ctx.lineTo(w * 0.08, -h * 0.45);
      ctx.lineTo(w * 0.47, 0);
      ctx.lineTo(w * 0.08, h * 0.45);
      ctx.lineTo(w * 0.08, h * 0.22);
      ctx.lineTo(-w * 0.47, h * 0.22);
      ctx.closePath();
      ctx.fillStyle = f;
      ctx.fill();
      const lw = opts.thickness !== undefined ? Math.max(0, Number(opts.thickness)) : Math.max(3, h * 0.07);
      if (lw > 0) {
        ctx.lineWidth = lw;
        ctx.lineJoin = 'round';
        ctx.strokeStyle = a;
        ctx.stroke();
      }
    }
  },
  {
    id: 'arrow-curve-up',
    category: 'arrows',
    label: 'Curve Arrow',
    defaultW: 220,
    defaultH: 150,
    defaultFill: '#FFE500',
    defaultAccent: '#0B0D12',
    hasThickness: true,
    defaultThickness: 20,
    previewSvg: (f, a) => `<svg viewBox="0 0 120 80"><path d="M12 66 Q40 16 86 24" fill="none" stroke="${a}" stroke-width="18" stroke-linecap="round"/><path d="M12 66 Q40 16 86 24" fill="none" stroke="${f}" stroke-width="11" stroke-linecap="round"/><polygon points="78,6 112,26 76,44" fill="${f}" stroke="${a}" stroke-width="4" stroke-linejoin="round"/></svg>`,
    draw: (ctx, w, h, f, a, opts = {}) => {
      const shaft = Math.max(6, Number(opts.thickness ?? Math.max(12, h * 0.14)));
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const drawArc = (stroke, lw) => {
        ctx.beginPath();
        ctx.moveTo(-w * 0.42, h * 0.36);
        ctx.quadraticCurveTo(-w * 0.14, -h * 0.34, w * 0.24, -h * 0.20);
        ctx.strokeStyle = stroke;
        ctx.lineWidth = lw;
        ctx.stroke();
      };
      drawArc(a, shaft + 8);
      drawArc(f, shaft);
      ctx.beginPath();
      ctx.moveTo(w * 0.15, -h * 0.42);
      ctx.lineTo(w * 0.46, -h * 0.14);
      ctx.lineTo(w * 0.11, h * 0.06);
      ctx.closePath();
      ctx.fillStyle = f;
      ctx.fill();
      ctx.lineWidth = Math.max(3, shaft * 0.28);
      ctx.strokeStyle = a;
      ctx.stroke();
    }
  },
  {
    id: 'arrow-double-chevron',
    category: 'arrows',
    label: 'Chevrons',
    defaultW: 160,
    defaultH: 100,
    defaultFill: '#00E5FF',
    defaultAccent: '#0B0D12',
    hasThickness: true,
    defaultThickness: 14,
    previewSvg: (f) => `<svg viewBox="0 0 100 60"><path d="M18 10l24 20-24 20M52 10l24 20-24 20" fill="none" stroke="${f}" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    draw: (ctx, w, h, f, a, opts = {}) => {
      const lw = Math.max(5, Number(opts.thickness ?? Math.max(10, h * 0.15)));
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const renderPair = (col, strokeW) => {
        ctx.strokeStyle = col;
        ctx.lineWidth = strokeW;
        [-0.22, 0.10].forEach((offset) => {
          ctx.beginPath();
          ctx.moveTo(w * offset - w * 0.12, -h * 0.34);
          ctx.lineTo(w * offset + w * 0.14, 0);
          ctx.lineTo(w * offset - w * 0.12, h * 0.34);
          ctx.stroke();
        });
      };
      renderPair(a, lw + 8);
      renderPair(f, lw);
    }
  },

  /* ---------- EDITABLE BADGES ---------- */
  {
    id: 'badge-part1',
    category: 'badges',
    label: 'PART 1',
    defaultW: 200,
    defaultH: 76,
    defaultFill: '#DC2626',
    defaultAccent: '#FFFFFF',
    hasText: true,
    defaultText: 'PART 1',
    hasThickness: true,
    defaultThickness: 4,
    previewSvg: (f, a, opts = {}) => {
      const txt = escapeXml(opts.badgeText || 'PART 1');
      return `<svg viewBox="0 0 120 48"><path d="M10 6h104l-6 36H4z" fill="${f}" stroke="${a}" stroke-width="3"/><text x="60" y="30" text-anchor="middle" fill="${a}" font-family="Montserrat,Noto Sans Odia,sans-serif" font-weight="900" font-size="18">${txt}</text></svg>`;
    },
    draw: (ctx, w, h, f, a, opts = {}) =>
      drawBadgeLabel(ctx, w, h, opts.badgeText || 'PART 1', f, a, 'skew', { ...opts, borderColor: a })
  },
  {
    id: 'badge-live',
    category: 'badges',
    label: 'LIVE',
    defaultW: 168,
    defaultH: 66,
    defaultFill: '#EF4444',
    defaultAccent: '#FFFFFF',
    hasText: true,
    defaultText: 'LIVE',
    hasThickness: true,
    defaultThickness: 4,
    previewSvg: (f, a, opts = {}) => {
      const txt = escapeXml(opts.badgeText || 'LIVE');
      return `<svg viewBox="0 0 110 46"><rect x="4" y="4" width="102" height="38" rx="12" fill="${f}" stroke="${a}" stroke-width="3"/><circle cx="24" cy="23" r="6" fill="${a}"/><text x="64" y="29" text-anchor="middle" fill="${a}" font-family="Montserrat,Noto Sans Odia,sans-serif" font-weight="900" font-size="17">${txt}</text></svg>`;
    },
    draw: (ctx, w, h, f, a, opts = {}) => {
      drawRoundedRectPath(ctx, -w / 2, -h / 2, w, h, h * 0.28);
      ctx.fillStyle = f;
      ctx.fill();
      const lw = opts.thickness !== undefined ? Math.max(0, Number(opts.thickness)) : Math.max(2, h * 0.06);
      if (lw > 0) {
        ctx.lineWidth = lw;
        ctx.strokeStyle = a;
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(-w * 0.30, 0, h * 0.14, 0, Math.PI * 2);
      ctx.fillStyle = a;
      ctx.fill();

      const text = String(opts.badgeText || 'LIVE').trim();
      if (!text) return;
      ctx.fillStyle = a;
      let fSize = Math.round(h * 0.44);
      const maxTextW = w * 0.56;
      const fontFam = "'Montserrat', 'Baloo Bhaina 2', 'Noto Sans Odia', sans-serif";
      ctx.font = `900 ${fSize}px ${fontFam}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      while (fSize > 11 && ctx.measureText(text).width > maxTextW) {
        fSize -= 2;
        ctx.font = `900 ${fSize}px ${fontFam}`;
      }
      ctx.fillText(text, w * 0.10, 1);
    }
  },
  {
    id: 'badge-vs',
    category: 'badges',
    label: 'VS Burst',
    defaultW: 160,
    defaultH: 160,
    defaultFill: '#F59E0B',
    defaultAccent: '#0B0D12',
    hasText: true,
    defaultText: 'VS',
    hasThickness: true,
    defaultThickness: 6,
    previewSvg: (f, a, opts = {}) => {
      const txt = escapeXml(opts.badgeText || 'VS');
      return `<svg viewBox="0 0 100 100"><polygon points="50,4 61,20 79,14 78,33 95,41 84,56 91,74 72,76 66,94 50,83 34,94 28,76 9,74 16,56 5,41 22,33 21,14 39,20" fill="${f}" stroke="#fff" stroke-width="4"/><text x="50" y="59" text-anchor="middle" fill="${a}" font-family="Montserrat,sans-serif" font-weight="900" font-size="28">${txt}</text></svg>`;
    },
    draw: (ctx, w, h, f, a, opts = {}) =>
      drawBadgeLabel(ctx, w, h, opts.badgeText || 'VS', f, a, 'starburst', opts)
  },
  {
    id: 'badge-satya',
    category: 'badges',
    label: 'ସତ୍ୟ!',
    defaultW: 196,
    defaultH: 78,
    defaultFill: '#FFE500',
    defaultAccent: '#0B0D12',
    hasText: true,
    defaultText: 'ସତ୍ୟ!',
    hasThickness: true,
    defaultThickness: 4,
    previewSvg: (f, a, opts = {}) => {
      const txt = escapeXml(opts.badgeText || 'ସତ୍ୟ!');
      return `<svg viewBox="0 0 120 48"><rect x="4" y="4" width="112" height="40" rx="14" fill="${f}" stroke="#0B0D12" stroke-width="3"/><text x="60" y="31" text-anchor="middle" fill="${a}" font-family="Noto Sans Odia,sans-serif" font-weight="900" font-size="20">${txt}</text></svg>`;
    },
    draw: (ctx, w, h, f, a, opts = {}) =>
      drawBadgeLabel(ctx, w, h, opts.badgeText || 'ସତ୍ୟ!', f, a, 'pill', { ...opts, borderColor: a })
  },
  {
    id: 'badge-new',
    category: 'badges',
    label: 'NEW',
    defaultW: 152,
    defaultH: 64,
    defaultFill: '#10B981',
    defaultAccent: '#0B0D12',
    hasText: true,
    defaultText: 'NEW',
    hasThickness: true,
    defaultThickness: 4,
    previewSvg: (f, a, opts = {}) => {
      const txt = escapeXml(opts.badgeText || 'NEW');
      return `<svg viewBox="0 0 100 44"><rect x="4" y="4" width="92" height="36" rx="12" fill="${f}" stroke="#fff" stroke-width="3"/><text x="50" y="29" text-anchor="middle" fill="${a}" font-family="Montserrat,sans-serif" font-weight="900" font-size="18">${txt}</text></svg>`;
    },
    draw: (ctx, w, h, f, a, opts = {}) =>
      drawBadgeLabel(ctx, w, h, opts.badgeText || 'NEW', f, a, 'pill', opts)
  },
  {
    id: 'badge-4k',
    category: 'badges',
    label: '4K HD',
    defaultW: 144,
    defaultH: 62,
    defaultFill: '#18181B',
    defaultAccent: '#FFE500',
    hasText: true,
    defaultText: '4K HD',
    hasThickness: true,
    defaultThickness: 5,
    previewSvg: (f, a, opts = {}) => {
      const txt = escapeXml(opts.badgeText || '4K HD');
      return `<svg viewBox="0 0 100 44"><rect x="4" y="4" width="92" height="36" rx="8" fill="${f}" stroke="${a}" stroke-width="4"/><text x="50" y="29" text-anchor="middle" fill="${a}" font-family="Montserrat,sans-serif" font-weight="900" font-size="18">${txt}</text></svg>`;
    },
    draw: (ctx, w, h, f, a, opts = {}) =>
      drawBadgeLabel(ctx, w, h, opts.badgeText || '4K HD', f, a, 'pill', { ...opts, borderColor: a })
  },
  {
    id: 'badge-presents',
    category: 'badges',
    label: 'Channel Strip',
    defaultW: 340,
    defaultH: 50,
    defaultFill: '#B91C1C',
    defaultAccent: '#FFFFFF',
    hasText: true,
    defaultText: 'PRESENTS • puraankathaOdisha',
    hasThickness: true,
    defaultThickness: 3,
    previewSvg: (f, a, opts = {}) => {
      const txt = escapeXml(opts.badgeText || 'YOUR CHANNEL');
      return `<svg viewBox="0 0 140 36"><rect x="4" y="6" width="132" height="24" rx="12" fill="${f}" stroke="#FFE500" stroke-width="2.5"/><text x="70" y="22" text-anchor="middle" fill="${a}" font-family="Montserrat,sans-serif" font-weight="800" font-size="11">${txt}</text></svg>`;
    },
    draw: (ctx, w, h, f, a, opts = {}) =>
      drawBadgeLabel(ctx, w, h, opts.badgeText || 'PRESENTS • YOUR CHANNEL', f, a, 'strip', { ...opts, borderColor: '#FFE500' })
  },

  /* ---------- HIGHLIGHT SHAPES ---------- */
  {
    id: 'shape-circle-ring',
    category: 'shapes',
    label: 'Focus Ring',
    defaultW: 220,
    defaultH: 220,
    defaultFill: '#FF2E2E',
    defaultAccent: '#FFFFFF',
    hasThickness: true,
    defaultThickness: 16,
    previewSvg: (f) => `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="38" fill="none" stroke="${f}" stroke-width="9"/></svg>`,
    draw: (ctx, w, h, f, _a, opts = {}) => {
      const lw = Math.max(2, Number(opts.thickness ?? Math.max(8, Math.min(w, h) * 0.08)));
      ctx.beginPath();
      ctx.ellipse(0, 0, Math.max(4, w * 0.44 - lw * 0.2), Math.max(4, h * 0.44 - lw * 0.2), 0, 0, Math.PI * 2);
      ctx.strokeStyle = f;
      ctx.lineWidth = lw;
      ctx.stroke();
    }
  },
  {
    id: 'shape-burst',
    category: 'shapes',
    label: 'Starburst',
    defaultW: 240,
    defaultH: 240,
    defaultFill: '#FFE500',
    defaultAccent: '#DC2626',
    hasThickness: true,
    defaultThickness: 5,
    previewSvg: (f, a) => `<svg viewBox="0 0 100 100"><polygon points="50,2 60,22 81,12 76,34 98,38 82,53 94,72 72,72 70,94 50,82 30,94 28,72 6,72 18,53 2,38 24,34 19,12 40,22" fill="${f}" stroke="${a}" stroke-width="3"/></svg>`,
    draw: (ctx, w, h, f, a, opts = {}) => {
      const spikes = 12;
      const rx = w * 0.48;
      const ry = h * 0.48;
      ctx.beginPath();
      for (let i = 0; i < spikes * 2; i++) {
        const scale = i % 2 === 0 ? 1 : 0.62;
        const ang = (i * Math.PI) / spikes - Math.PI / 2;
        const px = Math.cos(ang) * rx * scale;
        const py = Math.sin(ang) * ry * scale;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = f;
      ctx.fill();
      const lw = opts.thickness !== undefined ? Math.max(0, Number(opts.thickness)) : Math.max(2, Math.min(w, h) * 0.025);
      if (lw > 0) {
        ctx.lineWidth = lw;
        ctx.strokeStyle = a;
        ctx.stroke();
      }
    }
  },
  {
    id: 'shape-slash-bar',
    category: 'shapes',
    label: 'Slash Strip',
    defaultW: 520,
    defaultH: 96,
    defaultFill: '#DC2626',
    defaultAccent: '#FFE500',
    hasThickness: true,
    defaultThickness: 8,
    previewSvg: (f, a) => `<svg viewBox="0 0 120 40"><polygon points="10,4 118,4 108,36 2,36" fill="${f}"/><line x1="8" y1="36" x2="108" y2="36" stroke="${a}" stroke-width="4"/></svg>`,
    draw: (ctx, w, h, f, a, opts = {}) => {
      ctx.beginPath();
      ctx.moveTo(-w * 0.45, -h * 0.45);
      ctx.lineTo(w * 0.5, -h * 0.45);
      ctx.lineTo(w * 0.45, h * 0.45);
      ctx.lineTo(-w * 0.5, h * 0.45);
      ctx.closePath();
      ctx.fillStyle = f;
      ctx.fill();
      const lw = opts.thickness !== undefined ? Math.max(0, Number(opts.thickness)) : Math.max(4, h * 0.1);
      if (lw > 0) {
        ctx.beginPath();
        ctx.moveTo(-w * 0.5, h * 0.45);
        ctx.lineTo(w * 0.45, h * 0.45);
        ctx.lineWidth = lw;
        ctx.strokeStyle = a;
        ctx.stroke();
      }
    }
  },

  /* ---------- LIGHT FLARES & SPARKLES ---------- */
  {
    id: 'flare-sun-orb',
    category: 'flares',
    label: 'Glow Orb',
    defaultW: 420,
    defaultH: 420,
    defaultFill: '#F59E0B',
    defaultAccent: '#FFFBEB',
    previewSvg: (f, a) => `<svg viewBox="0 0 100 100"><defs><radialGradient id="fg1"><stop offset="0%" stop-color="${a}"/><stop offset="45%" stop-color="${f}" stop-opacity="0.75"/><stop offset="100%" stop-color="${f}" stop-opacity="0"/></radialGradient></defs><circle cx="50" cy="50" r="46" fill="url(#fg1)"/></svg>`,
    draw: (ctx, w, h, f, a) => {
      const r = Math.max(w, h) / 2;
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
      g.addColorStop(0, a);
      g.addColorStop(0.28, f);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  },
  {
    id: 'flare-divine-rays',
    category: 'flares',
    label: 'Divine Rays',
    defaultW: 520,
    defaultH: 520,
    defaultFill: '#FFE500',
    defaultAccent: '#FFFFFF',
    previewSvg: (f) => `<svg viewBox="0 0 100 100"><g fill="${f}" opacity="0.85"><polygon points="50,50 43,4 57,4"/><polygon points="50,50 96,43 96,57"/><polygon points="50,50 43,96 57,96"/><polygon points="50,50 4,43 4,57"/><polygon points="50,50 78,12 88,22"/><polygon points="50,50 12,12 22,22"/></g></svg>`,
    draw: (ctx, w, h, f, a) => {
      const r = Math.min(w, h) * 0.49;
      const rays = 16;
      for (let i = 0; i < rays; i++) {
        const ang = (i * Math.PI * 2) / rays;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, r, ang - 0.08, ang + 0.08);
        ctx.closePath();
        const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
        grad.addColorStop(0, a);
        grad.addColorStop(0.35, f);
        grad.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = grad;
        ctx.fill();
      }
    }
  },
  {
    id: 'flare-sparkle',
    category: 'flares',
    label: 'Sparkle',
    defaultW: 160,
    defaultH: 160,
    defaultFill: '#FFFFFF',
    defaultAccent: '#FFE500',
    hasThickness: true,
    defaultThickness: 4,
    previewSvg: (f, a) => `<svg viewBox="0 0 100 100"><path d="M50 4 C54 38 62 46 96 50 C62 54 54 62 50 96 C46 62 38 54 4 50 C38 46 46 38 50 4Z" fill="${f}" stroke="${a}" stroke-width="3"/></svg>`,
    draw: (ctx, w, h, f, a, opts = {}) => {
      const rx = w * 0.48;
      const ry = h * 0.48;
      const k = 0.14;
      ctx.beginPath();
      ctx.moveTo(0, -ry);
      ctx.quadraticCurveTo(rx * k, -ry * k, rx, 0);
      ctx.quadraticCurveTo(rx * k, ry * k, 0, ry);
      ctx.quadraticCurveTo(-rx * k, ry * k, -rx, 0);
      ctx.quadraticCurveTo(-rx * k, -ry * k, 0, -ry);
      ctx.closePath();
      ctx.fillStyle = f;
      ctx.fill();
      const lw = opts.thickness !== undefined ? Math.max(0, Number(opts.thickness)) : Math.max(2, Math.min(w, h) * 0.03);
      if (lw > 0) {
        ctx.lineWidth = lw;
        ctx.strokeStyle = a;
        ctx.stroke();
      }
    }
  },

  /* ---------- FRAMES ---------- */
  {
    id: 'frame-glow-border',
    category: 'frames',
    label: 'Glow Frame',
    defaultW: 1244,
    defaultH: 684,
    defaultFill: '#FFE500',
    defaultAccent: '#FF6B00',
    hasThickness: true,
    defaultThickness: 14,
    previewSvg: (f) => `<svg viewBox="0 0 120 70"><rect x="5" y="5" width="110" height="60" rx="5" fill="none" stroke="${f}" stroke-width="6"/></svg>`,
    draw: (ctx, w, h, f, _a, opts = {}) => {
      const lw = Math.max(2, Number(opts.thickness ?? Math.max(8, Math.min(w, h) * 0.022)));
      drawRoundedRectPath(ctx, -w / 2 + lw / 2, -h / 2 + lw / 2, w - lw, h - lw, 16);
      ctx.strokeStyle = f;
      ctx.lineWidth = lw;
      ctx.stroke();
    }
  },
  {
    id: 'frame-corners',
    category: 'frames',
    label: 'Corner Brackets',
    defaultW: 1210,
    defaultH: 650,
    defaultFill: '#00E5FF',
    defaultAccent: '#FFFFFF',
    hasThickness: true,
    defaultThickness: 12,
    previewSvg: (f) => `<svg viewBox="0 0 120 70" fill="none" stroke="${f}" stroke-width="6" stroke-linecap="square"><path d="M8 24V8h18M112 24V8H94M8 46v16h18M112 46v16H94"/></svg>`,
    draw: (ctx, w, h, f, _a, opts = {}) => {
      const len = Math.min(w, h) * 0.16;
      const hw = w / 2 - 8;
      const hh = h / 2 - 8;
      const lw = Math.max(2, Number(opts.thickness ?? Math.max(8, Math.min(w, h) * 0.02)));
      ctx.strokeStyle = f;
      ctx.lineWidth = lw;
      ctx.lineCap = 'square';
      const drawCorner = (sx, sy) => {
        ctx.beginPath();
        ctx.moveTo(sx * hw, sy * (hh - len));
        ctx.lineTo(sx * hw, sy * hh);
        ctx.lineTo(sx * (hw - len), sy * hh);
        ctx.stroke();
      };
      drawCorner(-1, -1);
      drawCorner(1, -1);
      drawCorner(-1, 1);
      drawCorner(1, 1);
    }
  }
];

export function getElementById(id) {
  return ELEMENTS.find((el) => el.id === id) || null;
}