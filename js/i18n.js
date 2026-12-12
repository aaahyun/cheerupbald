// 언어 선택 (ko / en).
//  1) ?lang=ko|en  2) 사용자가 헤더 버튼으로 고른 값(localStorage)  3) 브라우저 선호 언어 첫 번째가 한국어면 ko, 아니면 en
// 화면 문구는 content.js 에 있고, 정적 HTML 은 data-i18n* 속성으로 채운다.
//   data-i18n="key"       → textContent
//   data-i18n-html="key"  → innerHTML (<br>, <small> 이 들어간 문구)
//   data-i18n-aria="key"  → aria-label
//   data-lang-btn         → 한/영 전환 버튼 (내용은 여기서 채운다)
import { applyContentLang, UI, LANG } from './content.js';
import { icon } from './icons.js';

const KEY = 'cub_lang';
const LANGS = ['ko', 'en'];
let originalTitle = '';

function detectLang() {
  const q = new URLSearchParams(location.search).get('lang');
  if (LANGS.includes(q)) return q;
  try {
    const saved = localStorage.getItem(KEY);
    if (LANGS.includes(saved)) return saved;
  } catch { /* 저장소 막힘 */ }
  const first = (navigator.languages && navigator.languages[0]) || navigator.language || '';
  return /^ko\b/i.test(first) ? 'ko' : 'en';
}

export const getLang = () => LANG;

/** UI 문구. 값이 함수면 vars 로 호출, 문자열이면 {name} 자리를 채운다. */
export function t(key, vars = {}) {
  const v = UI[key];
  if (typeof v === 'function') return v(vars);
  if (typeof v !== 'string') return v ?? key;
  return v.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
}

/** 정적 HTML 의 data-i18n* 자리를 지금 언어로 채운다. */
export function applyDom(root = document) {
  root.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  root.querySelectorAll('[data-i18n-html]').forEach((el) => { el.innerHTML = t(el.dataset.i18nHtml); });
  root.querySelectorAll('[data-i18n-aria]').forEach((el) => { el.setAttribute('aria-label', t(el.dataset.i18nAria)); });
  root.querySelectorAll('[data-lang-btn]').forEach((el) => {
    el.innerHTML = `${icon('globe', 16)}<span>${t('langSwitch')}</span>`;
    el.setAttribute('aria-label', t('langSwitchAria'));
    el.setAttribute('lang', LANG === 'ko' ? 'en' : 'ko');
  });
  document.documentElement.lang = LANG;
  document.title = UI.docTitle || originalTitle;
}

/** 언어를 바꾸고 화면에 알린다 (window 'langchange' 이벤트). persist: 사용자가 직접 고른 경우 저장. */
export function setLang(lang, { persist = false } = {}) {
  applyContentLang(lang);
  if (persist) { try { localStorage.setItem(KEY, LANG); } catch { /* 저장소 막힘 */ } }
  applyDom();
  window.dispatchEvent(new CustomEvent('langchange', { detail: { lang: LANG } }));
}

/** 시작 시 1회. onSwitch: 버튼을 눌러 언어를 바꿨을 때 (추적용). */
export function initLang({ onSwitch } = {}) {
  originalTitle = document.title;
  applyContentLang(detectLang());
  applyDom();
  document.addEventListener('click', (e) => {
    if (!e.target.closest('[data-lang-btn]')) return;
    const next = LANG === 'ko' ? 'en' : 'ko';
    setLang(next, { persist: true });
    onSwitch?.(next);
  });
}
