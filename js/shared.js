// 공유 링크로 들어온 사람의 단계 카드 페이지 (result/N/)
// HTML 은 tools/build.mjs 가 한국어로 만든다. 다른 언어면 여기서 단계 문구를 다시 채운다.
import { track } from './track.js';
import { shareLink } from './share.js';
import { initLang, t } from './i18n.js';
import { STAGES, DISCLAIMER } from './content.js';

const stage = Number(document.body.dataset.stage);
const root = new URL('../../', location.href).href;
const $ = (sel) => document.querySelector(sel);

function fillStage() {
  const st = STAGES[stage];
  $('.level-chip').innerHTML = `<i></i>${t('levelOf5', { s: stage })}`;
  $('.stage-name').textContent = st.name;
  $('.tone').textContent = st.tone;
  $('.stage-card h3').textContent = t('level', { s: stage });
  $('.stage-card .h').textContent = st.name;
  $('.stage-card .h + p').textContent = st.desc;
  document.querySelectorAll('.lineup .egg-slot').forEach((el) => {
    const k = Number(el.dataset.stage);
    const name = el.querySelector('.egg-name');
    if (name) name.innerHTML = `<b>${String(k).padStart(2, '0')}</b>${STAGES[k].name}`;
  });
  document.querySelectorAll('[data-disclaimer]').forEach((el) => { el.textContent = DISCLAIMER; });
}

initLang({ onSwitch: (lang) => track('lang_switch', { lang, from: 'shared' }) });
fillStage();
window.addEventListener('langchange', fillStage);

track('shared_view', { stage });
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-action]');
  if (!el) return;
  if (el.dataset.action === 'cta') track('shared_cta_click', { stage });
  if (el.dataset.action === 'share') { track('share_click', { stage, from: 'shared' }); shareLink(stage, root); }
});
