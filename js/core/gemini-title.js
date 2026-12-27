/* =========================================================
   CTR THUMBNAIL DESIGN STUDIO — BYOK GEMINI TITLE & PACK ENGINE
   Stores user API key & model ID locally in browser storage
   (never hardcoded), fetches active models, parses .txt/.json/
   .srt scripts, generates Odia/Hindi/English titles AND full
   YouTube Packs (3 hooks, 6 titles, 2-line description, hashtags)
   and scores titles with Synergy Check
   ========================================================= */

import { analyzeTitleSynergy, extractThumbnailContext } from './title-suggester.js';

const KEY_STORAGE = 'ctr_studio_gemini_key';
const MODEL_STORAGE = 'ctr_studio_gemini_model';
const API_BASE = 'https://generativelanguage.googleapis.com/v1beta';
const REQUEST_TIMEOUT_MS = 60000;
const MODELS_TIMEOUT_MS = 25000;
const PREFERRED_MODEL = 'gemini-3.5-flash-lite';
const MAX_SCRIPT_FILE_BYTES = 2.5 * 1024 * 1024;
const MAX_JSON_COLLECT_CHARS = 18000;
export const MAX_SCRIPT_CHARS = 6000;

const DEPRECATED_MODELS = new Set([
  'gemini-2.5-flash',
  'gemini-2.5-pro',
  'gemini-2.0-flash',
  'gemini-2.0-flash-lite',
  'gemini-4-argon',
  'gemini-3.1-flash-lite-preview'
]);

const TITLES_ONLY_SCHEMA = {
  type: 'array',
  items: { type: 'string' }
};

const YOUTUBE_PACK_SCHEMA = {
  type: 'object',
  properties: {
    hooks: {
      type: 'array',
      items: { type: 'string' }
    },
    titles: {
      type: 'array',
      items: { type: 'string' }
    },
    descriptionLines: {
      type: 'array',
      items: { type: 'string' }
    },
    hashtags: {
      type: 'array',
      items: { type: 'string' }
    }
  },
  required: ['hooks', 'titles', 'descriptionLines', 'hashtags']
};

const JSON_PRIORITY_KEYS = new Set([
  'title', 'story', 'script', 'synopsis', 'summary', 'narration', 'voiceover',
  'voice_over', 'dialogue', 'dialogues', 'hook', 'hooks', 'description', 'plot',
  'climax', 'twist', 'moral', 'lesson', 'theme', 'logline', 'caption', 'text',
  'line', 'lines', 'content', 'beats', 'scenes', 'scene', 'acts', 'act',
  'chapters', 'chapter', 'shots', 'shot', 'episodes', 'episode', 'body', 'notes',
  'conflict', 'ending', 'opening', 'subtitle', 'headline'
]);

const JSON_SKIP_KEYS = new Set([
  'id', 'uuid', 'seed', 'url', 'uri', 'src', 'href', 'image', 'images',
  'image_prompt', 'imageprompt', 'video_prompt', 'videoprompt', 'visual_prompt',
  'visualprompt', 'negative_prompt', 'negativeprompt', 'prompt_negative',
  'camera', 'lens', 'lighting', 'color', 'colors', 'hex', 'rgb', 'rgba',
  'font', 'fontfamily', 'fontsize', 'resolution', 'aspect_ratio', 'aspectratio',
  'duration', 'fps', 'width', 'height', 'x', 'y', 'w', 'h', 'opacity', 'rotation',
  'scale', 'model', 'modelid', 'voice_id', 'voiceid', 'sfx', 'bgm', 'audio',
  'updatedat', 'createdat', 'timestamp', 'version', 'layers', 'background',
  'branding', 'guides', 'gradstart', 'gradmid', 'gradend', 'strokecolor',
  'glowcolor', 'extrudecolor', 'pillcolor', 'accentcolor', 'fillcolor'
]);

function normalizeText(str) {
  return String(str || '').replace(/\s+/g, ' ').trim();
}

function normalizeMultiline(str) {
  return String(str || '')
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function truncateChars(str, limit = 100) {
  const chars = Array.from(normalizeText(str));
  if (chars.length <= limit) return chars.join('');
  return `${chars.slice(0, Math.max(1, limit - 1)).join('').trimEnd()}…`;
}

function cleanLineItem(raw, limit = 100) {
  const cleaned = String(raw || '')
    .replace(/^\s*(?:\d+[.)]|[-*•])\s*/, '')
    .replace(/^\*\*|\*\*$/g, '')
    .replace(/^["'“”]+|["'“”]+$/g, '')
    .trim();
  return truncateChars(cleaned, limit);
}

function normalizeHashtag(raw) {
  let clean = normalizeText(raw).replace(/^#+/, '');
  clean = clean.replace(/[\s,.;:!?'"()[\]{}<>|/\\`~@$%^&*+=]+/g, '');
  if (!clean) return '';
  const chars = Array.from(clean);
  return `#${chars.slice(0, 36).join('')}`;
}

function safeGet(storageKey) {
  try {
    return localStorage.getItem(storageKey) || '';
  } catch {
    return '';
  }
}

function safeSet(storageKey, value) {
  try {
    localStorage.setItem(storageKey, value);
    return true;
  } catch {
    return false;
  }
}

function safeRemove(storageKey) {
  try {
    localStorage.removeItem(storageKey);
    return true;
  } catch {
    return false;
  }
}

/** Normalize model ID (strips leading "models/" and validates safe chars) */
export function cleanModelId(raw) {
  const cleaned = normalizeText(raw).replace(/^models\//i, '');
  if (!cleaned) return '';
  if (!/^[a-zA-Z0-9._-]+$/.test(cleaned)) return '';
  return cleaned;
}

/* ==================== LOCAL KEY & MODEL STORAGE ==================== */
export function getApiKey() {
  return safeGet(KEY_STORAGE).trim();
}

export function hasApiKey() {
  return getApiKey().length >= 12;
}

export function saveApiKey(rawKey) {
  const key = normalizeText(rawKey);
  if (key.length < 12) {
    return { ok: false, error: 'Please paste a valid Gemini API key.' };
  }
  const ok = safeSet(KEY_STORAGE, key);
  return ok
    ? { ok: true }
    : { ok: false, error: 'Browser storage blocked saving the key.' };
}

export function clearApiKey() {
  return safeRemove(KEY_STORAGE);
}

export function getMaskedApiKey() {
  const key = getApiKey();
  if (!key) return '';
  if (key.length <= 10) return '••••••';
  return `${key.slice(0, 4)}••••${key.slice(-4)}`;
}

export function getModelId() {
  return cleanModelId(safeGet(MODEL_STORAGE));
}

export function saveModelId(rawModel) {
  const cleaned = cleanModelId(rawModel);
  if (!cleaned) {
    return { ok: false, error: 'Enter a valid model ID shown in Google AI Studio.' };
  }
  const ok = safeSet(MODEL_STORAGE, cleaned);
  return ok
    ? { ok: true, modelId: cleaned }
    : { ok: false, error: 'Browser storage blocked saving the model ID.' };
}

/* ==================== SCRIPT IMPORT & SMART TRIMMING ==================== */
function sliceOnWordBoundary(chars, start, end, { alignStart = false, alignEnd = false } = {}) {
  let s = Math.max(0, start);
  let e = Math.min(chars.length, end);

  if (alignStart && s > 0) {
    const limit = Math.min(e, s + 40);
    while (s < limit && !/\s/.test(chars[s])) s++;
    while (s < e && /\s/.test(chars[s])) s++;
  }
  if (alignEnd && e < chars.length) {
    const limit = Math.max(s, e - 40);
    while (e > limit && !/\s/.test(chars[e - 1])) e--;
  }

  return chars.slice(s, e).join('').trim();
}

/**
 * Smartly trim long scripts (e.g. 10-min Odia/Hindi stories) on word boundaries
 * so Gemini receives Opening (45%) + Middle Turn (20%) + Climax/Ending (35%).
 */
export function trimScriptForPrompt(rawText, maxChars = MAX_SCRIPT_CHARS) {
  const cleaned = normalizeMultiline(rawText);
  if (!cleaned) return { text: '', rawChars: 0, trimmed: false };

  const chars = Array.from(cleaned);
  const rawChars = chars.length;
  const budget = Math.max(400, Number(maxChars) || MAX_SCRIPT_CHARS);

  if (rawChars <= budget) {
    return { text: cleaned, rawChars, trimmed: false };
  }

  const sep = '\n[…]\n';
  const usable = Math.max(300, budget - sep.length * 2);
  const headLen = Math.round(usable * 0.45);
  const midLen = Math.round(usable * 0.2);
  const tailLen = usable - headLen - midLen;

  const head = sliceOnWordBoundary(chars, 0, headLen, { alignEnd: true });
  const midCenter = Math.floor(rawChars * 0.5);
  const midStart = Math.max(headLen, midCenter - Math.floor(midLen / 2));
  const midEnd = Math.min(rawChars - tailLen, midStart + midLen);
  const middle = sliceOnWordBoundary(chars, midStart, midEnd, { alignStart: true, alignEnd: true });
  const tail = sliceOnWordBoundary(chars, rawChars - tailLen, rawChars, { alignStart: true });

  const parts = [head, middle, tail].filter(Boolean);
  return {
    text: parts.join(sep),
    rawChars,
    trimmed: true
  };
}

function stripSubtitleMarkup(rawText) {
  return String(rawText || '')
    .replace(/\r\n?/g, '\n')
    .replace(/^WEBVTT.*$/i, '')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => {
      if (!line) return false;
      if (/^\d+$/.test(line)) return false;
      if (/^\d{2}:\d{2}(?::\d{2})?[.,]\d{3}\s*-->/.test(line)) return false;
      return true;
    })
    .map((line) => line.replace(/<[^>]+>/g, '').trim())
    .filter(Boolean)
    .join('\n');
}

function isNoiseString(str) {
  if (!str || str.length < 4) return true;
  if (/^data:image\//i.test(str)) return true;
  if (/^https?:\/\//i.test(str)) return true;
  if (/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(str)) return true;
  if (/^[A-Za-z0-9+/=]{80,}$/.test(str)) return true;
  return false;
}

function extractTextFromJsonValue(node, { priorityOut, fallbackOut, seen, charsRef, depth = 0, inPriority = false }) {
  if (depth > 10 || charsRef.total >= MAX_JSON_COLLECT_CHARS || node === null || node === undefined) {
    return;
  }

  if (typeof node === 'string') {
    const clean = normalizeMultiline(node);
    if (isNoiseString(clean) || seen.has(clean)) return;
    if (!inPriority && clean.length < 14) return;
    seen.add(clean);
    if (inPriority) priorityOut.push(clean);
    else fallbackOut.push(clean);
    charsRef.total += Array.from(clean).length;
    return;
  }

  if (Array.isArray(node)) {
    for (let i = 0; i < node.length; i++) {
      if (charsRef.total >= MAX_JSON_COLLECT_CHARS) break;
      extractTextFromJsonValue(node[i], {
        priorityOut,
        fallbackOut,
        seen,
        charsRef,
        depth: depth + 1,
        inPriority
      });
    }
    return;
  }

  if (typeof node === 'object') {
    const keys = Object.keys(node);
    for (let i = 0; i < keys.length; i++) {
      if (charsRef.total >= MAX_JSON_COLLECT_CHARS) break;
      const key = keys[i];
      const lower = key.toLowerCase();
      if (JSON_SKIP_KEYS.has(lower)) continue;
      const nextPriority = inPriority || JSON_PRIORITY_KEYS.has(lower);
      extractTextFromJsonValue(node[key], {
        priorityOut,
        fallbackOut,
        seen,
        charsRef,
        depth: depth + 1,
        inPriority: nextPriority
      });
    }
  }
}

/**
 * Parse uploaded .txt, .md, .json, .srt, or .vtt script file into clean text
 * ready for AI Hook/Title/Description/Hashtag pack generation.
 */
export async function extractTextFromScriptFile(file) {
  if (!file) {
    return { ok: false, error: 'No script file selected.' };
  }
  if (file.size > MAX_SCRIPT_FILE_BYTES) {
    return { ok: false, error: 'Script file is too large (max 2.5 MB).' };
  }

  const fileName = String(file.name || 'script.txt');
  const ext = (fileName.split('.').pop() || '').toLowerCase();
  const allowed = new Set(['txt', 'md', 'json', 'srt', 'vtt']);
  if (ext && !allowed.has(ext) && !(file.type && (file.type.startsWith('text/') || file.type.includes('json')))) {
    return { ok: false, error: 'Please select a .txt, .json, .md, or .srt file.' };
  }

  let raw = '';
  try {
    raw = await file.text();
  } catch {
    return { ok: false, error: 'Could not read the selected file.' };
  }

  let extracted = '';
  let kind = ext || 'txt';

  if (ext === 'json' || file.type === 'application/json') {
    kind = 'json';
    try {
      const parsed = JSON.parse(raw);
      const priorityOut = [];
      const fallbackOut = [];
      const seen = new Set();
      const charsRef = { total: 0 };
      extractTextFromJsonValue(parsed, { priorityOut, fallbackOut, seen, charsRef });
      extracted = (priorityOut.length ? priorityOut : fallbackOut).join('\n');
    } catch {
      return { ok: false, error: 'Invalid JSON file format. Check brackets/quotes.' };
    }
  } else if (ext === 'srt' || ext === 'vtt') {
    kind = ext;
    extracted = stripSubtitleMarkup(raw);
  } else {
    kind = ext === 'md' ? 'md' : 'txt';
    extracted = normalizeMultiline(raw);
  }

  if (!extracted) {
    return { ok: false, error: 'No readable story or script text found in this file.' };
  }

  const { text, rawChars, trimmed } = trimScriptForPrompt(extracted, MAX_SCRIPT_CHARS);
  return {
    ok: true,
    fileName,
    kind,
    rawChars,
    usedChars: Array.from(text).length,
    trimmed,
    text
  };
}

/* ==================== FETCH WITH TIMEOUT & ERRORS ==================== */
async function fetchWithTimeout(url, options = {}, timeoutMs = REQUEST_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

function formatApiError(status, payload) {
  const serverMsg = payload?.error?.message ? String(payload.error.message).slice(0, 220) : '';
  if (status === 400) return serverMsg || 'Invalid request or model name. Check Model ID.';
  if (status === 401 || status === 403) {
    return serverMsg
      ? `Access error (${status}): ${serverMsg}`
      : 'API key rejected or restricted. Check Google AI Studio / Cloud restrictions.';
  }
  if (status === 404) {
    return serverMsg
      ? `404: ${serverMsg}`
      : 'Model ID not found or retired. Tap "Load Models" to pick an active model.';
  }
  if (status === 429) {
    return serverMsg
      ? `Quota/Rate limit: ${serverMsg}`
      : 'Rate limit or quota reached. Wait a moment and try again.';
  }
  return serverMsg || `Gemini API error (${status}).`;
}

/**
 * Fetch available generateContent Gemini models for the saved key.
 * Prioritizes gemini-3.5-flash-lite and newest flash/helium models automatically.
 */
export async function fetchAvailableGeminiModels(overrideKey = '') {
  const apiKey = normalizeText(overrideKey) || getApiKey();
  if (!apiKey) {
    throw new Error('Save your Gemini API key first.');
  }

  let res;
  try {
    res = await fetchWithTimeout(
      `${API_BASE}/models`,
      {
        method: 'GET',
        headers: { 'x-goog-api-key': apiKey }
      },
      MODELS_TIMEOUT_MS
    );
  } catch (err) {
    if (err?.name === 'AbortError') {
      throw new Error('Network timeout while loading models.');
    }
    throw new Error('Could not reach Gemini API. Check internet connection.');
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(formatApiError(res.status, data));
  }

  const list = Array.isArray(data?.models) ? data.models : [];
  const SKIP_RE = /(embedding|imagen|veo|tts|image|audio|live|robotics|computer-use|aqa|transcribe|nano-banana|omni|genie|cyber)/i;
  const usable = list
    .filter((m) => {
      const name = String(m?.name || '').toLowerCase();
      const methods = Array.isArray(m?.supportedGenerationMethods)
        ? m.supportedGenerationMethods
        : [];
      return (
        name.includes('gemini') &&
        !SKIP_RE.test(name) &&
        !DEPRECATED_MODELS.has(cleanModelId(name)) &&
        methods.includes('generateContent')
      );
    })
    .map((m) => ({
      id: cleanModelId(m.name),
      label: normalizeText(m.displayName || m.name).slice(0, 60)
    }))
    .filter((m) => Boolean(m.id));

  // Sort newest version first (treats gemini-helium as gen-4), then flash models
  const parseVer = (id) => {
    const s = String(id).toLowerCase();
    if (s.includes('gemini-helium')) return 4.0;
    const match = s.match(/gemini-(\d+(?:\.\d+)?)/i);
    return match ? parseFloat(match[1]) : 0;
  };
  const speedTier = (id) => {
    const s = String(id).toLowerCase();
    if (s.includes('flash') && !s.includes('flash-lite')) return 0;
    if (s.includes('flash-lite')) return 1;
    if (s.includes('helium') || s.includes('hydrogen')) return 1;
    return 2;
  };
  const previewTier = (id) => (/(preview|exp|beta)/i.test(id) ? 1 : 0);

  usable.sort((a, b) => {
    const verDiff = parseVer(b.id) - parseVer(a.id);
    if (verDiff !== 0) return verDiff;
    const tierDiff = speedTier(a.id) - speedTier(b.id);
    if (tierDiff !== 0) return tierDiff;
    const prevDiff = previewTier(a.id) - previewTier(b.id);
    if (prevDiff !== 0) return prevDiff;
    return b.id.localeCompare(a.id);
  });

  const prefIdx = usable.findIndex((m) => m.id === PREFERRED_MODEL);
  if (prefIdx > 0) {
    const [pref] = usable.splice(prefIdx, 1);
    usable.unshift(pref);
  }

  const savedModel = getModelId();
  if (usable.length > 0 && (!savedModel || DEPRECATED_MODELS.has(savedModel))) {
    saveModelId(usable[0].id);
  }

  return usable;
}

async function resolveActiveModelId(requestedModelId, apiKey) {
  let modelId = cleanModelId(requestedModelId || getModelId());
  if (DEPRECATED_MODELS.has(modelId)) {
    modelId = PREFERRED_MODEL;
    saveModelId(modelId);
  }
  if (!modelId) {
    const models = await fetchAvailableGeminiModels(apiKey);
    if (!models.length) {
      throw new Error('No active Gemini models found for this key.');
    }
    modelId = models[0].id;
    saveModelId(modelId);
  }
  return modelId;
}

async function requestGeminiContent(modelId, apiKey, prompt, { responseJsonSchema = null, maxOutputTokens = 3072 } = {}) {
  const url = `${API_BASE}/models/${encodeURIComponent(modelId)}:generateContent`;

  const doPost = async (useSchema) => {
    // Sampling parameters (temperature/top_p/top_k) intentionally omitted for Gemini 3.5+/4 compatibility
    const generationConfig = { maxOutputTokens };
    if (useSchema && responseJsonSchema) {
      generationConfig.responseMimeType = 'application/json';
      generationConfig.responseJsonSchema = responseJsonSchema;
    }

    let res;
    try {
      res = await fetchWithTimeout(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey
        },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig
        })
      });
    } catch (err) {
      if (err?.name === 'AbortError') {
        throw new Error('Request timed out. Check your connection and retry.');
      }
      throw new Error('Network error while calling Gemini API.');
    }

    const data = await res.json().catch(() => ({}));
    return { res, data };
  };

  let { res, data } = await doPost(Boolean(responseJsonSchema));

  // Fallback once without structured schema if a legacy/custom model rejects schema fields
  if (!res.ok && res.status === 400 && responseJsonSchema) {
    const msg = String(data?.error?.message || '').toLowerCase();
    if (msg.includes('schema') || msg.includes('responsemimetype') || msg.includes('responsejsonschema')) {
      ({ res, data } = await doPost(false));
    }
  }

  if (!res.ok) {
    throw new Error(formatApiError(res.status, data));
  }

  const blockReason = data?.promptFeedback?.blockReason;
  if (blockReason) {
    throw new Error(`Request blocked by Gemini safety filter (${blockReason}).`);
  }

  const candidate = data?.candidates?.[0];
  const finishReason = candidate?.finishReason;
  const parts = candidate?.content?.parts || [];
  const rawText = parts
    .map((p) => (typeof p?.text === 'string' && !p?.thought ? p.text : ''))
    .join('\n')
    .trim();

  if (!rawText) {
    if (finishReason === 'MAX_TOKENS') {
      throw new Error('AI response hit the token limit before finishing. Try a shorter script.');
    }
    if (finishReason === 'SAFETY') {
      throw new Error('Response blocked by safety filter. Soften intense words in summary/script.');
    }
    throw new Error('AI returned an empty response. Please try again.');
  }

  return rawText;
}

/* ==================== PROMPTS & RESPONSE PARSERS ==================== */
function getLanguageName(code) {
  if (code === 'or') return 'Odia (ଓଡ଼ିଆ script)';
  if (code === 'hi') return 'Hindi (Devanagari script)';
  return 'English';
}

function buildTitlePrompt({ ctx, ratio, script, category, topicHint, storySummary, scriptText, channelName }) {
  const isShorts = ratio === '9:16';
  const targetLen = isShorts
    ? '35 to 55 characters (include #Shorts or #OdiaShorts)'
    : '45 to 70 characters (strong hook in first 50 characters)';
  const langLabel = getLanguageName(script);

  const lines = [
    'You are an experienced YouTube copywriter helping craft clear, curiosity-driven video titles.',
    `Write exactly 6 distinct YouTube title options in ${langLabel}.`,
    `Format: ${isShorts ? 'YouTube Shorts (9:16)' : ratio === '1:1' ? 'Square Post (1:1)' : 'Long-form YouTube Video (16:9)'}.`,
    `Style/niche: ${category}.`,
    `Target length per title: ${targetLen}.`,
    'Important rules:',
    '- Do NOT copy or repeat the exact headline words already printed on the thumbnail; instead complement them with emotion, curiosity, stakes, or a search keyword.',
    '- Mix angles across the 6 titles: Curiosity, Mystery, Emotional, Alert/Question, Story Hook, and Search/SEO.',
    '- Avoid spammy ALL-CAPS overload or misleading clickbait.',
    '- Follow the provided JSON array schema with 6 plain title strings only.'
  ];

  if (ctx.allText) {
    lines.push(`Text currently printed ON the thumbnail: "${ctx.allText}"`);
  }
  if (topicHint) {
    lines.push(`Main topic / character keyword: "${topicHint}"`);
  }
  if (storySummary) {
    lines.push(`One-line video/story summary: "${storySummary}"`);
  }
  if (scriptText) {
    lines.push(`Video script excerpt:\n"""\n${scriptText}\n"""`);
  }
  if (channelName) {
    lines.push(`Channel name (optional subtle use in 1 title only): "${channelName}"`);
  }

  return lines.join('\n');
}

function buildYoutubePackPrompt({ ctx, ratio, script, category, topicHint, storySummary, scriptText, channelName }) {
  const isShorts = ratio === '9:16';
  const targetLen = isShorts
    ? '35 to 55 characters (include #Shorts)'
    : '45 to 70 characters (strong hook in first 50 characters)';
  const langLabel = getLanguageName(script);

  const lines = [
    'You are an expert YouTube strategist and copywriter for regional Indian storytelling, mythological tales, and devotional videos.',
    `Write ALL outputs in ${langLabel} (keep proper channel handle or #Shorts tag intact if applicable).`,
    `Video format: ${isShorts ? 'YouTube Shorts (9:16)' : ratio === '1:1' ? 'Square Community Post (1:1)' : 'Long-form YouTube Video (16:9)'}.`,
    `Style/niche: ${category}.`,
    'Generate a complete upload pack following the provided JSON schema:',
    '1. "hooks": exactly 3 ultra-short punchy thumbnail texts (2 to 4 words each, high emotion/curiosity/mystery, suitable for big bold text on a mobile thumbnail). Keep them distinct from each other.',
    `2. "titles": exactly 6 distinct YouTube video titles (${targetLen}). Mix Curiosity, Mystery, Emotional, Alert/Question, Story Hook, and Search/SEO. Do NOT repeat the exact headline words already printed on the thumbnail — complement them instead.`,
    '3. "descriptionLines": exactly 2 compelling opening lines for the YouTube description (Line 1: emotional story hook without spoilers; Line 2: natural topic/search context inviting viewers to watch). No hashtags inside descriptionLines.',
    `4. "hashtags": 6 to 8 relevant hashtags starting with "#" with no spaces inside each tag${isShorts ? ' (include #Shorts)' : ''}.`,
    'Avoid spammy clickbait or inventing characters/events that contradict the script.'
  ];

  if (ctx.allText) {
    lines.push(`Text currently printed ON the thumbnail: "${ctx.allText}"`);
  }
  if (topicHint) {
    lines.push(`Main topic / character keyword: "${topicHint}"`);
  }
  if (storySummary) {
    lines.push(`Short story summary: "${storySummary}"`);
  }
  if (channelName) {
    lines.push(`Channel name: "${channelName}"`);
  }
  if (scriptText) {
    lines.push(`Source script / story excerpt:\n"""\n${scriptText}\n"""`);
  }

  return lines.join('\n');
}

function stripCodeFences(rawText) {
  return String(rawText || '')
    .replace(/```json/gi, '')
    .replace(/```/g, '')
    .trim();
}

function extractJsonArray(rawText) {
  const stripped = stripCodeFences(rawText);
  const start = stripped.indexOf('[');
  const end = stripped.lastIndexOf(']');
  if (start === -1 || end <= start) return null;
  try {
    const parsed = JSON.parse(stripped.slice(start, end + 1));
    if (Array.isArray(parsed)) {
      return parsed.filter((item) => typeof item === 'string');
    }
  } catch {
    return null;
  }
  return null;
}

function extractJsonObject(rawText) {
  const stripped = stripCodeFences(rawText);
  const start = stripped.indexOf('{');
  const end = stripped.lastIndexOf('}');
  if (start === -1 || end <= start) return null;
  try {
    const parsed = JSON.parse(stripped.slice(start, end + 1));
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed;
    }
  } catch {
    return null;
  }
  return null;
}

function dedupeList(arr, { limit = 8, maxChars = 100, minChars = 3, transform = null } = {}) {
  const seen = new Set();
  const out = [];
  if (!Array.isArray(arr)) return out;
  for (let i = 0; i < arr.length; i++) {
    let item = transform ? transform(arr[i]) : cleanLineItem(arr[i], maxChars);
    if (!item || Array.from(item).length < minChars) continue;
    if (/^here are\b/i.test(item)) continue;
    if (seen.has(item)) continue;
    seen.add(item);
    out.push(item);
    if (out.length >= limit) break;
  }
  return out;
}

function parseTitlesFromText(rawText) {
  const jsonArr = extractJsonArray(rawText);
  const candidates = jsonArr
    ? jsonArr
    : stripCodeFences(rawText).split('\n');
  return dedupeList(candidates, { limit: 8, maxChars: 100, minChars: 8 });
}

/* ==================== MAIN AI TITLE GENERATOR ==================== */
export async function generateAiTitles(project, options = {}) {
  const apiKey = getApiKey();
  if (!apiKey) {
    throw new Error('Add your Gemini API key first.');
  }

  const modelId = await resolveActiveModelId(options.modelId, apiKey);
  const ctx = extractThumbnailContext(project);
  const ratio = options.ratio || ctx.ratio || '16:9';
  const script = options.script && options.script !== 'auto' ? options.script : ctx.script;
  const category = options.category && options.category !== 'auto' ? options.category : ctx.category;
  const topicHint = normalizeText(options.topicHint);
  const storySummary = normalizeText(options.storySummary).slice(0, 260);
  const scriptText = options.scriptText ? trimScriptForPrompt(options.scriptText, MAX_SCRIPT_CHARS).text : '';
  const channelName = normalizeText(options.channelName);

  const prompt = buildTitlePrompt({
    ctx,
    ratio,
    script,
    category,
    topicHint,
    storySummary,
    scriptText,
    channelName
  });

  const rawText = await requestGeminiContent(modelId, apiKey, prompt, {
    responseJsonSchema: TITLES_ONLY_SCHEMA,
    maxOutputTokens: 3072
  });

  const parsedTitles = parseTitlesFromText(rawText);
  if (!parsedTitles.length) {
    throw new Error('AI returned an empty or unexpected format. Please try again.');
  }

  const angles = ['AI Mix 1', 'AI Mix 2', 'AI Mix 3', 'AI Mix 4', 'AI Mix 5', 'AI Mix 6'];
  const suggestions = parsedTitles.map((title, idx) => ({
    angle: angles[idx] || 'AI Idea',
    title,
    ...analyzeTitleSynergy(title, project, { ratio })
  }));

  suggestions.sort((a, b) => b.score - a.score);

  return {
    script,
    category,
    ratio,
    modelId,
    source: 'ai',
    suggestions
  };
}

/* ==================== FULL YOUTUBE PACK GENERATOR (HOOKS + TITLES + DESC + TAGS) ==================== */
export async function generateAiYoutubePack(project, options = {}) {
  const apiKey = getApiKey();
  if (!apiKey) {
    throw new Error('Add your Gemini API key first.');
  }

  const modelId = await resolveActiveModelId(options.modelId, apiKey);
  const ctx = extractThumbnailContext(project);
  const ratio = options.ratio || ctx.ratio || '16:9';
  const script = options.script && options.script !== 'auto' ? options.script : ctx.script;
  const category = options.category && options.category !== 'auto' ? options.category : ctx.category;
  const topicHint = normalizeText(options.topicHint);
  const storySummary = normalizeText(options.storySummary).slice(0, 400);
  const scriptMeta = options.scriptText ? trimScriptForPrompt(options.scriptText, MAX_SCRIPT_CHARS) : { text: '', rawChars: 0, trimmed: false };
  const channelName = normalizeText(options.channelName);

  const prompt = buildYoutubePackPrompt({
    ctx,
    ratio,
    script,
    category,
    topicHint,
    storySummary,
    scriptText: scriptMeta.text,
    channelName
  });

  const rawText = await requestGeminiContent(modelId, apiKey, prompt, {
    responseJsonSchema: YOUTUBE_PACK_SCHEMA,
    maxOutputTokens: 4096
  });

  const obj = extractJsonObject(rawText);
  if (!obj) {
    throw new Error('AI returned an unexpected pack format. Please tap Generate again.');
  }

  const hooks = dedupeList(obj.hooks, { limit: 3, maxChars: 38, minChars: 2 });
  const titles = dedupeList(obj.titles, { limit: 6, maxChars: 100, minChars: 8 });
  const descriptionLines = dedupeList(obj.descriptionLines, { limit: 2, maxChars: 220, minChars: 10 });
  const hashtags = dedupeList(obj.hashtags, {
    limit: 8,
    minChars: 2,
    transform: (val) => normalizeHashtag(val)
  });

  if (ratio === '9:16' && !hashtags.some((h) => h.toLowerCase() === '#shorts')) {
    if (hashtags.length >= 8) hashtags.pop();
    hashtags.unshift('#Shorts');
  }

  if (!titles.length && !hooks.length) {
    throw new Error('AI pack came back empty. Add a short summary or script and retry.');
  }

  const angles = ['AI Mix 1', 'AI Mix 2', 'AI Mix 3', 'AI Mix 4', 'AI Mix 5', 'AI Mix 6'];
  const suggestions = titles.map((title, idx) => ({
    angle: angles[idx] || 'AI Idea',
    title,
    ...analyzeTitleSynergy(title, project, { ratio })
  }));
  suggestions.sort((a, b) => b.score - a.score);

  return {
    script,
    category,
    ratio,
    modelId,
    source: 'ai-pack',
    scriptTrimmed: scriptMeta.trimmed,
    scriptRawChars: scriptMeta.rawChars,
    hooks,
    suggestions,
    descriptionLines,
    descriptionText: descriptionLines.join('\n'),
    hashtags
  };
}