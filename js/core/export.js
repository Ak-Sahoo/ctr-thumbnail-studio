/* =========================================================
   CTR THUMBNAIL DESIGN STUDIO — EXPORT & SIZE OPTIMIZER
   Offscreen High-Res Render, 2 MB YouTube Limit Meter & Download
   ========================================================= */

import { getResolutionDimensions, setEstimatedBytes, subscribe } from './state.js';
import { ensureProjectImagesLoaded, renderScene } from './renderer.js';

export const YT_MAX_BYTES = 2 * 1024 * 1024; // 2 MB YouTube custom thumbnail limit
const YT_WARN_BYTES = Math.round(YT_MAX_BYTES * 0.85);

const FORMAT_META = {
  jpeg: { mime: 'image/jpeg', ext: 'jpg', label: 'JPG', lossy: true },
  webp: { mime: 'image/webp', ext: 'webp', label: 'WebP', lossy: true },
  png: { mime: 'image/png', ext: 'png', label: 'PNG', lossy: false }
};

export function getFormatMeta(format = 'jpeg') {
  return FORMAT_META[format] || FORMAT_META.jpeg;
}

export function sanitizeExportFilename(title, ext) {
  const cleaned = String(title || 'ctr-thumbnail')
    .trim()
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, '')
    .replace(/\s+/g, '-')
    .slice(0, 64);
  return `${cleaned || 'ctr-thumbnail'}.${ext}`;
}

async function waitForFontsSoft(timeoutMs = 1500) {
  if (!document.fonts || !document.fonts.ready) return;
  await Promise.race([
    document.fonts.ready.catch(() => {}),
    new Promise((resolve) => setTimeout(resolve, timeoutMs))
  ]);
}

function canvasToBlob(canvas, mime, quality) {
  return new Promise((resolve, reject) => {
    try {
      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else reject(new Error('Browser failed to encode thumbnail image.'));
        },
        mime,
        quality
      );
    } catch (err) {
      reject(err);
    }
  });
}

export async function renderExportCanvas(project, resolution = null, { waitFonts = true } = {}) {
  const dims = getResolutionDimensions(resolution || project?.resolution || '720p');
  await ensureProjectImagesLoaded(project);
  if (waitFonts) await waitForFontsSoft();
  
  const canvas = document.createElement('canvas');
  canvas.width = dims.width;
  canvas.height = dims.height;
  const ctx = canvas.getContext('2d');
  renderScene(ctx, project, {
    width: dims.width,
    height: dims.height,
    updateBounds: false
  });
  return { canvas, width: dims.width, height: dims.height };
}

/**
 * Render and measure exact output Blob size for JPG / WebP / PNG.
 */
export async function estimateExport(project, { format = 'jpeg', quality = 0.88, resolution = null, waitFonts = true } = {}) {
  const meta = getFormatMeta(format);
  const { canvas, width, height } = await renderExportCanvas(project, resolution, { waitFonts });
  const q = meta.lossy ? Math.max(0.4, Math.min(1, Number(quality) || 0.88)) : undefined;
  let blob = await canvasToBlob(canvas, meta.mime, q);
  
  // Fallback if a browser lacks WebP encoding
  let resolvedFormat = format;
  if (blob.type && blob.type !== meta.mime && format === 'webp') {
    resolvedFormat = 'jpeg';
    blob = await canvasToBlob(canvas, 'image/jpeg', q ?? 0.88);
  }
  
  const bytes = blob.size;
  return {
    blob,
    bytes,
    width,
    height,
    format: resolvedFormat,
    mime: blob.type || meta.mime,
    ext: getFormatMeta(resolvedFormat).ext,
    overLimit: bytes > YT_MAX_BYTES,
    warnLimit: bytes > YT_WARN_BYTES && bytes <= YT_MAX_BYTES
  };
}

/** Download final rendered thumbnail cleanly */
export async function downloadThumbnail(project, options = {}) {
  const result = await estimateExport(project, { ...options, waitFonts: true });
  const filename = sanitizeExportFilename(project.title, result.ext);
  const url = URL.createObjectURL(result.blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2500);
  return { ...result, filename };
}

/** Keep the status bar JPG size badge fresh without lagging canvas drags */
export function initLiveSizeEstimator(getProjectFn) {
  let timer = null;
  let busy = false;
  let queued = false;
  
  const run = async () => {
    if (busy) {
      queued = true;
      return;
    }
    busy = true;
    try {
      const proj = getProjectFn();
      const res = await estimateExport(proj, {
        format: 'jpeg',
        quality: 0.88,
        resolution: proj.resolution,
        waitFonts: false
      });
      setEstimatedBytes(res.bytes);
    } catch {
      /* ignore silent background estimate failure */
    } finally {
      busy = false;
      if (queued) {
        queued = false;
        schedule();
      }
    }
  };
  
  const schedule = () => {
    clearTimeout(timer);
    timer = setTimeout(run, 650);
  };
  
  const unsub = subscribe(['project', 'layers'], schedule);
  schedule();
  return unsub;
}