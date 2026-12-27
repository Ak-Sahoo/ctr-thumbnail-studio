/* =========================================================
   CTR THUMBNAIL DESIGN STUDIO — TEMPLATES & HOOK PRESETS
   12 High-CTR 1280×720 Layouts incl. 4 Rotatable Bhajan Styles
   All primary text respects the bottom-right timestamp safe-zone.
   ========================================================= */

export const TEMPLATE_CATEGORIES = [
  { id: 'all', labelKey: 'cat_all' },
  { id: 'bhajan', labelKey: 'cat_bhajan' },
  { id: 'mythology', labelKey: 'cat_mythology' },
  { id: 'shock', labelKey: 'cat_shock' },
  { id: 'vs', labelKey: 'cat_vs' },
  { id: 'tutorial', labelKey: 'cat_tutorial' }
];

function makeText(overrides = {}) {
  return {
    type: 'text',
    name: 'Text Layer',
    text: 'HOOK TEXT',
    x: 640,
    y: 360,
    w: 760,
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
    fillType: 'solid',
    color: '#FFE500',
    gradStart: '#FFF176',
    gradEnd: '#FF6B00',
    strokeEnabled: true,
    strokeColor: '#0B0D12',
    strokeWidth: 14,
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

function makeElement(elementId, overrides = {}) {
  return {
    type: 'element',
    elementId,
    name: elementId,
    x: 640,
    y: 360,
    w: 220,
    h: 220,
    rotation: 0,
    opacity: 1,
    flipH: false,
    flipV: false,
    blendMode: 'source-over',
    visible: true,
    locked: false,
    fillColor: '#FFE500',
    accentColor: '#FFFFFF',
    glowEnabled: false,
    glowColor: '#FFE500',
    glowBlur: 20,
    shadowEnabled: false,
    shadowColor: 'rgba(0,0,0,0.75)',
    shadowBlur: 14,
    shadowY: 6,
    ...overrides
  };
}

function baseBg(overrides = {}) {
  return {
    type: 'gradient',
    color: '#140802',
    gradType: 'radial',
    gradStart: '#9A3412',
    gradMid: '#450A0A',
    gradEnd: '#09070B',
    gradAngle: 135,
    texture: 'rays',
    vignette: 44,
    brightness: 106,
    contrast: 118,
    saturation: 126,
    warmth: 18,
    blur: 0,
    tintColor: '#000000',
    tintOpacity: 0,
    scrimEnabled: false,
    scrimSide: 'right',
    scrimColor: '#120502',
    scrimOpacity: 0.56,
    imageSrc: null,
    imageFit: 'cover',
    ...overrides
  };
}

/** One-click stylized Hook Text presets inside the Text panel */
export const HOOK_TEXT_PRESETS = [
  {
    id: 'hook-odia-gold',
    label: 'ଓଡ଼ିଆ ବୋଲ୍ଡ ହୁକ୍',
    sample: 'ମହା ରହସ୍ୟ!',
    previewStyle: 'color:#FFE500;text-shadow:0 2px 0 #000,0 0 10px rgba(245,158,11,0.6);font-family:"Baloo Bhaina 2",sans-serif;',
    layer: () => makeText({
      name: 'Odia Gold Hook',
      text: 'ମହା ରହସ୍ୟ!',
      fontFamily: "'Baloo Bhaina 2', 'Noto Sans Odia', sans-serif",
      fontSize: 118,
      fillType: 'gradient',
      gradStart: '#FFF59D',
      gradEnd: '#FF8F00',
      strokeWidth: 16,
      strokeColor: '#1A0703',
      shadowBlur: 22
    })
  },
  {
    id: 'hook-bhajan-white',
    label: 'Bhajan Crisp White-Gold',
    sample: 'ହେ ଈଶ୍ୱର',
    previewStyle: 'color:#FFFFFF;text-shadow:0 3px 0 #3B0D06,0 0 12px rgba(245,158,11,0.75);font-family:"Baloo Bhaina 2",sans-serif;',
    layer: () => makeText({
      name: 'Bhajan White Hook',
      text: 'ହେ ଈଶ୍ୱର',
      fontFamily: "'Baloo Bhaina 2', 'Noto Sans Odia', sans-serif",
      fontSize: 122,
      fillType: 'gradient',
      gradStart: '#FFFFFF',
      gradEnd: '#FDE047',
      strokeColor: '#2A0A04',
      strokeWidth: 18,
      glowEnabled: true,
      glowColor: '#F59E0B',
      glowBlur: 24
    })
  },
  {
    id: 'hook-odia-pill',
    label: 'Odia Alert Pill',
    sample: 'ଅସଲ ସତ୍ୟ',
    previewStyle: 'background:#DC2626;color:#FFFFFF;padding:2px 10px;border-radius:8px;font-family:"Noto Sans Odia",sans-serif;',
    layer: () => makeText({
      name: 'Odia Pill Badge',
      text: 'ଅସଲ ସତ୍ୟ',
      fontFamily: "'Noto Sans Odia', 'Baloo Bhaina 2', sans-serif",
      fontSize: 72,
      color: '#FFFFFF',
      strokeEnabled: false,
      pillEnabled: true,
      pillColor: '#DC2626',
      pillPaddingX: 34,
      pillPaddingY: 16,
      pillRadius: 16,
      shadowEnabled: true
    })
  },
  {
    id: 'hook-glow-reveal',
    label: 'Neon Cyan Reveal',
    sample: 'SHOCKING!',
    previewStyle: 'color:#00E5FF;text-shadow:0 0 12px rgba(0,229,255,0.8);font-family:"Anton",sans-serif;letter-spacing:1px;',
    layer: () => makeText({
      name: 'Neon Reveal',
      text: 'SHOCKING!',
      fontFamily: "'Anton', 'Montserrat', sans-serif",
      fontSize: 126,
      color: '#00E5FF',
      strokeColor: '#041219',
      strokeWidth: 12,
      glowEnabled: true,
      glowColor: '#00E5FF',
      glowBlur: 32
    })
  },
  {
    id: 'hook-hindi-punch',
    label: 'हिन्दी दमदार हेडलाइन',
    sample: 'असली सच!',
    previewStyle: 'color:#FFFFFF;text-shadow:0 3px 0 #B91C1C;font-family:"Noto Sans Devanagari",sans-serif;',
    layer: () => makeText({
      name: 'Hindi Punch Hook',
      text: 'असली सच!',
      fontFamily: "'Noto Sans Devanagari', 'Hind', sans-serif",
      fontSize: 112,
      color: '#FFFFFF',
      strokeColor: '#991B1B',
      strokeWidth: 16,
      glowEnabled: true,
      glowColor: '#EF4444',
      glowBlur: 18
    })
  },
  {
    id: 'hook-en-impact',
    label: 'English Yellow Impact',
    sample: 'DON’T MISS THIS',
    previewStyle: 'color:#FFE500;font-family:"Anton",sans-serif;letter-spacing:1px;',
    layer: () => makeText({
      name: 'EN Impact Headline',
      text: 'DON’T MISS THIS',
      fontFamily: "'Anton', 'Montserrat', sans-serif",
      fontSize: 114,
      color: '#FFE500',
      strokeColor: '#0B0D12',
      strokeWidth: 16,
      skewX: -6
    })
  },
  {
    id: 'hook-odia-bhajan',
    label: 'Bhajan Subtitle Bar',
    sample: 'ସକାଳର ଦିବ୍ୟ ଭଜନ',
    previewStyle: 'background:#F59E0B;color:#0B0D12;padding:2px 10px;border-radius:16px;font-family:"Noto Sans Odia",sans-serif;',
    layer: () => makeText({
      name: 'Bhajan Tagline',
      text: 'ସକାଳର ଦିବ୍ୟ ଭଜନ',
      fontFamily: "'Noto Sans Odia', 'Baloo Bhaina 2', sans-serif",
      fontSize: 54,
      color: '#0B0D12',
      strokeEnabled: false,
      pillEnabled: true,
      pillColor: '#FFE500',
      pillPaddingX: 30,
      pillPaddingY: 12,
      pillRadius: 28,
      shadowBlur: 14
    })
  }
];

/** Starter 16:9 High-CTR Templates (incl. 4 rotatable Bhajan layouts) */
export const TEMPLATES = [
  /* ---------- 4 ROTATABLE BHAJAN LAYOUTS ---------- */
  {
    id: 'bhajan-left-split',
    title: 'Bhajan Split • Left Photo',
    category: 'bhajan',
    background: baseBg({
      gradType: 'radial',
      gradStart: '#F59E0B',
      gradMid: '#9A3412',
      gradEnd: '#1E0802',
      texture: 'rays',
      vignette: 42,
      warmth: 28,
      saturation: 132,
      scrimEnabled: true,
      scrimSide: 'right',
      scrimColor: '#1E0802',
      scrimOpacity: 0.56
    }),
    layers: [
      makeElement('flare-sun-orb', {
        name: 'Left Deity Aura',
        x: 270,
        y: 350,
        w: 560,
        h: 560,
        opacity: 0.62,
        blendMode: 'screen',
        fillColor: '#FFE500',
        accentColor: '#FFFBEB'
      }),
      makeElement('frame-glow-border', {
        name: 'Gold Frame',
        x: 640,
        y: 360,
        w: 1244,
        h: 684,
        fillColor: '#F59E0B',
        thickness: 10,
        opacity: 0.85,
        locked: true
      }),
      makeElement('ornament-swish-pair', {
        name: 'Title Swish',
        x: 840,
        y: 352,
        w: 540,
        h: 56,
        fillColor: '#FFE500',
        accentColor: '#FFFFFF',
        glowEnabled: true,
        glowColor: '#F59E0B',
        glowBlur: 14
      }),
      makeText({
        name: 'Top Line (White)',
        text: 'ହେ ଈଶ୍ୱର',
        x: 840,
        y: 215,
        w: 680,
        fontSize: 108,
        fillType: 'gradient',
        gradStart: '#FFFFFF',
        gradEnd: '#FEF08A',
        strokeColor: '#2A0A04',
        strokeWidth: 16,
        glowEnabled: true,
        glowColor: '#F59E0B',
        glowBlur: 20
      }),
      makeText({
        name: 'Mid Word',
        text: 'ମତେ',
        x: 840,
        y: 350,
        w: 440,
        fontSize: 96,
        color: '#FFE500',
        strokeColor: '#2A0A04',
        strokeWidth: 16
      }),
      makeText({
        name: 'Hero Punch Line',
        text: 'କ୍ଷମା କର',
        x: 840,
        y: 486,
        w: 680,
        fontSize: 124,
        fillType: 'gradient',
        gradStart: '#FFF59D',
        gradEnd: '#F97316',
        strokeColor: '#2A0A04',
        strokeWidth: 18,
        glowEnabled: true,
        glowColor: '#EA580C',
        glowBlur: 24
      }),
      makeElement('badge-presents', {
        name: 'Channel Signature',
        x: 825,
        y: 626,
        w: 360,
        h: 48,
        fillColor: '#B91C1C',
        accentColor: '#FFFFFF',
        badgeText: 'PRESENTS • YOUR CHANNEL',
        thickness: 3,
        shadowEnabled: true
      })
    ]
  },
  {
    id: 'bhajan-right-split',
    title: 'Bhajan Split • Right Photo',
    category: 'bhajan',
    background: baseBg({
      gradType: 'linear',
      gradStart: '#2A0505',
      gradMid: '#991B1B',
      gradEnd: '#F59E0B',
      gradAngle: 0,
      texture: 'rays',
      vignette: 44,
      warmth: 24,
      saturation: 134,
      scrimEnabled: true,
      scrimSide: 'left',
      scrimColor: '#1A0404',
      scrimOpacity: 0.62
    }),
    layers: [
      makeElement('flare-divine-rays', {
        name: 'Right Aura Rays',
        x: 990,
        y: 350,
        w: 580,
        h: 580,
        opacity: 0.5,
        blendMode: 'screen',
        fillColor: '#FFE500',
        accentColor: '#FFFFFF'
      }),
      makeElement('ornament-divider-diamond', {
        name: 'Gold Divider',
        x: 410,
        y: 382,
        w: 520,
        h: 36,
        fillColor: '#FFE500',
        accentColor: '#FFFFFF',
        glowEnabled: true,
        glowColor: '#F59E0B',
        glowBlur: 12
      }),
      makeText({
        name: 'Top Hook',
        text: 'ଜଗନ୍ନାଥ',
        x: 410,
        y: 265,
        w: 660,
        fontSize: 132,
        fillType: 'gradient',
        gradStart: '#FFFFFF',
        gradEnd: '#FFE500',
        strokeColor: '#240404',
        strokeWidth: 18,
        glowEnabled: true,
        glowColor: '#F59E0B',
        glowBlur: 22
      }),
      makeText({
        name: 'Sub Line',
        text: 'ମୋ ପ୍ରଭୁ',
        x: 410,
        y: 486,
        w: 620,
        fontSize: 112,
        color: '#FFE500',
        strokeColor: '#240404',
        strokeWidth: 18
      }),
      makeElement('badge-presents', {
        name: 'Channel Signature',
        x: 245,
        y: 628,
        w: 350,
        h: 46,
        fillColor: '#0B0D12',
        accentColor: '#FFE500',
        badgeText: 'ODIA BHAKTI BHAJAN',
        thickness: 3
      })
    ]
  },
  {
    id: 'bhajan-center-closeup',
    title: 'Bhajan Center Close-up',
    category: 'bhajan',
    background: baseBg({
      gradType: 'radial',
      gradStart: '#F59E0B',
      gradMid: '#92400E',
      gradEnd: '#140802',
      texture: 'rays',
      vignette: 48,
      warmth: 26,
      saturation: 128,
      scrimEnabled: true,
      scrimSide: 'bottom',
      scrimColor: '#0D0502',
      scrimOpacity: 0.72
    }),
    layers: [
      makeElement('flare-sun-orb', {
        name: 'Center Halo',
        x: 640,
        y: 260,
        w: 600,
        h: 600,
        opacity: 0.65,
        blendMode: 'screen',
        fillColor: '#FFE500',
        accentColor: '#FFFBEB'
      }),
      makeElement('ornament-crown-arch', {
        name: 'Top Arch',
        x: 640,
        y: 122,
        w: 340,
        h: 58,
        fillColor: '#FFE500',
        accentColor: '#FFFFFF',
        glowEnabled: true,
        glowColor: '#F59E0B',
        glowBlur: 14
      }),
      makeText({
        name: 'Main Devotional Title',
        text: 'ଜୟ ଜଗନ୍ନାଥ',
        x: 640,
        y: 446,
        w: 1020,
        fontSize: 136,
        fillType: 'gradient',
        gradStart: '#FFFFFF',
        gradEnd: '#FACC15',
        strokeColor: '#2A0A04',
        strokeWidth: 18,
        glowEnabled: true,
        glowColor: '#F59E0B',
        glowBlur: 26
      }),
      makeText({
        name: 'Bottom Pill Subtitle',
        text: 'ସକାଳର ଦିବ୍ୟ ଭଜନ',
        x: 600,
        y: 590,
        w: 720,
        fontSize: 54,
        color: '#0B0D12',
        strokeEnabled: false,
        pillEnabled: true,
        pillColor: '#FFE500',
        pillPaddingX: 38,
        pillPaddingY: 14,
        pillRadius: 34
      })
    ]
  },
  {
    id: 'bhajan-karuna-scene',
    title: 'Bhajan Karuna • Mystic Blue',
    category: 'bhajan',
    background: baseBg({
      gradType: 'radial',
      gradStart: '#1D4ED8',
      gradMid: '#0F172A',
      gradEnd: '#020617',
      texture: 'noise',
      vignette: 52,
      warmth: -24,
      contrast: 122,
      saturation: 120,
      scrimEnabled: true,
      scrimSide: 'right',
      scrimColor: '#020617',
      scrimOpacity: 0.62
    }),
    layers: [
      makeElement('flare-sun-orb', {
        name: 'Moonlight Aura',
        x: 310,
        y: 340,
        w: 540,
        h: 540,
        opacity: 0.5,
        blendMode: 'screen',
        fillColor: '#38BDF8',
        accentColor: '#E0F2FE'
      }),
      makeElement('flare-sparkle', {
        name: 'Left Sparkle',
        x: 1120,
        y: 138,
        w: 92,
        h: 92,
        fillColor: '#FFFFFF',
        accentColor: '#38BDF8'
      }),
      makeElement('ornament-divider-diamond', {
        name: 'Silver Divider',
        x: 825,
        y: 378,
        w: 540,
        h: 34,
        fillColor: '#38BDF8',
        accentColor: '#FFFFFF'
      }),
      makeText({
        name: 'Top Emotional Line',
        text: 'କୋଟି ନମସ୍କାର',
        x: 825,
        y: 268,
        w: 720,
        fontSize: 108,
        color: '#FFFFFF',
        strokeColor: '#040918',
        strokeWidth: 16,
        glowEnabled: true,
        glowColor: '#38BDF8',
        glowBlur: 22
      }),
      makeText({
        name: 'Warm Accent Line',
        text: 'ତୁମ ପାଦ ତଳେ',
        x: 825,
        y: 486,
        w: 700,
        fontSize: 96,
        fillType: 'gradient',
        gradStart: '#FEF08A',
        gradEnd: '#F59E0B',
        strokeColor: '#040918',
        strokeWidth: 16
      }),
      makeElement('badge-4k', {
        name: 'HD Tag',
        x: 136,
        y: 86,
        w: 144,
        h: 56,
        fillColor: '#040918',
        accentColor: '#38BDF8',
        badgeText: '4K HD',
        thickness: 4
      })
    ]
  },

  /* ---------- EXISTING STORY / MYTHOLOGY / SHOCK / VS / TUTORIAL ---------- */
  {
    id: 'myth-mystery',
    title: 'ମହା ରହସ୍ୟ — Odia Story',
    category: 'mythology',
    background: baseBg({
      gradType: 'radial',
      gradStart: '#9A3412',
      gradMid: '#450A0A',
      gradEnd: '#09070B',
      texture: 'rays',
      vignette: 50,
      warmth: 12,
      saturation: 118
    }),
    layers: [
      makeElement('flare-divine-rays', {
        name: 'Divine Rays',
        x: 940,
        y: 340,
        w: 580,
        h: 580,
        opacity: 0.42,
        blendMode: 'screen',
        fillColor: '#F59E0B',
        accentColor: '#FFFBEB'
      }),
      makeElement('frame-glow-border', {
        name: 'Gold Frame',
        x: 640,
        y: 360,
        w: 1244,
        h: 684,
        fillColor: '#F59E0B',
        thickness: 12,
        opacity: 0.85,
        locked: true
      }),
      makeElement('badge-part1', {
        name: 'PART 1 Badge',
        x: 176,
        y: 110,
        w: 210,
        h: 74,
        fillColor: '#DC2626',
        accentColor: '#FFFFFF',
        badgeText: 'PART 1'
      }),
      makeText({
        name: 'Main Hook',
        text: 'ମହା ରହସ୍ୟ!',
        x: 470,
        y: 315,
        w: 760,
        fontSize: 132,
        fillType: 'gradient',
        gradStart: '#FFF59D',
        gradEnd: '#FF8F00',
        strokeWidth: 18,
        strokeColor: '#120503',
        glowEnabled: true,
        glowColor: '#F59E0B',
        glowBlur: 24
      }),
      makeText({
        name: 'Sub Hook Pill',
        text: 'ଅସଲ କଥା ଜାଣନ୍ତୁ',
        x: 440,
        y: 476,
        w: 620,
        fontFamily: "'Noto Sans Odia', 'Baloo Bhaina 2', sans-serif",
        fontSize: 56,
        color: '#FFFFFF',
        strokeEnabled: false,
        pillEnabled: true,
        pillColor: '#B91C1C',
        pillPaddingX: 34,
        pillPaddingY: 16,
        pillRadius: 16
      }),
      makeElement('arrow-bold-right', {
        name: 'Highlight Arrow',
        x: 825,
        y: 420,
        w: 190,
        h: 88,
        rotation: -14,
        fillColor: '#FFE500',
        accentColor: '#0B0D12',
        shadowEnabled: true
      })
    ]
  },
  {
    id: 'myth-epic-gold',
    title: 'ପୁରାଣ କଥା — Dark Epic',
    category: 'mythology',
    background: baseBg({
      gradType: 'radial',
      gradStart: '#1E3A8A',
      gradMid: '#0F172A',
      gradEnd: '#030509',
      texture: 'noise',
      vignette: 52,
      warmth: -8,
      saturation: 112
    }),
    layers: [
      makeElement('flare-sun-orb', {
        name: 'Blue Rim Light',
        x: 960,
        y: 350,
        w: 500,
        h: 500,
        fillColor: '#00E5FF',
        accentColor: '#E0F2FE',
        opacity: 0.45,
        blendMode: 'screen'
      }),
      makeElement('shape-slash-bar', {
        name: 'Accent Strip',
        x: 430,
        y: 452,
        w: 580,
        h: 100,
        fillColor: '#DC2626',
        accentColor: '#FFE500'
      }),
      makeText({
        name: 'Epic Headline',
        text: 'ଅସଲ ସତ୍ୟ',
        x: 430,
        y: 295,
        w: 720,
        fontSize: 128,
        color: '#FFE500',
        strokeColor: '#050811',
        strokeWidth: 16
      }),
      makeText({
        name: 'Strip Subtitle',
        text: 'ପୁରାଣ କଥା',
        x: 430,
        y: 452,
        w: 520,
        fontFamily: "'Noto Sans Odia', 'Baloo Bhaina 2', sans-serif",
        fontSize: 64,
        color: '#FFFFFF',
        strokeEnabled: false,
        shadowBlur: 12
      }),
      makeElement('badge-satya', {
        name: 'Satya Badge',
        x: 175,
        y: 120,
        w: 196,
        h: 72,
        fillColor: '#FFE500',
        accentColor: '#0B0D12',
        badgeText: 'ସତ୍ୟ!'
      })
    ]
  },
  {
    id: 'bhajan-peace-hi',
    title: 'महादेव भजन — Hindi',
    category: 'bhajan',
    background: baseBg({
      gradType: 'radial',
      gradStart: '#2563EB',
      gradMid: '#1E1B4B',
      gradEnd: '#04060E',
      texture: 'rays',
      vignette: 44,
      warmth: -10,
      saturation: 122
    }),
    layers: [
      makeElement('flare-divine-rays', {
        name: 'Sacred Rays',
        x: 640,
        y: 280,
        w: 620,
        h: 620,
        fillColor: '#38BDF8',
        accentColor: '#FFFFFF',
        opacity: 0.35,
        blendMode: 'screen'
      }),
      makeText({
        name: 'Hindi Main Title',
        text: 'महादेव भजन',
        x: 640,
        y: 310,
        w: 960,
        fontFamily: "'Noto Sans Devanagari', 'Hind', sans-serif",
        fontSize: 132,
        fillType: 'gradient',
        gradStart: '#FFFFFF',
        gradEnd: '#7DD3FC',
        strokeColor: '#091124',
        strokeWidth: 16,
        glowEnabled: true,
        glowColor: '#38BDF8',
        glowBlur: 28
      }),
      makeText({
        name: 'Hindi Subtext',
        text: 'मन को शांत करे',
        x: 640,
        y: 486,
        w: 660,
        fontFamily: "'Hind', 'Noto Sans Devanagari', sans-serif",
        fontSize: 56,
        color: '#0B0D12',
        strokeEnabled: false,
        pillEnabled: true,
        pillColor: '#FFE500',
        pillPaddingX: 34,
        pillPaddingY: 14,
        pillRadius: 28
      }),
      makeElement('badge-4k', {
        name: '4K Badge',
        x: 1135,
        y: 92,
        w: 144,
        h: 58,
        fillColor: '#090D16',
        accentColor: '#38BDF8',
        badgeText: '4K HD'
      })
    ]
  },
  {
    id: 'shock-reveal',
    title: 'ଏହା କଣ ସତ? — Alert',
    category: 'shock',
    background: baseBg({
      gradType: 'linear',
      gradStart: '#DC2626',
      gradMid: '#7F1D1D',
      gradEnd: '#09090B',
      gradAngle: 120,
      texture: 'dots',
      vignette: 52,
      warmth: 10,
      contrast: 118,
      saturation: 120
    }),
    layers: [
      makeElement('shape-circle-ring', {
        name: 'Alert Ring',
        x: 960,
        y: 350,
        w: 300,
        h: 300,
        fillColor: '#FFE500',
        glowEnabled: true,
        glowColor: '#FFE500',
        glowBlur: 24
      }),
      makeElement('arrow-curve-up', {
        name: 'Shock Curve Arrow',
        x: 725,
        y: 440,
        w: 220,
        h: 150,
        fillColor: '#FFE500',
        accentColor: '#0B0D12',
        shadowEnabled: true
      }),
      makeText({
        name: 'Shock Hook',
        text: 'ଏହା କଣ ସତ?',
        x: 410,
        y: 280,
        w: 690,
        fontSize: 120,
        color: '#FFE500',
        strokeColor: '#0B0D12',
        strokeWidth: 16,
        skewX: -5
      }),
      makeText({
        name: 'Warning Pill',
        text: 'ସତର୍କ ରୁହନ୍ତୁ!',
        x: 345,
        y: 455,
        w: 500,
        fontFamily: "'Noto Sans Odia', 'Baloo Bhaina 2', sans-serif",
        fontSize: 58,
        color: '#FFFFFF',
        strokeEnabled: false,
        pillEnabled: true,
        pillColor: '#0B0D12',
        pillPaddingX: 32,
        pillPaddingY: 16,
        pillRadius: 16
      })
    ]
  },
  {
    id: 'vs-compare',
    title: 'VS Comparison Split',
    category: 'vs',
    background: baseBg({
      gradType: 'linear',
      gradStart: '#B91C1C',
      gradMid: '#0F172A',
      gradEnd: '#1D4ED8',
      gradAngle: 0,
      texture: 'dots',
      vignette: 42,
      warmth: 0,
      saturation: 122
    }),
    layers: [
      makeElement('frame-corners', {
        name: 'Corner Frame',
        x: 640,
        y: 360,
        w: 1210,
        h: 650,
        fillColor: '#FFFFFF',
        opacity: 0.75,
        locked: true
      }),
      makeElement('badge-vs', {
        name: 'Center VS',
        x: 640,
        y: 350,
        w: 196,
        h: 196,
        fillColor: '#FFE500',
        accentColor: '#0B0D12',
        badgeText: 'VS',
        shadowEnabled: true
      }),
      makeText({
        name: 'Left Label',
        text: 'ସତ୍ୟ',
        x: 315,
        y: 350,
        w: 410,
        fontSize: 132,
        color: '#FFE500',
        strokeColor: '#0B0D12',
        strokeWidth: 16
      }),
      makeText({
        name: 'Right Label',
        text: 'ମିଥ୍ୟା',
        x: 965,
        y: 350,
        w: 410,
        fontSize: 132,
        color: '#FFFFFF',
        strokeColor: '#0B0D12',
        strokeWidth: 16
      }),
      makeText({
        name: 'Top Prompt',
        text: 'WHO WINS?',
        x: 640,
        y: 125,
        w: 500,
        fontFamily: "'Anton', 'Montserrat', sans-serif",
        fontSize: 66,
        color: '#FFFFFF',
        strokeColor: '#0B0D12',
        strokeWidth: 10,
        pillEnabled: true,
        pillColor: '#0B0D12',
        pillPaddingX: 28,
        pillPaddingY: 10,
        pillRadius: 12
      })
    ]
  },
  {
    id: 'tutorial-pro',
    title: 'PRO EDITING — Tech',
    category: 'tutorial',
    background: baseBg({
      gradType: 'linear',
      gradStart: '#4F46E5',
      gradMid: '#1E1B4B',
      gradEnd: '#090D16',
      texture: 'grid',
      vignette: 36,
      warmth: -8,
      saturation: 120
    }),
    layers: [
      makeElement('flare-sun-orb', {
        name: 'Cyan Glow',
        x: 990,
        y: 260,
        w: 480,
        h: 480,
        fillColor: '#00E5FF',
        accentColor: '#FFFFFF',
        opacity: 0.42,
        blendMode: 'screen'
      }),
      makeElement('badge-new', {
        name: 'NEW Pill',
        x: 158,
        y: 118,
        w: 152,
        h: 62,
        fillColor: '#10B981',
        accentColor: '#0B0D12',
        badgeText: 'NEW'
      }),
      makeText({
        name: 'Main Title',
        text: 'PRO EDITING',
        x: 490,
        y: 295,
        w: 790,
        fontFamily: "'Anton', 'Montserrat', sans-serif",
        fontSize: 134,
        color: '#FFFFFF',
        strokeColor: '#0B0D12',
        strokeWidth: 14,
        letterSpacing: 2
      }),
      makeText({
        name: 'Subtitle Pill',
        text: 'IN 5 MINUTES',
        x: 375,
        y: 455,
        w: 520,
        fontFamily: "'Montserrat', 'Inter', sans-serif",
        fontSize: 58,
        color: '#0B0D12',
        strokeEnabled: false,
        pillEnabled: true,
        pillColor: '#00E5FF',
        pillPaddingX: 32,
        pillPaddingY: 16,
        pillRadius: 14
      }),
      makeElement('arrow-double-chevron', {
        name: 'Chevrons',
        x: 780,
        y: 455,
        w: 150,
        h: 88,
        fillColor: '#FFE500',
        accentColor: '#0B0D12'
      })
    ]
  },
  {
    id: 'shock-en-mistake',
    title: 'BIG MISTAKE — Creator',
    category: 'shock',
    background: baseBg({
      gradType: 'linear',
      gradStart: '#27272A',
      gradMid: '#18181B',
      gradEnd: '#09090B',
      gradAngle: 140,
      texture: 'noise',
      vignette: 48,
      warmth: 0,
      saturation: 100
    }),
    layers: [
      makeElement('shape-slash-bar', {
        name: 'Red Bar',
        x: 500,
        y: 260,
        w: 760,
        h: 138,
        fillColor: '#DC2626',
        accentColor: '#FFE500'
      }),
      makeText({
        name: 'Headline Top',
        text: 'BIG MISTAKE',
        x: 500,
        y: 260,
        w: 720,
        fontFamily: "'Anton', 'Montserrat', sans-serif",
        fontSize: 120,
        color: '#FFFFFF',
        strokeColor: '#0B0D12',
        strokeWidth: 10,
        letterSpacing: 2
      }),
      makeText({
        name: 'Headline Bottom',
        text: 'STOP DOING THIS',
        x: 500,
        y: 440,
        w: 820,
        fontFamily: "'Anton', 'Montserrat', sans-serif",
        fontSize: 116,
        color: '#FFE500',
        strokeColor: '#0B0D12',
        strokeWidth: 16,
        skewX: -5
      }),
      makeElement('arrow-bold-right', {
        name: 'Pointer Arrow',
        x: 990,
        y: 350,
        w: 190,
        h: 92,
        fillColor: '#FF2E2E',
        accentColor: '#FFFFFF',
        shadowEnabled: true
      })
    ]
  }
];

export function getTemplateById(id) {
  return TEMPLATES.find((t) => t.id === id) || null;
}