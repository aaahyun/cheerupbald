// 정적 공유 페이지 + OG 이미지 빌드.
//   SITE_URL=https://amibald.com node tools/build.mjs
// 크롤러(카카오톡 등)는 JS를 실행하지 않으므로 단계별 HTML에 og:image를 박아 둔다.
import { writeFileSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { tmpdir } from 'node:os';
import { stageArt, eggLineup, EGG_MASK } from '../js/render.js';
import { STAGES, SERVICE_NAME, DISCLAIMER } from '../js/content.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const ROOT_URL = pathToFileURL(ROOT).href + '/'; // OG 렌더링(file://)에서 이미지 경로용
const SITE_URL = (process.env.SITE_URL || 'https://amibald.com').replace(/\/$/, '');
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const FONT = `<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard-dynamic-subset.min.css">`;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
// 검색엔진 소유 확인 토큰(선택). Search Console·네이버 서치어드바이저에서 받은 content 값.
const GOOGLE_VERIFY = process.env.GOOGLE_VERIFY || '';
const NAVER_VERIFY = process.env.NAVER_VERIFY || '';
// 분석 태그. 기본은 GA4 직접(gtag). GTM 으로 바꾸려면 GTM_ID=GTM-WCPPRXHJ 로 빌드하고 GTM 안에서 GA4 태그를 설정한다.
// 둘 다 켜고 GTM 에도 GA4 태그를 두면 이벤트가 두 번 잡히므로 하나만 쓴다. 둘 다 비면 넣지 않는다.
const GTM_ID = process.env.GTM_ID ?? '';
const GA_ID = process.env.GA_ID ?? 'G-X9SGKZT20N';
// GTM 으로 넘기는 이벤트 파라미터 키 (js/track.js 의 ALLOWED_PROPS + 출처 + 페이지뷰).
// dataLayer 는 앞 이벤트 값을 이어 붙이므로 매번 전부 비우고 넣는다.
const DL_KEYS = ['step', 'reason', 'stage', 'channel', 'variant', 'from', 'type', 'suspect', 'areas', 'match', 'lang',
  'ms_bucket', 'metric', 'value', 'rating', 'vs_result', 'src', 'gen', 'inapp', 'page_location', 'page_title'];

// ── Google Tag Manager ──
// 앱 이벤트는 dataLayer.push({ event: 이름, ...파라미터 }) 로 들어간다. GA4 전송은 GTM 컨테이너 안에서 설정한다 (README 참고).
function gtmHead() {
  if (!/^GTM-[A-Z0-9]+$/.test(GTM_ID)) throw new Error(`GTM_ID 형식이 이상합니다: ${GTM_ID}`);
  return `<script>
  (function () {
    if (/^(localhost|127\\.)/.test(location.hostname)) return;
    var id = '${GTM_ID}';
    var keys = ${JSON.stringify(DL_KEYS)};
    var dl = window.dataLayer = window.dataLayer || [];
    dl.push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' });
    window.cheerupTrack = function (name, props) {
      var o = { event: name };
      for (var i = 0; i < keys.length; i++) o[keys[i]] = undefined;
      for (var k in props) o[k] = props[k];
      dl.push(o);
    };
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtm.js?id=' + id;
    document.head.appendChild(s);
  })();
  </script>`;
}

// ── GA4 직접 (GTM 을 쓰지 않을 때) ──
// 페이지뷰는 js/track.js 가 화면마다 직접 보낸다 (send_page_view:false).
// 광고 개인화·Google 신호(교차 기기)는 끈다. localhost 에서는 불러오지 않는다. ?ga_debug=1 이면 GA DebugView 에 보인다.
function analyticsHead() {
  if (GTM_ID) return gtmHead();
  if (!GA_ID) return '';
  if (!/^G-[A-Z0-9]+$/.test(GA_ID)) throw new Error(`GA_ID 형식이 이상합니다: ${GA_ID}`);
  return `<script>
  (function () {
    if (/^(localhost|127\\.)/.test(location.hostname)) return;
    var id = '${GA_ID}';
    window.dataLayer = window.dataLayer || [];
    function gtag() { dataLayer.push(arguments); }
    window.gtag = gtag;
    gtag('js', new Date());
    var cfg = { send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false };
    // debug_mode 는 false 를 넣어도 켜지므로 필요할 때만 키를 넣는다.
    // config 에만 넣으면 이벤트에 반영되지 않아서(_dbg 누락) 이벤트마다 붙인다. 앱 안 화면 이동에도 유지되도록 탭에 기억한다.
    var dbg = /[?&]ga_debug=1/.test(location.search);
    try { if (dbg) sessionStorage.setItem('cub_ga_debug', '1'); else dbg = sessionStorage.getItem('cub_ga_debug') === '1'; } catch (e) {}
    if (dbg) cfg.debug_mode = true;
    gtag('config', id, cfg);
    window.cheerupTrack = function (name, props) {
      var p = {};
      for (var k in props) p[k] = props[k];
      if (dbg) p.debug_mode = true;
      gtag('event', name, p);
    };
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
    document.head.appendChild(s);
  })();
  </script>`;
}

// ── 공통 SEO <head> 블록 ──
// base: 페이지에서 사이트 루트까지의 상대경로 (아이콘용)
function seoHead({ title, description, ogTitle = title, ogDescription = description, path, image, imageAlt, index = true, base, jsonLd }) {
  const url = `${SITE_URL}${path}`;
  const lines = [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(description)}">`,
    `<meta name="robots" content="${index ? 'index,follow,max-image-preview:large' : 'noindex,follow'}">`,
    `<link rel="canonical" href="${url}">`,
    GOOGLE_VERIFY && `<meta name="google-site-verification" content="${esc(GOOGLE_VERIFY)}">`,
    NAVER_VERIFY && `<meta name="naver-site-verification" content="${esc(NAVER_VERIFY)}">`,
    `<meta name="theme-color" content="#EEEEEF">`,
    `<meta name="format-detection" content="telephone=no">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:site_name" content="${esc(SERVICE_NAME)}">`,
    `<meta property="og:locale" content="ko_KR">`,
    `<meta property="og:url" content="${url}">`,
    `<meta property="og:title" content="${esc(ogTitle)}">`,
    `<meta property="og:description" content="${esc(ogDescription)}">`,
    `<meta property="og:image" content="${SITE_URL}${image}">`,
    `<meta property="og:image:width" content="1200">`,
    `<meta property="og:image:height" content="630">`,
    `<meta property="og:image:alt" content="${esc(imageAlt)}">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:title" content="${esc(ogTitle)}">`,
    `<meta name="twitter:description" content="${esc(ogDescription)}">`,
    `<meta name="twitter:image" content="${SITE_URL}${image}">`,
    `<link rel="icon" href="${base}assets/favicon.svg" type="image/svg+xml">`,
    `<link rel="apple-touch-icon" href="${base}assets/apple-touch-icon.png">`,
    jsonLd && `<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>`,
    analyticsHead(),
  ];
  return lines.filter(Boolean).join('\n  ');
}

const HOME = {
  title: `${SERVICE_NAME} · 1분 탈모 테스트`,
  description: '사진 2장으로 1분 만에 해보는 탈모 자가 체크 테스트. M자형·정수리형 등 탈모 유형과 5단계 레벨을 재미로 확인해 보세요. 사진은 서버로 전송되지 않아요.',
  ogTitle: SERVICE_NAME,
  ogDescription: '사진 2장, 1분이면 끝. 재미로 보는 탈모 자가 체크',
  path: '/',
  image: '/assets/og/default.png',
  imageAlt: '당신은 탈모입니까? — 사진 2장, 1분이면 끝. 다섯 단계의 달걀 캐릭터',
  base: '',
};
HOME.jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: SERVICE_NAME,
  alternateName: '1분 탈모 테스트',
  url: `${SITE_URL}/`,
  description: HOME.description,
  inLanguage: 'ko-KR',
  applicationCategory: 'LifestyleApplication',
  operatingSystem: 'Any',
  browserRequirements: 'Requires JavaScript and a camera or photo upload',
  isAccessibleForFree: true,
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'KRW' },
  image: `${SITE_URL}${HOME.image}`,
};

// ── 1) 단계별 공유 페이지 ──
for (let s = 1; s <= 5; s++) {
  const st = STAGES[s];
  const title = `나는 레벨 ${s} 「${st.name}」 · ${SERVICE_NAME}`;
  const html = `<!doctype html>
<html lang="ko">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  ${seoHead({
    title,
    description: `${st.tone} — 사진 2장, 1분이면 끝. 나도 탈모 테스트 해보기`,
    ogDescription: `${st.tone} · 나도 1분 탈모 테스트 해보기`,
    path: `/result/${s}/`,
    image: `/assets/og/stage-${s}.png`,
    imageAlt: `탈모 테스트 결과 레벨 ${s} 「${st.name}」 — ${st.tone}`,
    // 결과 공유 페이지는 미리보기용이라 검색 결과에서는 빼고, 링크는 따라가게 둔다
    index: false,
    base: '../../',
  })}
  ${FONT}
  <link rel="stylesheet" href="../../css/style.css">
</head>
<body data-stage="${s}">
<main id="app">
  <section class="screen shared lit" data-screen="result" style="--lv:${st.color}">
    <article class="result">
    <header class="result-hero">
      <div class="screen-top"><button class="lang-btn" type="button" data-lang-btn></button></div>
      <p class="eyebrow rule"><span data-i18n="sharedEyebrow">친구의 탈모 테스트 결과</span><span>LV.${String(s).padStart(2, '0')} / 05</span></p>
      <div class="big-egg">${stageArt(s, { size: 250, base: '../../' })}</div>
      ${eggLineup(s, { base: '../../' })}
      <div class="reveal-text">
        <p class="level-chip"><i></i>레벨 ${s} / 5</p>
        <h1 class="stage-name">${esc(st.name)}</h1>
        <p class="tone">${esc(st.tone)}</p>
      </div>
    </header>
    <div class="card stage-card"><h3>레벨 ${s}</h3><p class="h">${esc(st.name)}</p><p>${esc(st.desc)}</p></div>
    <div class="bottom col">
      <a class="btn primary big" href="../../" data-action="cta"><span data-i18n="sharedCta">나도 테스트하기</span> <svg class="i" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></svg></a>
      <button class="btn" data-action="share" data-i18n="sharedShare">친구에게 공유하기</button>
    </div>
    <footer class="disclaimer" data-disclaimer>${esc(DISCLAIMER)}</footer>
    </article>
  </section>
</main>
<div class="toast" id="toast" role="status" hidden></div>
<script type="module" src="../../js/shared.js"></script>
</body>
</html>
`;
  mkdirSync(join(ROOT, 'result', String(s)), { recursive: true });
  writeFileSync(join(ROOT, 'result', String(s), 'index.html'), html);
}

// /result/?stage=3 형태로 들어와도 단계 페이지로 보낸다
writeFileSync(join(ROOT, 'result', 'index.html'), `<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><title>${SERVICE_NAME}</title>
<meta name="robots" content="noindex,follow">
<script>
  var s = new URLSearchParams(location.search).get('stage');
  location.replace(/^[1-5]$/.test(s || '') ? './' + s + '/' : '../');
</script></head><body></body></html>
`);

// ── 2) index.html의 SEO 블록 + sitemap.xml ──
const indexPath = join(ROOT, 'index.html');
const index = readFileSync(indexPath, 'utf8');
const SEO_BLOCK = /(<!-- seo:[^\n]*-->)[\s\S]*?(<!-- \/seo -->)/;
if (!SEO_BLOCK.test(index)) throw new Error('index.html에 <!-- seo: --> … <!-- /seo --> 블록이 없습니다');
writeFileSync(indexPath, index.replace(SEO_BLOCK, (_, open, close) => `${open}\n  ${seoHead(HOME)}\n  ${close}`));

// 검색에 노출할 페이지는 홈 하나. 루트 도메인이므로 robots.txt로 sitemap을 알린다.
const today = new Date().toISOString().slice(0, 10);
writeFileSync(join(ROOT, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n`);
writeFileSync(join(ROOT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${SITE_URL}/</loc><lastmod>${today}</lastmod></url>
</urlset>
`);

// ── 3) OG 이미지 1200×630 (Chrome 헤드리스 스크린샷) ──
const ogCss = `*{margin:0;box-sizing:border-box}body{width:1200px;height:630px;background:linear-gradient(180deg,#EEEEEF 0%,#DCDCDE 55%,#CDCDD0 100%);font-family:Pretendard,'Apple SD Gothic Neo',sans-serif;color:#141414;overflow:hidden;word-break:keep-all}
.egg{-webkit-mask-image:${EGG_MASK};mask-image:${EGG_MASK};display:block}
.rule{display:flex;justify-content:space-between;border-top:3px solid #141414;padding-top:14px;font-size:20px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:#48484B}`;
const img = (s, size) => stageArt(s, { size, base: ROOT_URL, cls: 'egg' });
const row = (me, size) => `<div style="display:flex;gap:4px;align-items:flex-end">${[1, 2, 3, 4, 5].map((k) => `<div style="position:relative;${me && k !== me ? 'filter:grayscale(1);opacity:.45' : ''}">${img(k, size)}${k === me ? `<i style="position:absolute;left:30%;right:30%;bottom:-4px;height:6px;border-radius:3px;background:${STAGES[me].color}"></i>` : ''}</div>`).join('')}</div>`;

const pages = {};
for (let s = 1; s <= 5; s++) {
  const st = STAGES[s];
  pages[`stage-${s}`] = `<div style="position:absolute;inset:0;background:radial-gradient(40% 70% at 26% 50%,${st.color}40,transparent 75%)"></div>
  <div style="position:relative;display:flex;align-items:center;height:630px;padding:0 72px 0 40px;gap:24px">
    <div style="flex:none">${img(s, 470)}</div>
    <div style="flex:1">
      <p class="rule"><span>Specimen Report</span><span>LV.0${s} / 05</span></p>
      <p style="font-size:30px;font-weight:700;color:#48484B;margin-top:26px">${SERVICE_NAME}</p>
      <p style="font-size:118px;font-weight:900;letter-spacing:-0.06em;line-height:1.05;margin-top:6px">${st.name}</p>
      <p style="font-size:34px;font-weight:600;color:#48484B;margin-top:10px">${st.tone}</p>
      <div style="margin-top:22px">${row(s, 96)}</div>
    </div></div>`;
}
pages.default = `<div style="height:630px;display:flex;flex-direction:column;padding:56px 80px">
  <p class="rule"><span>Hair Self-Check</span><span>1 min</span></p>
  <div style="display:flex;align-items:flex-end;justify-content:space-between;margin-top:30px">
    <p style="font-size:112px;font-weight:900;letter-spacing:-0.06em;line-height:1">당신은<br>탈모입니까?</p>
    <p style="font-size:34px;font-weight:700;color:#48484B;margin-bottom:10px">사진 2장, 1분이면 끝</p>
  </div>
  <div style="margin-top:auto">${row(0, 200)}</div></div>`;

const tmp = join(tmpdir(), `cub-og-${process.pid}`);
mkdirSync(tmp, { recursive: true });
mkdirSync(join(ROOT, 'assets', 'og'), { recursive: true });
// 홈 화면 아이콘 (iOS는 SVG 아이콘을 쓰지 않는다)
execFileSync(CHROME, [
  '--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1',
  '--window-size=180,180', '--default-background-color=00000000',
  `--screenshot=${join(ROOT, 'assets', 'apple-touch-icon.png')}`,
  'data:text/html,' + encodeURIComponent(`<body style="margin:0">${readFileSync(join(ROOT, 'assets', 'favicon.svg'), 'utf8').replace('<svg ', '<svg width="180" height="180" ').replace('rx="16"', 'rx="0"')}</body>`),
], { stdio: 'ignore' });
console.log('icon: apple-touch-icon');

for (const [name, body] of Object.entries(pages)) {
  const file = join(tmp, `${name}.html`);
  writeFileSync(file, `<!doctype html><html><head><meta charset="utf-8">${FONT}<style>${ogCss}</style></head><body>${body}</body></html>`);
  execFileSync(CHROME, [
    '--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1',
    '--window-size=1200,630', '--virtual-time-budget=6000',
    `--screenshot=${join(ROOT, 'assets', 'og', `${name}.png`)}`, pathToFileURL(file).href,
  ], { stdio: 'ignore' });
  console.log('og:', name);
}
rmSync(tmp, { recursive: true, force: true });
console.log(`done. SITE_URL=${SITE_URL}`);
