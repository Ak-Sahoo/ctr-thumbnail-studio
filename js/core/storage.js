/* =========================================================
   CTR THUMBNAIL DESIGN STUDIO — STORAGE & PROJECT I/O
   Autosave, Draft Library, A/B Persistence, JSON & Image Files
   ========================================================= */

import {
  createId,
  deepClone,
  getProject,
  loadProjectData,
  serializeProject,
  setAbSlot,
  setSaveMeta,
  subscribe
} from './state.js';
import { renderToDataUrl } from './renderer.js';
import { debounce } from '../ui/dom.js';

const AUTOSAVE_KEY = 'ctr-studio-autosave-v1';
const DRAFTS_KEY = 'ctr-studio-drafts-v1';
const AB_KEY = 'ctr-studio-ab-v1';
const MAX_DRAFTS = 10;
const MAX_IMAGE_BYTES = 12 * 1024 * 1024; // 12 MB safety cap

function safeSetItem(key, value) {
  try {
    localStorage.setItem(key, value);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err };
  }
}

function safeGetJson(key, fallback = null) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function makeSafeFilename(title, ext) {
  const base = String(title || 'ctr-thumbnail')
    .trim()
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, '')
    .replace(/\s+/g, '-')
    .slice(0, 60);
  return `${base || 'ctr-thumbnail'}.${ext}`;
}

/* ==================== AUTOSAVE ==================== */
export function hasAutosave() {
  const data = safeGetJson(AUTOSAVE_KEY, null);
  return Boolean(data && typeof data === 'object' && Array.isArray(data.layers));
}

export function getAutosaveMeta() {
  const data = safeGetJson(AUTOSAVE_KEY, null);
  if (!data) return null;
  return {
    title: data.title || 'Untitled Thumbnail',
    updatedAt: Number(data.updatedAt) || Date.now(),
    layerCount: Array.isArray(data.layers) ? data.layers.length : 0
  };
}

export function loadAutosave() {
  const data = safeGetJson(AUTOSAVE_KEY, null);
  if (!data) return null;
  return loadProjectData(data, { resetHistory: true });
}

export function saveAutosaveNow() {
  const payload = {
    ...serializeProject(),
    version: 1,
    updatedAt: Date.now()
  };
  const res = safeSetItem(AUTOSAVE_KEY, JSON.stringify(payload));
  if (res.ok) {
    setSaveMeta('saved', payload.updatedAt);
    return true;
  }
  setSaveMeta('error');
  return false;
}

export function clearAutosave() {
  try {
    localStorage.removeItem(AUTOSAVE_KEY);
  } catch {
    /* ignore */
  }
}

export function initAutosave() {
  const debouncedSave = debounce(() => {
    saveAutosaveNow();
  }, 900);
  
  return subscribe(['project', 'layers'], () => {
    debouncedSave();
  });
}

/* ==================== LOCAL DRAFTS ==================== */
export function listDrafts() {
  const list = safeGetJson(DRAFTS_KEY, []);
  return Array.isArray(list) ? list : [];
}

export function saveCurrentAsDraft() {
  const project = getProject();
  let thumb = '';
  try {
    thumb = renderToDataUrl(project, {
  maxEdge: 320,
  aspectRatio: project?.aspectRatio,
  mime: 'image/jpeg',
  quality: 0.72
});
  } catch {
    thumb = '';
  }
  
  const entry = {
    id: createId('drf'),
    title: project.title || 'Untitled Thumbnail',
    savedAt: Date.now(),
    thumb,
    project: serializeProject()
  };
  
  const drafts = [entry, ...listDrafts()].slice(0, MAX_DRAFTS);
  const res = safeSetItem(DRAFTS_KEY, JSON.stringify(drafts));
  if (!res.ok) {
    return { ok: false, reason: 'quota' };
  }
  return { ok: true, draft: entry, drafts };
}

export function openDraftById(id) {
  const found = listDrafts().find((d) => d.id === id);
  if (!found || !found.project) return null;
  return loadProjectData(found.project, { resetHistory: true });
}

export function deleteDraftById(id) {
  const drafts = listDrafts().filter((d) => d.id !== id);
  safeSetItem(DRAFTS_KEY, JSON.stringify(drafts));
  return drafts;
}

/* ==================== A/B SLOT PERSISTENCE ==================== */
export function hydrateAbSlots() {
  const saved = safeGetJson(AB_KEY, null);
  if (!saved || typeof saved !== 'object') return;
  if (saved.A && saved.A.project) setAbSlot('A', saved.A);
  if (saved.B && saved.B.project) setAbSlot('B', saved.B);
}

export function persistAbSlots(abSlots) {
  const clean = {
    A: abSlots?.A ? deepClone(abSlots.A) : null,
    B: abSlots?.B ? deepClone(abSlots.B) : null
  };
  return safeSetItem(AB_KEY, JSON.stringify(clean)).ok;
}

/* ==================== PROJECT JSON EXPORT / IMPORT ==================== */
export function exportProjectJson() {
  const project = getProject();
  const payload = {
    app: 'CTR Thumbnail Design Studio',
    version: 1,
    exportedAt: new Date().toISOString(),
    project: serializeProject()
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = makeSafeFilename(project.title, 'json');
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function importProjectJsonFile(file) {
  return new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error('No file selected.'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read file.'));
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}'));
        const projectPayload = parsed.project && typeof parsed.project === 'object' ?
          parsed.project :
          parsed;
        if (!projectPayload || !Array.isArray(projectPayload.layers)) {
          reject(new Error('Invalid thumbnail project JSON format.'));
          return;
        }
        const loaded = loadProjectData(projectPayload, { resetHistory: true });
        resolve(loaded);
      } catch {
        reject(new Error('File is not valid JSON.'));
      }
    };
    reader.readAsText(file);
  });
}

/* ==================== IMAGE UPLOAD & OPTIMIZATION ==================== */
export function readImageFile(file, { maxEdge = 1600 } = {}) {
  return new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error('No image file selected.'));
      return;
    }
    if (!/^image\/(png|jpeg|jpg|webp|gif)$/i.test(file.type)) {
      reject(new Error('Unsupported format. Please use PNG, JPG, or WebP.'));
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      reject(new Error('Image is larger than 12 MB. Please compress it first.'));
      return;
    }
    
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => {
      const rawDataUrl = String(reader.result || '');
      const img = new Image();
      img.onerror = () => reject(new Error('Could not decode image data.'));
      img.onload = () => {
        const nw = img.naturalWidth || 640;
        const nh = img.naturalHeight || 480;
        const needsResize = Math.max(nw, nh) > maxEdge && file.type !== 'image/gif';
        
        if (!needsResize) {
          resolve({
            name: file.name.replace(/\.[^.]+$/, ''),
            src: rawDataUrl,
            naturalW: nw,
            naturalH: nh
          });
          return;
        }
        
        const scale = maxEdge / Math.max(nw, nh);
        const tw = Math.max(1, Math.round(nw * scale));
        const th = Math.max(1, Math.round(nh * scale));
        const c = document.createElement('canvas');
        c.width = tw;
        c.height = th;
        const g = c.getContext('2d');
        g.drawImage(img, 0, 0, tw, th);
        
        // Preserve transparency for PNG/WebP cutouts; compress JPG photos
        const outMime = file.type === 'image/jpeg' ? 'image/jpeg' : 'image/png';
        const outDataUrl = outMime === 'image/jpeg' ?
          c.toDataURL('image/jpeg', 0.9) :
          c.toDataURL('image/png');
        
        resolve({
          name: file.name.replace(/\.[^.]+$/, ''),
          src: outDataUrl,
          naturalW: tw,
          naturalH: th
        });
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  });
}