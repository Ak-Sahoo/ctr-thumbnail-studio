/* =========================================================
   CTR THUMBNAIL DESIGN STUDIO — FONT LIBRARY MANAGER
   Curated Odia / Hindi / English Fonts + On-Demand Google Fonts
   + Custom .TTF / .OTF / .WOFF / .WOFF2 Upload (IndexedDB)
   ========================================================= */

const DB_NAME = 'ctr-studio-fonts-db';
const DB_VERSION = 1;
const STORE_NAME = 'customFonts';

/** Well-known Google Fonts grouped by script for high-CTR thumbnails */
export const FONT_LIBRARY = [
  /* ---------- ODIA (ଓଡ଼ିଆ) ---------- */
  {
    id: 'baloo-bhaina-2',
    label: 'Baloo Bhaina 2',
    family: 'Baloo Bhaina 2',
    cssValue: "'Baloo Bhaina 2', 'Noto Sans Odia', sans-serif",
    script: 'or',
    weights: '600;700;800',
    sample: 'ମହା ରହସ୍ୟ!',
    tag: 'Display'
  },
  {
    id: 'noto-sans-odia',
    label: 'Noto Sans Odia',
    family: 'Noto Sans Odia',
    cssValue: "'Noto Sans Odia', 'Baloo Bhaina 2', sans-serif",
    script: 'or',
    weights: '500;700;800;900',
    sample: 'ଅସଲ ସତ୍ୟ',
    tag: 'Clean Bold'
  },
  {
    id: 'noto-serif-odia',
    label: 'Noto Serif Odia',
    family: 'Noto Serif Odia',
    cssValue: "'Noto Serif Odia', 'Noto Sans Odia', serif",
    script: 'or',
    weights: '600;700;800;900',
    sample: 'ପୁରାଣ କଥା',
    tag: 'Classic'
  },
  {
    id: 'anek-odia',
    label: 'Anek Odia',
    family: 'Anek Odia',
    cssValue: "'Anek Odia', 'Noto Sans Odia', sans-serif",
    script: 'or',
    weights: '600;700;800',
    sample: 'ଜୟ ଜଗନ୍ନାଥ',
    tag: 'Modern'
  },

  /* ---------- HINDI (हिन्दी) ---------- */
  {
    id: 'noto-sans-devanagari',
    label: 'Noto Sans Devanagari',
    family: 'Noto Sans Devanagari',
    cssValue: "'Noto Sans Devanagari', 'Hind', sans-serif",
    script: 'hi',
    weights: '600;700;800;900',
    sample: 'असली सच!',
    tag: 'Clean Bold'
  },
  {
    id: 'hind',
    label: 'Hind',
    family: 'Hind',
    cssValue: "'Hind', 'Noto Sans Devanagari', sans-serif",
    script: 'hi',
    weights: '600;700',
    sample: 'बड़ा खुलासा',
    tag: 'Sharp'
  },
  {
    id: 'baloo-2',
    label: 'Baloo 2',
    family: 'Baloo 2',
    cssValue: "'Baloo 2', 'Noto Sans Devanagari', sans-serif",
    script: 'hi',
    weights: '600;700;800',
    sample: 'महादेव भजन',
    tag: 'Rounded'
  },
  {
    id: 'khand',
    label: 'Khand',
    family: 'Khand',
    cssValue: "'Khand', 'Noto Sans Devanagari', sans-serif",
    script: 'hi',
    weights: '600;700',
    sample: 'धमाका खबर',
    tag: 'Condensed'
  },
  {
    id: 'teko',
    label: 'Teko',
    family: 'Teko',
    cssValue: "'Teko', 'Noto Sans Devanagari', sans-serif",
    script: 'hi',
    weights: '600;700',
    sample: 'ब्रेकिंग न्यूज़',
    tag: 'Tall Punch'
  },
  {
    id: 'yatra-one',
    label: 'Yatra One',
    family: 'Yatra One',
    cssValue: "'Yatra One', 'Noto Sans Devanagari', serif",
    script: 'hi',
    weights: '400',
    sample: 'रहस्यमयी कथा',
    tag: 'Poster'
  },
  {
    id: 'tiro-devanagari-hindi',
    label: 'Tiro Devanagari',
    family: 'Tiro Devanagari Hindi',
    cssValue: "'Tiro Devanagari Hindi', 'Noto Sans Devanagari', serif",
    script: 'hi',
    weights: '400',
    sample: 'पुराण कथा',
    tag: 'Devotional'
  },
  {
    id: 'poppins-hi',
    label: 'Poppins',
    family: 'Poppins',
    cssValue: "'Poppins', 'Noto Sans Devanagari', sans-serif",
    script: 'hi',
    weights: '600;700;800;900',
    sample: '5 मिनट में सीखें',
    tag: 'Creator'
  },

  /* ---------- ENGLISH DISPLAY (High-CTR) ---------- */
  {
    id: 'anton',
    label: 'Anton',
    family: 'Anton',
    cssValue: "'Anton', 'Montserrat', sans-serif",
    script: 'en',
    weights: '400',
    sample: 'BIG MISTAKE',
    tag: 'Ultra Impact'
  },
  {
    id: 'bebas-neue',
    label: 'Bebas Neue',
    family: 'Bebas Neue',
    cssValue: "'Bebas Neue', 'Anton', sans-serif",
    script: 'en',
    weights: '400',
    sample: 'MUST WATCH',
    tag: 'Tall'
  },
  {
    id: 'montserrat',
    label: 'Montserrat',
    family: 'Montserrat',
    cssValue: "'Montserrat', 'Inter', sans-serif",
    script: 'en',
    weights: '700;800;900',
    sample: 'PRO EDITING',
    tag: 'Heavy'
  },
  {
    id: 'oswald',
    label: 'Oswald',
    family: 'Oswald',
    cssValue: "'Oswald', 'Montserrat', sans-serif",
    script: 'en',
    weights: '600;700',
    sample: 'STOP NOW',
    tag: 'News'
  },
  {
    id: 'archivo-black',
    label: 'Archivo Black',
    family: 'Archivo Black',
    cssValue: "'Archivo Black', 'Montserrat', sans-serif",
    script: 'en',
    weights: '400',
    sample: 'SHOCKING',
    tag: 'Chunky'
  },
  {
    id: 'bangers',
    label: 'Bangers',
    family: 'Bangers',
    cssValue: "'Bangers', 'Anton', cursive",
    script: 'en',
    weights: '400',
    sample: 'WOW! EPIC',
    tag: 'Comic'
  },
  {
    id: 'black-ops-one',
    label: 'Black Ops One',
    family: 'Black Ops One',
    cssValue: "'Black Ops One', 'Anton', sans-serif",
    script: 'en',
    weights: '400',
    sample: 'TOP SECRET',
    tag: 'Stencil'
  },
  {
    id: 'righteous',
    label: 'Righteous',
    family: 'Righteous',
    cssValue: "'Righteous', 'Montserrat', sans-serif",
    script: 'en',
    weights: '400',
    sample: 'GAME ON',
    tag: 'Modern'
  },
  {
    id: 'luckiest-guy',
    label: 'Luckiest Guy',
    family: 'Luckiest Guy',
    cssValue: "'Luckiest Guy', 'Anton', sans-serif",
    script: 'en',
    weights: '400',
    sample: 'CRAZY HACK',
    tag: 'Fun'
  },
  {
    id: 'rubik',
    label: 'Rubik',
    family: 'Rubik',
    cssValue: "'Rubik', 'Inter', sans-serif",
    script: 'en',
    weights: '600;700;800;900',
    sample: 'EASY GUIDE',
    tag: 'Tech'
  },
  {
    id: 'inter',
    label: 'Inter',
    family: 'Inter',
    cssValue: "'Inter', 'Noto Sans Odia', sans-serif",
    script: 'en',
    weights: '500;700;800;900',
    sample: 'CLEAN TITLE',
    tag: 'Minimal'
  }
];

const loadedStylesheets = new Set();
const customFonts = [];

/* ==================== INDEXEDDB HELPERS ==================== */
function openFontDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Failed to open font storage'));
  });
}

async function saveCustomFontToDb(record) {
  try {
    const db = await openFontDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
    return true;
  } catch {
    return false;
  }
}

async function deleteCustomFontFromDb(id) {
  try {
    const db = await openFontDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    /* ignore */
  }
}

async function readAllCustomFontsFromDb() {
  try {
    const db = await openFontDb();
    const list = await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return list;
  } catch {
    return [];
  }
}

function sanitizeFontName(filename = 'Custom Font') {
  const base = String(filename)
    .replace(/\.(ttf|otf|woff2?|TTF|OTF|WOFF2?)$/, '')
    .replace(/[^a-zA-Z0-9\s_-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return (base || 'Custom Font').slice(0, 36);
}

/* ==================== PUBLIC FONT API ==================== */
export function getAllFonts() {
  return [...customFonts, ...FONT_LIBRARY];
}

export function getCustomFonts() {
  return [...customFonts];
}

export function getFontSelectOptions() {
  return getAllFonts().map((f) => ({
    label: f.script === 'custom' ? `★ ${f.label} (Custom)` : `${f.label} (${f.script.toUpperCase()})`,
    value: f.cssValue
  }));
}

export function findFontByCssValue(cssValue = '') {
  const target = String(cssValue).toLowerCase();
  return getAllFonts().find((f) => f.cssValue.toLowerCase() === target) || null;
}

/**
 * Load a curated Google Font dynamically (single <link> per family).
 * Falls back silently when offline.
 */
export async function ensureGoogleFontLoaded(fontObj) {
  if (!fontObj || fontObj.script === 'custom' || !fontObj.family) return;
  const spec = `${fontObj.family.replace(/\s+/g, '+')}:wght@${fontObj.weights || '400;700'}`;
  if (!loadedStylesheets.has(spec)) {
    loadedStylesheets.add(spec);
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = `https://fonts.googleapis.com/css2?family=${spec}&display=swap`;
    link.dataset.dynamicFont = fontObj.id;
    document.head.appendChild(link);
    await new Promise((resolve) => {
      const done = () => resolve();
      link.addEventListener('load', done, { once: true });
      link.addEventListener('error', done, { once: true });
      setTimeout(done, 2500);
    });
  }
  if (document.fonts && document.fonts.load) {
    try {
      await Promise.race([
        document.fonts.load(`800 48px "${fontObj.family}"`),
        new Promise((r) => setTimeout(r, 1500))
      ]);
    } catch {
      /* ignore */
    }
  }
}

export function ensureFontsForScript(script = 'all') {
  const targets = script === 'all'
    ? FONT_LIBRARY
    : FONT_LIBRARY.filter((f) => f.script === script);
  targets.forEach((f) => {
    ensureGoogleFontLoaded(f).catch(() => {});
  });
}

async function registerCustomFontFace(record) {
  if (!record?.family || !record?.buffer) return false;
  if (typeof FontFace === 'undefined') return false;
  try {
    const face = new FontFace(record.family, record.buffer.slice(0));
    await face.load();
    document.fonts.add(face);
    return true;
  } catch {
    return false;
  }
}

/** Restore user-uploaded fonts from IndexedDB at app startup */
export async function initFontManager() {
  const saved = await readAllCustomFontsFromDb();
  for (const rec of saved) {
    const ok = await registerCustomFontFace(rec);
    if (ok && !customFonts.some((f) => f.id === rec.id)) {
      customFonts.push({
        id: rec.id,
        label: rec.label,
        family: rec.family,
        cssValue: `'${rec.family}', 'Noto Sans Odia', sans-serif`,
        script: 'custom',
        sample: 'ମହା ରହସ୍ୟ! / ABC',
        tag: 'Uploaded'
      });
    }
  }
  window.dispatchEvent(new CustomEvent('studio:fontschange'));
  return customFonts;
}

/** Upload a local .ttf / .otf / .woff / .woff2 font file into the studio */
export async function uploadCustomFontFile(file) {
  if (!file) throw new Error('No font file selected.');
  if (!/\.(ttf|otf|woff2?)$/i.test(file.name)) {
    throw new Error('Please choose a .ttf, .otf, .woff, or .woff2 font file.');
  }
  if (file.size > 12 * 1024 * 1024) {
    throw new Error('Font file must be under 12 MB.');
  }

  const buffer = await file.arrayBuffer();
  const label = sanitizeFontName(file.name);
  const id = `cf-${Date.now().toString(36)}`;
  const family = `UserFont_${id}`;

  const ok = await registerCustomFontFace({ family, buffer });
  if (!ok) {
    throw new Error('Could not parse this font file. Try a valid TTF/OTF/WOFF2 file.');
  }

  const entry = {
    id,
    label,
    family,
    cssValue: `'${family}', 'Noto Sans Odia', sans-serif`,
    script: 'custom',
    sample: 'ମହା ରହସ୍ୟ! / ABC',
    tag: 'Uploaded'
  };

  customFonts.unshift(entry);
  await saveCustomFontToDb({ id, label, family, buffer });
  window.dispatchEvent(new CustomEvent('studio:fontschange', { detail: { added: entry } }));
  return entry;
}

export async function removeCustomFont(id) {
  const idx = customFonts.findIndex((f) => f.id === id);
  if (idx === -1) return false;
  customFonts.splice(idx, 1);
  await deleteCustomFontFromDb(id);
  window.dispatchEvent(new CustomEvent('studio:fontschange'));
  return true;
}