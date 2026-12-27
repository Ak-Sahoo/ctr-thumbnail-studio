/* =========================================================
   CTR THUMBNAIL DESIGN STUDIO — UNIFIED CANVAS RENDERER
   Multi-Ratio (16:9 / 9:16 / 1:1), Transparent PNG, Scrim
   Overlay, Odia-Safe Straight & Curved/Arch Text Shaping,
   3D Extrude, Image Edge-Feather & Soft Side Fade, Editable
   Badges, Brand Signature Bar, Optional Series Part Badge
   & Composite Luminance
   ========================================================= */

import { getElementById } from '../data/assets.js';
import { formatPartBadgeText, getLogicalSize } from './state.js';

const imageCache = new Map();
const rimCache = new Map();
const boundsCache = new Map();
const MAX_RIM_CACHE = 12;
const VALID_FADE_SIDES = new Set(['left', 'right', 'top', 'bottom', 'horizontal', 'vertical']);

let noisePatternCanvas = null;
let scratchCanvas = null;
let scratchCtx = null;
let featherCanvas = null;
let featherCtx = null;
let graphemeSegmenter = null;
let onAssetReadyCallback = null;

export function setOnAssetReady(cb) {
  onAssetReadyCallback = typeof cb === 'function' ? cb : null;
}

function getScratchCtx() {
  if (!scratchCtx) {
    scratchCanvas = document.createElement('canvas');
    scratchCanvas.width = 64;
    scratchCanvas.height = 64;
    scratchCtx = scratchCanvas.getContext('2d');
  }
  return scratchCtx;
}

function getFeatherCtx(ow, oh) {
  if (!featherCanvas) {
    featherCanvas = document.createElement('canvas');
    featherCtx = featherCanvas.getContext('2d');
  }
  if (featherCanvas.width !== ow) featherCanvas.width = ow;
  if (featherCanvas.height !== oh) featherCanvas.height = oh;
  featherCtx.setTransform(1, 0, 0, 1, 0, 0);
  featherCtx.globalAlpha = 1;
  featherCtx.globalCompositeOperation = 'source-over';
  if ('filter' in featherCtx) featherCtx.filter = 'none';
  featherCtx.shadowColor = 'transparent';
  featherCtx.shadowBlur = 0;
  featherCtx.shadowOffsetX = 0;
  featherCtx.shadowOffsetY = 0;
  featherCtx.clearRect(0, 0, ow, oh);
  return featherCtx;
}

/** Split text into Unicode grapheme clusters (keeps Odia/Hindi matras & conjuncts intact) */
function splitGraphemes(text) {
  const str = String(text ?? '');
  if (!str) return [];
  if (typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function') {
    try {
      if (!graphemeSegmenter) {
        graphemeSegmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
      }
      const out = [];
      for (const seg of graphemeSegmenter.segment(str)) {
        out.push(seg.segment);
      }
      return out;
    } catch {
      /* fallback below */
    }
  }
  return Array.from(str);
}

function resolveProjectSize(project, options = {}) {
  return getLogicalSize(options.aspectRatio ?? project?.aspectRatio ?? '16:9');
}

function hexToRgba(hex, alpha = 1) {
  let clean = typeof hex === 'string' ? hex.trim().replace('#', '') : '000000';
  if (clean.length === 3) {
    clean = clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2];
  }
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) clean = '000000';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const a = Math.max(0, Math.min(1, Number(alpha) || 0));
  return `rgba(${r}, ${g}, ${b}, ${a.toFixed(3)})`;
}

function roundedRectPath(ctx, x, y, w, h, r) {
  const rad = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

/** Deterministic film-grain noise tile (generated once, zero flicker) */
function getNoiseCanvas() {
  if (noisePatternCanvas) return noisePatternCanvas;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d');
  const imgData = g.createImageData(128, 128);
  let seed = 133791;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < imgData.data.length; i += 4) {
    const v = Math.floor(rand() * 255);
    imgData.data[i] = v;
    imgData.data[i + 1] = v;
    imgData.data[i + 2] = v;
    imgData.data[i + 3] = 16;
  }
  g.putImageData(imgData, 0, 0);
  noisePatternCanvas = c;
  return c;
}

/* ==================== IMAGE LOADING & CACHE ==================== */
function getCachedImage(src) {
  if (!src) return null;
  if (imageCache.has(src)) {
    return imageCache.get(src);
  }
  const img = new Image();
  if (/^https?:\/\//i.test(src) && !src.startsWith(window.location.origin)) {
    img.crossOrigin = 'anonymous';
  }
  const entry = { img, status: 'loading', promise: null };
  entry.promise = new Promise((resolve) => {
    img.onload = () => {
      entry.status = 'ready';
      if (onAssetReadyCallback) onAssetReadyCallback(src);
      resolve(img);
    };
    img.onerror = () => {
      entry.status = 'error';
      resolve(null);
    };
  });
  img.src = src;
  imageCache.set(src, entry);
  return entry;
}

export async function ensureProjectImagesLoaded(project) {
  const urls = new Set();
  if (project?.background?.type === 'image' && project.background.imageSrc) {
    urls.add(project.background.imageSrc);
  }
  (project?.layers || []).forEach((layer) => {
    if (layer.type === 'image' && layer.src) urls.add(layer.src);
  });
  const tasks = [];
  urls.forEach((src) => {
    const entry = getCachedImage(src);
    if (entry && entry.status === 'loading') tasks.push(entry.promise);
  });
  if (tasks.length) await Promise.all(tasks);
}

/** Build a tinted offscreen silhouette for PNG cutout rim-glow outlines */
function getRimSilhouette(src, img, color) {
  const key = `${src.slice(0, 96)}|${src.length}|${color}`;
  if (rimCache.has(key)) return rimCache.get(key);
  const maxEdge = 640;
  const nw = img.naturalWidth || 1;
  const nh = img.naturalHeight || 1;
  const scale = Math.min(1, maxEdge / Math.max(nw, nh));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(nw * scale));
  c.height = Math.max(1, Math.round(nh * scale));
  const g = c.getContext('2d');
  g.drawImage(img, 0, 0, c.width, c.height);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = color;
  g.fillRect(0, 0, c.width, c.height);
  g.globalCompositeOperation = 'source-over';
  if (rimCache.size >= MAX_RIM_CACHE) {
    const oldest = rimCache.keys().next().value;
    rimCache.delete(oldest);
  }
  rimCache.set(key, c);
  return c;
}

/* ==================== FILTER & WARMTH HELPERS ==================== */
function buildFilterString(obj = {}) {
  const b = Number(obj.brightness ?? 100);
  const c = Number(obj.contrast ?? 100);
  const s = Number(obj.saturation ?? 100);
  const bl = Number(obj.blur ?? 0);
  const parts = [];
  if (b !== 100) parts.push(`brightness(${b}%)`);
  if (c !== 100) parts.push(`contrast(${c}%)`);
  if (s !== 100) parts.push(`saturate(${s}%)`);
  if (bl > 0) parts.push(`blur(${bl}px)`);
  return parts.length ? parts.join(' ') : 'none';
}

function drawWarmthOverlay(ctx, x, y, w, h, warmth = 0) {
  const val = Number(warmth) || 0;
  if (Math.abs(val) < 1) return;
  ctx.save();
  ctx.globalCompositeOperation = val > 0 ? 'soft-light' : 'color';
  ctx.fillStyle = val > 0
    ? `rgba(255, 145, 30, ${Math.min(0.42, Math.abs(val) / 140)})`
    : `rgba(56, 189, 248, ${Math.min(0.32, Math.abs(val) / 160)})`;
  ctx.fillRect(x, y, w, h);
  ctx.restore();
}

/* ==================== TEXT-ZONE READABILITY SCRIM ==================== */
function drawScrimOverlay(ctx, bg, logW, logH) {
  if (!bg.scrimEnabled) return;
  const opacity = Math.max(0, Math.min(0.95, Number(bg.scrimOpacity ?? 0.56)));
  if (opacity <= 0.01) return;

  const col = bg.scrimColor || '#120502';
  const side = bg.scrimSide || 'right';

  ctx.save();
  if (side === 'full') {
    ctx.fillStyle = hexToRgba(col, opacity);
    ctx.fillRect(0, 0, logW, logH);
    ctx.restore();
    return;
  }

  let grad;
  if (side === 'right') {
    grad = ctx.createLinearGradient(logW * 0.28, 0, logW, 0);
    grad.addColorStop(0, hexToRgba(col, 0));
    grad.addColorStop(0.5, hexToRgba(col, opacity * 0.68));
    grad.addColorStop(1, hexToRgba(col, opacity));
  } else if (side === 'left') {
    grad = ctx.createLinearGradient(logW * 0.72, 0, 0, 0);
    grad.addColorStop(0, hexToRgba(col, 0));
    grad.addColorStop(0.5, hexToRgba(col, opacity * 0.68));
    grad.addColorStop(1, hexToRgba(col, opacity));
  } else if (side === 'bottom') {
    grad = ctx.createLinearGradient(0, logH * 0.28, 0, logH);
    grad.addColorStop(0, hexToRgba(col, 0));
    grad.addColorStop(0.52, hexToRgba(col, opacity * 0.72));
    grad.addColorStop(1, hexToRgba(col, opacity));
  } else {
    // 'top'
    grad = ctx.createLinearGradient(0, logH * 0.72, 0, 0);
    grad.addColorStop(0, hexToRgba(col, 0));
    grad.addColorStop(0.52, hexToRgba(col, opacity * 0.72));
    grad.addColorStop(1, hexToRgba(col, opacity));
  }

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, logW, logH);
  ctx.restore();
}

/* ==================== BACKGROUND RENDERER ==================== */
function drawBackground(ctx, bg, logW, logH) {
  // True transparent canvas (for PNG/WebP cutouts & overlays)
  if (bg?.type === 'transparent') return;

  const maxDim = Math.max(logW, logH);
  const minDim = Math.min(logW, logH);

  ctx.save();
  ctx.fillStyle = bg.color || '#0B0D12';
  ctx.fillRect(0, 0, logW, logH);

  const filter = buildFilterString(bg);
  ctx.save();
  if ('filter' in ctx) ctx.filter = filter;

  if (bg.type === 'gradient') {
    let grad;
    if (bg.gradType === 'radial') {
      grad = ctx.createRadialGradient(
        logW * 0.5,
        logH * 0.48,
        maxDim * 0.04,
        logW * 0.5,
        logH * 0.5,
        maxDim * 0.62
      );
    } else {
      const ang = ((Number(bg.gradAngle) || 0) * Math.PI) / 180;
      const cx = logW / 2;
      const cy = logH / 2;
      const rx = Math.cos(ang) * logW * 0.6;
      const ry = Math.sin(ang) * logH * 0.6;
      grad = ctx.createLinearGradient(cx - rx, cy - ry, cx + rx, cy + ry);
    }
    grad.addColorStop(0, bg.gradStart || '#1E293B');
    if (bg.gradMid) grad.addColorStop(0.52, bg.gradMid);
    grad.addColorStop(1, bg.gradEnd || '#090D16');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, logW, logH);
  } else if (bg.type === 'image' && bg.imageSrc) {
    const entry = getCachedImage(bg.imageSrc);
    if (entry?.status === 'ready') {
      const img = entry.img;
      const iw = img.naturalWidth || logW;
      const ih = img.naturalHeight || logH;
      const fit = bg.imageFit === 'contain' ? 'contain' : 'cover';
      const scale = fit === 'cover'
        ? Math.max(logW / iw, logH / ih)
        : Math.min(logW / iw, logH / ih);
      const dw = iw * scale;
      const dh = ih * scale;
      const dx = (logW - dw) / 2;
      const dy = (logH - dh) / 2;
      ctx.drawImage(img, dx, dy, dw, dh);
    }
  } else {
    ctx.fillStyle = bg.color || '#111827';
    ctx.fillRect(0, 0, logW, logH);
  }
  ctx.restore();

  // Warmth / Color Temperature
  drawWarmthOverlay(ctx, 0, 0, logW, logH, bg.warmth);

  // Subtle atmospheric texture
  drawBackgroundTexture(ctx, bg.texture, logW, logH);

  // Optional color tint overlay
  const tintOpacity = Math.max(0, Math.min(1, Number(bg.tintOpacity) || 0));
  if (tintOpacity > 0 && bg.tintColor) {
    ctx.save();
    ctx.globalAlpha = tintOpacity;
    ctx.fillStyle = bg.tintColor;
    ctx.fillRect(0, 0, logW, logH);
    ctx.restore();
  }

  // Vignette darkening for focal pop
  const vig = Math.max(0, Math.min(100, Number(bg.vignette) || 0)) / 100;
  if (vig > 0) {
    const vg = ctx.createRadialGradient(
      logW / 2,
      logH / 2,
      minDim * 0.25,
      logW / 2,
      logH / 2,
      maxDim * 0.68
    );
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, `rgba(0,0,0,${(vig * 0.88).toFixed(3)})`);
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, logW, logH);
  }

  // Directional dark scrim for sharp text readability over bright temples/photos
  drawScrimOverlay(ctx, bg, logW, logH);

  ctx.restore();
}

function drawBackgroundTexture(ctx, texture, logW, logH) {
  if (!texture || texture === 'none') return;
  ctx.save();
  if (texture === 'rays') {
    const cx = logW * 0.5;
    const cy = logH * 0.45;
    const r = Math.hypot(logW, logH) * 0.72;
    const count = 18;
    ctx.fillStyle = 'rgba(255,255,255,0.055)';
    for (let i = 0; i < count; i++) {
      const a = (i * Math.PI * 2) / count;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, a, a + (Math.PI / count) * 0.82);
      ctx.closePath();
      ctx.fill();
    }
  } else if (texture === 'dots') {
    ctx.fillStyle = 'rgba(255,255,255,0.07)';
    const gap = 28;
    for (let y = gap / 2; y < logH; y += gap) {
      for (let x = gap / 2; x < logW; x += gap) {
        ctx.beginPath();
        ctx.arc(x, y, 2.1, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (texture === 'grid') {
    ctx.strokeStyle = 'rgba(255,255,255,0.075)';
    ctx.lineWidth = 1;
    const gap = 48;
    ctx.beginPath();
    for (let x = 0; x <= logW; x += gap) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, logH);
    }
    for (let y = 0; y <= logH; y += gap) {
      ctx.moveTo(0, y);
      ctx.lineTo(logW, y);
    }
    ctx.stroke();
  } else if (texture === 'noise') {
    const pat = ctx.createPattern(getNoiseCanvas(), 'repeat');
    if (pat) {
      ctx.fillStyle = pat;
      ctx.fillRect(0, 0, logW, logH);
    }
  }
  ctx.restore();
}

/* ==================== TEXT MEASUREMENT & CURVED LAYOUT ==================== */
function getFontString(layer) {
  const style = layer.fontStyle === 'italic' ? 'italic ' : '';
  const weight = Number(layer.fontWeight) || 800;
  const size = Math.max(12, Number(layer.fontSize) || 96);
  const family = layer.fontFamily || "'Noto Sans Odia', 'Inter', sans-serif";
  return `${style}${weight} ${size}px ${family}`;
}

/**
 * Compute concentric arc positions for every grapheme cluster across 1+ lines.
 * Positive curve = Arch UP (rainbow). Negative curve = Bowl DOWN (smile).
 */
function computeCurvedLayout(ctx, lines, fontSize, lineH, maxLineW, totalTextH, align, rawSpacing, curveVal) {
  const curve = Math.max(-100, Math.min(100, Number(curveVal) || 0));
  const absCurve = Math.abs(curve);
  const sign = curve >= 0 ? 1 : -1;
  const targetSweep = (absCurve / 100) * Math.PI;
  const gap = Math.abs(rawSpacing) > 0.01 ? rawSpacing : 0;

  const lineInfos = lines.map((ln) => {
    const chars = splitGraphemes(ln);
    const widths = chars.map((ch) => ctx.measureText(ch).width);
    let totalW = 0;
    for (let i = 0; i < widths.length; i++) {
      totalW += widths[i];
      if (i < widths.length - 1) totalW += gap;
    }
    return { chars, widths, gap, totalW };
  });

  const refW = Math.max(
    maxLineW,
    ...lineInfos.map((info) => info.totalW),
    fontSize * 1.5
  );
  const minSafeR = totalTextH * 0.65 + fontSize * 1.2;
  const R = Math.max(minSafeR, refW / targetSweep);
  const cy = sign > 0 ? R : -R;

  const glyphs = [];
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  let minTheta = Infinity;
  let maxTheta = -Infinity;

  for (let i = 0; i < lineInfos.length; i++) {
    const info = lineInfos[i];
    if (!info.chars.length) continue;

    const dy = -totalTextH / 2 + (i + 0.5) * lineH;
    const rLine = Math.max(fontSize * 0.85, sign > 0 ? R - dy : R + dy);

    const baseHalf = refW / 2;
    let startS = -info.totalW / 2;
    if (align === 'left') startS = -baseHalf;
    else if (align === 'right') startS = baseHalf - info.totalW;

    let cursor = startS;
    for (let j = 0; j < info.chars.length; j++) {
      const ch = info.chars[j];
      const gw = info.widths[j];
      const sMid = cursor + gw / 2;
      const theta = sMid / rLine;
      const gx = rLine * Math.sin(theta);
      const gy = sign > 0 ? cy - rLine * Math.cos(theta) : cy + rLine * Math.cos(theta);
      const rot = sign > 0 ? theta : -theta;

      if (ch.trim().length > 0) {
        glyphs.push({ ch, x: gx, y: gy, rot });
      }

      const hw = Math.max(gw / 2, 1);
      const hh = lineH / 2;
      const ex = Math.abs(Math.cos(rot)) * hw + Math.abs(Math.sin(rot)) * hh;
      const ey = Math.abs(Math.sin(rot)) * hw + Math.abs(Math.cos(rot)) * hh;
      minX = Math.min(minX, gx - ex);
      maxX = Math.max(maxX, gx + ex);
      minY = Math.min(minY, gy - ey);
      maxY = Math.max(maxY, gy + ey);

      const t0 = cursor / rLine;
      const t1 = (cursor + gw) / rLine;
      minTheta = Math.min(minTheta, t0, t1);
      maxTheta = Math.max(maxTheta, t0, t1);

      cursor += gw + info.gap;
    }
  }

  if (!Number.isFinite(minX)) {
    return {
      glyphs: [],
      R,
      cy,
      sign,
      shiftY: 0,
      minTheta: -0.2,
      maxTheta: 0.2,
      width: maxLineW,
      height: totalTextH
    };
  }

  const shiftY = -((minY + maxY) / 2);
  return {
    glyphs,
    R,
    cy,
    sign,
    shiftY,
    minTheta: Math.max(-Math.PI * 0.92, minTheta),
    maxTheta: Math.min(Math.PI * 0.92, maxTheta),
    width: Math.max(40, maxX - minX),
    height: Math.max(lineH, maxY - minY)
  };
}

function measureTextMetrics(ctx, layer) {
  ctx.save();
  ctx.font = getFontString(layer);
  const rawSpacing = Number(layer.letterSpacing) || 0;
  const curveVal = Math.max(-100, Math.min(100, Number(layer.curve) || 0));
  const isCurved = Math.abs(curveVal) >= 1;

  // Avoid setting '0px' explicitly — prevents Odia/Devanagari conjunct shaping bugs in Chromium
  // For curved text, spacing is applied manually per grapheme cluster instead
  if (!isCurved && 'letterSpacing' in ctx && Math.abs(rawSpacing) > 0.01) {
    ctx.letterSpacing = `${rawSpacing}px`;
  }

  const measureCandidateWidth = (str) => {
    const base = ctx.measureText(str).width;
    if (isCurved && Math.abs(rawSpacing) > 0.01) {
      return base + Math.max(0, splitGraphemes(str).length - 1) * rawSpacing;
    }
    return base;
  };

  const fontSize = Math.max(12, Number(layer.fontSize) || 96);
  const maxWrapW = Math.max(120, Number(layer.w) || 760);
  const paragraphs = String(layer.text ?? '').split('\n');
  const lines = [];

  paragraphs.forEach((para) => {
    const trimmed = para.replace(/\r/g, '');
    if (!trimmed) {
      lines.push('');
      return;
    }
    const words = trimmed.split(/\s+/);
    let line = words[0] || '';
    for (let i = 1; i < words.length; i++) {
      const candidate = `${line} ${words[i]}`;
      if (measureCandidateWidth(candidate) <= maxWrapW) {
        line = candidate;
      } else {
        lines.push(line);
        line = words[i];
      }
    }
    lines.push(line);
  });

  if (!lines.length) lines.push('');
  let maxLineW = 0;
  lines.forEach((ln) => {
    maxLineW = Math.max(maxLineW, measureCandidateWidth(ln));
  });

  const lineH = fontSize * Math.max(0.85, Number(layer.lineHeight) || 1.15);
  const totalTextH = lines.length * lineH;
  const padX = layer.pillEnabled ? Number(layer.pillPaddingX ?? 28) : 0;
  const padY = layer.pillEnabled ? Number(layer.pillPaddingY ?? 14) : 0;
  const strokePad = layer.strokeEnabled ? Number(layer.strokeWidth ?? 0) : 0;
  const extrudePad = layer.extrudeEnabled ? Math.max(0, Number(layer.extrudeDepth ?? 6)) : 0;
  const align = layer.align === 'left' || layer.align === 'right' ? layer.align : 'center';

  let curved = null;
  let contentW = maxLineW;
  let contentH = totalTextH;

  if (isCurved) {
    curved = computeCurvedLayout(ctx, lines, fontSize, lineH, maxLineW, totalTextH, align, rawSpacing, curveVal);
    contentW = curved.width;
    contentH = curved.height;
  }

  // Extra buffer prevents Odia/Devanagari matras from clipping selection box
  const scriptPadY = Math.round(fontSize * 0.14);

  const boxW = Math.max(Math.ceil(contentW + padX * 2 + strokePad + extrudePad + 16), 80);
  const boxH = Math.max(Math.ceil(contentH + padY * 2 + strokePad + extrudePad + scriptPadY), 44);
  ctx.restore();

  return {
    lines,
    fontSize,
    lineH,
    maxLineW,
    totalTextH,
    padX,
    padY,
    boxW,
    boxH,
    isCurved,
    curved
  };
}

function drawTextLayer(ctx, layer, updateBounds) {
  const m = measureTextMetrics(ctx, layer);
  if (updateBounds) {
    boundsCache.set(layer.id, { w: m.boxW, h: m.boxH });
  }

  ctx.save();
  ctx.font = getFontString(layer);
  const rawSpacing = Number(layer.letterSpacing) || 0;
  if (!m.isCurved && 'letterSpacing' in ctx && Math.abs(rawSpacing) > 0.01) {
    ctx.letterSpacing = `${rawSpacing}px`;
  }
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.miterLimit = 2;

  const skewDeg = Number(layer.skewX) || 0;
  if (skewDeg !== 0) {
    const tan = Math.tan((skewDeg * Math.PI) / 180);
    ctx.transform(1, 0, tan, 1, 0, 0);
  }

  // Highlight Pill Background (straight rounded rect OR curved ribbon)
  if (layer.pillEnabled) {
    ctx.save();
    if (layer.shadowEnabled) {
      ctx.shadowColor = layer.shadowColor || 'rgba(0,0,0,0.65)';
      ctx.shadowBlur = Number(layer.shadowBlur ?? 16);
      ctx.shadowOffsetX = Number(layer.shadowX ?? 0);
      ctx.shadowOffsetY = Number(layer.shadowY ?? 6);
    }
    if (m.isCurved && m.curved && m.curved.glyphs.length > 0) {
      const c = m.curved;
      const padAngle = m.padX / c.R;
      const a0 = Math.max(-Math.PI * 0.96, c.minTheta - padAngle);
      const a1 = Math.min(Math.PI * 0.96, c.maxTheta + padAngle);
      ctx.beginPath();
      if (c.sign > 0) {
        ctx.arc(0, c.cy + c.shiftY, c.R, -Math.PI / 2 + a0, -Math.PI / 2 + a1, false);
      } else {
        ctx.arc(0, c.cy + c.shiftY, c.R, Math.PI / 2 - a0, Math.PI / 2 - a1, true);
      }
      ctx.strokeStyle = layer.pillColor || '#DC2626';
      ctx.lineWidth = m.totalTextH + m.padY * 2;
      ctx.lineCap = Number(layer.pillRadius ?? 16) > 4 ? 'round' : 'butt';
      ctx.stroke();
    } else {
      const pillW = m.maxLineW + m.padX * 2;
      const pillH = m.totalTextH + m.padY * 2;
      roundedRectPath(ctx, -pillW / 2, -pillH / 2, pillW, pillH, Number(layer.pillRadius ?? 16));
      ctx.fillStyle = layer.pillColor || '#DC2626';
      ctx.fill();
    }
    ctx.restore();
  }

  const align = layer.align === 'left' || layer.align === 'right' ? layer.align : 'center';
  ctx.textAlign = m.isCurved ? 'center' : align;
  const textX = align === 'left' ? -m.maxLineW / 2 : align === 'right' ? m.maxLineW / 2 : 0;

  // Fill style (solid or vertical gradient; per-glyph span keeps curved letters vibrant)
  let fillStyle = layer.color || '#FFE500';
  if (layer.fillType === 'gradient') {
    const gradSpan = m.isCurved ? m.fontSize * 0.55 : m.totalTextH / 2;
    const tg = ctx.createLinearGradient(0, -gradSpan, 0, gradSpan);
    tg.addColorStop(0, layer.gradStart || '#FFF59D');
    tg.addColorStop(1, layer.gradEnd || '#FF8F00');
    fillStyle = tg;
  }

  const drawLines = (mode) => {
    if (m.isCurved && m.curved) {
      const c = m.curved;
      for (let i = 0; i < c.glyphs.length; i++) {
        const g = c.glyphs[i];
        ctx.save();
        ctx.translate(g.x, g.y + c.shiftY);
        ctx.rotate(g.rot);
        if (mode === 'stroke') ctx.strokeText(g.ch, 0, 0);
        else ctx.fillText(g.ch, 0, 0);
        ctx.restore();
      }
      return;
    }
    for (let i = 0; i < m.lines.length; i++) {
      const y = -m.totalTextH / 2 + (i + 0.5) * m.lineH;
      if (mode === 'stroke') ctx.strokeText(m.lines[i], textX, y);
      else ctx.fillText(m.lines[i], textX, y);
    }
  };

  const hasStroke = Boolean(layer.strokeEnabled && Number(layer.strokeWidth) > 0);
  const extrudeDepth = layer.extrudeEnabled
    ? Math.max(0, Math.min(20, Math.round(Number(layer.extrudeDepth) || 6)))
    : 0;

  // Pass 0: Optional 3D Extrude / Embossed Depth Stack
  if (extrudeDepth > 0) {
    const extColor = layer.extrudeColor || '#2A0A04';
    for (let d = extrudeDepth; d >= 1; d--) {
      ctx.save();
      ctx.translate(d * 0.85, d * 1.15);
      if (d === extrudeDepth && layer.shadowEnabled && !layer.pillEnabled) {
        ctx.shadowColor = layer.shadowColor || 'rgba(0,0,0,0.85)';
        ctx.shadowBlur = Number(layer.shadowBlur ?? 18);
        ctx.shadowOffsetX = Number(layer.shadowX ?? 0);
        ctx.shadowOffsetY = Number(layer.shadowY ?? 8);
      }
      if (hasStroke) {
        ctx.strokeStyle = extColor;
        ctx.lineWidth = Number(layer.strokeWidth);
        drawLines('stroke');
      }
      ctx.fillStyle = extColor;
      drawLines('fill');
      ctx.restore();
    }
  }

  // Pass 1: Neon Glow aura (drawn behind stroke/fill)
  if (layer.glowEnabled) {
    ctx.save();
    ctx.shadowColor = layer.glowColor || '#F59E0B';
    ctx.shadowBlur = Number(layer.glowBlur ?? 24);
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
    if (hasStroke) {
      ctx.strokeStyle = layer.glowColor || '#F59E0B';
      ctx.lineWidth = Number(layer.strokeWidth);
      drawLines('stroke');
    } else {
      ctx.fillStyle = layer.glowColor || '#F59E0B';
      drawLines('fill');
    }
    ctx.restore();
  }

  // Pass 2: Outer Stroke (with drop shadow when no pill & no extrude)
  if (hasStroke) {
    ctx.save();
    if (layer.shadowEnabled && !layer.pillEnabled && extrudeDepth === 0) {
      ctx.shadowColor = layer.shadowColor || 'rgba(0,0,0,0.85)';
      ctx.shadowBlur = Number(layer.shadowBlur ?? 18);
      ctx.shadowOffsetX = Number(layer.shadowX ?? 0);
      ctx.shadowOffsetY = Number(layer.shadowY ?? 8);
    }
    ctx.strokeStyle = layer.strokeColor || '#0B0D12';
    ctx.lineWidth = Number(layer.strokeWidth);
    drawLines('stroke');
    ctx.restore();
  }

  // Pass 3: Crisp Main Text Fill
  ctx.save();
  if (layer.shadowEnabled && !layer.pillEnabled && extrudeDepth === 0 && !hasStroke) {
    ctx.shadowColor = layer.shadowColor || 'rgba(0,0,0,0.85)';
    ctx.shadowBlur = Number(layer.shadowBlur ?? 18);
    ctx.shadowOffsetX = Number(layer.shadowX ?? 0);
    ctx.shadowOffsetY = Number(layer.shadowY ?? 8);
  }
  ctx.fillStyle = fillStyle;
  drawLines('fill');
  ctx.restore();

  ctx.restore();
}

/* ==================== IMAGE EDGE-FEATHER & SOFT SIDE FADE ==================== */
function applyAlphaAxisFade(fctx, ow, oh, axis, startFrac, endFrac) {
  let s = Math.max(0, Math.min(0.98, startFrac));
  let e = Math.max(0, Math.min(0.98, endFrac));
  if (s <= 0.001 && e <= 0.001) return;
  if (s + e > 0.99) {
    const k = 0.99 / (s + e);
    s *= k;
    e *= k;
  }

  const grad = axis === 'x'
    ? fctx.createLinearGradient(0, 0, ow, 0)
    : fctx.createLinearGradient(0, 0, 0, oh);

  if (s > 0.001) {
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(s * 0.35, 'rgba(0,0,0,0.28)');
    grad.addColorStop(s * 0.72, 'rgba(0,0,0,0.74)');
    grad.addColorStop(s, 'rgba(0,0,0,1)');
  } else {
    grad.addColorStop(0, 'rgba(0,0,0,1)');
  }

  if (e > 0.001) {
    grad.addColorStop(1 - e, 'rgba(0,0,0,1)');
    grad.addColorStop(1 - e * 0.72, 'rgba(0,0,0,0.74)');
    grad.addColorStop(1 - e * 0.35, 'rgba(0,0,0,0.28)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
  } else {
    grad.addColorStop(1, 'rgba(0,0,0,1)');
  }

  fctx.save();
  fctx.globalCompositeOperation = 'destination-in';
  fctx.fillStyle = grad;
  fctx.fillRect(0, 0, ow, oh);
  fctx.restore();
}

function applyImageFeatherAndFade(fctx, ow, oh, mask, edgeFeather, fadeSide, fadeAmount) {
  // Elliptical radial feather for circle/oval masks
  if (mask === 'circle' && edgeFeather > 0) {
    const rInner = Math.max(0, 1 - (edgeFeather / 100) * 0.88);
    fctx.save();
    fctx.globalCompositeOperation = 'destination-in';
    fctx.translate(ow / 2, oh / 2);
    fctx.scale(ow / 2, oh / 2);
    const rg = fctx.createRadialGradient(0, 0, rInner, 0, 0, 1);
    rg.addColorStop(0, 'rgba(0,0,0,1)');
    rg.addColorStop(0.32, 'rgba(0,0,0,0.74)');
    rg.addColorStop(0.68, 'rgba(0,0,0,0.28)');
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    fctx.fillStyle = rg;
    fctx.fillRect(-1.2, -1.2, 2.4, 2.4);
    fctx.restore();
  }

  const minDim = Math.min(ow, oh);
  const baseFeatherPx = mask !== 'circle' && edgeFeather > 0
    ? (edgeFeather / 100) * (minDim * 0.45)
    : 0;

  let leftPx = baseFeatherPx;
  let rightPx = baseFeatherPx;
  let topPx = baseFeatherPx;
  let bottomPx = baseFeatherPx;

  const fadeRatio = Math.max(0, Math.min(1, Number(fadeAmount) / 100));
  if (fadeRatio > 0 && VALID_FADE_SIDES.has(fadeSide)) {
    if (fadeSide === 'left') {
      leftPx = Math.max(leftPx, ow * fadeRatio * 0.85);
    } else if (fadeSide === 'right') {
      rightPx = Math.max(rightPx, ow * fadeRatio * 0.85);
    } else if (fadeSide === 'horizontal') {
      const dualW = ow * fadeRatio * 0.48;
      leftPx = Math.max(leftPx, dualW);
      rightPx = Math.max(rightPx, dualW);
    } else if (fadeSide === 'top') {
      topPx = Math.max(topPx, oh * fadeRatio * 0.85);
    } else if (fadeSide === 'bottom') {
      bottomPx = Math.max(bottomPx, oh * fadeRatio * 0.85);
    } else if (fadeSide === 'vertical') {
      const dualH = oh * fadeRatio * 0.48;
      topPx = Math.max(topPx, dualH);
      bottomPx = Math.max(bottomPx, dualH);
    }
  }

  applyAlphaAxisFade(fctx, ow, oh, 'x', leftPx / ow, rightPx / ow);
  applyAlphaAxisFade(fctx, ow, oh, 'y', topPx / oh, bottomPx / oh);
}

/* ==================== IMAGE LAYER RENDERER ==================== */
function drawImageLayer(ctx, layer, updateBounds) {
  const w = Math.max(24, Number(layer.w) || 320);
  const h = Math.max(24, Number(layer.h) || 320);
  if (updateBounds) {
    boundsCache.set(layer.id, { w, h });
  }

  const entry = getCachedImage(layer.src);
  if (!entry || entry.status !== 'ready') {
    ctx.save();
    roundedRectPath(ctx, -w / 2, -h / 2, w, h, 8);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.setLineDash([8, 6]);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
    return;
  }

  const img = entry.img;
  const mask = layer.mask || 'none';
  const rad = mask === 'circle' ? Math.min(w, h) / 2 : Number(layer.maskRadius ?? 24);
  const edgeFeather = Math.max(0, Math.min(100, Number(layer.edgeFeather) || 0));
  const fadeSide = typeof layer.fadeSide === 'string' ? layer.fadeSide : 'none';
  const fadeAmount = Math.max(0, Math.min(100, Number(layer.fadeAmount ?? 45)));
  const hasFeatherOrFade = edgeFeather > 0 || (VALID_FADE_SIDES.has(fadeSide) && fadeAmount > 0);

  const traceMaskPath = (targetCtx) => {
    if (mask === 'circle') {
      targetCtx.beginPath();
      targetCtx.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2);
      targetCtx.closePath();
    } else if (mask === 'rounded') {
      roundedRectPath(targetCtx, -w / 2, -h / 2, w, h, rad);
    }
  };

  // Optional subject cutout rim-glow / outline
  if (layer.rimGlowEnabled) {
    const size = Math.max(1, Number(layer.rimGlowSize ?? 8));
    const blur = Math.max(0, Number(layer.rimGlowBlur ?? 12));
    const color = layer.rimGlowColor || '#FFE500';
    if (mask === 'none') {
      try {
        const sil = getRimSilhouette(layer.src, img, color);
        ctx.save();
        if (blur > 0) {
          ctx.shadowColor = color;
          ctx.shadowBlur = blur;
        }
        const steps = 8;
        for (let i = 0; i < steps; i++) {
          const ang = (i * Math.PI * 2) / steps;
          ctx.drawImage(
            sil,
            -w / 2 + Math.cos(ang) * size,
            -h / 2 + Math.sin(ang) * size,
            w,
            h
          );
        }
        ctx.restore();
      } catch {
        /* ignore CORS silhouette issues */
      }
    } else {
      ctx.save();
      traceMaskPath(ctx);
      if (blur > 0) {
        ctx.shadowColor = color;
        ctx.shadowBlur = blur;
      }
      ctx.strokeStyle = color;
      ctx.lineWidth = size * 2;
      ctx.stroke();
      ctx.restore();
    }
  }

  const renderImageContent = (targetCtx) => {
    if (mask !== 'none') {
      targetCtx.save();
      traceMaskPath(targetCtx);
      targetCtx.clip();
      if ('filter' in targetCtx) targetCtx.filter = buildFilterString(layer);
      const iw = img.naturalWidth || w;
      const ih = img.naturalHeight || h;
      const sc = Math.max(w / iw, h / ih);
      const dw = iw * sc;
      const dh = ih * sc;
      targetCtx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
      if ('filter' in targetCtx) targetCtx.filter = 'none';
      drawWarmthOverlay(targetCtx, -w / 2, -h / 2, w, h, layer.warmth);
      targetCtx.restore();
    } else {
      if ('filter' in targetCtx) targetCtx.filter = buildFilterString(layer);
      targetCtx.drawImage(img, -w / 2, -h / 2, w, h);
      if ('filter' in targetCtx) targetCtx.filter = 'none';
      if (Math.abs(Number(layer.warmth) || 0) >= 1) {
        drawWarmthOverlay(targetCtx, -w / 2, -h / 2, w, h, layer.warmth);
      }
    }
  };

  ctx.save();
  if (layer.shadowEnabled) {
    ctx.shadowColor = layer.shadowColor || 'rgba(0,0,0,0.65)';
    ctx.shadowBlur = Number(layer.shadowBlur ?? 20);
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 8;
  }

  if (hasFeatherOrFade) {
    const bufScale = Math.min(1.5, Math.max(1, 1280 / Math.max(w, h)));
    const ow = Math.min(2000, Math.max(1, Math.round(w * bufScale)));
    const oh = Math.min(2000, Math.max(1, Math.round(h * bufScale)));
    const fctx = getFeatherCtx(ow, oh);

    fctx.save();
    fctx.translate(ow / 2, oh / 2);
    fctx.scale(ow / w, oh / h);
    renderImageContent(fctx);
    fctx.restore();

    applyImageFeatherAndFade(fctx, ow, oh, mask, edgeFeather, fadeSide, fadeAmount);
    ctx.drawImage(featherCanvas, -w / 2, -h / 2, w, h);
  } else {
    renderImageContent(ctx);
  }
  ctx.restore();
}

/* ==================== VECTOR ELEMENT RENDERER (GLOW + SHADOW) ==================== */
function drawElementLayer(ctx, layer, updateBounds) {
  const def = getElementById(layer.elementId);
  if (!def) return;
  const w = Math.max(20, Number(layer.w) || def.defaultW);
  const h = Math.max(20, Number(layer.h) || def.defaultH);
  if (updateBounds) {
    boundsCache.set(layer.id, { w, h });
  }

  const fill = layer.fillColor || def.defaultFill;
  const accent = layer.accentColor || def.defaultAccent;
  const opts = {
    badgeText: layer.badgeText,
    thickness: layer.thickness
  };
  const isFlare = layer.elementId.startsWith('flare-');

  // Simultaneous Drop Shadow + Glow (skip drop shadow on soft light flares)
  if (layer.shadowEnabled && layer.glowEnabled && !isFlare) {
    ctx.save();
    ctx.shadowColor = layer.shadowColor || 'rgba(0,0,0,0.75)';
    ctx.shadowBlur = Number(layer.shadowBlur ?? 14);
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = Number(layer.shadowY ?? 6);
    def.draw(ctx, w, h, fill, accent, opts);
    ctx.restore();

    ctx.save();
    ctx.shadowColor = layer.glowColor || fill;
    ctx.shadowBlur = Number(layer.glowBlur ?? 20);
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
    def.draw(ctx, w, h, fill, accent, opts);
    ctx.restore();
    return;
  }

  ctx.save();
  if (layer.glowEnabled) {
    ctx.shadowColor = layer.glowColor || fill;
    ctx.shadowBlur = Number(layer.glowBlur ?? 20);
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
  } else if (layer.shadowEnabled && !isFlare) {
    ctx.shadowColor = layer.shadowColor || 'rgba(0,0,0,0.75)';
    ctx.shadowBlur = Number(layer.shadowBlur ?? 14);
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = Number(layer.shadowY ?? 6);
  }
  def.draw(ctx, w, h, fill, accent, opts);
  ctx.restore();
}

/* ==================== BRAND SIGNATURE BAR & OPTIONAL PART BADGE ==================== */
function drawBrandSignature(ctx, branding, logW, logH, ratioScale, padEdgeX, padEdgeY, stackOffsets) {
  const text = String(branding.brandText || '').trim();
  if (!text) return;

  const scale = Math.max(0.7, Math.min(1.4, Number(branding.brandScale) || 1)) * ratioScale;
  const fontSize = Math.round(20 * scale);
  const style = branding.brandStyle === 'minimal' || branding.brandStyle === 'bar'
    ? branding.brandStyle
    : 'pill';
  const pos = branding.brandPosition === 'top-left' || branding.brandPosition === 'top-right'
    ? branding.brandPosition
    : 'bottom-left';
  const bgCol = branding.brandBgColor || '#0B0D12';
  const textCol = branding.brandTextColor || '#FFFFFF';
  const accentCol = branding.brandAccentColor || '#F59E0B';
  const alpha = Math.max(0.25, Math.min(1, Number(branding.brandOpacity ?? 0.92)));
  const isRight = pos === 'top-right';
  const isTop = pos === 'top-left' || pos === 'top-right';
  const stackGap = Math.round(10 * ratioScale);

  // Reserve room for YouTube 12:43 timestamp on wide 16:9 bottom edge
  const timestampReserve = logW > logH && !isTop ? Math.round(logW * 0.16) : 0;
  const maxTextW = Math.max(80, logW - padEdgeX * 2 - timestampReserve - Math.round(fontSize * 2.4));

  ctx.save();
  ctx.font = `700 ${fontSize}px 'Inter', 'Baloo Bhaina 2', 'Noto Sans Odia', 'Noto Sans Devanagari', sans-serif`;
  ctx.textBaseline = 'middle';

  const measuredW = Math.min(ctx.measureText(text).width, maxTextW);

  if (style === 'bar') {
    const barH = Math.round(fontSize * 2.05);
    const accentLineH = Math.max(2, Math.round(3 * scale));
    const barY = isTop ? 0 : logH - barH;
    const cy = barY + barH / 2;

    const grad = isRight
      ? ctx.createLinearGradient(logW, 0, 0, 0)
      : ctx.createLinearGradient(0, 0, logW, 0);
    grad.addColorStop(0, hexToRgba(bgCol, alpha));
    grad.addColorStop(0.55, hexToRgba(bgCol, Math.max(0.18, alpha * 0.72)));
    grad.addColorStop(1, hexToRgba(bgCol, Math.max(0.08, alpha * 0.35)));

    ctx.fillStyle = grad;
    ctx.fillRect(0, barY, logW, barH);

    ctx.fillStyle = hexToRgba(accentCol, Math.min(1, alpha + 0.06));
    ctx.fillRect(0, isTop ? barH - accentLineH : barY, logW, accentLineH);

    const dotR = Math.max(3, Math.round(fontSize * 0.24));
    const dotGap = Math.round(fontSize * 0.45);
    ctx.fillStyle = accentCol;
    if (isRight) {
      const dotX = logW - padEdgeX - dotR;
      ctx.beginPath();
      ctx.arc(dotX, cy, dotR, 0, Math.PI * 2);
      ctx.fill();

      ctx.textAlign = 'right';
      ctx.fillStyle = textCol;
      ctx.shadowColor = 'rgba(0,0,0,0.55)';
      ctx.shadowBlur = Math.round(4 * scale);
      ctx.fillText(text, dotX - dotR - dotGap, cy, maxTextW);
    } else {
      const dotX = padEdgeX + dotR;
      ctx.beginPath();
      ctx.arc(dotX, cy, dotR, 0, Math.PI * 2);
      ctx.fill();

      ctx.textAlign = 'left';
      ctx.fillStyle = textCol;
      ctx.shadowColor = 'rgba(0,0,0,0.55)';
      ctx.shadowBlur = Math.round(4 * scale);
      ctx.fillText(text, dotX + dotR + dotGap, cy, maxTextW);
    }

    if (isTop) {
      const barShift = Math.max(0, barH - padEdgeY + stackGap);
      stackOffsets['top-left'] = Math.max(stackOffsets['top-left'], barShift);
      stackOffsets['top-right'] = Math.max(stackOffsets['top-right'], barShift);
    } else {
      const barShift = Math.max(0, barH - padEdgeY + stackGap);
      stackOffsets['bottom-left'] = Math.max(stackOffsets['bottom-left'], barShift);
    }

    ctx.restore();
    return;
  }

  if (style === 'minimal') {
    const barW = Math.max(3, Math.round(4 * scale));
    const barGap = Math.round(fontSize * 0.42);
    const boxH = Math.round(fontSize * 1.45);
    const y = isTop ? padEdgeY : logH - padEdgeY - boxH;
    const cy = y + boxH / 2;

    ctx.shadowColor = 'rgba(0,0,0,0.85)';
    ctx.shadowBlur = Math.round(10 * scale);
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = Math.round(2 * scale);

    if (isRight) {
      const barX = logW - padEdgeX - barW;
      ctx.fillStyle = hexToRgba(accentCol, alpha);
      roundedRectPath(ctx, barX, y, barW, boxH, barW / 2);
      ctx.fill();

      ctx.textAlign = 'right';
      ctx.fillStyle = hexToRgba(textCol, alpha);
      ctx.fillText(text, barX - barGap, cy, maxTextW);
    } else {
      const barX = padEdgeX;
      ctx.fillStyle = hexToRgba(accentCol, alpha);
      roundedRectPath(ctx, barX, y, barW, boxH, barW / 2);
      ctx.fill();

      ctx.textAlign = 'left';
      ctx.fillStyle = hexToRgba(textCol, alpha);
      ctx.fillText(text, barX + barW + barGap, cy, maxTextW);
    }

    stackOffsets[pos] += boxH + stackGap;
    ctx.restore();
    return;
  }

  // Default: 'pill' style
  const padX = Math.round(fontSize * 0.78);
  const dotR = Math.max(3, Math.round(fontSize * 0.24));
  const dotGap = Math.round(fontSize * 0.44);
  const boxH = Math.round(fontSize * 1.88);
  const boxW = Math.ceil(measuredW + padX * 2 + dotR * 2 + dotGap);
  const radius = Math.round(boxH / 2);
  const x = isRight ? logW - padEdgeX - boxW : padEdgeX;
  const y = isTop ? padEdgeY : logH - padEdgeY - boxH;
  const cy = y + boxH / 2;

  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.58)';
  ctx.shadowBlur = Math.round(14 * scale);
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = Math.round(4 * scale);
  roundedRectPath(ctx, x, y, boxW, boxH, radius);
  ctx.fillStyle = hexToRgba(bgCol, alpha);
  ctx.fill();
  ctx.restore();

  ctx.lineWidth = Math.max(1.2, 1.5 * scale);
  ctx.strokeStyle = hexToRgba(accentCol, Math.min(1, alpha * 0.8));
  roundedRectPath(ctx, x, y, boxW, boxH, radius);
  ctx.stroke();

  const dotX = x + padX + dotR;
  ctx.fillStyle = accentCol;
  ctx.beginPath();
  ctx.arc(dotX, cy, dotR, 0, Math.PI * 2);
  ctx.fill();

  ctx.textAlign = 'left';
  ctx.fillStyle = hexToRgba(textCol, Math.min(1, alpha + 0.06));
  ctx.fillText(text, dotX + dotR + dotGap, cy, maxTextW);

  stackOffsets[pos] += boxH + stackGap;
  ctx.restore();
}

function drawPartBadge(ctx, branding, logW, logH, ratioScale, padEdgeX, padEdgeY, stackOffsets) {
  const label = formatPartBadgeText(branding);
  if (!label) return;

  const scale = Math.max(0.7, Math.min(1.4, Number(branding.partScale) || 1)) * ratioScale;
  const fontSize = Math.round(26 * scale);
  const pos = branding.partPosition === 'top-left' || branding.partPosition === 'bottom-left'
    ? branding.partPosition
    : 'top-right';
  const bgCol = branding.partBgColor || '#DC2626';
  const textCol = branding.partTextColor || '#FFFFFF';
  const accentCol = branding.partAccentColor || '#FFE500';
  const isRight = pos === 'top-right';
  const isTop = pos === 'top-left' || pos === 'top-right';
  const offset = stackOffsets[pos] || 0;

  ctx.save();
  // Keep letterSpacing unset so Odia/Devanagari conjuncts shape cleanly
  ctx.font = `800 ${fontSize}px 'Baloo Bhaina 2', 'Noto Sans Odia', 'Noto Sans Devanagari', 'Inter', sans-serif`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';

  const padX = Math.round(fontSize * 0.72);
  const padY = Math.round(fontSize * 0.28);
  const maxTextW = Math.max(70, logW - padEdgeX * 2 - padX * 2);
  const textW = Math.min(ctx.measureText(label).width, maxTextW);
  const boxW = Math.ceil(textW + padX * 2);
  const boxH = Math.ceil(fontSize * 1.28 + padY * 2);
  const radius = Math.round(10 * scale);

  const x = isRight ? logW - padEdgeX - boxW : padEdgeX;
  const y = isTop ? padEdgeY + offset : logH - padEdgeY - boxH - offset;

  // Badge body + drop shadow
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.68)';
  ctx.shadowBlur = Math.round(14 * scale);
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = Math.round(5 * scale);
  roundedRectPath(ctx, x, y, boxW, boxH, radius);
  ctx.fillStyle = bgCol;
  ctx.fill();
  ctx.restore();

  // Subtle top glossy sheen for crisp depth
  ctx.save();
  roundedRectPath(ctx, x, y, boxW, boxH, radius);
  ctx.clip();
  const sheen = ctx.createLinearGradient(0, y, 0, y + boxH);
  sheen.addColorStop(0, 'rgba(255,255,255,0.18)');
  sheen.addColorStop(0.5, 'rgba(255,255,255,0)');
  sheen.addColorStop(1, 'rgba(0,0,0,0.20)');
  ctx.fillStyle = sheen;
  ctx.fillRect(x, y, boxW, boxH);
  ctx.restore();

  // Crisp accent border
  ctx.lineWidth = Math.max(2, 2.5 * scale);
  ctx.strokeStyle = accentCol;
  roundedRectPath(ctx, x, y, boxW, boxH, radius);
  ctx.stroke();

  // Label text
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = Math.round(4 * scale);
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = Math.round(1.5 * scale);
  ctx.fillStyle = textCol;
  ctx.fillText(label, x + boxW / 2, y + boxH / 2, maxTextW);

  ctx.restore();
}

function drawBrandingOverlays(ctx, project, logW, logH) {
  const branding = project?.branding;
  if (!branding) return;
  if (!branding.brandEnabled && !branding.partEnabled) return;

  // Keep Transparent PNG exports clean for CapCut stickers unless user explicitly overrides
  if (project?.background?.type === 'transparent' && branding.hideOnTransparent !== false) {
    return;
  }

  const ratioScale = Math.min(logW, logH) / 720;
  const padEdgeX = Math.round(Math.max(20, 26 * ratioScale));
  const padEdgeY = Math.round(Math.max(20, 24 * ratioScale));
  const stackOffsets = {
    'top-left': 0,
    'top-right': 0,
    'bottom-left': 0
  };

  if (branding.brandEnabled) {
    drawBrandSignature(ctx, branding, logW, logH, ratioScale, padEdgeX, padEdgeY, stackOffsets);
  }
  if (branding.partEnabled) {
    drawPartBadge(ctx, branding, logW, logH, ratioScale, padEdgeX, padEdgeY, stackOffsets);
  }
}

/* ==================== MAIN UNIFIED SCENE RENDER ==================== */
/**
 * Render the entire thumbnail scene onto any 2D context.
 * Uses the project's active logical size (16:9, 9:16, or 1:1) and scales cleanly.
 */
export function renderScene(ctx, project, options = {}) {
  if (!ctx || !project) return;
  const { w: logW, h: logH } = resolveProjectSize(project, options);
  const outW = Number(options.width) || logW;
  const outH = Number(options.height) || logH;
  const updateBounds = options.updateBounds !== false;

  ctx.save();
  ctx.clearRect(0, 0, outW, outH);
  ctx.scale(outW / logW, outH / logH);

  drawBackground(ctx, project.background || {}, logW, logH);

  const layers = project.layers || [];
  const activeIds = new Set();

  for (let i = 0; i < layers.length; i++) {
    const layer = layers[i];
    if (!layer) continue;
    activeIds.add(layer.id);
    if (layer.visible === false) continue;

    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, Number(layer.opacity ?? 1)));
    ctx.globalCompositeOperation = layer.blendMode || 'source-over';
    ctx.translate(Number(layer.x) || 0, Number(layer.y) || 0);
    if (layer.rotation) {
      ctx.rotate((Number(layer.rotation) * Math.PI) / 180);
    }
    ctx.scale(layer.flipH ? -1 : 1, layer.flipV ? -1 : 1);

    if (layer.type === 'text') {
      drawTextLayer(ctx, layer, updateBounds);
    } else if (layer.type === 'image') {
      drawImageLayer(ctx, layer, updateBounds);
    } else if (layer.type === 'element') {
      drawElementLayer(ctx, layer, updateBounds);
    }
    ctx.restore();
  }

  // Always draw brand signature bar & optional part badge on top of user artwork
  if (options.includeBranding !== false) {
    drawBrandingOverlays(ctx, project, logW, logH);
  }

  if (updateBounds) {
    for (const key of boundsCache.keys()) {
      if (!activeIds.has(key)) boundsCache.delete(key);
    }
  }

  ctx.restore();
}

/** Return visual bounding box { w, h } in active logical space */
export function getLayerBounds(layer) {
  if (!layer) return { w: 0, h: 0 };
  if (boundsCache.has(layer.id) && layer.type !== 'text') {
    return boundsCache.get(layer.id);
  }
  if (layer.type === 'text') {
    const ctx = getScratchCtx();
    const m = measureTextMetrics(ctx, layer);
    const box = { w: m.boxW, h: m.boxH };
    boundsCache.set(layer.id, box);
    return box;
  }
  return {
    w: Math.max(20, Number(layer.w) || 200),
    h: Math.max(20, Number(layer.h) || 120)
  };
}

/** Axis-aligned bounding box corners accounting for rotation (for CTR Analyzer) */
export function getLayerWorldAABB(layer) {
  const { w, h } = getLayerBounds(layer);
  const rad = ((Number(layer.rotation) || 0) * Math.PI) / 180;
  const cos = Math.abs(Math.cos(rad));
  const sin = Math.abs(Math.sin(rad));
  const bw = w * cos + h * sin;
  const bh = w * sin + h * cos;
  return {
    left: layer.x - bw / 2,
    right: layer.x + bw / 2,
    top: layer.y - bh / 2,
    bottom: layer.y + bh / 2,
    width: bw,
    height: bh
  };
}

/** Top-down pointer hit-test in active logical coordinates (skips hidden & locked) */
export function hitTestLayers(project, lx, ly) {
  const layers = project?.layers || [];
  for (let i = layers.length - 1; i >= 0; i--) {
    const layer = layers[i];
    if (!layer || layer.visible === false || layer.locked) continue;
    const { w, h } = getLayerBounds(layer);
    const dx = lx - layer.x;
    const dy = ly - layer.y;
    const rad = -((Number(layer.rotation) || 0) * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    const localX = dx * cos - dy * sin;
    const localY = dx * sin + dy * cos;
    const hitPad = 10;
    if (
      localX >= -w / 2 - hitPad &&
      localX <= w / 2 + hitPad &&
      localY >= -h / 2 - hitPad &&
      localY <= h / 2 + hitPad
    ) {
      return layer;
    }
  }
  return null;
}

/**
 * Render a thumbnail project cleanly to a compressed data URL.
 * Supports options.maxEdge for ratio-safe thumbnails across 16:9 / 9:16 / 1:1.
 */
export function renderToDataUrl(project, options = {}) {
  const { w: logW, h: logH } = resolveProjectSize(project, options);
  let width = Number(options.width) || 0;
  let height = Number(options.height) || 0;
  const maxEdge = Number(options.maxEdge) || 0;

  if (maxEdge > 0) {
    const sc = maxEdge / Math.max(logW, logH);
    width = Math.max(1, Math.round(logW * sc));
    height = Math.max(1, Math.round(logH * sc));
  } else if (width > 0 && !height) {
    height = Math.max(1, Math.round((width * logH) / logW));
  } else if (height > 0 && !width) {
    width = Math.max(1, Math.round((height * logW) / logH));
  } else if (!width && !height) {
    const sc = 640 / Math.max(logW, logH);
    width = Math.max(1, Math.round(logW * sc));
    height = Math.max(1, Math.round(logH * sc));
  }

  const mime = options.mime || 'image/jpeg';
  const quality = options.quality ?? 0.86;
  const off = document.createElement('canvas');
  off.width = width;
  off.height = height;
  const offCtx = off.getContext('2d');
  renderScene(offCtx, project, {
    width,
    height,
    aspectRatio: options.aspectRatio ?? project?.aspectRatio ?? '16:9',
    updateBounds: false
  });
  return off.toDataURL(mime, quality);
}

function getSampleBufferSize(logW, logH) {
  const maxEdge = 160;
  const scale = maxEdge / Math.max(logW, logH);
  return {
    sw: Math.max(16, Math.round(logW * scale)),
    sh: Math.max(16, Math.round(logH * scale))
  };
}

function computeAvgLuminanceFromRegion(ctx, sw, sh, rect, logW, logH) {
  const left = Math.max(0, Math.min(logW, rect.left));
  const top = Math.max(0, Math.min(logH, rect.top));
  const right = Math.max(left, Math.min(logW, rect.left + rect.width));
  const bottom = Math.max(top, Math.min(logH, rect.top + rect.height));

  const sx = Math.max(0, Math.min(sw - 1, Math.floor((left / logW) * sw)));
  const sy = Math.max(0, Math.min(sh - 1, Math.floor((top / logH) * sh)));
  const rx = Math.max(1, Math.min(sw - sx, Math.ceil(((right - left) / logW) * sw)));
  const ry = Math.max(1, Math.min(sh - sy, Math.ceil(((bottom - top) / logH) * sh)));

  const data = ctx.getImageData(sx, sy, rx, ry).data;
  let rSum = 0;
  let gSum = 0;
  let bSum = 0;
  const count = data.length / 4 || 1;
  for (let i = 0; i < data.length; i += 4) {
    rSum += data[i];
    gSum += data[i + 1];
    bSum += data[i + 2];
  }
  const lin = (c) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * lin(rSum / count) + 0.7152 * lin(gSum / count) + 0.0722 * lin(bSum / count);
}

/** Sample average base-background luminance behind a logical rectangle */
export function sampleBackgroundLuminance(project, rect) {
  const { w: logW, h: logH } = resolveProjectSize(project);
  const { sw, sh } = getSampleBufferSize(logW, logH);
  const off = document.createElement('canvas');
  off.width = sw;
  off.height = sh;
  const ctx = off.getContext('2d');
  ctx.scale(sw / logW, sh / logH);
  drawBackground(ctx, project?.background || {}, logW, logH);
  return computeAvgLuminanceFromRegion(ctx, sw, sh, rect, logW, logH);
}

/**
 * Sample true composited luminance behind a specific text layer
 * (includes background + scrim + visible image/flare/element layers underneath it).
 */
export function sampleCompositeLuminance(project, rect, targetLayerId = null) {
  try {
    const { w: logW, h: logH } = resolveProjectSize(project);
    const { sw, sh } = getSampleBufferSize(logW, logH);
    const off = document.createElement('canvas');
    off.width = sw;
    off.height = sh;
    const ctx = off.getContext('2d');
    ctx.scale(sw / logW, sh / logH);
    drawBackground(ctx, project?.background || {}, logW, logH);

    const layers = project?.layers || [];
    const targetIdx = targetLayerId
      ? layers.findIndex((l) => l.id === targetLayerId)
      : layers.length;
    const limit = targetIdx === -1 ? layers.length : targetIdx;

    for (let i = 0; i < limit; i++) {
      const layer = layers[i];
      if (!layer || layer.visible === false || layer.type === 'text') continue;
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, Number(layer.opacity ?? 1)));
      ctx.globalCompositeOperation = layer.blendMode || 'source-over';
      ctx.translate(Number(layer.x) || 0, Number(layer.y) || 0);
      if (layer.rotation) ctx.rotate((Number(layer.rotation) * Math.PI) / 180);
      ctx.scale(layer.flipH ? -1 : 1, layer.flipV ? -1 : 1);
      if (layer.type === 'image') drawImageLayer(ctx, layer, false);
      else if (layer.type === 'element') drawElementLayer(ctx, layer, false);
      ctx.restore();
    }

    return computeAvgLuminanceFromRegion(ctx, sw, sh, rect, logW, logH);
  } catch {
    return sampleBackgroundLuminance(project, rect);
  }
}