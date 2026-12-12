import { SERVICE_NAME, STAGES } from './content.js';
import { drawStoryCard } from './render.js';
import { track, attribution } from './track.js';
import { t, getLang } from './i18n.js';
import { KAKAO_JS_KEY } from './config.js';

const isInApp = () => /KAKAOTALK|NAVER|Instagram|FBAN|FBAV|Line\//i.test(navigator.userAgent);
const isMobile = () => /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform));

/**
 * 공유 링크에 붙이는 출처 표시. 카카오톡 인앱 브라우저는 referrer 를 안 넘기므로 이게 없으면 GA 에서 공유 유입이 "direct" 가 된다.
 * g: 공유 세대 (공유로 들어온 사람이 다시 공유하면 +1)
 */
function shareParams(stage, source) {
  return new URLSearchParams({
    utm_source: source, utm_medium: 'share', utm_campaign: 'result', utm_content: `lv${stage}`,
    g: String((attribution.gen || 0) + 1),
  });
}

/** 앱 루트 기준 단계별 공유 URL. 각 단계 HTML에 og:image가 따로 박혀 있다. */
export function shareUrl(stage, root = document.baseURI, source = 'link') {
  return new URL(`result/${stage}/?${shareParams(stage, source)}`, root).href;
}

/** 공유받은 사람이 바로 테스트로 가는 링크. vs: 공유한 사람의 레벨 (완주 후 비교 카드에 쓴다) */
export function tryUrl(stage, root = document.baseURI, source = 'link') {
  const q = shareParams(stage, source);
  q.set('vs', String(stage));
  return new URL(`?${q}`, root).href;
}

/** 지금 결과로 공유할 문구. 친구 링크로 들어와 완주했으면 비교 문구. */
function shareMessage(stage) {
  const st = STAGES[stage];
  const vs = attribution.vs;
  return vs ? t('shareTextVs', { s: stage, name: st.name, vs }) : t('shareText', { s: stage, name: st.name, tone: st.tone });
}

// ── 카카오톡 공유 (SDK) ──
export const kakaoEnabled = () => Boolean(KAKAO_JS_KEY) && getLang() === 'ko';
let kakaoReady = null;
export function loadKakao() {
  if (!KAKAO_JS_KEY) return Promise.reject(new Error('no kakao key'));
  kakaoReady ||= new Promise((resolve, reject) => {
    const sc = document.createElement('script');
    sc.src = 'https://t1.kakaocdn.net/kakao_js_sdk/2.7.4/kakao.min.js';
    sc.crossOrigin = 'anonymous';
    sc.onload = () => {
      try {
        if (!window.Kakao.isInitialized()) window.Kakao.init(KAKAO_JS_KEY);
        resolve(window.Kakao);
      } catch (e) { reject(e); }
    };
    sc.onerror = reject;
    document.head.appendChild(sc);
  });
  kakaoReady.catch(() => { kakaoReady = null; });
  return kakaoReady;
}

/** 카카오톡 피드 카드: 단계 OG 이미지 + [결과 보기] [나도 테스트하기]. 실패하면 일반 공유로. */
export async function shareKakao(stage, root = document.baseURI, { isOwn = true } = {}) {
  try {
    const Kakao = await loadKakao();
    const st = STAGES[stage];
    const resultLink = shareUrl(stage, root, 'kakao');
    const tryLink = tryUrl(stage, root, 'kakao');
    const vs = isOwn ? attribution.vs : 0;
    Kakao.Share.sendDefault({
      objectType: 'feed',
      content: {
        title: isOwn ? shareMessage(stage) : `레벨 ${stage} 「${st.name}」 — ${st.tone}`,
        description: vs ? t('kakaoDescVs', { vs }) : `${SERVICE_NAME} · 사진 2장, 1분이면 끝`,
        imageUrl: new URL(`assets/og/stage-${stage}.png`, root).href,
        imageWidth: 1200, imageHeight: 630,
        link: { mobileWebUrl: resultLink, webUrl: resultLink },
      },
      buttons: [
        { title: t('kakaoBtnResult'), link: { mobileWebUrl: resultLink, webUrl: resultLink } },
        { title: t('kakaoBtnTry'), link: { mobileWebUrl: tryLink, webUrl: tryLink } },
      ],
    });
    // 카카오는 실제 전송 여부를 알려 주지 않으므로 공유 창을 연 것까지만 센다
    track('share_done', { stage, channel: 'kakao' });
  } catch (e) {
    console.warn('kakao share failed', e);
    return shareLink(stage, root, { isOwn });
  }
}

export function toast(msg) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toast._t);
  toast._t = setTimeout(() => { el.hidden = true; }, 2200);
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch { ok = false; }
    ta.remove();
    return ok;
  }
}

/** 모바일: OS 공유 시트(카카오톡 등). PC·미지원: 링크 복사. isOwn: 내 결과인지 (공유 페이지에서 친구 결과를 다시 공유하면 false) */
export async function shareLink(stage, root, { isOwn = true } = {}) {
  const st = STAGES[stage];
  if (navigator.share && isMobile()) {
    try {
      const text = isOwn ? shareMessage(stage) : t('shareText', { s: stage, name: st.name, tone: st.tone });
      await navigator.share({ title: SERVICE_NAME, text, url: shareUrl(stage, root, 'webshare') });
      track('share_done', { stage, channel: 'webshare' });
      return;
    } catch (e) {
      if (e && e.name === 'AbortError') return;
    }
  }
  const url = shareUrl(stage, root, 'copy');
  const ok = await copyText(url);
  track('share_done', { stage, channel: 'copy' });
  toast(ok ? t('linkCopied') : url);
}

/** 1080×1920 결과 카드 저장 (본인 사진·진행 가능성 미포함). */
export async function saveCard(stage, root) {
  const label = new URL(root || document.baseURI).host || '';
  const canvas = await drawStoryCard(stage, label, root || document.baseURI);
  const blob = await new Promise((r) => canvas.toBlob(r, 'image/png'));
  const file = new File([blob], `tal-mo-test-${stage}.png`, { type: 'image/png' });

  if (isMobile() && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      track('card_saved', { stage, channel: 'webshare' });
      return;
    } catch (e) {
      if (e && e.name === 'AbortError') return;
    }
  }
  if (isInApp() || (isMobile() && !('download' in HTMLAnchorElement.prototype))) {
    // 인앱 브라우저는 다운로드가 막혀 있어서 길게 눌러 저장하도록 띄운다
    const sheet = document.getElementById('sheet');
    document.getElementById('sheetImg').src = canvas.toDataURL('image/png');
    sheet.hidden = false;
    track('card_saved', { stage, channel: 'longpress' });
    return;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = file.name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  track('card_saved', { stage, channel: 'download' });
}
