/* =========================================================
   CTR THUMBNAIL DESIGN STUDIO — THEME MANAGER
   Dark Studio Default + Accessible Light Mode Toggle
   ========================================================= */

import { getIconSvg } from '../data/assets.js';

const THEME_KEY = 'ctr-studio-theme';
let currentTheme = 'dark';

function syncThemeUi(theme) {
  document.documentElement.dataset.theme = theme;
  
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute('content', theme === 'dark' ? '#141720' : '#FFFFFF');
  }
  
  const toggleBtn = document.getElementById('btn-theme-toggle');
  if (toggleBtn) {
    const iconSlot = toggleBtn.querySelector('[data-icon]');
    const nextIcon = theme === 'dark' ? 'sun' : 'moon';
    if (iconSlot) {
      iconSlot.setAttribute('data-icon', nextIcon);
      iconSlot.innerHTML = getIconSvg(nextIcon);
    }
    toggleBtn.setAttribute(
      'aria-label',
      theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'
    );
    toggleBtn.title = theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode';
  }
}

export function getTheme() {
  return currentTheme;
}

export function setTheme(theme) {
  const next = theme === 'light' ? 'light' : 'dark';
  currentTheme = next;
  syncThemeUi(next);
  try {
    localStorage.setItem(THEME_KEY, next);
  } catch {
    /* ignore storage errors */
  }
  window.dispatchEvent(new CustomEvent('studio:themechange', { detail: { theme: next } }));
  return next;
}

export function toggleTheme() {
  return setTheme(currentTheme === 'dark' ? 'light' : 'dark');
}

export function initTheme() {
  let saved = null;
  try {
    saved = localStorage.getItem(THEME_KEY);
  } catch {
    saved = null;
  }
  currentTheme = saved === 'light' ? 'light' : 'dark';
  syncThemeUi(currentTheme);
  return currentTheme;
}