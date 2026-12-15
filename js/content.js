// 서비스 문구 (한국어·영어). 금지 표현: "진단", "질환", "치료 필요", 특정 약·제품·병원. (영어도 같은 원칙)
// tools/build.mjs 가 공유 페이지·OG 이미지를 만들 때도 이 파일을 읽는다 (항상 한국어).
//
// 아래 export let 값들은 applyContentLang(lang) 으로 통째로 바뀐다 (ES 모듈 live binding).
// 다른 모듈은 import 한 이름을 그대로 쓰면 지금 언어의 값이 보인다. 상수처럼 미리 복사해 두지 말 것.

// 레벨 색은 언어와 무관
const STAGE_COLORS = { 1: '#2F9E6B', 2: '#8DAA2B', 3: '#E0A100', 4: '#E0701F', 5: '#C8473B' };
const withColors = (stages) => Object.fromEntries(Object.entries(stages).map(([k, v]) => [k, { ...v, color: STAGE_COLORS[k] }]));

// 붉은기·뾰루지·열감은 탈모 레벨과 별개로 상담 안내를 띄운다
export const SYMPTOM_CONSULT_KEYS = ['red', 'bump', 'heat'];

// ───────────────────────── 한국어 ─────────────────────────
const KO = {
  SERVICE_NAME: '당신은 탈모입니까?',
  DISCLAIMER: '이 테스트는 재미와 참고를 위한 것으로 의료적 진단이 아닙니다. 정확한 상태는 피부과 전문의와 상담하세요.',
  PRIVACY_NOTE: '사진은 내 기기 안에서만 분석되고 어디에도 전송·저장되지 않아요.',
  STATS_NOTE: '더 나은 서비스를 위해 결과 유형만 익명으로 집계해요. 사진과 개인을 알아볼 수 있는 정보는 저장하지 않아요.',

  STAGES: withColors({
    1: { name: '풍성', tone: '걱정 넣어두세요', desc: '헤어라인과 정수리 모두 안정적이에요. 지금처럼만 지내면 돼요.', consult: null },
    2: { name: '살짝 주의', tone: '관자놀이가 슬슬 눈치 보는 중', desc: '양옆이 살짝 올라갔지만, 나이 들며 생기는 자연스러운 변화일 수도 있어요.', consult: null },
    3: { name: '진행 시작', tone: '지금 관리하면 지킬 수 있어요', desc: 'M자가 뚜렷해졌거나 정수리 숱이 줄기 시작했어요.', consult: '피부과에서 한 번 확인해보세요.' },
    4: { name: '진행 중', tone: '전문가와 이야기할 타이밍', desc: '앞머리와 정수리 모두 변화가 뚜렷하게 보여요.', consult: '전문의 상담을 추천해요.' },
    5: { name: '많이 진행', tone: '당당함이 경쟁력', desc: '앞머리와 정수리가 이어진 상태예요.', consult: '원하면 전문의와 선택지를 살펴보세요.' },
  }),

  // BASP 유형 라벨과 유형별 디테일 (PRD v1.1「유형 라벨」「유형별 디테일」). 코드(M2V1)는 화면에 내보이지 않는다.
  TYPES: {
    L: { label: '일자 헤어라인', desc: '헤어라인이 제자리에 있어요.' },
    M: { label: 'M자형', desc: '관자놀이 쪽이 먼저 올라가는, 가장 흔한 남성형 패턴이에요.' },
    C: { label: '이마 확장형', desc: '이마 가운데부터 반원으로 넓어지는 패턴이에요.' },
    U: { label: '말굽형', desc: '앞머리가 정수리 뒤까지 올라간 패턴이에요.' },
    V: { label: '정수리형', desc: '가마 주변 숱이 먼저 줄어드는 패턴이에요. 거울로 잘 안 보여서 늦게 알아차리기 쉬워요.' },
    F: { label: '윗머리 숱형', desc: '헤어라인은 그대로인데 윗머리 전체가 얇아지는 패턴이에요. 가르마가 넓어 보일 수 있어요.' },
  },

  // 대표 유형이 아닌 특이형이 함께 있을 때 붙이는 라벨과 설명 한 줄
  EXTRA_NOTES: {
    V: { label: '정수리 주의', desc: '가마 주변 숱도 조금 줄어 보여요.' },
    F: { label: '윗머리 숱 주의', desc: '윗머리 숱도 조금 얇아 보여요.' },
  },

  PROGRESSION: {
    low: { label: '낮음', text: '지금 상태를 유지할 가능성이 높아요' },
    mid: { label: '보통', text: '1년에 한 번씩 다시 체크해보세요' },
    high: { label: '높음', text: '가족력과 나이를 보면 진행될 가능성이 있어요. 빠를수록 선택지가 많아요' },
    teen: { label: '성장기', text: '성장기에는 변화가 커요. 몇 년 뒤에 다시 체크해보세요' },
  },
  // judge.progression() 이 돌려주는 이유 키
  PROG_REASONS: {
    family_yes: '가족 중 탈모인이 있어요',
    family_unknown: '가족력을 잘 모르면 조금 더 보수적으로 봤어요',
    age20: '20대에 변화가 시작됐어요',
    visible: '이미 변화가 눈에 띄는 단계예요',
    shed_lots: '빠지는 양이 확 늘었다고 했어요',
    shed_more: '빠지는 양이 조금 늘었다고 했어요',
  },
  // judge.norwoodRef() 값('II', 'III vertex', 'A' …) → 화면 표기
  norwoodLabel: (n) => (n === 'A' ? 'A형 변형' : `${n}형`),

  FAIL_MESSAGES: {
    face: '얼굴이 한 명만 잘 보이게 찍어주세요',
    tilt: '카메라를 정면으로 바라봐주세요',
    hairline: '앞머리를 올려 이마를 보여주세요',
    light: '밝은 곳에서 다시 찍어주세요',
    circle: '원 안에 정수리가 들어오게 찍어주세요',
    glare: '빛 반사가 너무 많아요. 조명 바로 아래를 피하고 플래시를 끈 뒤 다시 찍어주세요',
    crown_again: '정수리 사진을 한 번 더 찍어주세요',
    file: '사진을 읽지 못했어요. 다른 사진으로 시도해주세요',
  },

  ANALYZING_STEPS: ['헤어라인 찾는 중…', 'M자 각도 재는 중…', '정수리 살피는 중…', '결과 정리 중…'],

  // ───────── 의심 여부·고민 체크 (PRD「의심 여부·고민 체크」) ─────────
  AREAS: {
    m: { label: 'M자 헤어라인', short: 'M자 라인' },
    crown: { label: '정수리', short: '정수리' },
    part: { label: '중앙 가르마', short: '가르마' },
    temple: { label: '측두부(옆머리)', short: '옆머리', note: '옆머리는 정면 사진의 관자놀이 쪽으로만 봤어요' },
    diffuse: { label: '전체적인 숱 감소', short: '전체 숱' },
  },
  // focus 차원 → 사람이 읽는 부위 이름 (경계값 반영 안내용)
  FOCUS_LABELS: { H: '헤어라인', V: '정수리', F: '윗머리 숱' },
  // 대표 유형 → "다른 부위" 이름 (elsewhere 안내용)
  REP_AREA: { M: 'M자 라인', C: '앞머리 라인', U: '앞머리 라인', V: '정수리', F: '윗머리 숱', L: '앞머리 라인' },
  AREA_STATUS: [
    { label: '괜찮아요', tone: 'ok' },
    { label: '살짝 보여요', tone: 'mild' },
    { label: '뚜렷해요', tone: 'clear' },
  ],
  SCALP_TYPES: { oily: '지성', dry: '건성', sensitive: '민감성', unknown: '잘 모르겠어요' },
  SYMPTOMS: { itch: '가려움', flake: '각질', red: '붉은기', bump: '뾰루지', heat: '열감', none: '없음' },
  SYMPTOM_CONSULT: '붉은기·뾰루지·열감이 계속되면 탈모 레벨과 별개로 피부과에서 두피를 확인해보세요.',
  // 두피 타입별 일반 관리 팁 (특정 제품·성분 언급 금지)
  SCALP_TIPS: {
    oily: '피지가 많은 편이라면 저녁에 감고, 두피까지 충분히 헹군 뒤 바로 말려주세요.',
    dry: '건조한 편이라면 너무 뜨거운 물은 피하고, 하루 한 번 이하로 부드럽게 감아주세요.',
    sensitive: '민감한 편이라면 손톱 대신 손끝으로 감고, 새로운 제품은 조금씩 바꿔보세요.',
    unknown: '머리 감은 다음 날 오후에 두피가 번들거리는지, 당기는지 보면 내 두피 타입을 알 수 있어요.',
  },

  // 예상 vs 결과. {areas}: 걱정한 부위, {other}: 실제로 변화가 보인 부위
  EXPECTATION: {
    confirmed: { title: '예상이 맞았어요', text: '걱정한 {areas}에서 변화가 보여요. 일찍 알아챈 만큼 선택지가 많아요.' },
    early: { title: '느낌은 맞았어요, 아직 초기예요', text: '{areas}에 작은 변화가 보여요. 지금 알아둔 게 이득이에요.' },
    relief: { title: '너무 걱정하지 마세요', text: '걱정한 {areas}는 사진상 안정적이에요.' },
    elsewhere: { title: '걱정한 곳은 괜찮아요', text: '다만 {other} 쪽이 먼저 변하고 있어요.' },
    fine: { title: '역시 괜찮아요', text: '지금처럼만 지내면 돼요.' },
    surprise: { title: '생각보다 변화가 있어요', text: '미리 알게 돼서 다행이에요. 아래 안내를 천천히 읽어보세요.' },
  },
  EXPECTATION_SHEDDING: '사진상은 괜찮지만 빠지는 양이 늘었다면 계절·스트레스로 잠깐 그럴 수 있어요. 2~3달 넘게 계속되면 피부과에서 확인해보세요.',
  EXPECTATION_BOOSTED: '{parts}는 경계값이라, 걱정하신 걸 반영해 한 칸 높게 봤어요.',

  // 촬영 가이드 (guides.js)
  GUIDE: {
    front: {
      title: '정면 사진을 찍어주세요',
      tips: ['앞머리를 올려 이마를 모두 드러내기', '카메라를 정면으로 바라보기', '밝은 곳에서 찍기', '모자·안경은 벗기'],
      svgLabel: '정면 촬영 가이드: 앞머리를 올려 이마를 드러내고 정면을 봅니다',
      svgText: '이마가 다 보이게!',
    },
    crown: {
      title: '정수리 사진을 찍어주세요',
      tips: ['셀카 모드로 폰을 이마 앞쪽 위로 들기', '고개를 살짝 숙여 정수리가 화면을 보게', '가마(정수리 가운데)를 화면 한가운데에', '앞머리 끝부터 가마까지 다 나오게'],
      svgLabel: '정수리 촬영 가이드: 셀카 모드로 폰을 앞쪽 위로 들고 고개를 살짝 숙여 정수리를 찍습니다',
      svgText: '고개 살짝 숙이고 셀카로!',
    },
  },

  // 화면 문구 (index.html 의 data-i18n 키 + app.js 의 t() 키). 값이 함수면 vars 를 받아 문장을 만든다.
  UI: {
    docTitle: null, // null 이면 index.html 의 원래 <title> 을 쓴다
    langSwitch: 'EN',
    langSwitchAria: 'Switch to English',
    back: '뒤로',
    // 랜딩
    displayHtml: '당신은<br>탈모입니까?',
    lede: '사진 2장, 1분이면 끝',
    heroEggAria: '달걀 흔들기',
    start: '테스트하러 가기',
    assurePrivacy: '사진은 서버로 전송되지 않아요',
    assureMedical: '의료 진단이 아닌 참고용 테스트예요',
    // 의심 여부
    suspectTitleHtml: '혹시 탈모를<br>의심 중인가요?',
    suspectNote: '답에 따라 결과를 더 알맞게 보여드릴게요',
    suspectYesHtml: '네, 의심돼요<small>신경 쓰이는 부위를 더 자세히 볼게요</small>',
    suspectNoHtml: '아니요, 궁금해서요<small>바로 기본 정보로 넘어가요</small>',
    // 기본 정보
    infoTitleHtml: '몇 가지만<br>알려주세요',
    gender: '성별', male: '남성', female: '여성',
    age: '나이', age10: '10대', age20: '20대', age30: '30대', age40: '40대', age50: '50대 이상',
    family: '가족 중 탈모인', yes: '있음', no: '없음', unknown: '잘 모름',
    next: '다음',
    // 고민 체크
    concernTitleHtml: '어디가<br>신경 쓰이세요?',
    concernNote: '알려주신 부위는 사진에서 더 자세히 볼게요',
    areasLabel: '주요 고민 부위', multiHint: '여러 개 골라도 돼요',
    scalpLabel: '두피 타입',
    symptomsLabel: '요즘 느끼는 증상',
    sheddingLabel: '하루에 빠지는 양, 어떤 느낌이에요?',
    shedNormalHtml: '평소 수준<small>감을 때 조금 · 하루 50개 미만</small>',
    shedMoreHtml: '좀 늘었어요<small>하루 50~100개쯤</small>',
    shedLotsHtml: '확 늘었어요<small>베개·배수구에 눈에 띄게 · 100개 이상</small>',
    notSure: '잘 모르겠어요',
    // 진행 표시
    progress: { suspect: '의심 여부', info: '기본 정보', concern: '고민 체크', front: '정면 사진', crown: '정수리 사진' },
    // 촬영
    shoot: '촬영하기', album: '앨범에서 선택', retake: '다시 찍기',
    photoOk: '좋아요! 잘 찍혔어요',
    modelPreparing: '분석 도구 준비 중… (처음 한 번만)',
    photoChecking: '사진 확인 중…',
    modelFail: '분석 도구를 불러오지 못했어요. 네트워크를 확인하고 다시 시도해주세요',
    seeResult: '결과 보기',
    // 검사 중
    labNote: '분석은 이 기기 안에서만 진행돼요',
    // 결과
    resultAria: ({ type, s, name }) => `${type} 레벨 ${s} ${name}`,
    levelOf5: ({ s }) => `레벨 ${s} / 5`,
    level: ({ s }) => `레벨 ${s}`,
    norwood: ({ n }) => `노우드-해밀턴 기준으로는 대략 ${n}에 가까워요 (참고)`,
    myGuess: '내 예상', result: '결과',
    guessWorried: ({ areas }) => `${areas} 걱정`,
    guessCurious: '그냥 궁금했어요',
    figFrontGrades: '등급별 헤어라인', figFrontMine: '내 등급 헤어라인', figFrontPlain: '내 헤어라인',
    figCrown: '정수리 노출 영역',
    photoNote: '사진은 이 화면에만 보이고 저장되지 않아요',
    myStatus: '내 상태', myType: '내 유형',
    areaCheck: '걱정한 부위 체크', scalpCard: '두피 상태', consultCard: '상담 안내',
    markedOnPhoto: '사진에 표시했어요',
    recentSymptoms: ({ list }) => `요즘 느끼는 증상: ${list}`,
    progTitle: '진행 가능성',
    progAria: ({ label }) => `진행 가능성 ${label}`,
    share: '결과 공유하기', saveImage: '이미지 저장', retry: '다시 하기',
    peerGroup: ({ age, gender }) => `${age === '50' ? '50대 이상' : `${age}대`} ${gender === 'm' ? '남성' : '여성'}`,
    peerStat: ({ group, pct, s }) => `나와 같은 <b>${group}</b>의 <b>${pct}%</b>가 나와 같은 레벨 ${s}${[1, 3].includes(s) ? '이에요' : '예요'}`,
    // 사진 위 표시 (render.js)
    tagMine: '내 헤어라인',
    tagHere: ({ n }) => `나는 여기 · 헤어라인 ${n}단계`,
    tagGrade: ({ n }) => `레벨 ${n} 헤어라인`,
    // 저장 카드 (render.js)
    cardCta: '나도 테스트하기 →',
    cardFoot: '재미로 보는 참고용 테스트예요',
    // 공유 (share.js)
    shareText: ({ s, name, tone }) => `나는 레벨 ${s} 「${name}」 — ${tone}. 너는 몇 레벨?`,
    shareTextVs: ({ s, name, vs }) => `친구는 레벨 ${vs}, 나는 레벨 ${s} 「${name}」 나왔어. 너는?`,
    linkCopied: '링크를 복사했어요. 카톡에 붙여넣어 보세요!',
    shareKakao: '카카오톡으로 공유', shareOther: '다른 앱으로 공유',
    kakaoBtnResult: '결과 보기', kakaoBtnTry: '나도 테스트하기',
    kakaoDescVs: ({ vs }) => `친구 레벨 ${vs}와 비교한 결과 · 1분 탈모 테스트`,
    // 친구 비교 (공유 링크로 들어와 완주한 경우)
    vsTitle: '친구와 비교',
    vsFriend: '친구', vsMe: '나',
    vsSame: '친구와 같은 레벨이에요. 둘이 같이 관리 시작해 볼까요?',
    vsBetter: ({ d }) => `친구보다 ${d}단계 아래예요. 이 결과, 친구한테 보내 볼까요?`,
    vsWorse: ({ d }) => `친구보다 ${d}단계 위예요. 친구에게도 결과를 알려 주세요.`,
    vsShare: '친구에게 내 결과 보내기',
    sheetTitle: '이미지를 길게 눌러 저장하세요', close: '닫기', cardAlt: '결과 카드',
    // 공유 받은 페이지 (shared.js)
    sharedEyebrow: '친구의 탈모 테스트 결과',
    sharedCta: '나도 테스트하기',
    sharedShare: '친구에게 공유하기',
  },
};

// ───────────────────────── English ─────────────────────────
const EN = {
  SERVICE_NAME: 'Am I Bald?',
  DISCLAIMER: 'This test is for fun and reference only. It is not a medical diagnosis. For an accurate assessment, talk to a dermatologist.',
  PRIVACY_NOTE: 'Your photos are analyzed only on your device and are never sent or stored anywhere.',
  STATS_NOTE: 'To improve the service, we count result types anonymously. We never store photos or anything that could identify you.',

  STAGES: withColors({
    1: { name: 'Lush', tone: 'Put those worries away', desc: 'Your hairline and crown both look stable. Just keep doing what you’re doing.', consult: null },
    2: { name: 'Heads-Up', tone: 'Your temples are getting a little nervous', desc: 'Your temples have crept up slightly, but that can be a natural change with age.', consult: null },
    3: { name: 'Early Stage', tone: 'Act now and you can keep it', desc: 'The M-shape has become clearer, or your crown has started to thin.', consult: 'It’s worth getting it checked by a dermatologist.' },
    4: { name: 'In Progress', tone: 'Time to talk to a pro', desc: 'Both your front hairline and crown show clear changes.', consult: 'We recommend talking to a specialist.' },
    5: { name: 'Advanced', tone: 'Confidence is your edge', desc: 'Your front and crown have joined up.', consult: 'If you like, explore your options with a specialist.' },
  }),

  TYPES: {
    L: { label: 'Straight hairline', desc: 'Your hairline is right where it should be.' },
    M: { label: 'M-shape', desc: 'The temples recede first. This is the most common male pattern.' },
    C: { label: 'Wide forehead', desc: 'The forehead widens from the center in a half-circle.' },
    U: { label: 'Horseshoe', desc: 'The front has receded back past the crown.' },
    V: { label: 'Crown type', desc: 'Hair around the whorl thins first. It’s hard to see in a mirror, so people often notice late.' },
    F: { label: 'Thinning on top', desc: 'The hairline stays put while the whole top gets thinner. Your part may look wider.' },
  },

  EXTRA_NOTES: {
    V: { label: 'Watch the crown', desc: 'Your crown looks a little thinner too.' },
    F: { label: 'Watch the top', desc: 'The top looks a little thinner too.' },
  },

  PROGRESSION: {
    low: { label: 'Low', text: 'You’re likely to stay about where you are' },
    mid: { label: 'Medium', text: 'Check again about once a year' },
    high: { label: 'High', text: 'Given your family history and age, it may progress. The earlier you look into it, the more options you have' },
    teen: { label: 'Still growing', text: 'Things change a lot while you’re still growing. Check again in a few years' },
  },
  PROG_REASONS: {
    family_yes: 'Hair loss runs in your family',
    family_unknown: 'Family history unknown, so we were a bit more cautious',
    age20: 'Changes started in your 20s',
    visible: 'Changes are already visible',
    shed_lots: 'You said shedding has increased a lot',
    shed_more: 'You said shedding has increased a little',
  },
  norwoodLabel: (n) => (n === 'A' ? 'Type A variant' : `Type ${n}`),

  FAIL_MESSAGES: {
    face: 'Make sure exactly one face is clearly visible',
    tilt: 'Look straight at the camera',
    hairline: 'Push your bangs back to show your forehead',
    light: 'Try again somewhere brighter',
    circle: 'Fit your crown inside the circle',
    glare: 'Too much glare. Avoid standing right under a light, turn off the flash, and try again',
    crown_again: 'Please take one more crown photo',
    file: 'Couldn’t read that photo. Try a different one',
  },

  ANALYZING_STEPS: ['Finding your hairline…', 'Measuring the M angle…', 'Checking the crown…', 'Wrapping up…'],

  AREAS: {
    m: { label: 'M-shaped hairline', short: 'M-line' },
    crown: { label: 'Crown', short: 'crown' },
    part: { label: 'Center part', short: 'part' },
    temple: { label: 'Temples (sides)', short: 'temples', note: 'Temples were checked only from the sides of your front photo' },
    diffuse: { label: 'Overall thinning', short: 'overall density' },
  },
  FOCUS_LABELS: { H: 'hairline', V: 'crown', F: 'top density' },
  REP_AREA: { M: 'M-line', C: 'front hairline', U: 'front hairline', V: 'crown', F: 'top', L: 'front hairline' },
  AREA_STATUS: [
    { label: 'Looks fine', tone: 'ok' },
    { label: 'Slight', tone: 'mild' },
    { label: 'Clear', tone: 'clear' },
  ],
  SCALP_TYPES: { oily: 'Oily', dry: 'Dry', sensitive: 'Sensitive', unknown: 'Not sure' },
  SYMPTOMS: { itch: 'Itching', flake: 'Flaking', red: 'Redness', bump: 'Bumps', heat: 'Warmth', none: 'None' },
  SYMPTOM_CONSULT: 'If redness, bumps, or warmth keep coming back, have a dermatologist check your scalp, regardless of your hair level.',
  SCALP_TIPS: {
    oily: 'If your scalp is oily, wash in the evening, rinse all the way down to the scalp, and dry it right away.',
    dry: 'If it’s dry, skip very hot water and wash gently, no more than once a day.',
    sensitive: 'If it’s sensitive, wash with your fingertips instead of your nails, and switch to new products gradually.',
    unknown: 'Check your scalp the afternoon after washing: shiny means oily, tight means dry.',
  },

  EXPECTATION: {
    confirmed: { title: 'Your hunch was right', text: 'Changes are showing in your {areas}. Catching it early gives you more options.' },
    early: { title: 'Good instinct, still early', text: 'There are small changes in your {areas}. Good thing you know now.' },
    relief: { title: 'Don’t worry too much', text: 'Your {areas} look stable in the photos.' },
    elsewhere: { title: 'Your worry spot is fine', text: 'But your {other} is changing first.' },
    fine: { title: 'Fine, as expected', text: 'Just keep doing what you’re doing.' },
    surprise: { title: 'More change than you thought', text: 'Better to know early. Take your time with the notes below.' },
  },
  EXPECTATION_SHEDDING: 'Your photos look fine, but extra shedding can be temporary, from the season or stress. If it lasts more than 2–3 months, have a dermatologist take a look.',
  EXPECTATION_BOOSTED: 'Your {parts} measured right on the line, so we rated it one step higher since you were worried about it.',

  GUIDE: {
    front: {
      title: 'Take a front photo',
      tips: ['Push your bangs back to show your whole forehead', 'Look straight at the camera', 'Find good light', 'Take off hats and glasses'],
      svgLabel: 'Front photo guide: push your bangs back to show your forehead and face the camera',
      svgText: 'Show your whole forehead!',
    },
    crown: {
      title: 'Take a photo of your crown',
      tips: ['In selfie mode, hold the phone up in front of your forehead', 'Tilt your head down a little so your crown faces the screen', 'Put the whorl (center of the crown) in the middle of the screen', 'Get everything from your hairline to the whorl in frame'],
      svgLabel: 'Crown photo guide: in selfie mode, hold the phone up in front and tilt your head down to photograph your crown',
      svgText: 'Tilt your head, take a selfie!',
    },
  },

  UI: {
    docTitle: 'Am I Bald? · 1-Minute Hair Loss Test',
    langSwitch: '한',
    langSwitchAria: '한국어로 보기',
    back: 'Back',
    displayHtml: 'Am I<br>Bald?',
    lede: 'Two photos. One minute.',
    heroEggAria: 'Wobble the egg',
    start: 'Take the test',
    assurePrivacy: 'Photos never leave your device',
    assureMedical: 'For reference only, not a medical diagnosis',
    suspectTitleHtml: 'Do you think<br>you’re losing hair?',
    suspectNote: 'We’ll tailor the result to your answer',
    suspectYesHtml: 'Yes, I think so<small>We’ll take a closer look at the spots you’re worried about</small>',
    suspectNoHtml: 'No, just curious<small>Go straight to the basics</small>',
    infoTitleHtml: 'A few quick<br>questions',
    gender: 'Gender', male: 'Male', female: 'Female',
    age: 'Age', age10: 'Teens', age20: '20s', age30: '30s', age40: '40s', age50: '50+',
    family: 'Hair loss in the family', yes: 'Yes', no: 'No', unknown: 'Not sure',
    next: 'Next',
    concernTitleHtml: 'What’s<br>bothering you?',
    concernNote: 'We’ll look more closely at these areas in your photos',
    areasLabel: 'Main areas of concern', multiHint: 'Pick as many as you like',
    scalpLabel: 'Scalp type',
    symptomsLabel: 'Symptoms lately',
    sheddingLabel: 'How much hair do you shed in a day?',
    shedNormalHtml: 'About normal<small>A little when washing · under 50 a day</small>',
    shedMoreHtml: 'A bit more<small>About 50–100 a day</small>',
    shedLotsHtml: 'A lot more<small>Noticeable on the pillow or in the drain · 100+</small>',
    notSure: 'Not sure',
    progress: { suspect: 'Start', info: 'Basics', concern: 'Concerns', front: 'Front', crown: 'Crown' },
    shoot: 'Take photo', album: 'Choose photo', retake: 'Retake',
    photoOk: 'Nice! That one works',
    modelPreparing: 'Getting the analyzer ready… (first time only)',
    photoChecking: 'Checking your photo…',
    modelFail: 'Couldn’t load the analyzer. Check your connection and try again',
    seeResult: 'See result',
    labNote: 'Analysis happens only on this device',
    resultAria: ({ type, s, name }) => `${type}, level ${s}, ${name}`,
    levelOf5: ({ s }) => `Level ${s} / 5`,
    level: ({ s }) => `Level ${s}`,
    norwood: ({ n }) => `On the Norwood–Hamilton scale, that’s roughly ${n} (for reference)`,
    myGuess: 'My guess', result: 'Result',
    guessWorried: ({ areas }) => `Worried about ${areas}`,
    guessCurious: 'Just curious',
    figFrontGrades: 'Hairline by level', figFrontMine: 'My level’s hairline', figFrontPlain: 'My hairline',
    figCrown: 'Exposed scalp on the crown',
    photoNote: 'Your photos appear only on this screen and aren’t saved',
    myStatus: 'My status', myType: 'My type',
    areaCheck: 'Areas you were worried about', scalpCard: 'Scalp', consultCard: 'Getting advice',
    markedOnPhoto: 'Marked on your photo',
    recentSymptoms: ({ list }) => `Recent symptoms: ${list}`,
    progTitle: 'Chance of progression',
    progAria: ({ label }) => `Chance of progression: ${label}`,
    share: 'Share result', saveImage: 'Save image', retry: 'Try again',
    peerGroup: ({ age, gender }) => {
      const who = gender === 'm' ? 'men' : 'women';
      return age === '10' ? `teenage ${who}` : age === '50' ? `${who} 50+` : `${who} in their ${age}s`;
    },
    peerStat: ({ group, pct, s }) => `<b>${pct}%</b> of <b>${group}</b> are also level ${s}`,
    tagMine: 'My hairline',
    tagHere: ({ n }) => `You’re here · Hairline ${n}`,
    tagGrade: ({ n }) => `Level ${n} hairline`,
    cardCta: 'Take the test →',
    cardFoot: 'Just for fun. Not a medical test.',
    shareText: ({ s, name, tone }) => `I’m level ${s}, “${name}”: ${tone}. What level are you?`,
    shareTextVs: ({ s, name, vs }) => `My friend got level ${vs}, I got level ${s}, “${name}”. Your turn?`,
    linkCopied: 'Link copied. Paste it to a friend!',
    shareKakao: 'Share on KakaoTalk', shareOther: 'Share via other apps',
    kakaoBtnResult: 'See result', kakaoBtnTry: 'Take the test',
    kakaoDescVs: ({ vs }) => `Compared with a friend at level ${vs} · 1-minute hair test`,
    vsTitle: 'You vs. your friend',
    vsFriend: 'Friend', vsMe: 'Me',
    vsSame: 'Same level as your friend. Time to start caring for it together?',
    vsBetter: ({ d }) => `${d} level${d > 1 ? 's' : ''} below your friend. Send them your result?`,
    vsWorse: ({ d }) => `${d} level${d > 1 ? 's' : ''} above your friend. Let them know your result too.`,
    vsShare: 'Send my result to my friend',
    sheetTitle: 'Press and hold the image to save it', close: 'Close', cardAlt: 'Result card',
    sharedEyebrow: 'A friend’s hair test result',
    sharedCta: 'Take the test',
    sharedShare: 'Share with a friend',
  },
};

const DICT = { ko: KO, en: EN };

export let LANG = 'ko';
export let SERVICE_NAME, DISCLAIMER, PRIVACY_NOTE, STATS_NOTE, STAGES, TYPES, EXTRA_NOTES, PROGRESSION, PROG_REASONS,
  norwoodLabel, FAIL_MESSAGES, ANALYZING_STEPS, AREAS, FOCUS_LABELS, REP_AREA, AREA_STATUS, SCALP_TYPES, SYMPTOMS,
  SYMPTOM_CONSULT, SCALP_TIPS, EXPECTATION, EXPECTATION_SHEDDING, EXPECTATION_BOOSTED, GUIDE, UI;

/** 이 모듈의 export 값을 해당 언어로 바꾼다. 화면 반영은 i18n.js 가 한다. */
export function applyContentLang(lang) {
  LANG = DICT[lang] ? lang : 'ko';
  ({
    SERVICE_NAME, DISCLAIMER, PRIVACY_NOTE, STATS_NOTE, STAGES, TYPES, EXTRA_NOTES, PROGRESSION, PROG_REASONS,
    norwoodLabel, FAIL_MESSAGES, ANALYZING_STEPS, AREAS, FOCUS_LABELS, REP_AREA, AREA_STATUS, SCALP_TYPES, SYMPTOMS,
    SYMPTOM_CONSULT, SCALP_TIPS, EXPECTATION, EXPECTATION_SHEDDING, EXPECTATION_BOOSTED, GUIDE, UI,
  } = DICT[LANG]);
}
applyContentLang('ko');
