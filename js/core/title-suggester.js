/* =========================================================
   CTR THUMBNAIL DESIGN STUDIO — HIGH-CTR TITLE SUGGESTER
   Offline Smart Title Engine (Odia / Hindi / English),
   Anti-Duplication Synergy Checker & Mobile Cut-Off Preview
   ========================================================= */

const STOP_WORDS = new Set([
  // English
  'the', 'a', 'an', 'is', 'are', 'was', 'were', 'to', 'of', 'in', 'on', 'at',
  'for', 'with', 'and', 'or', 'but', 'by', 'from', 'this', 'that', 'it', 'be',
  // Odia
  'ଓ', 'ଏବଂ', 'କି', 'କିମ୍ବା', 'ତ', 'ନା', 'ଯେ', 'ସେ', 'ଏହା', 'ତାହା', 'ହେଲା',
  'ହୋଇ', 'ଅଛି', 'ଥିଲା', 'କରି', 'କର', 'ପାଇଁ', 'ରେ', 'ରୁ', 'କୁ', 'ଙ୍କ', 'ର', 'ମତେ',
  // Hindi
  'का', 'की', 'के', 'को', 'में', 'से', 'पर', 'और', 'या', 'है', 'हैं', 'था',
  'थी', 'थे', 'ने', 'भी', 'तो', 'यह', 'वह', 'इस', 'उस', 'हो', 'कर', 'लिए'
]);

const POWER_WORDS = [
  // Odia
  'ରହସ୍ୟ', 'ଅଲୌକିକ', 'ସ୍ତବ୍ଧ', 'ଆଶ୍ଚର୍ଯ୍ୟ', 'ସତ୍ୟ', 'ଅସଲ', 'ସତର୍କ', 'ଦୁର୍ଲଭ',
  'ଦିବ୍ୟ', 'ଶାନ୍ତି', 'ଭୁଲ', 'ଜାଣନ୍ତୁ', 'ଶୁଣନ୍ତୁ', 'କାହିଁକି', 'କେମିତି', 'ମହା',
  // Hindi
  'रहस्य', 'चमत्कार', 'असली', 'सच', 'सावधान', 'गलती', 'अनसुनी', 'क्यों', 'कैसे',
  'अद्भुत', 'शांति', 'दिव्य', 'पावन', 'जरूर',
  // English
  'secret', 'truth', 'shocking', 'mistake', 'stop', 'why', 'how', 'never',
  'hidden', 'real', 'best', 'mystery', 'untold', 'watch', 'before', 'vs'
];

const UNICODE_PUNCT_RE = /[.,!?।॥|•·\-–—:;'"()[\]{}<>/\\+*=~`@#$%^&]+/g;

function normalizeText(str) {
  return String(str || '').replace(/\s+/g, ' ').trim();
}

function truncateByChars(str, limit) {
  const chars = Array.from(normalizeText(str));
  if (chars.length <= limit) return chars.join('');
  return `${chars.slice(0, Math.max(1, limit - 1)).join('').trimEnd()}…`;
}

/** Extract meaningful Unicode tokens without breaking Odia/Devanagari matras */
function extractTokens(text, { dropStopWords = true } = {}) {
  const cleaned = normalizeText(text)
    .toLowerCase()
    .replace(UNICODE_PUNCT_RE, ' ');
  const parts = cleaned.split(/\s+/).filter(Boolean);
  const seen = new Set();
  const out = [];

  for (let i = 0; i < parts.length; i++) {
    const w = parts[i];
    if (w.length < 2) continue;
    if (dropStopWords && STOP_WORDS.has(w)) continue;
    if (!seen.has(w)) {
      seen.add(w);
      out.push(w);
    }
  }
  return out;
}

/** Detect script from text (Odia / Hindi / English) */
export function detectScript(text) {
  const s = String(text || '');
  if (/[\u0B00-\u0B7F]/.test(s)) return 'or';
  if (/[\u0900-\u097F]/.test(s)) return 'hi';
  return 'en';
}

/** Guess video niche/category from thumbnail text and project title */
export function detectCategory(text, fallbackTitle = '') {
  const s = `${text || ''} ${fallbackTitle || ''}`.toLowerCase();

  if (/(ଭଜନ|ପ୍ରାର୍ଥନା|ଜଗନ୍ନାଥ|ଈଶ୍ୱର|ମହାଦେବ|ଶିବ|କୃଷ୍ଣ|ରାମ|ମାଆ|ଦେବୀ|ଆରତୀ|କୀର୍ତ୍ତନ|भजन|महादेव|शिव|ईश्वर|आरती|कृष्ण|bhajan|devotional|prayer|mantra|aarti|song)/.test(s)) {
    return 'bhajan';
  }
  if (/(ବନାମ|vs\b|versus|बनाम|compare|comparison|difference)/.test(s)) {
    return 'vs';
  }
  if (/(ଶିଖନ୍ତୁ|କେମିତି|ଟିପ୍ସ|editing|tutorial|how to|guide|tips|minutes|pro\b|कैसे|सीखें)/.test(s)) {
    return 'tutorial';
  }
  if (/(ପୁରାଣ|ଅଚ୍ୟୁତାନନ୍ଦ|ମହାପୁରୁଷ|ମାଳିକା|ଲୀଳା|ମହାପ୍ରସାଦ|ପଞ୍ଚସଖା|ବଳରାମ|ଯଶୋବନ୍ତ|ଶନି|ଗରୁଡ଼|ମନ୍ଦିର|ଋଷି|ସାଧୁ|କଥା|କାହାଣୀ|पुराण|कथा|लीला|कहानी|रामायण|महाभारत|पुरान|puran|myth|story|temple|history)/.test(s)) {
    return 'mythology';
  }
  if (/(ସତର୍କ|ଭୁଲ|ସ୍ତବ୍ଧ|ଚମତ୍କାର|ରହସ୍ୟ|ସତ\?|mistake|stop|warning|shocking|secret|सच|गलती|सावधान|रहस्य|\?)/.test(s)) {
    return 'shock';
  }
  return 'story';
}

/** Read visible text layers from project, largest font first */
export function extractThumbnailContext(project) {
  const layers = (project?.layers || []).filter(
    (l) => l && l.visible !== false && l.type === 'text' && normalizeText(l.text).length > 0
  );

  const sorted = [...layers].sort((a, b) => (Number(b.fontSize) || 0) - (Number(a.fontSize) || 0));
  const texts = sorted.map((l) => normalizeText(l.text));

  let primaryText = texts[0] || '';
  const secondaryText = texts[1] || '';
  const allText = texts.join(' ');

  if (!primaryText) {
    const pTitle = normalizeText(project?.title);
    if (pTitle && pTitle.toLowerCase() !== 'untitled thumbnail') {
      primaryText = pTitle;
    }
  }

  const combinedForDetect = `${allText} ${project?.title || ''}`;
  const script = detectScript(allText || project?.title || '');
  const category = detectCategory(combinedForDetect, project?.title || '');
  const thumbTokens = extractTokens(allText || primaryText);

  return {
    primaryText,
    secondaryText,
    allText: allText || primaryText,
    thumbTokens,
    script,
    category,
    ratio: project?.aspectRatio || '16:9'
  };
}

/** Match words cleanly even when Odia/Hindi suffixes are attached (-ର, -ଙ୍କ, -ରେ, -का, -को) */
function tokenMatchesAny(thumbWord, titleTokens) {
  for (let i = 0; i < titleTokens.length; i++) {
    const tw = titleTokens[i];
    if (tw === thumbWord) return true;
    if (thumbWord.length >= 4 && tw.startsWith(thumbWord)) return true;
    if (tw.length >= 4 && thumbWord.startsWith(tw)) return true;
  }
  return false;
}

/**
 * Measure Title + Thumbnail synergy, duplication risk, and mobile cut-off.
 * Note: Guide heuristic only; actual CTR% depends on audience & publish timing.
 */
export function analyzeTitleSynergy(title, project, options = {}) {
  const clean = normalizeText(title);
  const ratio = options.ratio || project?.aspectRatio || '16:9';
  const isShorts = ratio === '9:16';
  const charCount = Array.from(clean).length;
  const mobileLimit = isShorts ? 45 : 58;
  const mobilePreview = truncateByChars(clean, mobileLimit);

  const ctx = extractThumbnailContext(project);
  const titleTokens = extractTokens(clean);
  const repeatedWords = ctx.thumbTokens.filter((w) => tokenMatchesAny(w, titleTokens));

  const overlapPct = ctx.thumbTokens.length > 0
    ? Math.round((repeatedWords.length / ctx.thumbTokens.length) * 100)
    : 0;

  // Anti-duplication score (max 45)
  let dupPoints = 45;
  if (ctx.thumbTokens.length > 0) {
    if (overlapPct > 75) dupPoints = 6;
    else if (overlapPct > 55) dupPoints = 16;
    else if (overlapPct > 30) dupPoints = 32;
    else dupPoints = 45;
  }

  // Length fit score (max 35)
  let lenPoints = 35;
  const isTooShort = isShorts ? charCount < 18 : charCount < 24;
  const isTooLong = isShorts ? charCount > 75 : charCount > 85;
  const overYouTubeMax = charCount > 100;

  if (charCount === 0) lenPoints = 0;
  else if (overYouTubeMax) lenPoints = 4;
  else if (isTooLong || isTooShort) lenPoints = 18;
  else if (!isShorts && charCount > 68) lenPoints = 26;
  else if (isShorts && charCount > 55) lenPoints = 26;

  // Hook / Curiosity signal score (max 20)
  const lower = clean.toLowerCase();
  const hasPower = POWER_WORDS.some((pw) => lower.includes(pw));
  const hasPunct = /[?!|।0-9୦-୯]/.test(clean);
  const hookPoints = charCount === 0 ? 0 : (hasPower || hasPunct ? 20 : 11);

  const score = Math.max(0, Math.min(100, dupPoints + lenPoints + hookPoints));

  let status = 'pass';
  let badgeClass = 'badge--success';
  let label = 'Strong Fit';

  if (charCount === 0) {
    status = 'warn';
    badgeClass = 'badge--neutral';
    label = 'Add Title';
  } else if (overlapPct > 65 || overYouTubeMax || score < 55) {
    status = 'fail';
    badgeClass = 'badge--danger';
    label = overlapPct > 65 ? 'Repeats Thumb' : (overYouTubeMax ? 'Too Long' : 'Needs Work');
  } else if (score < 78) {
    status = 'warn';
    badgeClass = 'badge--warning';
    label = 'Fair Fit';
  }

  const tips = [];
  if (charCount === 0) {
    tips.push('Type a title or pick a suggestion below to test synergy.');
  } else {
    if (overlapPct > 65 && repeatedWords.length > 0) {
      tips.push(`High text repeat (${overlapPct}%): "${repeatedWords.slice(0, 3).join(', ')}" already appear on thumbnail.`);
    } else if (overlapPct > 35 && repeatedWords.length > 0) {
      tips.push(`Moderate overlap (${overlapPct}%). Good if kept for search keywords.`);
    } else if (ctx.thumbTokens.length > 0) {
      tips.push(`Good complement (${overlapPct}% overlap) — title adds fresh curiosity.`);
    }

    if (overYouTubeMax) {
      tips.push(`Exceeds YouTube 100-char limit (${charCount}/100). Trim before publishing.`);
    } else if (charCount > mobileLimit) {
      tips.push(`Mobile feed usually cuts after ~${mobileLimit} chars. Keep main hook at the start.`);
    } else if (isTooShort) {
      tips.push('A bit short — add emotion, context, or a search keyword.');
    }

    if (!hasPower && !hasPunct) {
      tips.push('Adding a question (?), contrast, or emotional hook can clarify curiosity.');
    }
  }

  return {
    score,
    status,
    badgeClass,
    label,
    overlapPct,
    repeatedWords,
    charCount,
    mobileLimit,
    mobilePreview,
    isTooLong,
    isTooShort,
    overYouTubeMax,
    tips
  };
}

function pickTopicLabel(topicHint, secondaryText, fallback) {
  const hint = normalizeText(topicHint);
  if (hint) return truncateByChars(hint, 38);
  const sec = normalizeText(secondaryText);
  if (sec) return truncateByChars(sec, 30);
  return fallback;
}

function pickShortAnchor(topicHint, secondaryText, primaryText, fallback) {
  const hint = normalizeText(topicHint);
  if (hint) return truncateByChars(hint, 28);
  const secWords = normalizeText(secondaryText).split(/\s+/).filter(Boolean);
  if (secWords.length > 0) return secWords.slice(0, 2).join(' ');
  const priWords = normalizeText(primaryText).split(/\s+/).filter(Boolean);
  if (priWords.length > 0 && priWords.length <= 2) return priWords.join(' ');
  return fallback;
}

function buildTemplatesForScript(script, category, ratio, topic, shortAnchor, channelTag) {
  const isShorts = ratio === '9:16';

  if (script === 'or') {
    const chSuffix = channelTag ? ` | ${channelTag}` : '';
    if (isShorts) {
      if (category === 'bhajan') {
        return [
          { angle: 'Emotional', title: `ମନକୁ ଶାନ୍ତି ଦେବ ଏହି ପବିତ୍ର ପଦ ✨ | ${shortAnchor} #OdiaShorts` },
          { angle: 'Devotional', title: `ସକାଳେ ଥରେ ନିଶ୍ଚୟ ଶୁଣନ୍ତୁ 🙏 | ${topic} #Shorts` },
          { angle: 'Curiosity', title: `ଭକ୍ତିର ପ୍ରକୃତ ଅର୍ଥ ବୁଝିବେ ଆଜି | Odia Bhajan #Shorts` },
          { angle: 'SEO', title: `${shortAnchor} - ହୃଦୟସ୍ପର୍ଶୀ ଓଡ଼ିଆ ଭଜନ #OdiaBhajan #Shorts` }
        ];
      }
      if (category === 'mythology' || category === 'story') {
        return [
          { angle: 'Curiosity', title: `ଏହା ଦେଖି ସମସ୍ତେ ସ୍ତବ୍ଧ ହୋଇଯାଇଥିଲେ! | ${shortAnchor} #Shorts` },
          { angle: 'Mystery', title: `ପୁରାଣର ଏହି ଅଜଣା କଥା ଜାଣନ୍ତି କି? 😱 #OdiaShorts` },
          { angle: 'Emotional', title: `ଶେଷରେ ଯାହା ଘଟିଲା ବିଶ୍ୱାସ କରିହେବନି | ${topic} #Shorts` },
          { angle: 'SEO', title: `${shortAnchor}ଙ୍କ ଅଲୌକିକ ଲୀଳା | Odia Puran #Shorts` }
        ];
      }
      return [
        { angle: 'Curiosity', title: `ଏହି ସତ୍ୟ ଜାଣିଲେ ଚମକି ଯିବେ! | ${shortAnchor} #Shorts` },
        { angle: 'Alert', title: `ଆପଣ ବି ଏହି ଭୁଲ୍ କରୁଛନ୍ତି କି? #OdiaShorts` },
        { angle: 'Story', title: `ଶେଷ ପର୍ଯ୍ୟନ୍ତ ଦେଖନ୍ତୁ — ପୂରା ସତ୍ୟ ସାମ୍ନାକୁ ଆସିବ #Shorts` },
        { angle: 'SEO', title: `${topic} | Odia Facts #Shorts` }
      ];
    }

    if (category === 'bhajan') {
      return [
        { angle: 'Emotional', title: `ମନକୁ ଅସୀମ ଶାନ୍ତି ଦେବ ଏହି ପ୍ରାର୍ଥନା | ${topic} | New Odia Bhajan` },
        { angle: 'Devotional', title: `ସକାଳର ପବିତ୍ର ଆରମ୍ଭ ପାଇଁ ନିଶ୍ଚୟ ଶୁଣନ୍ତୁ | ହୃଦୟସ୍ପର୍ଶୀ ଓଡ଼ିଆ ଭଜନ` },
        { angle: 'Curiosity', title: `ଯେତେବେଳେ ମନ ଅଶାନ୍ତ ହୁଏ, ଏହି ପଦ ଥରେ ଶୁଣନ୍ତୁ${chSuffix}` },
        { angle: 'SEO', title: `${shortAnchor} | ନୂଆ ଓଡ଼ିଆ ଭକ୍ତି ଭଜନ | Latest Odia Bhajan Song` },
        { angle: 'Story + Song', title: `ଭକ୍ତିର ଅଶ୍ରୁଧାରା — ଅତି ସୁନ୍ଦର ପ୍ରାର୍ଥନା | Odia Devotional` },
        { angle: 'Short Hook', title: `ଥରେ ଶୁଣିଲେ ବାରମ୍ବାର ଶୁଣିବାକୁ ଇଚ୍ଛା ହେବ 🙏 | Odia Bhajan` }
      ];
    }

    if (category === 'mythology' || category === 'story') {
      return [
        { angle: 'Curiosity', title: `ଏହା ଦେଖି ସମସ୍ତେ ସ୍ତବ୍ଧ ହୋଇଯାଇଥିଲେ! | ${topic} | Odia Puran` },
        { angle: 'Mystery', title: `କାହିଁକି ଘଟିଥିଲା ଏହି ଅଲୌକିକ ଘଟଣା? | ଅଜଣା ପୁରାଣ କଥା` },
        { angle: 'Emotional', title: `ଭକ୍ତର ଡାକ ଶୁଣିଲେ ପ୍ରଭୁ — ଶେଷରେ ଯାହା ହେଲା | Odia Story` },
        { angle: 'SEO', title: `${topic} | ପୌରାଣିକ କାହାଣୀ | Odia Mythological Story` },
        { angle: 'Lesson', title: `ଜୀବନ ବଦଳାଇ ଦେଉଥିବା ଏହି ପୁରାଣ କଥାଟି ନିଶ୍ଚୟ ଶୁଣନ୍ତୁ${chSuffix}` },
        { angle: 'Suspense', title: `ସମସ୍ତେ ଯାହାକୁ ଭୁଲ୍ ଭାବିଥିଲେ, ଅସଲ ସତ୍ୟ ଥିଲା ଭିନ୍ନ! | Odia Katha` }
      ];
    }

    if (category === 'vs') {
      return [
        { angle: 'Comparison', title: `ଦୁଇଟି ମଧ୍ୟରୁ ପ୍ରକୃତରେ କିଏ ବଡ଼? | ${topic} | Odia` },
        { angle: 'Curiosity', title: `ଏହି ତୁଳନା ଦେଖି ଆପଣଙ୍କ ଧାରଣା ବଦଳିଯିବ! | ${shortAnchor}` },
        { angle: 'SEO', title: `${topic} — ସମ୍ପୂର୍ଣ୍ଣ ବିଶ୍ଳେଷଣ | Odia Explainer` },
        { angle: 'Alert', title: `ଅଧିକାଂଶ ଲୋକ ଜାଣିନଥିବା ଅସଲ ପାର୍ଥକ୍ୟ!` },
        { angle: 'Hook', title: `ଶେଷ ନିଷ୍ପତ୍ତି ଆପଣଙ୍କୁ ଆଶ୍ଚର୍ଯ୍ୟ କରିବ | ${shortAnchor}` }
      ];
    }

    if (category === 'tutorial') {
      return [
        { angle: 'Benefit', title: `ମୋବାଇଲ୍‌ରେ ସହଜରେ ଶିଖନ୍ତୁ ପ୍ରୋ କୌଶଳ | ${topic} | Odia` },
        { angle: 'Alert', title: `ଏହି 3ଟି ଭୁଲ୍ ବନ୍ଦ ନକଲେ କାମ ଭଲ ହେବନି! | Odia Guide` },
        { angle: 'SEO', title: `${topic} | ସମ୍ପୂର୍ଣ୍ଣ ଟ୍ୟୁଟୋରିଆଲ୍ (Step-by-Step) | Odia` },
        { angle: 'Curiosity', title: `ନୂଆ କ୍ରିଏଟର୍‌ଙ୍କ ପାଇଁ ସିକ୍ରେଟ୍ ଟ୍ରିକ୍ | 5 ମିନିଟ୍‌ରେ ଶିଖନ୍ତୁ` },
        { angle: 'Result', title: `ଆରମ୍ଭରୁ ଶେଷ ପର୍ଯ୍ୟନ୍ତ ସହଜ ଉପାୟ | ${shortAnchor}` }
      ];
    }

    // Shock / General Story
    return [
      { angle: 'Curiosity', title: `ଏହା ଦେଖି ସମସ୍ତେ ଆଶ୍ଚର୍ଯ୍ୟ ହୋଇଗଲେ! | ${topic}` },
      { angle: 'Suspense', title: `ପଛର ଅସଲ କାରଣ କଣ ଥିଲା? ଶେଷ ଯାଏଁ ଦେଖନ୍ତୁ | Odia` },
      { angle: 'Alert', title: `ସମୟ ଥାଉ ଥାଉ ଏହି କଥାଟି ଜାଣନ୍ତୁ! | ${shortAnchor}` },
      { angle: 'SEO', title: `${topic} — ସମ୍ପୂର୍ଣ୍ଣ ବିବରଣୀ | Odia Video` },
      { angle: 'Question', title: `ପ୍ରକୃତ ସତ୍ୟ କେଉଁଠି ଲୁଚି ରହିଛି?${chSuffix}` },
      { angle: 'Emotional', title: `ଏହି ଘଟଣା ଆଜି ବି ଲୋକଙ୍କ ମନରେ ଅଛି | Odia Story` }
    ];
  }

  if (script === 'hi') {
    if (isShorts) {
      if (category === 'bhajan') {
        return [
          { angle: 'Emotional', title: `मन को शांति देगा यह पावन भजन ✨ | ${shortAnchor} #Shorts` },
          { angle: 'Devotional', title: `सुबह एक बार जरूर सुनें 🙏 | ${topic} #HindiShorts` },
          { angle: 'Curiosity', title: `भक्ति की असली शक्ति महसूस करें | Bhajan #Shorts` },
          { angle: 'SEO', title: `${shortAnchor} - सुंदर भजन | Devotional #Shorts` }
        ];
      }
      return [
        { angle: 'Curiosity', title: `यह देखकर सब सन्न रह गए! | ${shortAnchor} #Shorts` },
        { angle: 'Mystery', title: `इस अनसुने रहस्य के बारे में जानते हैं? 😱 #HindiShorts` },
        { angle: 'Suspense', title: `आख़िर में जो हुआ यकीन नहीं होगा | ${topic} #Shorts` },
        { angle: 'SEO', title: `${shortAnchor} की अनोखी कथा | Hindi Story #Shorts` }
      ];
    }

    if (category === 'bhajan') {
      return [
        { angle: 'Emotional', title: `अशांत मन को तुरंत सुकून देगा यह पावन भजन | ${topic}` },
        { angle: 'Devotional', title: `सुबह की शुभ शुरुआत के लिए जरूर सुनें | New Hindi Bhajan` },
        { angle: 'Curiosity', title: `जब मन उदास हो तो यह प्रार्थना एक बार सुनें 🙏` },
        { angle: 'SEO', title: `${topic} | मधुर भक्ति भजन | Latest Devotional Song` },
        { angle: 'Short Hook', title: `एक बार सुनकर आँखें भर आएंगी | Hindi Bhajan` }
      ];
    }

    return [
      { angle: 'Curiosity', title: `यह देखकर सब स्तब्ध रह गए! | ${topic} | Hindi Story` },
      { angle: 'Mystery', title: `क्यों हुआ था यह चमत्कार? अनसुनी पौराणिक कथा` },
      { angle: 'Suspense', title: `जिसे सबने ग़लत समझा, उसका असली सच चौंकाने वाला था!` },
      { angle: 'SEO', title: `${topic} | पूरी कहानी | Hindi Spiritual Story` },
      { angle: 'Emotional', title: `जीवन बदल देने वाली यह कथा जरूर सुनें | Hindi Katha` }
    ];
  }

  // English
  if (isShorts) {
    return [
      { angle: 'Curiosity', title: `Nobody Expected What Happened Next! | ${shortAnchor} #Shorts` },
      { angle: 'Alert', title: `Stop Making This Simple Mistake! #Shorts` },
      { angle: 'Mystery', title: `The Untold Story Behind ${shortAnchor} #Shorts` },
      { angle: 'SEO', title: `${topic} Explained Fast #Shorts` }
    ];
  }

  if (category === 'tutorial') {
    return [
      { angle: 'Benefit', title: `The Fast Way to Master ${topic} (Step-by-Step)` },
      { angle: 'Alert', title: `3 Mistakes Ruining Your Results — Fix Them Fast` },
      { angle: 'Curiosity', title: `Nobody Tells Beginners This Simple ${shortAnchor} Trick` },
      { angle: 'SEO', title: `${topic} Complete Guide | Practical Tips` },
      { angle: 'Comparison', title: `Beginner vs Pro Workflow — What Actually Matters` }
    ];
  }

  if (category === 'vs') {
    return [
      { angle: 'Comparison', title: `Which One Actually Wins? | ${topic}` },
      { angle: 'Curiosity', title: `The Surprising Difference Most People Miss` },
      { angle: 'SEO', title: `${topic} — Honest Breakdown & Comparison` },
      { angle: 'Alert', title: `Watch This Before You Choose Between Them` }
    ];
  }

  return [
    { angle: 'Curiosity', title: `What Happened Next Shocked Everyone | ${topic}` },
    { angle: 'Mystery', title: `The Hidden Reason Behind ${shortAnchor}` },
    { angle: 'Emotional', title: `A Story You Won't Forget Quickly | ${topic}` },
    { angle: 'SEO', title: `${topic} — Full Story & Explanation` },
    { angle: 'Alert', title: `Most People Get This Completely Wrong` },
    { angle: 'Lesson', title: `Why This Moment Still Matters Today | ${shortAnchor}` }
  ];
}

/**
 * Generate 4–6 complementary High-CTR title suggestions scored against the thumbnail.
 */
export function suggestHighCtrTitles(project, options = {}) {
  const ctx = extractThumbnailContext(project);
  const ratio = options.ratio || ctx.ratio || '16:9';
  const script = options.script && options.script !== 'auto' ? options.script : ctx.script;
  const category = options.category && options.category !== 'auto' ? options.category : ctx.category;
  const channelTag = normalizeText(options.channelName || '');

  const fallbackTopic = script === 'or'
    ? (category === 'bhajan' ? 'ଦିବ୍ୟ ପ୍ରାର୍ଥନା' : 'ଏହି ଅଜଣା କଥା')
    : script === 'hi'
      ? (category === 'bhajan' ? 'पावन प्रार्थना' : 'यह अनसुनी कथा')
      : (category === 'tutorial' ? 'Your Edit' : 'This Untold Story');

  const topic = pickTopicLabel(options.topicHint, ctx.secondaryText, fallbackTopic);
  const shortAnchor = pickShortAnchor(options.topicHint, ctx.secondaryText, ctx.primaryText, fallbackTopic);

  const rawList = buildTemplatesForScript(script, category, ratio, topic, shortAnchor, channelTag);

  const seen = new Set();
  const suggestions = [];
  rawList.forEach((item) => {
    const clean = truncateByChars(item.title, 100);
    if (!clean || seen.has(clean)) return;
    seen.add(clean);
    const analysis = analyzeTitleSynergy(clean, project, { ratio });
    suggestions.push({
      angle: item.angle,
      title: clean,
      ...analysis
    });
  });

  // Show best complementary titles first
  suggestions.sort((a, b) => b.score - a.score);

  return {
    script,
    category,
    ratio,
    thumbnailText: ctx.allText,
    suggestions
  };
}

/** Copy text safely in both modern browsers and mobile WebView/Spck Editor */
export async function copyTextToClipboard(text) {
  const value = String(text || '');
  if (!value) return false;

  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(value);
      return true;
    } catch {
      /* fallback below */
    }
  }

  try {
    const ta = document.createElement('textarea');
    ta.value = value;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-9999px';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return Boolean(ok);
  } catch {
    return false;
  }
}