# AI가 그린 서울 — AI 추천 팩트체크 (서울 병원·장소 AI 순위 vs 공식 데이터)

> **AI 추천 팩트체크 — "AI가 추천한 서울 병원·장소, 실제 공식 데이터와 맞을까?"**
> GenRank.com AI 추천 순위(병원·주거·쇼핑·문화·관광)를 **건강보험심사평가원 병원정보서비스(15001698)** 공식 전문의·총 의사 수와 서울 25개 자치구 3D 지도에서 나란히 대조하는 인터랙티브 시각화.
> 「GenRank 개발·영상 공모전 2027」 출품작 (마감 2027-01-11 23:59 KST)

첫 화면 구성: `AI 추천 팩트체크` 아이브로우 → **AI가 그린 서울** → **"AI가 추천한 서울 병원·장소, 실제 공식 데이터와 맞을까?"** → `[팩트체크] AI 추천 4~6위 병원 전문의 합 60명 = 1위 서울아산(1,135명)의 5.3% | 실제 데이터와 비교 ›`. 하단 독은 본업인 `병원 · 심평원 대조` 탭을 구분선 앞에 두고, 나머지 4개 탭은 `AI 추세` 라벨 뒤에 묶습니다.

> **AI 추천 순위는 품질·판매 순위가 아닙니다.** GenRank.com의 AI 추천 점수를 그대로 시각화한 것이며, 품질·판매량 순위가 아닙니다.

- **라이브 데모 (GitHub Pages)**: https://128june.github.io/ai-seoul-3d/
- **ctrl-j 도구 페이지**: https://ctrl-j.xyz/tools/ai-seoul-3d
- **카테고리별 SSR 인덱스**: https://ctrl-j.xyz/tools/ai-seoul-3d/realestate · `/shopping` · `/cultural` · `/travel-attractions` · `/healthcare` — 서울 매핑 항목 목록·발견 사실·`og:image`·출처를 서버에서 렌더
- **개별 공유 페이지 (SSR·SEO)**: https://ctrl-j.xyz/tools/ai-seoul-3d/healthcare/hosp-97b295eb · https://ctrl-j.xyz/tools/ai-seoul-3d/realestate/gwanak-gu — `{카테고리}/{키}` 124곳 각각 제목·설명·`og:image`·요약 HTML 을 서버에서 렌더
- **구조화 데이터 (JSON-LD)**: ctrl-j SSR 개별 페이지에 `WebPage`·`BreadcrumbList`·`Hospital`(병원), 카테고리 인덱스에 `CollectionPage`·`ItemList` JSON-LD를 서버에서 함께 렌더합니다.
- **공개 캐시 API (ctrl-j)**: `https://ctrl-j.xyz/tools/ai-seoul-3d/api/snapshot` · `/api/genrank` · `/api/hira` — 키는 서버 환경변수로만 읽고, 6~24시간 캐시·실패 시 번들 스냅샷으로 폴백
- **제출·소개 문안 초안**: `docs/submission-copy.md` (작품명·한 줄·설명·소개 글·영상 설명란 템플릿·체크리스트 — 게시 전 사용자 확인용)
- **저장소**: https://github.com/128june/ai-seoul-3d

![노을 기본 화면](screenshots/seoul_sunset_landing.png)

| 낮 | 야경 |
| --- | --- |
| ![낮](screenshots/seoul_day.png) | ![야경](screenshots/seoul_night.png) |

![병원 상세 — 서울아산병원 · 건강보험심사평가원 공식 데이터](screenshots/seoul_healthcare_detail.png)

| 모바일 390px — 2행 독 (5개 탭 100% 노출) | 모바일 390px — 상세 하단 시트 |
| --- | --- |
| ![모바일 390px](screenshots/seoul_mobile_390.png) | ![모바일 상세 390px](screenshots/seoul_mobile_detail_390.png) |

---

## 무엇을 보여주나

서울 한가운데를 가로지르는 한강 위로 노을이 지고, 그 강변과 25개 자치구 곳곳에 **AI가 추천한 동네·명소·병원**이 빛의 탑으로 솟아오릅니다.

- **기본 테마 = 노을(Golden Hour)** — 부드러운 태양 원반과 후광, 딥 인디고 하늘 → 코랄·피치·앰버 지평선.
- **첫 화면 = 목적이 1초에 읽히는 위계** — `AI 추천 팩트체크` 아이브로우 · 제목 `AI가 그린 서울` · 한 줄 가치 제안 `AI가 추천한 서울 병원·장소, 실제 공식 데이터와 맞을까?` 아래에 `[팩트체크] AI 추천 4~6위 병원 전문의 합 60명 = 1위 서울아산(1,135명)의 5.3% | 실제 데이터와 비교 ›` 콜아웃이 놓입니다(`실제 데이터와 비교` → 1위 vs 4~6위 3곳 비교 카드 + 4개 병원 핀 강조). 첫 화면은 `병원` 탭이고, 하단 독에서 `병원 · 심평원 대조` 탭을 구분선으로 분리해 나머지 `AI 추세`(주거·쇼핑·문화·관광) 탭과 구분합니다. 병원 상세 카드 순서는 순위·점수 → 바로가기 → **최근 8주 순위 추이(스파크라인)** → **심평원 공식 데이터(1위 대비 비교 막대)**이며, 1440×900에서 스크롤 없이 스파크라인과 비교 막대가 함께 보입니다.
- **지도 앱식 카메라 조작** — 기본 `이동` 모드: 왼쪽 드래그(한 손가락) = 지도 이동(PAN), 우클릭 드래그 · Shift+드래그 = 회전, 휠/핀치 = 확대. 우상단 `이동/회전` 토글과 `전체`(서울 랜딩 시점 리셋) 버튼. 드래그 즉시 flyTo 취소, 서울 경계(+2.6km 여백) 밖으로 target 클램프.
- **3가지 테마** — `낮`(화이트 건축 디오라마) · `노을`(기본) · `야경`(네이비 스카이라인 + 금빛 창문·빛기둥).
- **25개 자치구 구분** — 인접 구가 서로 다른 5색의 은은한 건축 톤(경계 정점 공유 그래프를 5색으로 균형 채색)을 플레이트·건물에 입히고, 픽셀 단위 굵기를 유지하는 LineSegments2 경계선으로 구 윤곽을 또렷하게 그립니다. 지도 위에는 25개 구 이름 라벨(개요 줌에서는 `강남`·`서초`처럼 짧게, 확대·호버 시 `강남구` 전체 이름)이 핀과 겹치면 부드럽게 사라집니다. 구·항목을 호버하거나 선택하면 해당 구의 전체 폴리곤 경계와 틴트가 밝아집니다.
- **5개 카테고리** — 본업 `병원 · 심평원 대조` 탭 + `AI 추세` 4개(`주거` · `쇼핑` · `문화` · `관광`). 전환하면 자치구 플레이트 높이·강조색·순위 핀·스파이어가 부드럽게 바뀝니다.
- **8주 타임랩스** — 하단 독의 재생 버튼/주차 슬라이더로 2026-11-08 → 2026-12-27 8주간 순위·점수 변화를 되감습니다.
- **클릭 상세 카드** — 자치구·명소·병원을 클릭하면 카메라가 부드럽게 날아가고, 순위·점수·전주 대비 변동(▲/▼)·최근 8주 SVG 스파크라인·주차별 표·GenRank.com 원문 링크를 보여줍니다.
- **바로가기 (상세 카드)** — 병원은 `전화 걸기`(`tel:`), 전체 항목은 `길찾기`(네이버 지도 검색), `저장`(localStorage 북마크 — 다시 방문하면 검색 팝오버에 저장한 항목이 먼저 뜨고, 돋보기 버튼에 점이 붙습니다), `공유 카드 저장`(아래).
- **공식 기록으로 다시 세우기 (심평원 전문의 수 순위 대조)** — 첫 화면 `실제 데이터와 비교` 카드 아래에 서울 매핑 15곳을 심평원 공식 전문의 수로 다시 세운 순위를 GenRank AI 순위와 나란히 붙입니다. 실측: 고려대구로병원 공식 6위 ↔ AI 54위(▲48), 신촌세브란스 공식 2위 ↔ AI 7위(▲5), 한림대 한강성심병원 공식 11위 ↔ AI 4위(▼7). 병원 상세 카드에도 `공식 기록 순위 · 심평원 전문의 수 6위 / 15곳 ▲48 (AI 추천 54위)` 줄이 붙습니다. (`공식 기록(심평원 전문의 수)으로 다시 세우면 — 고려대구로 6위(▲48 · AI 54위), 한강성심 11위(▼7 · AI 4위)`)
- **공유 카드 저장 (1080×1080 PNG)** — 상세 카드의 `공유 카드 저장` 버튼을 누르면 브라우저 Canvas로 1080×1080 에디토리얼 카드 PNG를 그려 바로 다운로드합니다(서버 호출 0) — 이름·순위·GenRank 점수·심평원 공식 전문의 수·발견 수치(예: `4~6위 3곳 합 60명 = 1위의 5.3% (18.9× 차이)`)·최근 8주 스파크라인·출처(`출처: GenRank.com · 건강보험심사평가원`)·`ctrl-j.xyz/tools/ai-seoul-3d`·면책 문구 포함. 예시: `screenshots/seoul_share_card_asan.png`.
- **병원 탭 = 심평원 공식 검증 배지** — GenRank AI 순위와 나란히 **건강보험심사평가원 병원정보서비스(15001698)** 원문의 **전문의 수(과목별)·총 의사 수·종별·주소·전화·개원일**을 표시합니다(의사 수는 `1,135명`처럼 쉼표 구분). 지도 좌표도 심평원 API의 `XPos`/`YPos`입니다.
- **발견 · 요약 스트립** — 독 위 얇은 스트립은 탭마다 한 줄로 유지합니다. `병원` 탭만 교차 데이터 `발견:`(`상위 15곳 중 9곳이 전문의 100명 미만` · `출처: GenRank.com · 건강보험심사평가원`), 나머지 탭은 순위 `요약:`으로 정직하게 표기합니다.
- **내 동네 찾기** — 독의 돋보기 아이콘으로 검색(관악구·경복궁·서울아산병원 등), 선택 시 해당 탭·지역으로 이동.
- **공유 URL 해시** — `#realestate/gwanak-gu`, `#healthcare/hosp-97b295eb` 형식. 상세 카드의 `이 화면 링크 복사`로 공유.
- **시연 투어** — 우상단 `시연 투어` 한 번으로 주거 → 쇼핑 → 문화 → 관광 → 병원 5개 레이어를 시네마틱하게 순회 (공모전 시연 영상 녹화용).
- **그래픽 · 데이터 드로어** — 8개 레이어 토글 + `플랫 끄기` / `풀 옵션` 프리셋.
- **모바일 2행 독** — 560px 이하에서는 1행에 5개 탭(`병원 대조` + `주거·쇼핑·문화·관광`)을 100% 노출하고 2행에 재생·주차 슬라이더·검색을 둡니다. 상세 카드는 하단 시트로 열리고 독에 가리지 않으며, 시트 우상단 펼치기 버튼으로 크게 볼 수 있고 시트가 열린 동안 하단 발견 스트립은 숨겨 겹침이 없습니다(320px·390px·430px 검증).
- **실시간 API 폴백 상태** — ctrl-j 캐시 API 응답이 없거나 2.5초를 넘으면 번들 스냅샷으로 조용히 폴백하지 않고, 출처 줄에 `실시간 API에 연결하지 못해 내장 스냅샷(날짜 수집)을 표시 중입니다`를 표시합니다.

### 8개 그래픽·데이터 레이어

| # | 레이어 | 설명 |
| --- | --- | --- |
| 01 | AI 순위 높이 | GenRank 점수가 자치구 플레이트·스파이어 높이로 솟아오름 |
| 02 | 한강 잔물결 (거스트너) | 4방향 거스트너 파도의 해석적 노멀로 강물이 일렁임 |
| 03 | 프레넬 반사 · 윤슬 | 하늘 반사(프레넬) + 태양 방위각 아래로 일렁이는 금빛 윤슬 띠 |
| 04 | 태양 & 노을 하늘 | 커스텀 스카이 돔 셰이더 — 수평선 해·후광·대기 그라데이션 |
| 05 | 대기 안개 | 거리에 따라 먼 구와 도시가 지평선 안개색으로 스며듦 (하늘과 무결점 블렌드) |
| 06 | 창문 발광 · 림 라이트 | InstancedMesh 도시 블록과 자치구 벽면의 절차적 창문 발광 + 사선 림 라이트 |
| 07 | 빛기둥 · 주차 변동 | 전주 대비 ±2계단 이상 급등(금빛)/급락(로즈빛) 빛기둥 + 모든 순위 지점의 가는 빛 핀 |
| 08 | 실시간 그림자 · 톤 매핑 | 방향광 그림자 + ACES Filmic 톤 매핑 |

> 모든 레이어는 **표현**입니다. 모두 끄거나 `플랫 끄기`를 눌러도 순위·점수·좌표·출처는 그대로 남습니다.

---

## 데이터 출처와 규모 (측정 주 2026-12-27)

| 카테고리 | GenRank 카테고리 | 서울 매핑 / 상위 60 | 비고 |
| --- | --- | --- | --- |
| 주거 | `places-realestate` (전국 473곳) | **36** / 60 | 자치구 17개 + 동네·권역 19개 |
| 쇼핑 | `places-shopping` (전국 288곳) | **26** / 60 | 백화점·시장·거리 |
| 문화 | `places-cultural` (전국 313곳) | **24** / 60 | 박물관·궁궐·미술관 |
| 관광 | `places-travel-attractions` (전국 665곳) | **23** / 60 | 타워·공원·랜드마크 |
| 병원 | `places-healthcare` (전국 214곳) | **15** / 60 | 심평원 공식 데이터로 검증 매칭 |
| **합계** | | **124곳** | 서울 외/모호 항목은 `others`로 분리해 투명하게 표기 |

### 출처

- **순위·점수·8주 히스토리: 출처: GenRank.com** — GenRank.com API v2의 `GET /api/v2/categories/{key}/rankings?limit=60` (카테고리별 최신 순위)와 `GET /api/v2/categories/{key}/history?weeks=8&top=30` (8주 히스토리)로 수집합니다(`language=ko`, `key` ∈ `places-realestate`·`places-shopping`·`places-cultural`·`places-travel-attractions`·`places-healthcare`). 측정 주 2026-12-27(직전 주 2026-12-20). GenRank 순위는 **전국 기준**이며, 3D 지도에는 서울에 위치한 항목만 좌표로 매핑했습니다. 서울 외 상위권(세종시·경기 양평·에펠탑 등)과 이름이 모호한 항목(예: "양평")은 지도에서 제외하고 각 카테고리 `others` 목록에 사유와 함께 보관합니다.
- **병원 공식 정보: 출처: 건강보험심사평가원** — 공공데이터포털 **병원정보서비스 15001698** `getHospBasisList` (`sidoCd=110000`, 서울). `drTotCnt`(총 의사 수), `mdeptSdrCnt`(의과 전문의)·`detySdrCnt`(치과)·`cmdcSdrCnt`(한방) 합을 "전문의"로 표기, `clCdNm`(종별)·`addr`·`telno`·`estbDd`·`XPos`/`YPos`.
  - **수집 커버리지 공개**: 서울(시도코드 110000) 목록 **전체 19,968건(20페이지, 1,000건씩)** 을 수집해(`data/seoul_hira.json`의 `coverage.fetchedRows=19968`) 상위 15개 서울 병원을 공식 원문 그대로 매칭했습니다. 값은 하나도 추정·보정하지 않았습니다. 같은 심평원 병원으로 매칭되는 중복 항목(예: "세브란스", "서울대학교암병원")은 중복 매핑을 막기 위해 `others`에 사유와 함께 제외했습니다. 2026-12-29 추가: 전체 수집으로 **고려대구로병원(구로구·상급종합·전문의 332명)** 이 새로 매칭됐습니다(GenRank 병원 54위).
- **서울 25개 자치구 경계**: [southkorea/seoul-maps](https://github.com/southkorea/seoul-maps) KOSTAT 2013 자치구 GeoJSON을 약 28m 단순화하고, OpenStreetMap 한강 중심선 반폭 560m 버퍼로 강물길을 파내(절개) 2단 플레이트로 압출했습니다.
- **한강 중심선·다리 위치**: © OpenStreetMap contributors (ODbL) — 한강 relation [5488151](https://www.openstreetmap.org/relation/5488151)의 main stream way 378066781. 다리 17개는 실제 한강 횡단 위치(잠실·올림픽·청담·영동·성수·동호·한남·반포·동작·한강·원효·마포·서강·양화·성산·가양·방화대교)를 중심선에 수직으로 배치했습니다.
- **명소·동네 좌표**: OpenStreetMap Nominatim 지오코딩 결과를 `scripts/gazetteer.json`에 수록하고, 애매한 좌표는 공식 주소·좌표로 수동 보정했습니다(서울시립 사진미술관·서울로봇인공지능과학관 등). 병원 좌표는 심평원 `XPos`/`YPos` 원문입니다.
- **AI 도구 활용 공개**: 데이터 파이프라인·3D 시각화·디자인은 AI 코딩 에이전트(Pickle, Claude 기반)의 도움으로 제작했습니다. 순위·의사 수 등 모든 수치는 위 공식 API에서 실시간 수집·가공했으며, AI가 수치를 창작하거나 보정하지 않았습니다. 한강 다리·도시 블록 배치·테마 아트디렉션은 프롬프트 기반 창작물입니다.

### 솔직한 한계

- **도시 블록 6,192동은 실제 건물 발자국 데이터가 아닙니다.** 서울을 알아볼 수 있게 만드는 *절차적 건축 디오라마*이며(격자 + 핫스팟 시드 난수), 실제 건물 높이·위치는 아닙니다. 실제 좌표인 것은 25개 자치구 경계·한강·다리·124개 GenRank 매핑 지점과 병원입니다.
- 자치구 플레이트 높이는 해당 구의 GenRank 점수(주거 탭) 또는 구에 속한 매핑 항목 점수 합(다른 탭)에서 로그 스케일로 계산한 시각적 인코딩입니다.
- GenRank 히스토리는 상위 30위 기준(`top=30`)이라 30위 밖 항목은 일부 주차가 비어 있습니다. 해당 주차에서는 타워와 핀이 잠시 숨고 상세 카드에 "30위 밖"으로 표시됩니다.
- 경계·하천은 2013 KOSTAT 경계와 OSM 데이터를 단순화한 것으로 최신 행정구역 개편·미세 지형을 반영하지 않습니다.

---

## 로컬 실행

정적 SPA입니다. 빌드 도구가 필요 없습니다.

```bash
cd ai-seoul-3d
python3 -m http.server 8777
# 브라우저에서 http://127.0.0.1:8777/ 열기
```

- Three.js r160은 jsDelivr CDN(import map)에서 ESM으로 불러옵니다.
- `data/*.json`은 모두 공개 가능한 정적 파일이며, 비밀키·개인정보는 전혀 들어 있지 않습니다.

## 데이터 갱신 파이프라인

```bash
# (선택) 자치구 경계·한강 절개 재생성 — shapely 필요 (pip install shapely)
python3 scripts/build_geo.py

# GenRank + 심평원 갱신 (키는 환경변수로만 읽고 절대 출력·기록하지 않음)
export GENRANK_API_KEY="<GenRank API 키>"   # https://www.genrank.com/api-key
export NTS_SERVICE_KEY="..."          # 공공데이터포털 15001698 활용신청 키
python3 scripts/fetch_data.py         # 하루 단위 API 캐시(.cache/) 재사용
python3 scripts/fetch_data.py --refresh   # 캐시 무시하고 새로 수집
```

- `scripts/fetch_data.py`는 표준 라이브러리만으로 동작합니다(외부 패키지 불필요).
- GenRank 호출은 카테고리당 `rankings(limit=60)` + `history(weeks=8, top=30)` 2회, 총 10회/실행이며 응답을 `.cache/`에 하루 동안 캐시해 쿼터를 아낍니다.
- 심평원 호출은 서울(시도코드 110000) 목록 전체(19,968건)를 1,000건씩 20페이지로 재시도하며 가져와 `.cache/hira_seoul.json`에 캐시합니다(페이지별 `.cache/hira_pages/N.json` 재개 가능).
- 비밀키는 요청 헤더/쿼리에만 쓰이며 로그·JSON·커밋에 남지 않습니다. `.cache/`는 `.gitignore`에 포함됩니다.

## 디렉터리 구조

```
ai-seoul-3d/
├─ index.html                   # 정적 SPA 진입점 (import map · UI 마크업)
├─ style.css                    # 글래스 독 · 에디토리얼 핀 · 상세 카드 · 3테마 · 모바일
├─ app.js                       # Three.js r160 씬 · 셰이더 · 데이터 연동 · UI 로직
├─ data/
│  ├─ seoul_genrank.json        # 5개 카테고리 순위·8주 히스토리·서울 매핑 좌표·others
│  ├─ seoul_hira.json           # 심평원 공식 매칭 15개 병원 + coverage 메타
│  ├─ seoul_districts.geojson   # 25개 자치구 (한강 절개 · 단순화 · 중심점)
│  └─ hanriver.json             # 한강 중심선 (표시 구간)
├─ scripts/
│  ├─ fetch_data.py             # GenRank + HIRA 수집·매칭·정적 JSON 생성 (stdlib only)
│  ├─ build_geo.py              # GeoJSON 단순화·한강 절개 (선택: shapely)
│  ├─ gazetteer.json            # 명소·동네 좌표 사전
│  └─ sources/                  # 원본 경계 GeoJSON · OSM 한강 중심선
├─ screenshots/                 # 검증 스크린샷 (노을·낮·야경·병원 상세·모바일 390px 2장)
├─ .gitignore
└─ README.md
```

### 발견 · 요약 스트립 (실측 JSON에서 계산)

숫자를 하드코딩하지 않고 `data/seoul_genrank.json`·`hira`에서 매번 계산합니다.

- 병원 첫 화면 콜아웃: `AI 추천 4~6위 전문의 합 60명 = 1위 서울아산(1,135명)의 5.3%` (같은 값의 상세 문장: `GenRank 병원 4~6위(한강성심 22명·대항 23명·국립재활원 15명) 전문의 합 60명 = 1위 서울아산병원(1,135명)의 5.3%`)
- 병원 스트립: `발견: 상위 15곳 중 9곳이 전문의 100명 미만`
- 주거: `요약: 주거 상위 10곳 중 8곳이 자치구 — 1위 관악구(94.1), 2위 노원구(92.0)`
- 쇼핑: `요약: 쇼핑 1위 신세계백화점 강남점(98.9) · 이번 주 최대 상승 갤러리아백화점 명품관 (압구정) +26계단 (전국 20위)`
- 문화: `요약: 문화 1위 국립중앙박물관(204.5)은 2위 국립현대미술관 서울(95.2)의 2.1배`
- 관광: `요약: 관광 1위 N서울타워(116.1) · 이번 주 최대 상승 스타필드 코엑스몰 +27계단 (전국 43위)`

같은 문장이 ctrl-j의 카테고리 SSR 인덱스(`/tools/ai-seoul-3d/healthcare` 등)와 병원 상세 카드·개별 SSR 페이지에도 표시됩니다.

## 조작법

- **지도 이동(기본)**: 왼쪽 드래그·한 손가락 드래그 = 이동(PAN) · **회전**: 우클릭 드래그·Shift+드래그·두 손가락 = 회전 · **확대**: 휠/핀치
- **우상단**: `이동/회전` 모드 토글 · `전체`(서울 랜딩 시점으로 리셋) · `낮/노을/야경` · `시연 투어` · `그래픽 · 데이터`
- **자치구/스파이어/핀/구 이름 라벨 클릭**: 상세 카드 + 카메라 플라이투 · **호버**: 구 경계·틴트 강조 + 구 전체 이름
- **하단 독**: 카테고리 탭 · 재생(타임랩스) · 주차 슬라이더 · 검색(돋보기 · 저장한 항목)
- **키보드**: `Space` 타임랩스 재생/정지 · `Esc` 드로어/검색/투어 닫기
- **모바일(≤560px)**: 1행 5개 탭 / 2행 재생·슬라이더·검색의 2행 독. 핀·구를 탭하면 상세 시트가 열리고, 화면 위쪽 55%는 항상 지도 드래그가 가능합니다.

## 라이선스 및 저작권

- 코드: MIT License (아래 참조).
- 데이터·지도는 각 출처의 라이선스를 따릅니다: GenRank.com 데이터 **출처: GenRank.com**, 심평원 데이터 공공누리 제1유형(출처표시) **출처: 건강보험심사평가원**, OpenStreetMap 데이터 © OpenStreetMap contributors (ODbL), 서울 경계 southkorea/seoul-maps(KOSTAT).
- 이 앱은 GenRank.com 또는 건강보험심사평가원의 공식 제휴 서비스가 아니며, 각 기관의 공개 API·공개 데이터를 출처 표시와 함께 인용한 공모전 출품 시각화입니다.
- **AI 추천 순위는 품질·판매 순위가 아닙니다.** GenRank.com의 AI 추천 점수(측정 주 2026-12-27, 전국 기준)를 그대로 시각화했으며, 품질·판매량 순위를 뜻하지 않습니다. 병원의 전문의·총 의사 수는 건강보험심사평가원 공식 원문입니다.

```
MIT License

Copyright (c) 2026 정준영 (@128june)

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
