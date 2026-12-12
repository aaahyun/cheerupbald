// 촬영 가이드 일러스트 (자체 제작 임시본, 정식 일러스트 나오면 교체). 문구는 content.js 의 GUIDE.
import { GUIDE } from './content.js';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

const frontSvg = ({ svgLabel, svgText }) => `<svg viewBox="0 0 240 240" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(svgLabel)}">
  <ellipse cx="120" cy="128" rx="78" ry="98" fill="none" stroke="#141414" stroke-width="3" stroke-dasharray="6 7" opacity=".55"/>
  <ellipse cx="62" cy="134" rx="10" ry="16" fill="#FBFBFA"/><ellipse cx="178" cy="134" rx="10" ry="16" fill="#FBFBFA"/>
  <ellipse cx="120" cy="134" rx="58" ry="74" fill="#000" opacity=".06"/><ellipse cx="120" cy="130" rx="58" ry="74" fill="#FBFBFA"/>
  <path fill="#141414" d="M60,120 C56,62 84,40 120,40 C156,40 184,62 180,120 L172,120 L172,86 Q170,70 150,68 Q120,62 90,68 Q70,70 68,86 L68,120 Z"/>
  <path d="M92,58 q8,-14 18,-2 M118,54 q8,-14 18,-2" stroke="#141414" stroke-width="3" fill="none" stroke-linecap="round"/>
  <path d="M96,48 l0,-14 m-6,6 l6,-6 6,6 M144,48 l0,-14 m-6,6 l6,-6 6,6" stroke="#141414" stroke-width="3" fill="none" stroke-linecap="round"/>
  <path d="M86,104 q10,-6 20,0 M134,104 q10,-6 20,0" stroke="#141414" stroke-width="4" fill="none" stroke-linecap="round"/>
  <circle cx="96" cy="122" r="5" fill="#1d1d1f"/><circle cx="144" cy="122" r="5" fill="#1d1d1f"/>
  <path d="M120,128 l-4,20 h8" stroke="#BDBDC0" stroke-width="3" fill="none" stroke-linecap="round"/>
  <path d="M106,166 q14,8 28,0" stroke="#1d1d1f" stroke-width="4" fill="none" stroke-linecap="round"/>
  <text x="120" y="239" text-anchor="middle" font-size="11.5" font-weight="700" fill="#5A5A5E" font-family="Pretendard, sans-serif">${esc(svgText)}</text>
</svg>`;

const crownSvg = ({ svgLabel, svgText }) => `<svg viewBox="0 0 240 240" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(svgLabel)}">
  <text x="120" y="18" text-anchor="middle" font-size="13" font-weight="700" fill="#141414" font-family="Pretendard, sans-serif">${esc(svgText)}</text>
  <circle cx="120" cy="124" r="100" fill="none" stroke="#141414" stroke-width="3" stroke-dasharray="6 7" opacity=".55"/>
  <ellipse cx="120" cy="128" rx="74" ry="86" fill="#141414"/>
  <ellipse cx="46" cy="132" rx="9" ry="18" fill="#FBFBFA"/><ellipse cx="194" cy="132" rx="9" ry="18" fill="#FBFBFA"/>
  <path d="M120,138 m-4,0 a4,4 0 1,1 8,0 a10,10 0 1,1 -20,0 a16,16 0 1,1 32,0" stroke="#77777B" stroke-width="3" fill="none"/>
  <path d="M120,44 L120,212" stroke="#77777B" stroke-width="2" opacity=".5"/>
  <path d="M84,52 q36,-16 72,0" stroke="#FBFBFA" stroke-width="6" fill="none" stroke-linecap="round" opacity=".9"/>
</svg>`;

const CAPTURE = { front: 'user', crown: 'environment' };
const SVG = { front: frontSvg, crown: crownSvg };

/** 지금 언어의 촬영 가이드: { title, tips[], svg, capture } */
export function guide(step) {
  const g = GUIDE[step];
  return { title: g.title, tips: g.tips, svg: SVG[step](g), capture: CAPTURE[step] };
}
