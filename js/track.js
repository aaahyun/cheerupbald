// 퍼널 이벤트만 기록한다. 사진·측정값·기본 정보·증상은 절대 넣지 않는다 (의심 여부·고민 부위 개수·일치 여부만).
// 실제 전송은 window.cheerupTrack(name, props) 이 한다. tools/build.mjs 가 GTM_ID(또는 GA_ID)가 있을 때
// <head> 에 gtag 와 함께 정의해 둔다 (없으면 아무것도 보내지 않는다).
//
// 유입 출처(attribution): 카카오톡 인앱 브라우저는 referrer 를 넘기지 않아서 공유 유입이 GA 에서 "direct" 로 보인다.
// 그래서 공유 URL 에 utm + g(공유 세대)를 붙이고, 첫 착지에서 읽어 이 탭(sessionStorage)에 둔 뒤 모든 이벤트에 붙인다.
//   src   : 'shared' (공유 링크로 들어옴) | 'direct'
//   gen   : 공유 세대. 첫 공유로 들어온 사람 1, 그 사람이 다시 공유한 링크로 들어온 사람 2 …
//   vs    : 공유한 친구의 레벨 (1~5, 없으면 0) — 결과 화면의 친구 비교용
//   inapp : 열린 앱 (kakao | naver | instagram | facebook | line | none)
const ALLOWED_PROPS = new Set([
  'step', 'reason', 'stage', 'channel', 'variant', 'from', 'type', 'suspect', 'areas', 'match', 'lang',
  'ms_bucket', 'metric', 'value', 'rating', 'vs_result',
]);
const ATTR_KEY = 'cub_attr';
const isLocal = () => /^(localhost|127\.)/.test(location.hostname);

function detectInApp() {
  const ua = navigator.userAgent;
  if (/KAKAOTALK/i.test(ua)) return 'kakao';
  if (/NAVER\(inapp/i.test(ua)) return 'naver';
  if (/Instagram/i.test(ua)) return 'instagram';
  if (/FBAN|FBAV/i.test(ua)) return 'facebook';
  if (/Line\//i.test(ua)) return 'line';
  return 'none';
}

function readAttribution() {
  const q = new URLSearchParams(location.search);
  let saved = null;
  try { saved = JSON.parse(sessionStorage.getItem(ATTR_KEY) || 'null'); } catch { /* 저장소 막힘 */ }
  const fromUrl = q.get('utm_medium') === 'share';
  const attr = fromUrl
    ? {
      src: 'shared',
      gen: Math.min(Math.max(parseInt(q.get('g'), 10) || 1, 1), 50),
      vs: /^[1-5]$/.test(q.get('vs') || '') ? Number(q.get('vs')) : 0,
    }
    : saved || { src: 'direct', gen: 0, vs: 0 };
  attr.inapp = detectInApp();
  try { sessionStorage.setItem(ATTR_KEY, JSON.stringify(attr)); } catch { /* 저장소 막힘 */ }
  return attr;
}

export const attribution = readAttribution();

function send(name, props) {
  try { window.cheerupTrack?.(name, props); } catch { /* 분석 실패가 서비스를 막지 않게 */ }
  if (isLocal()) console.debug('[track]', name, props);
}

export function track(name, props = {}) {
  const clean = {};
  for (const [k, v] of Object.entries(props)) if (ALLOWED_PROPS.has(k)) clean[k] = v;
  const { src, gen, inapp } = attribution;
  send(name, { ...clean, src, gen, inapp });
}

let firstView = true;
/**
 * 가상 페이지뷰. 한 페이지 안의 화면 전환(랜딩 → 정보 → 촬영 …)을 GA 퍼널에서 화면별로 보기 위해
 * /step/{screen} 경로로 보낸다. 첫 페이지뷰에만 원래 쿼리(utm)를 붙여 GA 가 유입 출처를 잡게 한다.
 */
export function pageview(path) {
  const search = firstView ? location.search : '';
  firstView = false;
  const { src, gen, inapp } = attribution;
  send('page_view', {
    page_location: `${location.origin}${path}${search}`,
    page_title: document.title,
    src, gen, inapp,
  });
}

/** 처리 시간을 거친 구간으로 (정확한 ms 는 보내지 않는다) */
export const msBucket = (ms) => (ms < 1000 ? '<1s' : ms < 2000 ? '1-2s' : ms < 4000 ? '2-4s' : ms < 8000 ? '4-8s' : '8s+');

/** Core Web Vitals (LCP·INP·CLS) — 전송 훅이 있을 때만 불러온다 */
export function trackWebVitals() {
  if (!window.cheerupTrack) return;
  import('https://cdn.jsdelivr.net/npm/web-vitals@4.2.4/dist/web-vitals.js').then(({ onLCP, onINP, onCLS }) => {
    const report = ({ name, value, rating }) => track('web_vital', {
      metric: name, value: Math.round(name === 'CLS' ? value * 1000 : value), rating,
    });
    onLCP(report); onINP(report); onCLS(report);
  }).catch(() => {});
}
