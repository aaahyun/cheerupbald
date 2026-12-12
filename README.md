# 당신은 탈모입니까? (파일럿)

정면·정수리 사진 2장으로 BASP 분류(남녀 공용) 기준 5단계 레벨과 유형(M자형·정수리형 등)을 보여주는 재미용 자가 체크. 기획: [PRD.md](PRD.md) (v1.1)
**서버 없음**: 사진 분석·판정·결과 생성은 모두 브라우저에서 돌고, 사진은 어디에도 전송·저장되지 않는다. 서버 쪽에는 익명 결과 카운터 하나만 둔다 (아래 「익명 결과 집계」).

## 실행

```bash
npm run serve        # http://localhost:8000  (모듈·모델 로드 때문에 file:// 로는 안 됨)
npm test             # 판정 로직 + 정수리 격자 측정 단위 테스트
```

- `?debug=1` : 결과 화면에 BASP 코드(예: M2V1)와 H·M·P·V율·T율 측정값 표시 (기준값 보정용)
- `?variant=A` / `?variant=B` : 겹치기 일러스트 A/B 고정 (기본은 무작위 50:50, 기기별로 고정)

## 배포 (GitHub Pages)

주소: **https://amibald.com** (저장소 `aaahyun/cheerupbald`, `main` / root, 루트의 `CNAME` 파일로 커스텀 도메인 지정)

1. 문구·일러스트를 바꾸면 다시 빌드한다. **크롤러는 상대 경로 og:image를 못 읽으므로 꼭 필요하다.** (기본값이 `https://amibald.com`)
   ```bash
   npm run build
   ```
   → `result/1~5/index.html` (단계별 og:image), `assets/og/*.png` (1200×630), `index.html`의 og 태그, `sitemap.xml`, `robots.txt`가 갱신된다.
   OG 이미지 렌더링에는 로컬 Chrome이 필요하다 (`CHROME=` 로 경로 지정 가능).
2. 커밋 후 push.

DNS: `amibald.com` A 레코드 185.199.108.153 / 109.153 / 110.153 / 111.153, `www` CNAME `aaahyun.github.io`.

## 분석 (GA4) · 공유 출처

빌드하면 모든 페이지에 GA4(`G-X9SGKZT20N`, `GA_ID=`로 변경)가 gtag로 들어간다. localhost에서는 불러오지 않는다 (대신 콘솔에 `[track]` 로그). 광고 개인화·Google 신호는 끈다.
- 배포 후 `https://amibald.com/?ga_debug=1`로 열면 GA **DebugView**에 이벤트가 보인다.
- **GA 데이터 스트림 → 향상된 측정 → 페이지 조회수 → 고급 설정 → "브라우저 기록 이벤트 기반 페이지 변경"을 끈다.** 앱이 화면마다 `/step/*` 페이지뷰를 직접 보내므로, 켜 두면 `pushState`마다 페이지뷰가 한 번 더 잡힌다.
- GA4 관리 → 맞춤 정의 → 맞춤 측정기준(이벤트 범위): `stage, channel, variant, suspect, lang, src, gen, inapp, from, vs_result, ms_bucket`
- 주요 이벤트로 표시: `result_view`, `share_done`, `shared_cta_click`
- GTM으로 바꾸려면 `GA_ID= GTM_ID=GTM-WCPPRXHJ npm run build` 후 GTM 안에 GA4 태그를 설정한다 (이벤트는 `dataLayer.push({ event, ...파라미터 })`로 들어감, Google 태그는 `send_page_view=false`). 둘을 같이 쓰면 이벤트가 두 번 잡힌다.
- 검색엔진 소유 확인: `GOOGLE_VERIFY=… NAVER_VERIFY=… npm run build`

**페이지뷰**: 한 페이지 안의 화면 전환을 `/step/{landing|suspect|info|concern|capture-front|capture-crown|analyzing|result}`로 보낸다. 공유 페이지는 실제 경로(`/result/N/`).

**공유 출처**: 카카오톡 인앱 브라우저는 referrer를 안 넘기므로, 공유 링크에 `utm_source={kakao|webshare|copy}&utm_medium=share&utm_campaign=result&utm_content=lvN&g={세대}`를 붙인다. 공유 페이지의 "나도 테스트하기"는 이 값과 `vs=N`(친구 레벨)을 홈으로 넘기고, 완주하면 결과 화면에 친구 비교 카드가 뜬다.
모든 이벤트에 `src`(shared|direct), `gen`(공유 세대), `inapp`(kakao|naver|instagram|facebook|line|none)이 붙는다.

**바이럴 계수** K = 공유율(share_done/result_view) × 공유당 착지(shared_view/share_done) × CTA율(shared_cta_click/shared_view) × 공유 유입 완주율(result_view/landing_view, src=shared)

## 카카오톡 공유

Kakao Developers에서 앱을 만들고 플랫폼 → Web에 `https://amibald.com`을 등록한 뒤, JavaScript 키를 `js/config.js`의 `KAKAO_JS_KEY`에 넣는다. 키가 있고 한국어 화면이면 결과 화면의 주 버튼이 "카카오톡으로 공유"(피드 카드 + [결과 보기][나도 테스트하기])로 바뀌고, 기존 공유는 아이콘 버튼으로 남는다.
**OG 이미지를 바꾸면** 카카오 [공유 디버거](https://developers.kakao.com/tool/debugger/sharing)에서 `https://amibald.com/result/1/`~`/5/`와 홈의 캐시를 지운다.

## 익명 결과 집계 (Supabase)

결과 화면 진입 시 1회, `레벨 · 대표 유형 · 성별 · 나이대` 조합의 카운터를 +1 한다. 개별 기록은 쌓지 않는다.
**`js/config.js`가 비어 있으면 아무것도 보내지 않는다** (지금 상태).

1. Supabase 무료 프로젝트를 만든다.
2. SQL Editor에서 `tools/stats.sql`을 실행한다 → `result_counts` 테이블과 `increment_result` 함수가 생기고, anon 키로는 이 함수만 부를 수 있다.
3. `js/config.js`에 Project URL과 anon public 키를 넣고 배포한다.
4. 집계 보기: `select * from result_counts order by count desc;`

요청은 쿠키 없이(`credentials: 'omit'`) 보낸다. 다만 Supabase API 게이트웨이 로그에는 요청 IP가 일정 기간 남을 수 있으니, "IP는 저장하지 않는다" 고지와 맞는지 법률 검토 때 함께 확인한다.

## 구조

| 파일 | 역할 |
|---|---|
| `index.html`, `js/app.js` | 랜딩 → 정보 입력 → 정면 → 정수리 → 검사 중 → 결과 |
| `js/vision.js` | MediaPipe 얼굴 랜드마크 + 머리카락 분할, 품질 검증, 정면 H·M / 정수리 P·V율·T율 측정 (`measureCrownGrid`는 DOM 없는 순수 함수) |
| `js/judge.js` | BASP 기본형·특이형 등급, 레벨 매핑, 대표 유형, 노우드 참고, 진행 가능성. **기준값 보정은 `THRESHOLDS`만 고치면 됨** |
| `js/content.js` | 모든 서비스 문구 (단계명, 톤, 유형 라벨·설명, 면책, 집계 고지, 실패 문구) |
| `js/render.js` | 정면/정수리 오버레이, 단계 일러스트(SVG), 스토리 카드 1080×1920 |
| `js/share.js` | Web Share API / 링크 복사 / 카드 저장 (인앱 브라우저는 길게 눌러 저장) |
| `js/stats.js`, `js/config.js`, `tools/stats.sql` | 익명 결과 집계 |
| `js/track.js` | 퍼널 이벤트 (`window.dataLayer` + `window.cheerupTrack` 훅). 사진·측정값·기본 정보는 넣지 않음 |
| `result/N/` | 공유 링크 착지 페이지 (단계 카드 + "나도 테스트하기") |
| `models/` | `face_landmarker.task` 3.6MB, `hair_segmenter.tflite` 0.8MB (총 4.5MB) |

### 퍼널 이벤트
`landing_view` → `start_click` → `info_complete` → `photo_upload`/`photo_pass`/`photo_fail{step,reason}` → `result_view{stage,type,variant}` → `share_click`/`share_done{channel}`/`save_click`/`card_saved`, `retry_click`, 공유 페이지의 `shared_view`/`shared_cta_click`.
- 완주율 = result_view / landing_view, 공유율 = share_click / result_view, 재촬영률 = photo_fail / photo_upload

## PRD와 다르게 구현한 부분 / PRD에 없어 정한 것

- **공유 URL**: `/result?stage=3` 대신 `/result/3/`. 정적 호스팅에서는 쿼리스트링으로 다른 HTML(=다른 og:image)을 줄 수 없다. `/result/?stage=3`로 들어와도 `/result/3/`로 리다이렉트된다.
- **가마 위치**: 사진에서 가마를 찾지 않고 가이드 원 한가운데로 본다. 촬영 가이드에 "가마가 원 한가운데에, 이마 쪽이 사진 위로"를 안내한다.
- **P 측정**: 정수리 사진의 각 열에서 머리 앞 윤곽(원래 헤어라인 추정) → 처음 나오는 머리카락 띠(3칸 이상)까지를 현재 헤어라인으로 본다. 머리 폭 가운데 50% 열들 중 80번째 백분위(가장 많이 후퇴한 쪽)를 P로 쓴다.
- **후퇴 영역 분리**: 현재 헤어라인 앞의 두피는 기본형 몫으로 보고 V율·T율에서 뺀다. V 원 반지름은 원 지름의 20%.
- **"후퇴가 있다"의 기준**: 정면 H > 1.1 이거나 P 등급 ≥ 1. 정면이 정상(L)이어도 P가 후퇴를 보이면 C형으로 본다.
- **대표 유형 동점**: 기본형 레벨 = 특이형 레벨이면 기본형을 대표로. V·F 동점이면 V.
- **정면 헤어라인을 못 찾을 때 M/C 구분**: 정수리 사진에서 관자놀이 쪽 후퇴가 가운데보다 10%p 이상 깊으면 M자형.
- **노우드 참고**: M2 + 정수리(V) 있음은 "III vertex", L/등급 0은 "I"로 표시한다.
- **기울기**: roll·yaw는 15°, pitch는 20° (랜드마크 깊이값의 기본 편차가 있어 조금 느슨하게).
- **옆 앞머리**: 관자놀이 쪽이 눈썹 바로 위에서 머리카락에 막히면 "앞머리를 올려 이마를 보여주세요"로 재촬영.

## 출시 전 확인할 것

- [ ] `hair_segmenter.tflite` 상업 이용 라이선스 최종 확인 (PRD 열린 항목)
- [ ] 팀원 사진 10~20장으로 `?debug=1` 보정 → `js/judge.js`의 `THRESHOLDS` 조정
- [ ] 실제 정수리 사진으로 P·V율·T율 측정 확인 (개발 중에는 합성 격자로만 검증). 특히 이마 피부가 찍혀 P가 부풀지 않는지, 가마가 원 가운데가 아닐 때 얼마나 틀어지는지
- [ ] 익명 집계: Supabase 연결(`js/config.js`) 여부 결정
- [ ] iOS Safari / Android Chrome / 카카오톡 인앱 브라우저 촬영·분석·공유
- [ ] 중급 안드로이드에서 분석 3초 이내인지 측정
- [ ] 일러스트: 단계 이미지는 `assets/stages/stage-N.jpg` (원본 `image/`, `js/render.js`의 `STAGE_IMAGES`). 교체 시 원본에서 같은 위치로 잘라 넣고 재빌드. 가이드 2장(`js/guides.js`)도 교체 필요
- [ ] 달걀 원본의 생성 도구 워터마크(✦)는 잘라냈지만, 이미지 사용 라이선스 확인
- [ ] GA4 맞춤 측정기준·주요 이벤트 등록 (위 「분석」), 카카오 JavaScript 키 (`js/config.js`)
- [ ] 법률 검토 1회
