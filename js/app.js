import { loadModels, fileToCanvas, analyzeFront, analyzeCrown, QualityError, CROWN_CIRCLE } from './vision.js';
import { judge, norwoodRef, progression, expectation, focusFromAreas } from './judge.js';
import {
  STAGES, TYPES, EXTRA_NOTES, PROGRESSION, FAIL_MESSAGES, ANALYZING_STEPS, DISCLAIMER, PRIVACY_NOTE, STATS_NOTE,
  AREAS, AREA_STATUS, FOCUS_LABELS, REP_AREA, SCALP_TYPES, SCALP_TIPS, SYMPTOMS, SYMPTOM_CONSULT, SYMPTOM_CONSULT_KEYS,
  EXPECTATION, EXPECTATION_SHEDDING, EXPECTATION_BOOSTED, PROG_REASONS, norwoodLabel,
} from './content.js';
import { t, initLang, getLang, applyDom } from './i18n.js';
import { stageArt, eggLineup, drawFrontOverlay, drawCrownOverlay } from './render.js';
import { icon, hydrateIcons } from './icons.js';
import { guide, preloadGuides } from './guides.js';
import { shareLink, saveCard, shareKakao, kakaoEnabled, loadKakao } from './share.js';
import { track, pageview, attribution, msBucket, trackWebVitals } from './track.js';
import { countResult, levelShare } from './stats.js';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ───────────────────────── 상태 ─────────────────────────
// 사진·측정값은 이 메모리 객체에만 있고, 탭을 닫으면 사라진다.
const state = {
  info: { suspect: null, gender: null, age: null, family: null },
  concern: emptyConcern(), // 의심 중(suspect=yes)일 때만 채운다
  front: null, frontCanvas: null,
  crown: null, crownCanvas: null,
  result: null,
  pendingError: null,
  busy: false,
  variant: pickVariant(),
};
// ?debug=1 : 결과 화면에 측정값 표시 (기준값 보정용, 팀 내부 테스트 전용)
const DEBUG = new URLSearchParams(location.search).has('debug');
if (DEBUG) window.__cub = state;

function emptyConcern() {
  return { areas: [], scalp: null, symptoms: [], shedding: null };
}

function pickVariant() {
  const q = new URLSearchParams(location.search).get('variant');
  if (q && /^[ab]$/i.test(q)) return q.toUpperCase();
  try {
    let v = localStorage.getItem('cub_variant');
    if (v !== 'A' && v !== 'B') { v = Math.random() < 0.5 ? 'A' : 'B'; localStorage.setItem('cub_variant', v); }
    return v;
  } catch {
    return Math.random() < 0.5 ? 'A' : 'B';
  }
}

// ───────────────────────── 화면 전환 ─────────────────────────
let current = { screen: null, step: null };
const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function show(screen, step = null) {
  pageview(`/step/${screen === 'capture' ? `capture-${step}` : screen}`);
  const apply = () => {
    current = { screen, step };
    $$('.screen').forEach((s) => { s.hidden = s.dataset.screen !== screen; });
    if (screen === 'capture') renderCapture(step);
    if (screen === 'result') renderResult();
    updateProgress();
    window.scrollTo(0, 0);
  };
  // 화면 전환은 View Transition 으로 (미지원 브라우저는 CSS 등장 애니메이션)
  if (document.startViewTransition && current.screen && !reduceMotion()) {
    document.documentElement.classList.add('vt');
    document.startViewTransition(apply);
  } else {
    apply();
  }
}

// 상단 달걀 진행 표시: 의심 여부 → 기본 정보 → (고민 체크) → 정면 → 정수리
function updateProgress() {
  const steps = ['suspect', 'info', ...(needsConcern() ? ['concern'] : []), 'front', 'crown'];
  const names = t('progress');
  const key = current.screen === 'capture' ? current.step : current.screen;
  const idx = steps.indexOf(key);
  if (idx < 0) return;
  const pad = (n) => String(n).padStart(2, '0');
  const sec = $(`[data-screen="${current.screen}"]`);
  $('.eggbar', sec).innerHTML = steps.map((_, i) => `<i class="${i < idx ? 'done' : i === idx ? 'now' : ''}"></i>`).join('');
  $('.progress', sec).textContent = `${pad(idx + 1)} / ${pad(steps.length)} · ${names[key]}`;
}

function go(screen, step = null, { replace = false } = {}) {
  const st = { screen, step };
  if (replace) history.replaceState(st, ''); else history.pushState(st, '');
  show(screen, step);
}

window.addEventListener('popstate', (e) => {
  let { screen, step } = e.state || { screen: 'landing' };
  if (screen === 'analyzing') { screen = 'capture'; step = 'crown'; }
  if (screen === 'result' && !state.result) screen = 'landing';
  if (screen === 'capture' && step === 'crown' && !state.front) step = 'front';
  if (['info', 'concern', 'capture'].includes(screen) && !state.info.suspect) screen = 'suspect';
  else if ((screen === 'capture' || screen === 'concern') && !infoComplete()) screen = 'info';
  else if (screen === 'concern' && !needsConcern()) screen = 'info';
  else if (screen === 'capture' && needsConcern() && !concernComplete()) screen = 'concern';
  show(screen, step);
});

// ───────────────────────── 랜딩 ─────────────────────────
function initLanding() {
  // 큰 달걀 5장을 겹쳐 두고 하나씩 켠다 + 아래 라인업에서 같은 달걀에 스포트라이트
  const hero = $('#heroEgg');
  hero.innerHTML = [1, 2, 3, 4, 5].map((s) => stageArt(s, { size: 300 })).join('');
  $('#landingLineup').innerHTML = eggLineup(0, { names: false });
  const imgs = $$('img', hero);
  const slots = $$('#landingLineup .egg-slot');
  let s = 0;
  const caption = () => { $('#heroCaption').innerHTML = `<b>LV.${String(s).padStart(2, '0')}</b>${STAGES[s].name}`; };
  const tick = () => {
    s = (s % 5) + 1;
    imgs.forEach((im, i) => im.classList.toggle('on', i + 1 === s));
    slots.forEach((el, i) => el.classList.toggle('is-lit', i + 1 === s));
    caption();
  };
  tick();
  if (!reduceMotion()) setInterval(() => { if (current.screen === 'landing') tick(); }, 1600);
  window.addEventListener('langchange', caption);
  hero.addEventListener('click', () => {
    hero.classList.remove('wobble');
    void hero.offsetWidth; // 애니메이션 재시작
    hero.classList.add('wobble');
  });
}

// content.js 에서 오는 문구 (정적 HTML 의 data-i18n 은 i18n.js 가 채운다)
function applyContentText() {
  $$('[data-disclaimer]').forEach((el) => { el.textContent = DISCLAIMER; });
  $$('[data-privacy]').forEach((el) => { el.textContent = PRIVACY_NOTE; });
  const labels = { areas: (v) => AREAS[v].label, scalp: (v) => SCALP_TYPES[v], symptoms: (v) => SYMPTOMS[v] };
  for (const [field, label] of Object.entries(labels)) {
    $$(`[data-field="${field}"] button`).forEach((b) => { b.textContent = label(b.dataset.value); });
  }
}

// 헤더 버튼으로 언어를 바꾸면 지금 화면을 그 언어로 다시 그린다 (입력값·사진·결과는 그대로)
window.addEventListener('langchange', () => {
  applyContentText();
  if (current.screen === 'capture') {
    if (state.busy) { // 사진 확인 중에는 미리보기를 지우지 않도록 제목·팁만 바꾼다
      const g = guide(current.step);
      $('#capTitle').textContent = g.title;
      $('#capTips').innerHTML = g.tips.map((x) => `<li>${x}</li>`).join('');
    } else renderCapture(current.step);
  }
  if (current.screen === 'result' && state.result) renderResult();
  updateProgress();
});

// ───────────────────────── 기본 정보 · 고민 체크 ─────────────────────────
const infoComplete = () => Object.values(state.info).every(Boolean);
const needsConcern = () => state.info.suspect === 'yes';
const concernComplete = () => {
  const c = state.concern;
  return c.areas.length > 0 && !!c.scalp && c.symptoms.length > 0 && !!c.shedding;
};

function syncChoices(group) {
  const owner = group.closest('[data-screen]').dataset.screen === 'concern' ? state.concern : state.info;
  const v = owner[group.dataset.field];
  $$('button', group).forEach((b) => {
    const on = Array.isArray(v) ? v.includes(b.dataset.value) : v === b.dataset.value;
    b.setAttribute('aria-pressed', String(on));
  });
}

function initInfo() {
  $$('.choices').forEach((group) => {
    const field = group.dataset.field;
    const isConcern = group.closest('[data-screen]').dataset.screen === 'concern';
    const multi = group.hasAttribute('data-multi');
    group.addEventListener('click', (e) => {
      const btn = e.target.closest('button');
      if (!btn) return;
      const owner = isConcern ? state.concern : state.info;
      const val = btn.dataset.value;
      if (multi) {
        // 여러 개 선택. data-exclusive(없음)는 다른 것과 함께 고를 수 없다
        const excl = $$('[data-exclusive]', group).map((b) => b.dataset.value);
        let list = owner[field];
        if (list.includes(val)) list = list.filter((x) => x !== val);
        else if (excl.includes(val)) list = [val];
        else list = [...list.filter((x) => !excl.includes(x)), val];
        owner[field] = list;
      } else {
        owner[field] = val;
      }
      syncChoices(group);
      if (field === 'suspect') onSuspectChange();
      $('[data-action="info-next"]').disabled = !infoComplete();
      $('[data-action="concern-next"]').disabled = !concernComplete();
    });
    syncChoices(group);
  });
}

// 의심 여부 화면은 질문 하나뿐이라, 고르면 눌린 모습을 잠깐 보여준 뒤 바로 기본 정보로 간다.
let suspectTimer = 0;
function onSuspectChange() {
  if (!needsConcern()) {
    state.concern = emptyConcern();
    $$('[data-screen="concern"] .choices').forEach(syncChoices);
  }
  clearTimeout(suspectTimer); // 연달아 눌러도 한 번만 넘어간다
  suspectTimer = setTimeout(() => {
    if (current.screen !== 'suspect') return;
    track('suspect_answer', { suspect: state.info.suspect });
    go('info');
  }, reduceMotion() ? 0 : 320);
}

// ───────────────────────── 촬영 ─────────────────────────
function setStatus(kind, html) {
  const el = $('#capStatus');
  if (!kind) { el.hidden = true; return; }
  el.className = `cap-status ${kind}`;
  const ico = kind === 'ok' ? icon('check', 18) : kind === 'err' ? icon('alert', 18) : '';
  el.innerHTML = ico + `<span>${html}</span>`;
  el.hidden = false;
  if (kind === 'err') {
    const f = $('#capFrame');
    f.classList.remove('shake');
    void f.offsetWidth;
    f.classList.add('shake');
  }
}
const setShootLabel = (text) => { $('#capShootLabel .lbl').textContent = text; };
const setNextLabel = (step) => {
  $('#capNext').innerHTML = `${t(step === 'front' ? 'next' : 'seeResult')} ${icon('arrow')}`;
};

function previewCanvas(canvas, step) {
  const size = 720;
  const c = document.createElement('canvas');
  c.width = size; c.height = size;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, size, size);
  if (step === 'crown') {
    // 분석에 쓰는 원과 같은 영역을 보여준다
    const r = Math.min(canvas.width, canvas.height) * CROWN_CIRCLE.radiusRatio;
    const sx = canvas.width / 2 - r, sy = canvas.height / 2 - r;
    ctx.drawImage(canvas, sx, sy, 2 * r, 2 * r, 0, 0, size, size);
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; ctx.setLineDash([18, 14]);
    ctx.beginPath(); ctx.arc(size / 2, size / 2, size / 2 - 4, 0, Math.PI * 2); ctx.stroke();
  } else {
    const k = Math.min(size / canvas.width, size / canvas.height);
    const w = canvas.width * k, h = canvas.height * k;
    ctx.drawImage(canvas, (size - w) / 2, (size - h) / 2, w, h);
  }
  return c;
}

function renderCapture(step) {
  const g = guide(step);
  $('#capTitle').textContent = g.title;
  $('#capHud').textContent = step === 'front' ? 'Front' : 'Crown';
  $('#capTips').innerHTML = g.tips.map((t) => `<li>${t}</li>`).join('');
  $('#capShoot').setAttribute('capture', g.capture);
  const done = state[step];
  const guideEl = $('#capGuide'); // 'guide' 는 import 한 함수 이름이라 쓰면 안 된다 (TDZ 오류)
  $('#capFrame').classList.toggle('has-photo', !!done);
  if (done) {
    guideEl.replaceChildren(previewCanvas(state[`${step}Canvas`], step));
    setStatus('ok', t('photoOk'));
  } else {
    guideEl.innerHTML = g.svg;
    setStatus(null);
  }
  if (state.pendingError) {
    setStatus('err', FAIL_MESSAGES[state.pendingError]);
    state.pendingError = null;
  }
  $('#capNext').hidden = !done;
  setNextLabel(step);
  setShootLabel(t(done ? 'retake' : 'shoot'));
}

async function handleFile(file) {
  const step = current.step;
  if (!file || state.busy || current.screen !== 'capture') return;
  state.busy = true;
  state[step] = null;
  $('#capNext').hidden = true;
  track('photo_upload', { step });
  const tStart = performance.now();

  const modelsReady = await Promise.race([loadModels().then(() => true, () => false), sleep(50).then(() => null)]);
  setStatus('busy', `<span class="spinner"></span>${t(modelsReady === null ? 'modelPreparing' : 'photoChecking')}`);

  try {
    // 정수리는 셀카(폰을 앞쪽 위로 들고 고개 숙임)로 찍어 이마가 사진 아래쪽에 온다.
    // 분석은 이마가 위쪽이라고 가정하므로 180° 돌려서 쓴다.
    const canvas = await fileToCanvas(file, { rotate180: step === 'crown' });
    $('#capGuide').replaceChildren(previewCanvas(canvas, step));
    $('#capFrame').classList.add('has-photo');
    setStatus('busy', `<span class="spinner"></span>${t('photoChecking')}`);
    const result = step === 'front' ? await analyzeFront(canvas) : await analyzeCrown(canvas);
    if (current.step !== step) return; // 처리 중 화면이 바뀜
    state[step] = result;
    state[`${step}Canvas`] = canvas;
    setStatus('ok', t('photoOk'));
    $('#capNext').hidden = false;
    setShootLabel(t('retake'));
    track('photo_pass', { step, ms_bucket: msBucket(performance.now() - tStart) });
  } catch (err) {
    const reason = err instanceof QualityError ? err.reason : 'model';
    const msg = FAIL_MESSAGES[reason] || t('modelFail');
    if (reason === 'model') console.error(err);
    setStatus('err', msg);
    setShootLabel(t('retake'));
    track('photo_fail', { step, reason, ms_bucket: msBucket(performance.now() - tStart) });
  } finally {
    state.busy = false;
  }
}

function initCapture() {
  for (const id of ['capShoot', 'capAlbum']) {
    const input = $(`#${id}`);
    input.addEventListener('change', () => {
      const f = input.files && input.files[0];
      input.value = ''; // 같은 파일을 다시 골라도 change가 나도록
      handleFile(f);
    });
  }
  $('#capNext').addEventListener('click', () => {
    if (current.step === 'front') go('capture', 'crown');
    else runAnalysis();
  });
}

// ───────────────────────── 검사 중 ─────────────────────────
async function runAnalysis() {
  go('analyzing', null, { replace: true });
  const text = $('#analyzeText');
  const lab = $('#lab');
  const steps = $('#labSteps');
  steps.innerHTML = ANALYZING_STEPS.map(() => '<li></li>').join('');
  const bars = $$('li', steps);

  const { info, front, crown } = state;
  const concern = needsConcern() ? state.concern : null;
  const focus = concern ? focusFromAreas(concern.areas) : new Set();
  const judged = judge(front, crown, focus);

  // 내 사진 위에 실제 측정 결과를 단계적으로 그린다 (사진은 이 화면에서만 쓰고 저장하지 않음)
  const plates = setupLabPlates(judged);
  lab.classList.remove('done');
  const t0 = performance.now();
  const clock = setInterval(() => { $('#labClock').textContent = `${((performance.now() - t0) / 1000).toFixed(1)}s`; }, 100);

  // 최소 3초 노출: 문구 4개 × 900ms
  for (let i = 0; i < ANALYZING_STEPS.length; i++) {
    text.textContent = ANALYZING_STEPS[i];
    bars.forEach((b, k) => b.classList.toggle('on', k <= i));
    if (i === 0) plates.front.classList.add('on');
    if (i === 1) plates.front.classList.add('drawn');
    if (i === 2) { plates.front.classList.remove('on'); plates.crown.classList.add('on'); setTimeout(() => plates.crown.classList.add('drawn'), 350); }
    if (i === 3) lab.classList.add('done');
    await sleep(900);
  }
  clearInterval(clock);

  if (judged.retake) {
    // 판정 규칙 5: 정면·정수리 둘 다로 기본형을 못 정하면 재촬영
    const step = judged.retake;
    state[step] = null;
    state[`${step}Canvas`] = null;
    state.pendingError = step === 'front' ? 'hairline' : 'crown_again';
    track('photo_fail', { step, reason: 'judge_retake' });
    go('capture', step, { replace: true });
    return;
  }
  const norwood = info.gender === 'm' ? norwoodRef(judged) : null;
  state.result = {
    judged, level: judged.level, norwood, concern, focus,
    prog: progression(info, judged.level, concern),
    expect: expectation(info, concern, judged),
    counted: false,
  };
  go('result', null, { replace: true });
}

// 검사 화면 도판: 원본 사진(base) 위에 측정 오버레이(ov)를 겹친다. 재촬영 판정이면 원본만.
function setupLabPlates(judged) {
  const front = $('[data-plate="front"]'), crown = $('[data-plate="crown"]');
  [front, crown].forEach((p) => { p.className = p.className.replace(/\s*(on|drawn)\b/g, ''); p.replaceChildren(); });
  try {
    const geom = state.front.geom;
    const base = cropFace(state.frontCanvas, geom);
    base.className = 'base';
    front.append(base);
    if (!judged.retake) {
      const ov = cropFace(drawFrontOverlay(state.frontCanvas, state.front, judged, state.variant), geom);
      ov.className = 'ov';
      front.append(ov);
    }
  } catch (e) { console.warn(e); }
  try {
    const { cx, cy, r } = state.crown.grid;
    const size = Math.round(2 * r);
    const base = document.createElement('canvas');
    base.width = size; base.height = size;
    base.getContext('2d').drawImage(state.crownCanvas, cx - r, cy - r, size, size, 0, 0, size, size);
    base.className = 'base';
    crown.append(base);
    if (!judged.retake) {
      const ov = drawCrownOverlay(state.crownCanvas, state.crown, judged);
      ov.className = 'ov';
      crown.append(ov);
    }
  } catch (e) { console.warn(e); }
  return { front, crown };
}

// ───────────────────────── 결과 ─────────────────────────

function typeLabel(judged) {
  return [TYPES[judged.rep].label, ...judged.extra.map((k) => `+ ${EXTRA_NOTES[k].label}`)].join(' ');
}

const fill = (tpl, vars) => tpl.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
const joinKo = (arr) => arr.join(', ');

function expectBanner(st) {
  const { judged, concern, expect } = state.result;
  const e = EXPECTATION[expect.match];
  const hitOnly = ['confirmed', 'early'].includes(expect.match);
  const worried = expect.areas.filter((a) => !hitOnly || a.status >= 1);
  const vars = {
    areas: joinKo(worried.map((a) => AREAS[a.key].short)),
    other: REP_AREA[judged.rep],
  };
  const lines = [fill(e.text, vars)];
  if (['relief', 'fine'].includes(expect.match) && concern?.shedding === 'lots') lines.push(EXPECTATION_SHEDDING);
  if (judged.boosted.length) lines.push(fill(EXPECTATION_BOOSTED, { parts: joinKo(judged.boosted.map((k) => FOCUS_LABELS[k])) }));
  const guess = concern
    ? t('guessWorried', { areas: joinKo(expect.areas.map((a) => AREAS[a.key].short)) })
    : t('guessCurious');
  return `<div class="expect will-in">
    <div class="expect-vs">
      <div><small>${t('myGuess')}</small><b>${guess}</b></div>
      <div class="arrow">${icon('arrow', 18)}</div>
      <div class="res"><small>${t('result')}</small><b>${e.title}</b></div>
    </div>
    <div class="expect-body">${lines.map((l) => `<p>${l}</p>`).join('')}</div>
  </div>`;
}

function concernCards(judged) {
  const { concern, expect } = state.result;
  if (!concern) return '';
  const marked = new Set([judged.rep, ...judged.extra]);
  const rows = expect.areas.map(({ key, status }) => {
    const a = AREAS[key];
    const stx = AREA_STATUS[Math.min(status, 2)];
    const onPhoto = status > 0 && ((key === 'crown' && marked.has('V')) || (key === 'part' && marked.has('F'))
      || (key === 'diffuse' && (marked.has('V') || marked.has('F'))));
    const note = a.note || (onPhoto ? t('markedOnPhoto') : '');
    return `<li><span>${a.label}${note ? `<span class="note">${note}</span>` : ''}</span><span class="chip ${stx.tone}">${stx.label}</span></li>`;
  }).join('');
  const sym = concern.symptoms.filter((k) => k !== 'none').map((k) => SYMPTOMS[k]);
  const symLine = sym.length ? `<p class="type-extra">${t('recentSymptoms', { list: joinKo(sym) })}</p>` : '';
  return `
    <div class="card will-in"><h3>${t('areaCheck')}</h3><ul class="area-list">${rows}</ul></div>
    <div class="card will-in"><h3>${t('scalpCard')}</h3><p class="h">${SCALP_TYPES[concern.scalp]}</p><p>${SCALP_TIPS[concern.scalp]}</p>${symLine}</div>`;
}

function consultCard(st) {
  const sym = state.result.concern?.symptoms.some((k) => SYMPTOM_CONSULT_KEYS.includes(k));
  const lines = [st.consult, sym ? SYMPTOM_CONSULT : null].filter(Boolean);
  if (!lines.length) return '';
  return `<div class="card consult will-in"><h3>${t('consultCard')}</h3>${lines.map((l) => `<p>${l}</p>`).join('')}</div>`;
}

function progCard(prog) {
  if (!prog.level) return '';
  const p = PROGRESSION[prog.level];
  const gauge = prog.level === 'teen' ? '' : `<div class="gauge" role="img" aria-label="${t('progAria', { label: p.label })}">${['low', 'mid', 'high']
    .map((k) => `<span class="${k === prog.level ? 'on' : ''}">${PROGRESSION[k].label}</span>`).join('')}</div>`;
  const why = prog.reasons.length ? `<p class="prog-why">${prog.reasons.map((k) => PROG_REASONS[k]).join(' · ')}</p>` : '';
  return `<div class="card will-in"><h3>${t('progTitle')}</h3><p class="h">${p.label}</p>${gauge}<p>${p.text}</p>${why}</div>`;
}

const todayLabel = () => {
  const d = new Date();
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
};

// 리빌: 라인업 위 스포트라이트가 1→내 레벨까지 이동 → 큰 달걀 착지 → 이름 등장 → 레벨 색 번짐
async function revealResult(root, level) {
  const screen = root.closest('.screen');
  const slots = $$('.lineup .egg-slot', root);
  const finish = () => {
    slots.forEach((el) => el.classList.remove('is-lit'));
    slots[level - 1].classList.add('is-me');
    root.classList.remove('pre');
    screen.classList.add('lit');
  };
  if (state.result.revealed || reduceMotion()) { finish(); return; }
  state.result.revealed = true;
  await sleep(250);
  for (let s = 1; s <= level; s++) {
    if (!root.isConnected) return;
    slots.forEach((el, i) => el.classList.toggle('is-lit', i + 1 === s));
    await sleep(s === level ? 120 : 260);
  }
  finish();
  const egg = $('.big-egg', root);
  setTimeout(() => egg.classList.add('land'), 380);
  try { navigator.vibrate?.(30); } catch { /* 미지원 */ }
}

function observeIn(root) {
  const els = $$('.will-in', root);
  if (!('IntersectionObserver' in window) || reduceMotion()) { els.forEach((el) => el.classList.add('in')); return; }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
  }, { rootMargin: '0px 0px -8% 0px' });
  els.forEach((el, i) => { el.style.setProperty('--i', i % 3); io.observe(el); });
}

function renderResult() {
  const { judged, level: s, norwood, prog } = state.result;
  const st = STAGES[s];
  const typeNotes = judged.extra.map((k) => `<p class="type-extra">${EXTRA_NOTES[k].desc}</p>`).join('');
  const frontCap = ['M', 'C'].includes(judged.basic.type)
    ? t(state.variant === 'B' ? 'figFrontGrades' : 'figFrontMine') : t('figFrontPlain');
  const typeChips = [TYPES[judged.rep].label, ...judged.extra.map((k) => `+ ${EXTRA_NOTES[k].label}`)];
  const screen = $('[data-screen="result"]');
  screen.style.setProperty('--lv', st.color);
  screen.classList.remove('lit');

  $('#resultBody').innerHTML = `
    <article class="result pre" aria-label="${t('resultAria', { type: typeLabel(judged), s, name: st.name })}">
    <header class="result-hero">
      <div class="screen-top"><button class="lang-btn" type="button" data-lang-btn></button></div>
      <p class="eyebrow rule"><span>Specimen Report</span><span>${todayLabel()}</span></p>
      <div class="big-egg">${stageArt(s, { size: 250 })}</div>
      ${eggLineup(0)}
      <div class="reveal-text">
        <p class="level-chip"><i></i>${t('levelOf5', { s })}</p>
        <h1 class="stage-name">${st.name}</h1>
        <ul class="type-chips">${typeChips.map((t) => `<li>${t}</li>`).join('')}</ul>
        <p class="tone">${st.tone}</p>
        ${norwood ? `<p class="scale-ref">${t('norwood', { n: norwoodLabel(norwood) })}</p>` : ''}
        <p class="peer-stat" id="peerStat" hidden></p>
      </div>
    </header>
    ${vsCard(s)}
    ${expectBanner(st)}
    <section class="figs will-in">
      <figure class="fig"><div id="ovFront"></div><figcaption><b>FIG.1</b>${frontCap}</figcaption></figure>
      <figure class="fig"><div id="ovCrown"></div><figcaption><b>FIG.2</b>${t('figCrown')}</figcaption></figure>
    </section>
    <p class="photo-note">${icon('lock', 13)}${t('photoNote')}</p>
    <div class="card will-in"><h3>${t('myStatus')}</h3><p class="h">${st.name}</p><p>${st.desc}</p></div>
    <div class="card will-in"><h3>${t('myType')}</h3><p class="h">${TYPES[judged.rep].label}</p><p>${TYPES[judged.rep].desc}</p>${typeNotes}</div>
    ${concernCards(judged)}
    ${consultCard(st)}
    ${progCard(prog)}
    <div class="actions-bar">
      ${kakaoEnabled()
        ? `<button class="btn primary kakao" data-action="share-kakao">${icon('kakao')}${t('shareKakao')}</button>
      <button class="btn icon" data-action="share" aria-label="${t('shareOther')}">${icon('share')}</button>`
        : `<button class="btn primary" data-action="share">${icon('share')}${t('share')}</button>`}
      <button class="btn icon" data-action="save" aria-label="${t('saveImage')}">${icon('download')}</button>
    </div>
    <div class="retry-row"><button class="btn ghost" data-action="retry">${icon('retry', 18)}${t('retry')}</button></div>
    <footer class="disclaimer">${DISCLAIMER}<br>${STATS_NOTE}</footer>
    ${DEBUG ? `<pre class="debug">${debugText()}</pre>` : ''}
    </article>
  `;
  const fc = drawFrontOverlay(state.frontCanvas, state.front, judged, state.variant);
  $('#ovFront').replaceWith(cropFace(fc, state.front.geom));
  $('#ovCrown').replaceWith(drawCrownOverlay(state.crownCanvas, state.crown, judged));
  const root = $('#resultBody .result');
  applyDom(root);
  revealResult(root, s);
  observeIn(root);
  let counted = Promise.resolve();
  if (!state.result.counted) {
    // 결과 화면 진입 시 1회 (뒤로·앞으로 가기로 다시 그려도 다시 세지 않는다)
    state.result.counted = true;
    counted = countResult({
      level: s, type: judged.rep, gender: state.info.gender, age: state.info.age,
      suspect: needsConcern() ? 'y' : 'n', match: state.result.expect.match,
    });
    const vs = attribution.vs;
    track('result_view', {
      stage: s, type: judged.rep, variant: state.variant, match: state.result.expect.match,
      ...(vs ? { vs_result: s === vs ? 'same' : s < vs ? 'lower' : 'higher' } : {}),
    });
  }
  if (kakaoEnabled()) loadKakao().catch(() => {}); // 버튼 누를 때 바로 뜨도록 미리 받아 둔다
  // 내 기록이 반영된 뒤 읽는다. 실패하면 문구를 아예 띄우지 않는다.
  const { gender, age } = state.info;
  counted.then(() => levelShare(s, gender, age)).then((share) => {
    const el = $('#peerStat', root);
    // 나 혼자뿐인 그룹이면 "100%"가 되어 의미가 없으니 띄우지 않는다
    if (!share || share.total < 3 || !el || !root.isConnected) return;
    const pct = Math.round((share.same / share.total) * 100);
    el.innerHTML = t('peerStat', { group: t('peerGroup', { age, gender }), pct, s });
    el.hidden = false;
  });
}

// 친구가 공유한 링크로 들어와 완주한 경우: 친구 레벨과 내 레벨을 나란히 보여 주고 되돌려 보내게 한다
function vsCard(s) {
  const vs = attribution.vs;
  if (!vs) return '';
  const d = Math.abs(s - vs);
  const msg = s === vs ? t('vsSame') : s < vs ? t('vsBetter', { d }) : t('vsWorse', { d });
  const cell = (k, who, me) => `<div class="vs-cell${me ? ' me' : ''}" style="--lv:${STAGES[k].color}">
      <span class="vs-who">${who}</span>${stageArt(k, { size: 88 })}<b>LV.${String(k).padStart(2, '0')}</b><small>${STAGES[k].name}</small></div>`;
  return `<section class="card vs-card will-in">
    <h3>${t('vsTitle')}</h3>
    <div class="vs-row">${cell(vs, t('vsFriend'), false)}<i class="vs-x">VS</i>${cell(s, t('vsMe'), true)}</div>
    <p>${msg}</p>
    <button class="btn primary" data-action="share-vs">${icon(kakaoEnabled() ? 'kakao' : 'share')}${t('vsShare')}</button>
  </section>`;
}

function debugText() {
  const f = state.front, c = state.crown, j = state.result.judged, r = (v, d = 2) => (v == null ? '–' : v.toFixed(d));
  return [
    `variant ${state.variant} · ${j.code} · rep ${j.rep} · level ${j.level} · norwood ${state.result.norwood ?? '–'}`,
    `H ${r(f.H)}  M ${r(f.M)}  hairlineMissing ${f.hairlineMissing}`,
    `P ${r(c.P, 1)}%  uPos ${r(c.uPos, 1)}%  shape ${c.shape}  V ${r(c.V, 1)}%  T ${r(c.T, 1)}%  vtConnected ${c.vtConnected}`,
    `progression ${JSON.stringify(state.result.prog)}`,
    `focus [${[...state.result.focus].join(',')}] · boosted [${j.boosted.join(',')}] · match ${state.result.expect.match}`,
    `concern ${JSON.stringify(state.result.concern)}`,
  ].join('\n');
}

// 정면 오버레이를 얼굴 중심 정사각형으로 자른다
function cropFace(canvas, geom) {
  const { browC, U } = geom;
  const half = U * 2.7;
  const cx = browC.x, cy = browC.y - U * 0.8;
  const c = document.createElement('canvas');
  const size = 720;
  c.width = size; c.height = size;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#eee';
  ctx.fillRect(0, 0, size, size);
  ctx.drawImage(canvas, cx - half, cy - half, half * 2, half * 2, 0, 0, size, size);
  return c;
}

// ───────────────────────── 액션 ─────────────────────────
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-action]');
  if (!el) return;
  const a = el.dataset.action;
  if (a === 'start') {
    track('start_click');
    go('suspect');
    loadModels().catch(() => {}); // 정보 입력 중 미리 로드
  } else if (a === 'back') {
    history.back();
  } else if (a === 'info-next') {
    if (!infoComplete()) return;
    track('info_complete', { suspect: state.info.suspect });
    if (needsConcern()) go('concern');
    else go('capture', 'front');
  } else if (a === 'concern-next') {
    if (!concernComplete()) return;
    track('concern_complete', { areas: state.concern.areas.length });
    go('capture', 'front');
  } else if (a === 'share') {
    track('share_click', { stage: state.result.level, variant: state.variant, channel: 'system' });
    shareLink(state.result.level);
  } else if (a === 'share-kakao') {
    track('share_click', { stage: state.result.level, variant: state.variant, channel: 'kakao' });
    shareKakao(state.result.level);
  } else if (a === 'share-vs') {
    track('share_click', { stage: state.result.level, variant: state.variant, from: 'vs' });
    if (kakaoEnabled()) shareKakao(state.result.level); else shareLink(state.result.level);
  } else if (a === 'save') {
    track('save_click', { stage: state.result.level });
    saveCard(state.result.level);
  } else if (a === 'retry') {
    track('retry_click', { stage: state.result.level });
    Object.assign(state, { front: null, frontCanvas: null, crown: null, crownCanvas: null, result: null });
    go('capture', 'front');
  } else if (a === 'close-sheet') {
    $('#sheet').hidden = true;
  }
});

// ───────────────────────── 시작 ─────────────────────────
initLang({ onSwitch: (lang) => track('lang_switch', { lang }) });
hydrateIcons();
applyContentText();
initLanding();
initInfo();
initCapture();
preloadGuides();
history.replaceState({ screen: 'landing' }, '');
show('landing');
track('landing_view', { variant: state.variant, lang: getLang() });
trackWebVitals();
