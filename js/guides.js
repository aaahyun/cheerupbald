// 촬영 가이드 일러스트 (달걀 캐릭터 이미지). 문구는 content.js 의 GUIDE.
import { GUIDE } from './content.js';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

const IMG = { front: 'assets/guides/front.webp', crown: 'assets/guides/crown.webp' };
const CAPTURE = { front: 'user', crown: 'user' }; // 정수리도 셀카 모드

// 크기는 인라인으로도 박아 둔다: 예전 style.css 가 캐시에 남아 있어도 이미지가 원래 크기(720px)로 튀어나오지 않게
const art = (step, { svgLabel, svgText }) => `<figure class="guide-art" style="position:absolute;inset:0;margin:0">
  <img src="${IMG[step]}" alt="${esc(svgLabel)}" width="720" height="720" decoding="async" style="display:block;width:100%;height:100%;object-fit:cover">
  <figcaption>${esc(svgText)}</figcaption>
</figure>`;

/** 지금 언어의 촬영 가이드: { title, tips[], svg, capture } — svg 는 가이드 영역에 넣을 HTML */
export function guide(step) {
  const g = GUIDE[step];
  return { title: g.title, tips: g.tips, svg: art(step, g), capture: CAPTURE[step] };
}

// 촬영 화면에 들어가기 전에 미리 받아 둔다 (화면 전환 때 빈칸이 보이지 않게)
export function preloadGuides() {
  for (const src of Object.values(IMG)) { const i = new Image(); i.src = src; }
}
