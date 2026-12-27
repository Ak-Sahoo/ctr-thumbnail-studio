/* =========================================================
   CTR THUMBNAIL DESIGN STUDIO — RULE-BASED CTR ANALYZER
   Multi-Ratio Safe-Zones (16:9 / 9:16 / 1:1), True Composite
   Contrast, Word Count, Mobile Readability & Edge Margins
   ========================================================= */

import { getLogicalSize, normalizeAspectRatio, updateLayer } from './state.js';
import { getLayerWorldAABB, sampleCompositeLuminance } from './renderer.js';

/** Legacy 16:9 bottom-right timestamp rect (matches .guide-timestamp in css/layout.css) */
export const TIMESTAMP_SAFE_RECT = {
  left: 1280 * (1 - 0.015 - 0.115), // ~1113.6
  right: 1280 * (1 - 0.015),        // ~1260.8
  top: 720 * (1 - 0.025 - 0.095),   // ~633.6
  bottom: 720 * (1 - 0.025)         // ~702.0
};

/**
 * Return approximate YouTube UI overlay zones and ratio label.
 * (Exact Shorts/Video UI overlays vary slightly across devices and video lengths.)
 */
export function getSafeZoneConfig(aspectRatio = '16:9') {
  const ratio = normalizeAspectRatio(aspectRatio);
  const { w, h } = getLogicalSize(ratio);

  if (ratio === '9:16') {
    return {
      ratio,
      title: 'Shorts UI Safe-Zone',
      rects: [
        {
          id: 'right-rail',
          label: 'Action buttons',
          left: w * 0.82,
          right: w,
          top: h * 0.44,
          bottom: h * 0.88
        },
        {
          id: 'bottom-bar',
          label: 'Title & audio bar',
          left: 0,
          right: w,
          top: h * 0.82,
          bottom: h
        }
      ]
    };
  }

  if (ratio === '1:1') {
    return {
      ratio,
      title: 'Feed Safe-Zone',
      rects: []
    };
  }

  return {
    ratio: '16:9',
    title: 'Timestamp Safe-Zone',
    rects: [
      {
        id: 'timestamp',
        label: '12:43 timestamp',
        left: w * (1 - 0.015 - 0.115),
        right: w * (1 - 0.015),
        top: h * (1 - 0.025 - 0.095),
        bottom: h * (1 - 0.025)
      }
    ]
  };
}

function getRatioScale(logW, logH) {
  return Math.min(logW, logH) / 720;
}

function getEdgeMargin(logW, logH) {
  return Math.round(26 * getRatioScale(logW, logH));
}

function hexToRgb(hex) {
  if (typeof hex !== 'string') return { r: 255, g: 255, b: 255 };
  let clean = hex.trim().replace('#', '');
  if (clean.length === 3) {
    clean = clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2];
  }
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) {
    return { r: 255, g: 255, b: 255 };
  }
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16)
  };
}

function relativeLuminance(rgb) {
  const toLinear = (v) => {
    const n = v / 255;
    return n <= 0.03928 ? n / 12.92 : Math.pow((n + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(rgb.r) + 0.7152 * toLinear(rgb.g) + 0.0722 * toLinear(rgb.b);
}

function contrastRatio(lumA, lumB) {
  const hi = Math.max(lumA, lumB);
  const lo = Math.min(lumA, lumB);
  return (hi + 0.05) / (lo + 0.05);
}

function rectsOverlap(a, b) {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

function isFullFrameElement(layer) {
  return layer.type === 'element' && (layer.elementId === 'frame-glow-border' || layer.elementId === 'frame-corners');
}

function getEffectiveTextLuminance(layer) {
  if (layer.fillType === 'gradient') {
    const l1 = relativeLuminance(hexToRgb(layer.gradStart || '#FFF59D'));
    const l2 = relativeLuminance(hexToRgb(layer.gradEnd || '#FF8F00'));
    return (l1 + l2) / 2;
  }
  return relativeLuminance(hexToRgb(layer.color || '#FFFFFF'));
}

function clampCenterToCanvas(center, span, limit, margin) {
  if (span + margin * 2 >= limit) return limit / 2;
  return Math.min(Math.max(center, margin + span / 2), limit - margin - span / 2);
}

/**
 * Evaluate the current project against practical YouTube design heuristics.
 * Note: This is a design readiness guide, not a prediction of real CTR%.
 */
export function evaluateCtr(project) {
  const { w: logW, h: logH, ratio } = getLogicalSize(project?.aspectRatio);
  const scale = getRatioScale(logW, logH);
  const edgeMargin = getEdgeMargin(logW, logH);
  const safeCfg = getSafeZoneConfig(ratio);

  const layers = (project?.layers || []).filter((l) => l && l.visible !== false);
  const textLayers = layers.filter((l) => l.type === 'text' && String(l.text || '').trim().length > 0);
  const checks = [];

  /* ---------- 1. WORD COUNT (20 pts) ---------- */
  const allWords = textLayers
    .map((l) => String(l.text || '').trim())
    .join(' ')
    .split(/\s+/)
    .filter(Boolean);
  const wordCount = allWords.length;

  let wordStatus = 'pass';
  let wordPoints = 20;
  let wordDesc = `${wordCount} words — generally crisp and scannable on mobile feeds.`;
  if (wordCount === 0) {
    wordStatus = 'warn';
    wordPoints = 10;
    wordDesc = 'No hook text yet. Short 2–5 word headlines typically lift click clarity.';
  } else if (wordCount > 8) {
    wordStatus = 'fail';
    wordPoints = 4;
    wordDesc = `${wordCount} words is dense for mobile. Aim for roughly 3–5 strong words.`;
  } else if (wordCount > 5) {
    wordStatus = 'warn';
    wordPoints = 13;
    wordDesc = `${wordCount} words detected. Trimming slightly can help instant readability.`;
  }

  checks.push({
    id: 'word-count',
    title: 'Word Count',
    status: wordStatus,
    points: wordPoints,
    maxPoints: 20,
    metric: `${wordCount}w`,
    description: wordDesc,
    fixAction: null
  });

  /* ---------- 2. COMPOSITE TEXT CONTRAST (25 pts) ---------- */
  let contrastStatus = 'pass';
  let contrastPoints = 25;
  let contrastMetric = 'OK';
  let contrastDesc = 'Add text layers to check foreground-to-scene contrast.';
  let worstContrastLayer = null;
  let worstRatio = 99;
  const minEffectiveStroke = Math.round(8 * scale);

  if (textLayers.length > 0) {
    textLayers.forEach((layer) => {
      const aabb = getLayerWorldAABB(layer);
      const fgLum = getEffectiveTextLuminance(layer);
      let bgLum = 0.08;
      if (layer.pillEnabled && layer.pillColor) {
        bgLum = relativeLuminance(hexToRgb(layer.pillColor));
      } else {
        bgLum = sampleCompositeLuminance(project, aabb, layer.id);
      }
      let contrastVal = contrastRatio(fgLum, bgLum);
      // Thick dark/light stroke adds practical separation on bright photos/flares
      if (!layer.pillEnabled && layer.strokeEnabled && Number(layer.strokeWidth) >= minEffectiveStroke) {
        const strokeLum = relativeLuminance(hexToRgb(layer.strokeColor || '#0B0D12'));
        const strokeFgRatio = contrastRatio(fgLum, strokeLum);
        contrastVal = Math.max(contrastVal, strokeFgRatio * 0.78);
      }
      if (contrastVal < worstRatio) {
        worstRatio = contrastVal;
        worstContrastLayer = layer;
      }
    });

    contrastMetric = `${worstRatio.toFixed(1)}:1`;
    if (worstRatio >= 4.5) {
      contrastStatus = 'pass';
      contrastPoints = 25;
      contrastDesc = `Strong separation (${contrastMetric}) against the actual image/scrim behind text.`;
    } else if (worstRatio >= 3.0) {
      contrastStatus = 'warn';
      contrastPoints = 15;
      contrastDesc = `Moderate contrast (${contrastMetric}) on "${worstContrastLayer.name}". Turning on Text-Zone Scrim or thicker stroke may help.`;
    } else {
      contrastStatus = 'fail';
      contrastPoints = 5;
      contrastDesc = `Low contrast (${contrastMetric}) on "${worstContrastLayer.name}". Bright scene pixels may reduce mobile legibility.`;
    }
  } else {
    contrastPoints = 18;
    contrastMetric = '--';
  }

  checks.push({
    id: 'contrast',
    title: 'Scene Contrast',
    status: contrastStatus,
    points: contrastPoints,
    maxPoints: 25,
    metric: contrastMetric,
    description: contrastDesc,
    fixAction: worstContrastLayer && contrastStatus !== 'pass'
      ? {
          type: 'boost-contrast',
          labelKey: 'ctr_fix_contrast',
          layerId: worstContrastLayer.id
        }
      : null
  });

  /* ---------- 3. MOBILE READABILITY / FONT SIZE (20 pts) ---------- */
  const minFontPass = Math.round(54 * scale);
  const minFontWarn = Math.round(38 * scale);

  let sizeStatus = 'pass';
  let sizePoints = 20;
  let sizeMetric = '--';
  let sizeDesc = 'No text layers found to measure font size.';
  let smallestLayer = null;

  if (textLayers.length > 0) {
    let minSize = Infinity;
    textLayers.forEach((l) => {
      const sz = Number(l.fontSize) || 0;
      if (sz < minSize) {
        minSize = sz;
        smallestLayer = l;
      }
    });
    sizeMetric = `${Math.round(minSize)}px`;
    if (minSize >= minFontPass) {
      sizeStatus = 'pass';
      sizePoints = 20;
      sizeDesc = `Smallest text (${sizeMetric}) typically stays legible even on narrow feed cards.`;
    } else if (minSize >= minFontWarn) {
      sizeStatus = 'warn';
      sizePoints = 12;
      sizeDesc = `"${smallestLayer.name}" (${sizeMetric}) may feel small on mobile feeds (target ~${minFontPass}px+).`;
    } else {
      sizeStatus = 'fail';
      sizePoints = 5;
      sizeDesc = `"${smallestLayer.name}" (${sizeMetric}) will likely be hard to read on mobile (target ~${minFontPass}px+).`;
    }
  } else {
    sizePoints = 14;
  }

  checks.push({
    id: 'readability',
    title: 'Mobile Readability',
    status: sizeStatus,
    points: sizePoints,
    maxPoints: 20,
    metric: sizeMetric,
    description: sizeDesc,
    fixAction: smallestLayer && sizeStatus !== 'pass'
      ? {
          type: 'boost-size',
          label: 'Boost Font Size',
          layerId: smallestLayer.id
        }
      : null
  });

  /* ---------- 4. RATIO-AWARE UI SAFE-ZONE OVERLAP (20 pts) ---------- */
  const checkableLayers = layers.filter((l) => {
    if (isFullFrameElement(l)) return false;
    if (l.type === 'element' && l.elementId.startsWith('flare-')) return false;
    if (l.type === 'image') return false;
    return true;
  });

  const overlappingHits = [];
  if (safeCfg.rects.length > 0) {
    checkableLayers.forEach((l) => {
      const box = getLayerWorldAABB(l);
      const hitZones = safeCfg.rects.filter((zone) => rectsOverlap(box, zone));
      if (hitZones.length > 0) {
        overlappingHits.push({ layer: l, zones: hitZones });
      }
    });
  }

  let safeStatus = 'pass';
  let safePoints = 20;
  let safeMetric = 'Clear';
  let safeDesc = 'Bottom-right timestamp area (12:43) is clear of text and badges.';

  if (ratio === '1:1') {
    safeDesc = 'Square 1:1 posts have no YouTube timestamp corner or Shorts button rail.';
  } else if (ratio === '9:16') {
    safeDesc = 'Typical Shorts/Reels right action rail and bottom title bar are clear.';
  }

  if (overlappingHits.length > 0) {
    const first = overlappingHits[0];
    const zoneNames = first.zones.map((z) => z.label).join(' & ');
    safeStatus = 'fail';
    safePoints = 2;
    safeMetric = `${overlappingHits.length} hit`;
    safeDesc = ratio === '9:16'
      ? `"${first.layer.name}" overlaps the ${zoneNames} area where Shorts/Reels buttons or captions appear.`
      : `"${first.layer.name}" enters the bottom-right timestamp corner and may be covered on YouTube.`;
  }

  checks.push({
    id: 'timestamp-safe',
    title: safeCfg.title,
    status: safeStatus,
    points: safePoints,
    maxPoints: 20,
    metric: safeMetric,
    description: safeDesc,
    fixAction: overlappingHits.length > 0
      ? {
          type: 'move-safezone',
          labelKey: 'ctr_fix_safezone',
          layerId: overlappingHits[0].layer.id
        }
      : null
  });

  /* ---------- 5. EDGE MARGIN CHECK (15 pts) ---------- */
  const outOfMargin = textLayers.filter((l) => {
    const b = getLayerWorldAABB(l);
    return (
      b.left < edgeMargin ||
      b.right > logW - edgeMargin ||
      b.top < edgeMargin ||
      b.bottom > logH - edgeMargin
    );
  });

  let marginStatus = 'pass';
  let marginPoints = 15;
  let marginMetric = 'Good';
  let marginDesc = `All text sits inside safe outer margins (~${edgeMargin}px).`;

  if (outOfMargin.length > 0) {
    marginStatus = 'warn';
    marginPoints = 7;
    marginMetric = `${outOfMargin.length} tight`;
    marginDesc = `"${outOfMargin[0].name}" sits very close to or beyond the ${ratio} canvas edge.`;
  }

  checks.push({
    id: 'edge-margin',
    title: 'Edge Margins',
    status: marginStatus,
    points: marginPoints,
    maxPoints: 15,
    metric: marginMetric,
    description: marginDesc,
    fixAction: outOfMargin.length > 0
      ? {
          type: 'snap-margin',
          labelKey: 'ctr_fix_margin',
          layerId: outOfMargin[0].id
        }
      : null
  });

  const score = Math.max(
    0,
    Math.min(100, checks.reduce((sum, c) => sum + c.points, 0))
  );

  let tier = 'strong';
  let badgeClass = 'badge--success';
  let meterClass = 'ctr-meter__fill--success';
  let labelKey = 'ctr_strong';

  if (score < 55) {
    tier = 'risk';
    badgeClass = 'badge--danger';
    meterClass = 'ctr-meter__fill--danger';
    labelKey = 'ctr_risk';
  } else if (score < 80) {
    tier = 'fair';
    badgeClass = 'badge--warning';
    meterClass = 'ctr-meter__fill--warning';
    labelKey = 'ctr_fair';
  }

  return { score, tier, badgeClass, meterClass, labelKey, aspectRatio: ratio, checks };
}

/** Execute one-click remediation for an actionable CTR Audit warning */
export function applyCtrFix(project, fixAction) {
  if (!project || !fixAction || !fixAction.layerId) return false;
  const layer = (project.layers || []).find((l) => l.id === fixAction.layerId);
  if (!layer) return false;

  const { w: logW, h: logH, ratio } = getLogicalSize(project?.aspectRatio);
  const scale = getRatioScale(logW, logH);
  const edgeMargin = getEdgeMargin(logW, logH);

  if (fixAction.type === 'boost-contrast') {
    const aabb = getLayerWorldAABB(layer);
    const bgLum = sampleCompositeLuminance(project, aabb, layer.id);
    if (layer.pillEnabled) {
      updateLayer(layer.id, {
        pillColor: bgLum < 0.45 ? '#FFE500' : '#0B0D12',
        color: bgLum < 0.45 ? '#0B0D12' : '#FFFFFF'
      });
    } else if (bgLum < 0.45) {
      updateLayer(layer.id, {
        fillType: 'solid',
        color: '#FFE500',
        strokeEnabled: true,
        strokeColor: '#0B0D12',
        strokeWidth: Math.max(Math.round(16 * scale), Number(layer.strokeWidth) || 0)
      });
    } else {
      updateLayer(layer.id, {
        fillType: 'solid',
        color: '#FFFFFF',
        strokeEnabled: true,
        strokeColor: '#0B0D12',
        strokeWidth: Math.max(Math.round(18 * scale), Number(layer.strokeWidth) || 0)
      });
    }
    return true;
  }

  if (fixAction.type === 'boost-size') {
    const targetSize = Math.round(58 * scale);
    updateLayer(layer.id, {
      fontSize: Math.max(targetSize, Number(layer.fontSize) || targetSize)
    });
    return true;
  }

  if (fixAction.type === 'move-safezone') {
    const safeCfg = getSafeZoneConfig(ratio);
    const b = getLayerWorldAABB(layer);
    let nextX = Number(layer.x) || logW / 2;
    let nextY = Number(layer.y) || logH / 2;
    const gap = Math.round(22 * scale);

    const shiftedBox = () => ({
      left: nextX - b.width / 2,
      right: nextX + b.width / 2,
      top: nextY - b.height / 2,
      bottom: nextY + b.height / 2
    });

    if (ratio === '9:16') {
      const bottomBar = safeCfg.rects.find((z) => z.id === 'bottom-bar');
      const rightRail = safeCfg.rects.find((z) => z.id === 'right-rail');
      if (bottomBar && rectsOverlap(shiftedBox(), bottomBar)) {
        nextY -= Math.max(0, shiftedBox().bottom - (bottomBar.top - gap));
      }
      if (rightRail && rectsOverlap(shiftedBox(), rightRail)) {
        nextX -= Math.max(0, shiftedBox().right - (rightRail.left - gap));
      }
    } else if (safeCfg.rects[0]) {
      const ts = safeCfg.rects[0];
      if (rectsOverlap(shiftedBox(), ts)) {
        nextY -= Math.max(0, shiftedBox().bottom - (ts.top - gap));
        if (rectsOverlap(shiftedBox(), ts)) {
          nextX -= Math.max(0, shiftedBox().right - (ts.left - gap));
        }
      }
    }

    nextX = clampCenterToCanvas(nextX, b.width, logW, edgeMargin);
    nextY = clampCenterToCanvas(nextY, b.height, logH, edgeMargin);

    updateLayer(layer.id, { x: Math.round(nextX), y: Math.round(nextY) });
    return true;
  }

  if (fixAction.type === 'snap-margin') {
    const b = getLayerWorldAABB(layer);
    const nextX = clampCenterToCanvas(layer.x, b.width, logW, edgeMargin);
    const nextY = clampCenterToCanvas(layer.y, b.height, logH, edgeMargin);
    updateLayer(layer.id, {
      x: Math.round(nextX),
      y: Math.round(nextY)
    });
    return true;
  }

  return false;
}