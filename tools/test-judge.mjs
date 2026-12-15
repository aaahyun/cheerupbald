import assert from 'node:assert/strict';
import { basicType, specificTypes, judge, norwoodRef, progression, expectation, focusFromAreas, areaStatus } from '../js/judge.js';
import { measureCrownGrid, classifyCrownGrid, CELL } from '../js/vision.js';

const front = (H, M) => ({ H, M, hairlineMissing: false });
const crown = (P, extra = {}) => ({ P, uPos: 0, shape: 'C', V: 0, T: 0, vtConnected: false, ...extra });

// ── 기본형 ──
assert.deepEqual(basicType(front(1.0, 0.05), crown(2)), { type: 'L', grade: 0, level: 1 });
assert.deepEqual(basicType(front(1.0, 0.2), crown(2)), { type: 'M', grade: 0, level: 1 }, 'M0 = 레벨 1');
// 정수리 P가 0이어도(앞머리선이 안 찍힘) 정면 헤어라인 높이로 등급이 오른다
assert.deepEqual(basicType(front(1.0, 0.4), crown(2)), { type: 'M', grade: 1, level: 2 }, '관자놀이 1.4U = M1');
assert.deepEqual(basicType(front(1.3, 0.3), crown(0)), { type: 'M', grade: 2, level: 3 }, '관자놀이 1.6U = M2');
assert.deepEqual(basicType(front(1.32, 0), crown(1)), { type: 'C', grade: 1, level: 2 }, '가운데 1.32U = C1');
assert.deepEqual(basicType(front(1.9, 0.1), crown(0)), { type: 'C', grade: 3, level: 4 }, '2.0U = 3등급');
assert.equal(basicType(front(1.28, 0), crown(0)).grade, 0, '1.28은 1.25+0.05 경계 안 → 낮은 등급');
assert.equal(basicType(front(1.28, 0), crown(0), new Set(['H'])).grade, 1, '걱정한 부위면 경계 안은 높은 등급');
assert.equal(basicType(front(1.0, 0.05), crown(50)).grade, 2, '정면이 정상이어도 P가 높으면 P를 따른다');
assert.deepEqual(basicType(front(1.0, 0.18), crown(2)), { type: 'L', grade: 0, level: 1 }, 'M 0.18은 0.15+0.05 경계 안 → M자 아님');
assert.deepEqual(basicType(front(1.1, 0.4), crown(20)), { type: 'M', grade: 1, level: 2 });
assert.deepEqual(basicType(front(1.4, 0.05), crown(50)), { type: 'C', grade: 2, level: 3 }, '일자 후퇴 = C형');
assert.deepEqual(basicType(front(1.0, 0.05), crown(20)), { type: 'C', grade: 1, level: 2 }, '정면은 정상이어도 P가 후퇴를 보이면 C형');
assert.equal(basicType(front(1.0, 0.2), crown(35)).grade, 1, 'P 35는 33+3 경계 안 → 낮은 등급');
assert.equal(basicType(front(1.2, 0.4), crown(37)).grade, 2);
assert.deepEqual(basicType(front(1.6, 0.4), crown(85)), { type: 'M', grade: 3, level: 4 });
assert.equal(basicType(front(2, 0), crown(102)).type, 'C', 'P 102는 가마 경계 안 → U 아님');
assert.deepEqual(basicType(front(2, 0), crown(120, { uPos: 50 })), { type: 'U', grade: 2, level: 5 });
// 정면 헤어라인을 못 찾으면 정수리만으로 (규칙 5)
const missing = { H: null, M: null, hairlineMissing: true };
assert.deepEqual(basicType(missing, crown(50, { shape: 'M' })), { type: 'M', grade: 2, level: 3 });
assert.deepEqual(basicType(missing, crown(130, { uPos: 80 })), { type: 'U', grade: 3, level: 5 });
assert.equal(basicType(missing, { P: null }), null);

// ── 특이형 ──
assert.deepEqual(specificTypes({ V: 5, T: 5 }), { V: 0, F: 0 });
assert.deepEqual(specificTypes({ V: 12, T: 5 }), { V: 0, F: 0 }, 'V 12는 10+3 경계 안');
assert.deepEqual(specificTypes({ V: 30, T: 15 }), { V: 2, F: 1 });
assert.deepEqual(specificTypes({ V: 30, T: 15, vtConnected: true }), { V: 2, F: 0 }, '이어지면 높은 쪽만');
assert.deepEqual(specificTypes({ V: 50, T: 50 }), { V: 3, F: 3 });

// ── 종합 ──
let j = judge(front(1.0, 0.05), crown(2));
assert.equal(j.level, 1); assert.equal(j.rep, 'L'); assert.equal(j.code, 'L');
j = judge(front(1.2, 0.4), crown(50, { V: 20 }));
assert.equal(j.code, 'M2V1'); assert.equal(j.level, 3); assert.equal(j.rep, 'M'); assert.deepEqual(j.extra, ['V']);
j = judge(front(1.0, 0.05), crown(2, { V: 50 }));
assert.equal(j.level, 4); assert.equal(j.rep, 'V'); assert.deepEqual(j.extra, []);
j = judge(front(1.0, 0.05), crown(2, { T: 30 }));
assert.equal(j.level, 3); assert.equal(j.rep, 'F'); assert.equal(j.code, 'LF2');
j = judge(front(1.0, 0.2), crown(20, { V: 20 }));
assert.equal(j.level, 3, '앞머리·정수리가 같은 정도로 함께 → 한 단계 위'); assert.equal(j.rep, 'M', '같은 레벨이면 기본형이 대표');
// 실측: Norwood 3 샘플 (정면 H 1.32, 정수리 앞머리선 안 찍힘 P 1.3, V 25.2) → 레벨 3
j = judge(front(1.32, 0), crown(1.3, { V: 25.2, T: 0.1 }));
assert.equal(j.level, 3); assert.equal(j.code, 'C1V1');
j = judge(front(1.2, 0.4), crown(50, { V: 30 }));
assert.equal(j.level, 4, 'M2V2 → 4');
j = judge(front(1.6, 0.4), crown(85, { V: 50 }));
assert.equal(j.level, 4, '4단계 위로는 안 올라감 (5는 U형)');
j = judge(front(2, 0), crown(140, { uPos: 10, V: 60 }));
assert.equal(j.level, 5); assert.equal(j.rep, 'U');
assert.deepEqual(judge(missing, { P: null }), { retake: 'front' });

// ── 노우드 참고 ──
assert.equal(norwoodRef(judge(front(1.0, 0.05), crown(2))), 'I');
assert.equal(norwoodRef(judge(front(1.1, 0.4), crown(20))), 'II');
assert.equal(norwoodRef(judge(front(1.2, 0.4), crown(50, { V: 20 }))), 'III vertex');
assert.equal(norwoodRef(judge(front(1.6, 0.4), crown(85))), 'IV~V');
assert.equal(norwoodRef(judge(front(1.4, 0.05), crown(50))), 'A');
assert.equal(norwoodRef(judge(front(2, 0), crown(140, { uPos: 10 }))), 'VI~VII');

// ── 진행 가능성 ──
assert.equal(progression({ age: '30', family: 'no' }, 1).level, 'low');
assert.equal(progression({ age: '20', family: 'yes' }, 2).level, 'high');
assert.equal(progression({ age: '40', family: 'unknown' }, 3).level, 'mid');
assert.equal(progression({ age: '10', family: 'yes' }, 3).level, 'teen');

// ── 걱정한 부위: 경계값일 때만 높은 쪽 ──
const H = new Set(['H']), Vf = new Set(['V']), Ff = new Set(['F']);
assert.deepEqual(judge(front(1.0, 0.18), crown(2)).boosted, [], 'focus 없으면 boosted 없음');
assert.equal(basicType(front(1.0, 0.18), crown(2), H).type, 'M', 'M 0.18 + 헤어라인 걱정 → M자형');
assert.equal(basicType(front(1.0, 0.11), crown(2), H).type, 'M', 'M 0.11도 0.15-0.05 경계 안 → M자형');
assert.equal(basicType(front(1.0, 0.09), crown(0), H).type, 'L', '경계 밖은 그대로');
assert.equal(basicType(front(1.0, 0.09), crown(2), H).grade, 1, 'P 2는 5±3 안 → 등급 1');
assert.equal(basicType(front(1.0, 0.18), crown(35), H).grade, 2, 'P 35 + 헤어라인 걱정 → 높은 등급');
assert.equal(basicType(front(1.0, 0.18), crown(31), H).grade, 2, 'P 31도 33±3 안 → 높은 등급');
assert.equal(basicType(front(1.0, 0.18), crown(20), H).grade, 1, 'P 20은 경계 밖 → 그대로');
assert.equal(basicType(front(2, 0), crown(98), H).type, 'U', 'P 98 + 헤어라인 걱정 → 가마 경계 안 → U');
assert.deepEqual(specificTypes({ V: 12, T: 5 }, Vf), { V: 1, F: 0 }, 'V 12 + 정수리 걱정 → V1');
assert.deepEqual(specificTypes({ V: 12, T: 12 }, Vf), { V: 1, F: 0 }, '걱정 안 한 F는 그대로');
j = judge(front(1.0, 0.18), crown(35), H);
assert.equal(j.level, 3); assert.deepEqual(j.boosted, ['H']);
j = judge(front(1.0, 0.05), crown(2, { V: 12, T: 23 }), focusFromAreas(['diffuse']));
assert.deepEqual(j.boosted, ['V', 'F']); assert.equal(j.level, 3, 'T 23 → F2');
j = judge(front(1.0, 0.18), crown(0), H);
assert.equal(j.basic.type, 'M');
assert.deepEqual(j.boosted, [], '유형만 L→M, 레벨이 그대로면 boosted 아님');
assert.deepEqual([...focusFromAreas(['m', 'temple', 'crown'])].sort(), ['H', 'V']);

// ── 탈락량 → 진행 가능성 ──
assert.equal(progression({ age: '30', family: 'no' }, 1, { shedding: 'lots' }).score, 1);
assert.equal(progression({ age: '30', family: 'unknown' }, 1, { shedding: 'lots' }).level, 'mid');
assert.equal(progression({ age: '30', family: 'no' }, 1, { shedding: 'more' }).score, 0);
assert.equal(progression({ age: '30', family: 'no' }, 1, { shedding: 'more' }).reasons.length, 1);

// ── 예상 vs 결과 ──
const yes = { suspect: 'yes' }, no = { suspect: 'no' };
const ok = judge(front(1.0, 0.05), crown(2));                 // 레벨 1, 아무것도 없음
const m1 = judge(front(1.1, 0.4), crown(20));                 // M1, 레벨 2
const m2 = judge(front(1.2, 0.4), crown(50));                 // M2, 레벨 3
const v2 = judge(front(1.0, 0.05), crown(2, { V: 30 }));      // V2, 레벨 3
assert.equal(expectation(yes, { areas: ['m'] }, m2).match, 'confirmed');
assert.equal(expectation(yes, { areas: ['m', 'crown'] }, m1).match, 'early');
assert.equal(expectation(yes, { areas: ['crown'] }, ok).match, 'relief');
assert.equal(expectation(yes, { areas: ['crown', 'part'] }, m2).match, 'elsewhere');
assert.equal(expectation(no, null, ok).match, 'fine');
assert.equal(expectation(no, null, v2).match, 'surprise');
assert.equal(expectation(yes, { areas: ['diffuse'] }, v2).match, 'confirmed', '전체 숱은 V·F 둘 다로 본다');
assert.deepEqual(expectation(yes, { areas: ['m', 'crown'] }, m1).areas, [{ key: 'm', status: 1 }, { key: 'crown', status: 0 }]);
assert.equal(areaStatus('temple', judge(front(2, 0), crown(120, { uPos: 50 }))), 3, 'U형이면 옆머리도 뚜렷');
assert.equal(progression({ age: '30', family: 'yes' }, 5).level, null);

// ── 정수리 격자 측정 (합성 격자) ──
const G = 160;
function makeGrid(paint) {
  const g = new Uint8Array(G * G);
  for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) {
    const inC = (x + 0.5 - G / 2) ** 2 + (y + 0.5 - G / 2) ** 2 <= (G / 2) ** 2;
    g[y * G + x] = inC ? (paint(x, y) ? CELL.scalp : CELL.hair) : CELL.out;
  }
  return g;
}
const near = (v, target, tol, msg) => assert.ok(Math.abs(v - target) <= tol, `${msg}: ${v.toFixed(1)} (기대 ${target}±${tol})`);

let m = measureCrownGrid(makeGrid(() => false), G);
near(m.P, 0, 1, '풍성: P'); near(m.V, 0, 0.1, '풍성: V'); near(m.T, 0, 0.1, '풍성: T');

// 앞에서 y<40 까지 일자로 후퇴 → 가운데 열 기준 P ≈ 50% 안팎
m = measureCrownGrid(makeGrid((x, y) => y < 40), G);
assert.ok(m.P > 33 && m.P < 67, `일자 후퇴: P ${m.P.toFixed(1)} → 등급 2`);
assert.equal(m.shape, 'C');
near(m.V, 0, 0.1, '후퇴 영역은 V에 안 들어감');

// 관자놀이 쪽만 깊이 후퇴 → M자
m = measureCrownGrid(makeGrid((x, y) => Math.abs(x - 80) > 18 && y < 45), G);
assert.equal(m.shape, 'M');

// 가마 원(반지름 32) 안 반지름 20 원형 노출 → V ≈ (20/32)² ≈ 39%
m = measureCrownGrid(makeGrid((x, y) => (x - 80) ** 2 + (y - 80) ** 2 <= 400), G);
near(m.P, 0, 1, '정수리형: P'); near(m.V, 39, 4, '정수리형: V');

// 가마 주변이 '숱 적음'이면 반만 센다 → 같은 크기 맨두피의 절반쯤
{
  const g = makeGrid(() => false);
  for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) if ((x - 80) ** 2 + (y - 80) ** 2 <= 400) g[y * G + x] = CELL.thin;
  m = measureCrownGrid(g, G);
  near(m.V, 39 / 2, 3, '숱 적음 정수리: V');
}
// 앞머리 쪽이 숱 적음이어도 헤어라인은 그 뒤 (빽빽한 머리카락부터)
{
  const g = makeGrid(() => false);
  for (let y = 0; y < 40; y++) for (let x = 0; x < G; x++) if (g[y * G + x] === CELL.hair) g[y * G + x] = CELL.thin;
  m = measureCrownGrid(g, G);
  assert.ok(m.P > 33 && m.P < 67, `숱 적은 앞머리 후퇴: P ${m.P.toFixed(1)}`);
}

// 가운데 넓은 숱 감소 띠 (폭 30, 앞머리 아래 y 20~80) → T 있음
m = measureCrownGrid(makeGrid((x, y) => Math.abs(x - 80) < 15 && y >= 20 && y <= 80), G);
near(m.P, 0, 1, '윗머리 숱형: P'); assert.ok(m.T >= 13, `윗머리 숱형: T ${m.T.toFixed(1)}`);

// 가마 뒤까지 후퇴 → U
m = measureCrownGrid(makeGrid((x, y) => y < 110), G);
assert.ok(m.P > 100 && m.uPos > 0, `말굽형: P ${m.P.toFixed(1)} uPos ${m.uPos.toFixed(1)}`);

// ── 빛 반사 보정 (합성 픽셀) ──
{
  const W = 400, H = 400;
  const px = new Uint8ClampedArray(W * H * 4);
  const set = (x, y, [R, Gc, B]) => { const i = (y * W + x) * 4; px[i] = R; px[i + 1] = Gc; px[i + 2] = B; px[i + 3] = 255; };
  const inBox = (x, y, [x0, y0, x1, y1]) => x >= x0 && x < x1 && y >= y0 && y < y1;
  const SCALP = [60, 150, 140, 200];   // 매끈한 두피 (피부색, 편차 없음)
  const SHINE = [200, 60, 280, 120];   // 따뜻한 조명 반사: 피부색이지만 가닥 결이 보임
  const WHITE = [200, 260, 260, 320];  // 흰빛 반사
  const SPECK = [100, 300, 104, 304];  // 머리카락 사이 작은 반짝임 (피부색, 매끈)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const strand = x % 3 === 0;
    if (inBox(x, y, SCALP) || inBox(x, y, SPECK)) set(x, y, [200, 160, 140]);
    else if (inBox(x, y, SHINE)) set(x, y, strand ? [90, 70, 60] : [200, 165, 140]);
    else if (inBox(x, y, WHITE)) set(x, y, [250, 250, 250]);
    else set(x, y, strand ? [70, 55, 45] : [35, 28, 24]);
  }
  const hairAt = (x, y) => (inBox(x, y, SCALP) ? 0.3 : 0.9);
  const G = 80, r = 190;
  const geo = { cx: W / 2, cy: H / 2, r, G };
  const { grid, glare } = classifyCrownGrid(px, W, H, hairAt, geo);
  const cellAt = (x, y) => grid[Math.floor((y - (geo.cy - r)) / (2 * r / G)) * G + Math.floor((x - (geo.cx - r)) / (2 * r / G))];
  assert.equal(cellAt(100, 175), CELL.scalp, '매끈한 두피는 두피');
  assert.equal(cellAt(240, 90), CELL.thin, '살색 바탕에 가닥 결 = 숱 적음 (듬성한 곳도 노출로 본다)');
  assert.equal(cellAt(230, 290), CELL.glare, '흰빛 반사는 판정 제외');
  assert.equal(cellAt(102, 302), CELL.hair, '작은 반짝임 점은 머리카락');
  assert.ok(glare > 0);
}

console.log('judge: all tests passed');
