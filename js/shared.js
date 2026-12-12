// 공유 링크로 들어온 사람의 단계 카드 페이지 (result/N/)
// HTML 은 tools/build.mjs 가 한국어로 만든다. 다른 언어면 여기서 단계 문구를 다시 채운다.
import { track, pageview, trackWebVitals } from './track.js';
import { shareLink, shareKakao, kakaoEnabled } from './share.js';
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

// "나도 테스트하기"에 출처(utm·세대)와 친구 레벨(vs)을 넘긴다 → 홈의 landing_view 가 공유 유입으로 잡히고, 완주하면 비교 카드가 뜬다
const cta = $('[data-action="cta"]');
if (cta) {
  const q = new URLSearchParams(location.search);
  if (q.get('utm_medium') !== 'share') {
    q.set('utm_source', 'unknown'); q.set('utm_medium', 'share'); q.set('utm_campaign', 'result'); q.set('g', '1');
  }
  q.set('vs', String(stage));
  cta.href = `${root}?${q}`;
}

pageview(location.pathname);
track('shared_view', { stage });
trackWebVitals();
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-action]');
  if (!el) return;
  if (el.dataset.action === 'cta') track('shared_cta_click', { stage });
  if (el.dataset.action === 'share') {
    track('share_click', { stage, from: 'shared' });
    if (kakaoEnabled()) shareKakao(stage, root, { isOwn: false });
    else shareLink(stage, root, { isOwn: false });
  }
});
