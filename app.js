/* AI가 그린 서울 — 3D 서울 AI 순위 디오라마
 * GenRank.com API v2 (language=ko) × 건강보험심사평가원 병원정보서비스(15001698)
 * Three.js r160 (CDN ESM) · 정적 SPA
 */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';

/* ================================================================== */
/* 0. 상수 · 유틸                                                      */
/* ================================================================== */
const DEG = Math.PI / 180;
const REF = { lon: 126.9784, lat: 37.5663 }; // 서울시청
const M_PER_LAT = 110540;
const M_PER_LON = 111320 * Math.cos(REF.lat * DEG);

const CAT_ORDER = ['realestate', 'shopping', 'cultural', 'travel', 'healthcare'];
const CAT_VISUAL = {
  realestate: { color: '#ffae5e', rgb: [1.0, 0.68, 0.37] },
  shopping:   { color: '#ff7fae', rgb: [1.0, 0.50, 0.68] },
  cultural:   { color: '#b79bff', rgb: [0.72, 0.61, 1.0] },
  travel:     { color: '#4fdccb', rgb: [0.31, 0.86, 0.80] },
  healthcare: { color: '#53e0b0', rgb: [0.33, 0.88, 0.69] },
};

/* 탭을 바꾸면 짠 하고 바뀌는 헤드라인 · 한 줄 목적 · 카메라 앵글 (400ms 전환) */
const TAB_COPY = {
  healthcare: {
    headline: 'AI 추천을 공식 기록으로 감사합니다 — 아플 때 우리 동네 진짜 큰 병원',
    purpose: 'AI 추천 순위와 심평원 공식 기록 대조 · 구 선택 → 실제 전문의 상위 병원 + 전화·길찾기 · AI가 빠뜨린 대형병원 14곳',
    view: { az: 0, zoom: 1.0 },
  },
  realestate: {
    headline: '살 동네, AI 1위 vs 실제 인구 1위',
    purpose: '행정안전부 주민등록 인구 2026.11 대조 — AI가 꼽은 동네와 실제 사람이 사는 동네',
    view: { az: 0, zoom: 0.93 },
  },
  cultural: {
    headline: '전시·고궁, AI 추천 vs 실제 방문객',
    purpose: '문화체육관광부 입장객 2025 연간 대조 — AI가 추천한 곳에 실제로 사람이 왔을까',
    view: { az: 0, zoom: 0.86 },
  },
  travel: {
    headline: '주말 나들이, AI 인기 vs 실제 방문객',
    purpose: '문화체육관광부 입장객 2025 연간 대조 — AI 인기와 실제 발길이 같은 곳일까',
    view: { az: 0, zoom: 0.90 },
  },
  shopping: {
    headline: 'AI가 꼽은 서울 쇼핑 명소',
    purpose: '공개 무인증 공식 수치 없음 — AI 추천 추세만 정직하게 표기',
    view: { az: 0, zoom: 0.97 },
  },
};
const TAB_VIEW_MS = 430;

const THEME_DEFS = {
  sunset: {
    /* 골든아워 — 보라·남색 네온 대신 웜 채러콜·슬레이트·테라코타·샴페인골드 건축 팔레트 */
    skyZenith: '#161c2e', skyMid: '#3c3140', skyHorizon: '#f08a55', skyLow: '#ffd08a', skyFlat: '#2a2530',
    sunDisc: '#ffe0a0', sunHalo: '#ff8c55', sunColor: '#ffb06a',
    /* 해는 서쪽(좌상단) 하늘에 보이도록 서북서 방위 — 3D 빛은 서쪽에서 동쪽으로 */
    sunAz: 340, sunEl: 4.6, sunStrength: 1.0, sunSize: 0.030,
    fogColor: '#df9b74', fogDensity: 0.000011,
    waterDeep: '#141b2b', waterMid: '#4a3a3c', waterShallow: '#ffb57a',
    hemiSky: '#9aa0c0', hemiGround: '#2b2520', hemiInt: 0.92,
    ambientColor: '#6f6880', ambientInt: 0.62,
    dirColor: '#ffab6b', dirInt: 3.15,
    ground: '#15171f', plateBase: '#1b1f2a', plateTop: '#2b2f3b', wall: '#232733',
    plateMappedMix: 0.075,
    // 25개 자치구 구분 틴트 — 인접 구가 서로 다른 5색(테라코타·슬레이트·샴페인·올리브 브론즈·더스티 로즈)
    districtTints: ['#7a4034', '#434c5e', '#75603d', '#4b5439', '#6a4a3c'],
    tintMix: 0.52,
    edgeColor: '#f2d6a8', edgeOpacity: 0.52,
    riverRim: '#ffd3a0', bridge: '#2c2a2e', bridgeLight: '#ffcf9a',
    windowColor: '#ffbf72', windowGlow: 1.55, windowDensity: 0.9,
    rimColor: '#ffb07e', rimStrength: 0.78,
    roadColor: '#ecd0ad', parkColor: '#4a6248', gridStrength: 0.26, parkStrength: 0.42,
    exposure: 1.06,
    buildingColors: ['#34302e', '#3f3833', '#4a3f35', '#2b303b', '#54463b', '#3a3742'],
  },
  day: {
    skyZenith: '#1a5bb5', skyMid: '#6bb5ee', skyHorizon: '#dff1ff', skyLow: '#f8fcff', skyFlat: '#a6cef0',
    sunDisc: '#fffbe8', sunHalo: '#ffe7a8', sunColor: '#fff2cc',
    sunAz: 250, sunEl: 40, sunStrength: 0.92, sunSize: 0.026,
    fogColor: '#d3e5f4', fogDensity: 0.000008,
    waterDeep: '#155a8c', waterMid: '#389ad0', waterShallow: '#a5e4ee',
    hemiSky: '#e8f5ff', hemiGround: '#a7b0b5', hemiInt: 1.05,
    ambientColor: '#ffffff', ambientInt: 0.38,
    dirColor: '#fff2d6', dirInt: 2.65,
    ground: '#bcc6ca', plateBase: '#93a2b0', plateTop: '#eef1ee', wall: '#d6dce1',
    plateMappedMix: 0.16,
    districtTints: ['#d7e5f2', '#f6efdd', '#c9deee', '#f3e2cb', '#d0e8dd'],
    tintMix: 0.45,
    edgeColor: '#2b4a78', edgeOpacity: 0.32,
    riverRim: '#4f92d8', bridge: '#eef1f3', bridgeLight: '#2f74c8',
    windowColor: '#fff0c8', windowGlow: 0.07, windowDensity: 0.25,
    rimColor: '#ffffff', rimStrength: 0.18,
    roadColor: '#ffffff', parkColor: '#8fc98d', gridStrength: 0.62, parkStrength: 0.55,
    exposure: 0.98,
    buildingColors: ['#f2f1ec', '#e0e6eb', '#cfd8e0', '#eae4da', '#c6d0d9', '#f7f5f0'],
  },
  night: {
    skyZenith: '#02040f', skyMid: '#081335', skyHorizon: '#162f66', skyLow: '#255093', skyFlat: '#040915',
    sunDisc: '#dbe8ff', sunHalo: '#5f7ee0', sunColor: '#a9c3ff',
    sunAz: 292, sunEl: 9, sunStrength: 0.55, sunSize: 0.026,
    fogColor: '#0e214e', fogDensity: 0.000012,
    waterDeep: '#040c22', waterMid: '#0b2350', waterShallow: '#2668ad',
    hemiSky: '#2a4a94', hemiGround: '#050916', hemiInt: 0.55,
    ambientColor: '#243a78', ambientInt: 0.55,
    dirColor: '#9bb6ff', dirInt: 1.3,
    ground: '#050b1a', plateBase: '#0f1730', plateTop: '#1c2850', wall: '#141d3c',
    plateMappedMix: 0.12,
    districtTints: ['#142a52', '#243f6e', '#174558', '#3a3f5e', '#12495a'],
    tintMix: 0.58,
    edgeColor: '#7cc4ff', edgeOpacity: 0.55,
    riverRim: '#8fd9ff', bridge: '#1a2446', bridgeLight: '#a8e0ff',
    windowColor: '#ffc56e', windowGlow: 2.35, windowDensity: 1.1,
    rimColor: '#7ad7ff', rimStrength: 0.95,
    roadColor: '#8fd0ff', parkColor: '#125a52', gridStrength: 0.28, parkStrength: 0.45,
    exposure: 1.18,
    buildingColors: ['#131c3b', '#192447', '#1f2a51', '#101731', '#232c57', '#16203f'],
  },
};

const TOGGLE_DEFS = [
  { id: 'height',  title: 'AI 순위 높이',            sub: 'GenRank 점수가 도시 높이로 솟아오름' },
  { id: 'waves',   title: '한강 잔물결 (거스트너)',   sub: '강물이 잔잔히 일렁임' },
  { id: 'glint',   title: '프레넬 반사 · 윤슬',        sub: '노을 태양빛이 강 위에 번짐' },
  { id: 'sky',     title: '태양 & 노을 하늘',          sub: '수평선 해와 대기 그라데이션' },
  { id: 'fog',     title: '대기 안개',                sub: '먼 구와 산이 하늘에 스며듦' },
  { id: 'windows', title: '창문 발광 · 림 라이트',     sub: '빌딩 실루엣과 불빛' },
  { id: 'spires',  title: '빛기둥 · 주차 변동',        sub: '급등/급락 랜드마크 스파이어' },
  { id: 'shadows', title: '실시간 그림자 · 톤 매핑',   sub: '노을빛 긴 그림자와 영화풍 색감' },
];

const $ = (sel) => document.querySelector(sel);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const damp = (cur, target, lambda, dt) => cur + (target - cur) * (1 - Math.exp(-lambda * dt));
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtScore = (n) => (typeof n === 'number' ? (Math.abs(n) >= 100 ? n.toFixed(1) : n.toFixed(2)) : '—');
const fmtInt = (n) => (typeof n === 'number' ? n.toLocaleString('ko-KR') : (n != null && n !== '' ? String(n) : '—'));
const fmt1 = (n) => (typeof n === 'number' ? n.toFixed(1) : '—');
const pad2 = (n) => String(n).padStart(2, '0');

/* 인라인 SVG 아이콘 — 이모지 대신 쓰는 선명한 선 아이콘 */
const ICON = {
  play: '<svg class="ic" viewBox="0 0 24 24" width="12" height="12" aria-hidden="true"><path d="M8 5.2v13.6L19 12z" fill="currentColor"/></svg>',
  pause: '<svg class="ic" viewBox="0 0 24 24" width="12" height="12" aria-hidden="true"><rect x="6.5" y="5" width="4" height="14" rx="1" fill="currentColor"/><rect x="13.5" y="5" width="4" height="14" rx="1" fill="currentColor"/></svg>',
  stop: '<svg class="ic" viewBox="0 0 24 24" width="11" height="11" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="1.5" fill="currentColor"/></svg>',
  check: '<svg class="ic" viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  link: '<svg class="ic" viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M10 14a4.5 4.5 0 006.4 0l3-3a4.5 4.5 0 00-6.4-6.4l-1.2 1.2"/><path d="M14 10a4.5 4.5 0 00-6.4 0l-3 3a4.5 4.5 0 006.4 6.4l1.2-1.2"/></svg>',
  external: '<svg class="ic" viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 16L16 8M9.5 8H16v6.5"/></svg>',
  phone: '<svg class="ic" viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6.5 4.5h3l1.5 4-2 1.4a11.5 11.5 0 005.1 5.1l1.4-2 4 1.5v3a2 2 0 01-2.2 2A16 16 0 014.5 6.7a2 2 0 012-2.2z"/></svg>',
  directions: '<svg class="ic" viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s6.5-5.6 6.5-11a6.5 6.5 0 10-13 0C5.5 15.4 12 21 12 21z"/><circle cx="12" cy="10" r="2.3"/></svg>',
  bookmark: '<svg class="ic" viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" aria-hidden="true"><path d="M7 4.5h10v15l-5-3.4-5 3.4z"/></svg>',
  bookmarkOn: '<svg class="ic" viewBox="0 0 24 24" width="12" height="12" aria-hidden="true"><path d="M7 4.5h10v15l-5-3.4-5 3.4z" fill="currentColor"/></svg>',
  card: '<svg class="ic" viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="5" width="16" height="14" rx="2"/><path d="M4 15l4.5-4 4 3.5 2.5-2.2L20 15"/><circle cx="15.5" cy="9.5" r="1.2" fill="currentColor" stroke="none"/></svg>',
};

function project(lon, lat) {
  return [(lon - REF.lon) * M_PER_LON, -(lat - REF.lat) * M_PER_LAT];
}
function dirFromAzEl(azDeg, elDeg) {
  const az = azDeg * DEG, el = elDeg * DEG;
  return new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
}
const shortDate = (iso) => (iso ? iso.slice(5).replace('-', '.') : '');
function deltaHtml(d) {
  if (d == null) return '<span class="pin-delta flat">–</span>';
  if (d > 0) return `<span class="pin-delta up">▲${d}</span>`;
  if (d < 0) return `<span class="pin-delta down">▼${-d}</span>`;
  return '<span class="pin-delta flat">–</span>';
}
function deltaPill(d) {
  if (d == null) return '<span class="d-delta flat">신규 · 비교 없음</span>';
  if (d > 0) return `<span class="d-delta up">▲ ${d}계단</span>`;
  if (d < 0) return `<span class="d-delta down">▼ ${-d}계단</span>`;
  return '<span class="d-delta flat">— 순위 유지</span>';
}
function showToast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(showToast._to);
  showToast._to = setTimeout(() => t.classList.remove('show'), 2000);
}

/* 시드 난수 */
function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function mulberry32(a) { return function () { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/* ================================================================== */
/* 1. 상태                                                             */
/* ================================================================== */
const state = {
  data: null, cats: null, weeks: [], weekIndex: 7,
  category: 'healthcare', theme: 'sunset',
  toggles: Object.fromEntries(TOGGLE_DEFS.map((t) => [t.id, true])),
  selectedKey: null, selectedDistrictKey: null, hoverDistrictKey: null, compareKeys: null, playing: false, tour: null, loaded: false,
  dataSource: null, fallbackReason: null, showFallbackStatus: false, discoveries: null,
  heightMode: 'ai', official: null, officialByCat: {}, morph: { from: 0, to: 0, t0: -1e9, dur: 0 }, quiz: null,
  hospTop: null, selectedGu: null, showMissing: false, selectedExtraKey: null,
  rankOpen: false, rankSort: 'ai',
};
const fx = { height: 1, waves: 1, glint: 1, sky: 1, fog: 1, windows: 1, spires: 1 };

/* 높이 기준 모프 — AI 추천 ↔ 실제 공식. 650ms cubic ease-out, prefers-reduced-motion 시 즉시 전환. */
const MORPH_MS = 650;
const REDUCED_MOTION = (() => {
  try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; }
})();
function easeOutCubic(t) { return 1 - Math.pow(1 - clamp(t, 0, 1), 3); }
function morphBlend(now = performance.now()) {
  const m = state.morph;
  if (!m) return 0;
  if (m.dur <= 0) return m.to;
  const t = clamp((now - m.t0) / m.dur, 0, 1);
  if (t >= 1) return m.to;
  return m.from + (m.to - m.from) * easeOutCubic(t);
}
function morphRunning(now = performance.now()) {
  const m = state.morph;
  return !!(m && m.dur > 0 && now - m.t0 < m.dur);
}
function startMorph(to) {
  const now = performance.now();
  const from = morphBlend(now);
  const dur = REDUCED_MOTION ? 0 : MORPH_MS;
  state.morph = dur === 0
    ? { from: to, to, t0: now - MORPH_MS, dur: 0 }
    : { from, to, t0: now, dur };
}

function itemAt(item, wi) {
  const s = item.series?.[wi];
  return s && typeof s.rank === 'number' ? s : null;
}

/* ================================================================== */
/* 2. 렌더러 · 카메라                                                  */
/* ================================================================== */
const container = $('#scene-container');
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
container.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2('#cf8d7c', 0.000022);

const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 8, 320000);
const LANDING = {
  /* 정북 방향(true compass): 서울 남쪽(+Z)에서 북쪽(-Z)을 바라보는 16.8° 부감 —
   * 상단 프레임 안에 노을 하늘·수평선과 해가 들어오고, 한강 윤슬·건물 높이가 입체적으로 보인다. */
  target: new THREE.Vector3(0, 160, -400),
  position: new THREE.Vector3(0, 9300, 30000),
};
camera.position.copy(LANDING.position);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.copy(LANDING.target);
/* 지도 앱처럼: 기본은 왼쪽 드래그(한 손가락)=지도 이동(PAN), 오른쪽 드래그=회전, 휠=확대. */
const NAV_MODE_DEFS = {
  pan: { mouse: THREE.MOUSE.PAN, touch: THREE.TOUCH.PAN },
  rotate: { mouse: THREE.MOUSE.ROTATE, touch: THREE.TOUCH.ROTATE },
};
let navMode = 'pan';
controls.enableDamping = true;
controls.dampingFactor = 0.085;
controls.rotateSpeed = 0.58;
controls.zoomSpeed = 1.05;
controls.panSpeed = 1.65;
controls.screenSpacePanning = false;
controls.mouseButtons.LEFT = THREE.MOUSE.PAN;
controls.mouseButtons.MIDDLE = THREE.MOUSE.DOLLY;
controls.mouseButtons.RIGHT = THREE.MOUSE.ROTATE;
controls.touches.ONE = THREE.TOUCH.PAN;
controls.touches.TWO = THREE.TOUCH.DOLLY_ROTATE;
controls.minDistance = 420;
controls.maxDistance = 42000;
controls.minPolarAngle = Math.PI * 0.26;
controls.maxPolarAngle = Math.PI * 0.485;
controls.update();

/* 서울 경계(25개 자치구 폴리곤) + 여유 마진 — buildDistricts 끝에서 실측값으로 채운다. */
const SEOUL_BOUND_MARGIN = 2600;
const SEOUL_BOUNDS = { minX: -21310, maxX: 20890, minZ: -17224, maxZ: 18142 };
function setSeoulBoundsFromDistricts() {
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (const d of districts) for (const poly of d.polyWorld) for (const [x, z] of poly.outer) {
    if (x < minX) minX = x; if (x > maxX) maxX = x;
    if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
  }
  if (!Number.isFinite(minX)) return;
  SEOUL_BOUNDS.minX = minX - SEOUL_BOUND_MARGIN; SEOUL_BOUNDS.maxX = maxX + SEOUL_BOUND_MARGIN;
  SEOUL_BOUNDS.minZ = minZ - SEOUL_BOUND_MARGIN; SEOUL_BOUNDS.maxZ = maxZ + SEOUL_BOUND_MARGIN;
}

/* controls.target(시선 중심)을 서울 경계 밖으로 못 나가게 붙잡는다.
 * target만 클램프하면 카메라 각도가 틀어지므로 카메라도 같은 델타만큼 함께 민다. */
function clampTargetToSeoul(vec) {
  const x = clamp(vec.x, SEOUL_BOUNDS.minX, SEOUL_BOUNDS.maxX);
  const z = clamp(vec.z, SEOUL_BOUNDS.minZ, SEOUL_BOUNDS.maxZ);
  const dx = x - vec.x, dz = z - vec.z;
  if (dx !== 0 || dz !== 0) { vec.x = x; vec.z = z; return { dx, dz }; }
  return null;
}
function clampControlsTarget() {
  const moved = clampTargetToSeoul(controls.target);
  if (moved) { camera.position.x += moved.dx; camera.position.z += moved.dz; }
}

function applyNavMode(mode, { toast = false } = {}) {
  navMode = mode === 'rotate' ? 'rotate' : 'pan';
  const def = NAV_MODE_DEFS[navMode];
  controls.mouseButtons.LEFT = def.mouse;
  controls.touches.ONE = def.touch;
  document.querySelectorAll('#navModeSwitch button').forEach((b) => {
    const on = b.dataset.mode === navMode;
    b.classList.toggle('active', on);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
  if (toast) showToast(navMode === 'pan' ? '이동 모드 — 드래그로 지도를 옮깁니다' : '회전 모드 — 드래그로 지도를 돌립니다');
}

/* Shift(또는 Ctrl/⌘)+드래그는 OrbitControls 가 기본 제공으로 PAN↔ROTATE 를 맞바꾼다.
 * 그래서 이동 모드에서도 Shift+드래그·우클릭 드래그는 항상 회전한다. */

const shared = {
  time: { value: 0 },
  winGlow: { value: 1.55 },
  winColor: { value: new THREE.Color('#ffb45c') },
  winDensity: { value: 0.86 },
  rimColor: { value: new THREE.Color('#ff9c6c') },
  rimStrength: { value: 0.72 },
  roadColor: { value: new THREE.Color('#ffd9b8') },
  parkColor: { value: new THREE.Color('#1f6b5e') },
  gridStrength: { value: 0.30 },
  parkStrength: { value: 0.50 },
};

/* ================================================================== */
/* 3. 하늘 돔 (부드러운 태양 원반 + 후광 + 그라데이션)                   */
/* ================================================================== */
const skyUniforms = {
  uTime: { value: 0 },
  uZenith: { value: new THREE.Color() }, uMid: { value: new THREE.Color() }, uHorizon: { value: new THREE.Color() },
  uLow: { value: new THREE.Color() }, uFlat: { value: new THREE.Color() },
  uSunDir: { value: new THREE.Vector3(-0.86, 0.07, -0.49) },
  uSunDisc: { value: new THREE.Color() }, uSunHalo: { value: new THREE.Color() }, uSunColor: { value: new THREE.Color() },
  uStrength: { value: 1 }, uSunSize: { value: 0.028 }, uSkyOn: { value: 1 },
  uFogColor: { value: new THREE.Color('#cf8d7c') },
};
const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, uniforms: skyUniforms,
  vertexShader: /* glsl */`
    varying vec3 vDir;
    void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */`
    uniform float uTime, uStrength, uSunSize, uSkyOn;
    uniform vec3 uZenith, uMid, uHorizon, uLow, uFlat, uSunDir, uSunDisc, uSunHalo, uSunColor, uFogColor;
    varying vec3 vDir;
    float hash21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float vnoise(vec2 p){
      vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
      float a = hash21(i); float b = hash21(i + vec2(1.0, 0.0));
      float c = hash21(i + vec2(0.0, 1.0)); float d = hash21(i + vec2(1.0, 1.0));
      return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
    }
    float fbm(vec2 p){ float v = 0.0; float a = 0.5; for (int i = 0; i < 4; i++) { v += a * vnoise(p); p = p * 2.03 + vec2(11.7, 5.3); a *= 0.5; } return v; }
    void main() {
      vec3 d = normalize(vDir);
      float h = max(d.y, 0.0);
      vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.17, h));
      col = mix(col, uZenith, smoothstep(0.045, 0.44, h));
      col = mix(col, uLow, exp(-h * 30.0) * 0.42);

      vec3 L = normalize(uSunDir);
      float az = dot(normalize(vec3(d.x, 0.0001, d.z)), normalize(vec3(L.x, 0.0001, L.z)));
      float azGlow = pow(max(az, 0.0), 4.0);
      col += uSunHalo * azGlow * exp(-h * 9.0) * 0.22 * uStrength;

      // 부드러운 태양 원반 + 방사형 후광
      float ang = acos(clamp(dot(d, L), -1.0, 1.0));
      float disc = 1.0 - smoothstep(uSunSize * 0.45, uSunSize * 1.55, ang);
      float core = 1.0 - smoothstep(0.0, uSunSize * 0.55, ang);
      float cd = max(dot(d, L), 0.0);
      float halo = pow(cd, 700.0) * 0.40 + pow(cd, 110.0) * 0.39 + pow(cd, 22.0) * 0.24 + pow(cd, 4.0) * 0.09;
      col += uSunDisc * disc * 0.86 * uStrength;
      col += vec3(1.0, 0.90, 0.72) * core * 0.20 * uStrength;
      col += uSunHalo * halo * uStrength;
      col += uSunHalo * exp(-ang * 11.0) * 0.18 * uStrength;

      // 수평선 잔구름
      vec2 cuv = d.xz / (d.y + 0.20) * 0.46 + vec2(uTime * 0.002, 0.0);
      float cl = fbm(cuv * 1.2 + vec2(3.1, 1.7));
      float band = smoothstep(0.015, 0.09, d.y) * (1.0 - smoothstep(0.28, 0.65, d.y));
      vec3 cloudCol = mix(uHorizon, uSunHalo, 0.30 + 0.45 * azGlow);
      col = mix(col, cloudCol * 1.02, smoothstep(0.60, 0.88, cl) * band * 0.34);

      // 지평선: 안개색과 완전히 이어져 지면 경계가 사라짐
      col = mix(uFogColor, col, smoothstep(-0.004, 0.055, d.y));
      col = mix(uFlat, col, clamp(uSkyOn, 0.0, 1.0));
      gl_FragColor = vec4(col, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
});
const skyMesh = new THREE.Mesh(new THREE.SphereGeometry(190000, 48, 24), skyMat);
skyMesh.frustumCulled = false;
skyMesh.renderOrder = -100;
scene.add(skyMesh);

/* ================================================================== */
/* 4. 조명                                                             */
/* ================================================================== */
const hemiLight = new THREE.HemisphereLight('#ff9b78', '#121731', 0.62);
scene.add(hemiLight);
const ambientLight = new THREE.AmbientLight('#4a5cb4', 0.55);
scene.add(ambientLight);
const sunLight = new THREE.DirectionalLight('#ff9b60', 2.55);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.left = -22500;
sunLight.shadow.camera.right = 22500;
sunLight.shadow.camera.top = 22500;
sunLight.shadow.camera.bottom = -22500;
sunLight.shadow.camera.near = 1000;
sunLight.shadow.camera.far = 70000;
sunLight.shadow.bias = -0.00035;
sunLight.shadow.normalBias = 42;
sunLight.target.position.set(0, 0, 1500);
scene.add(sunLight);
scene.add(sunLight.target);

/* ================================================================== */
/* 5. 월드: 무한 지면 · 한강 · 다리 · 자치구 2단 플레이트 · 빌딩         */
/* ================================================================== */
const groundMat = new THREE.MeshStandardMaterial({ color: '#10152e', roughness: 0.96, metalness: 0.02 });
const groundMesh = new THREE.Mesh(new THREE.CircleGeometry(170000, 72), groundMat);
groundMesh.rotation.x = -Math.PI / 2;
groundMesh.position.y = -18;
groundMesh.receiveShadow = false;
scene.add(groundMesh);

/* --- 공용 창문 셰이더 소재 --- */
function makeWindowMaterial({ color, cellU, cellV, far0 = 2600, far1 = 8000, roughness = 0.72, metalness = 0.18 }) {
  const m = new THREE.MeshStandardMaterial({ color, roughness, metalness });
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = shared.time;
    shader.uniforms.uWinGlow = shared.winGlow;
    shader.uniforms.uWinColor = shared.winColor;
    shader.uniforms.uWinDensity = shared.winDensity;
    shader.uniforms.uRimColor = shared.rimColor;
    shader.uniforms.uRimStrength = shared.rimStrength;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vWPos;\nvarying vec3 vWNormal;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vWPos = (modelMatrix * instanceMatrix * vec4(position, 1.0)).xyz;
          vWNormal = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
        #else
          vWPos = (modelMatrix * vec4(position, 1.0)).xyz;
          vWNormal = normalize(mat3(modelMatrix) * normal);
        #endif`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vWPos;
        varying vec3 vWNormal;
        uniform float uTime, uWinGlow, uWinDensity, uRimStrength;
        uniform vec3 uWinColor, uRimColor;
        float sHash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        vec3 sN = normalize(vWNormal);
        float sideMask = 1.0 - smoothstep(0.35, 0.8, abs(sN.y));
        float distC = length(cameraPosition - vWPos);
        float farFade = 1.0 - smoothstep(${far0.toFixed(1)}, ${far1.toFixed(1)}, distC);
        if (sideMask > 0.01 && farFade > 0.01) {
          vec2 tang = normalize(vec2(-sN.z, sN.x) + vec2(1e-4));
          float uCoord = dot(vWPos.xz, tang);
          vec2 g = vec2(uCoord / ${cellU.toFixed(2)}, vWPos.y / ${cellV.toFixed(2)});
          vec2 cell = floor(g);
          vec2 f = fract(g);
          float frame = step(0.18, f.x) * step(f.x, 0.82) * step(0.26, f.y) * step(f.y, 0.74);
          float aa = clamp(1.3 - max(fwidth(g.x), fwidth(g.y)) * 1.2, 0.0, 1.0);
          float h = sHash(cell);
          float lit = step(1.0 - clamp(uWinDensity, 0.0, 1.2) * 0.45, fract(h * 7.31 + 0.17));
          float flick = 0.88 + 0.12 * sin(uTime * 1.5 + h * 45.0);
          vec3 wc = mix(uWinColor, vec3(1.0, 0.95, 0.84), fract(h * 3.7));
          totalEmissiveRadiance += wc * frame * lit * aa * farFade * sideMask * flick * uWinGlow;
          float rimF = pow(1.0 - max(dot(normalize(cameraPosition - vWPos), sN), 0.0), 3.0);
          totalEmissiveRadiance += uRimColor * rimF * sideMask * uRimStrength * 0.35;
        }`);
  };
  m.customProgramCacheKey = () => `ai-seoul-win-${cellU}-${cellV}-${far0}-${far1}`;
  return m;
}

/* 건물 전용 재질 — 원거리에서도 읽히는 발광 창문 + 블록 단위 불빛 */
function makeBuildingMaterial() {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.86, metalness: 0.04 });
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = shared.time;
    shader.uniforms.uWinGlow = shared.winGlow;
    shader.uniforms.uWinColor = shared.winColor;
    shader.uniforms.uWinDensity = shared.winDensity;
    shader.uniforms.uRimColor = shared.rimColor;
    shader.uniforms.uRimStrength = shared.rimStrength;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vWPos;\nvarying vec3 vWNormal;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vWPos = (modelMatrix * instanceMatrix * vec4(position, 1.0)).xyz;
        vWNormal = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vWPos;
        varying vec3 vWNormal;
        uniform float uTime, uWinGlow, uWinDensity, uRimStrength;
        uniform vec3 uWinColor, uRimColor;
        float sHash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        vec3 sN = normalize(vWNormal);
        float sideMask = 1.0 - smoothstep(0.35, 0.8, abs(sN.y));
        if (sideMask > 0.01) {
          vec3 instCol = diffuseColor.rgb;
          float rnd = fract(dot(instCol, vec3(37.1, 19.3, 23.7)) * 13.0);
          float litB = smoothstep(0.40, 0.72, rnd + 0.08 * sin(uTime * 0.7 + rnd * 31.0));
          vec3 warm = mix(uWinColor, vec3(1.0, 0.70, 0.36), fract(rnd * 3.7));
          // 멀리서도 읽히는 빌딩 블록 불빛 (은은하게)
          totalEmissiveRadiance += warm * litB * sideMask * uWinGlow * 0.045;
          // 창문 격자 (큰 셀 + 거리 완화 AA)
          vec2 tang = normalize(vec2(-sN.z, sN.x) + vec2(1e-4));
          float uCoord = dot(vWPos.xz, tang);
          vec2 g = vec2(uCoord / 17.0, vWPos.y / 8.6);
          vec2 cell = floor(g);
          vec2 f = fract(g);
          float frame = step(0.22, f.x) * step(f.x, 0.82) * step(0.28, f.y) * step(f.y, 0.74);
          float aa = clamp(1.9 - max(fwidth(g.x), fwidth(g.y)) * 1.35, 0.0, 1.0);
          float farFade = 1.0 - smoothstep(15000.0, 36000.0, length(cameraPosition - vWPos));
          float h = sHash(cell + vec2(rnd * 17.0, rnd * 5.0));
          float lit = step(1.0 - clamp(uWinDensity, 0.0, 1.2) * 0.34, fract(h * 7.31 + 0.17));
          float flick = 0.88 + 0.12 * sin(uTime * 1.4 + h * 45.0);
          totalEmissiveRadiance += warm * frame * lit * aa * farFade * sideMask * flick * uWinGlow * (0.14 + 0.58 * litB);
          float rimF = pow(1.0 - max(dot(normalize(cameraPosition - vWPos), sN), 0.0), 3.0);
          totalEmissiveRadiance += uRimColor * rimF * sideMask * uRimStrength * 0.28;
        }
        // 지붕 상면 — 낮은 노을빛에서도 검게 죽지 않게 구 틴트 기준으로 부드럽게 들뜨다
        float topMask = smoothstep(0.55, 0.9, sN.y);
        if (topMask > 0.01) {
          vec3 roofTone = diffuseColor.rgb * 0.95 + vec3(0.058, 0.045, 0.032);
          totalEmissiveRadiance += roofTone * topMask;
        }`);
  };
  m.customProgramCacheKey = () => 'ai-seoul-building-v1';
  return m;
}

/* --- 한강 강변 라인 · 다리 --- */
const riverRimMat = new THREE.LineBasicMaterial({ color: '#ffcf9c', transparent: true, opacity: 0.55, depthWrite: false });
const bridgeDeckMat = new THREE.MeshStandardMaterial({ color: '#262e56', roughness: 0.65, metalness: 0.25 });
const bridgeLightMat = new THREE.MeshBasicMaterial({ color: '#ffcf9c', transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, depthWrite: false });
const bridgeRoot = new THREE.Group();
scene.add(bridgeRoot);
const riverBankLines = [];
let riverWorldPts = null; // [{x,z,hw}] for bridges

const BRIDGES = [
  ['잠실대교', 37.5238, 127.0894], ['올림픽대교', 37.5231, 127.0797], ['청담대교', 37.5243, 127.0674],
  ['영동대교', 37.5312, 127.0540], ['성수대교', 37.5360, 127.0390], ['동호대교', 37.5375, 127.0230],
  ['한남대교', 37.5240, 127.0090], ['반포대교', 37.5140, 126.9955], ['동작대교', 37.5113, 126.9819],
  ['한강대교', 37.5145, 126.9640], ['원효대교', 37.5223, 126.9482], ['마포대교', 37.5347, 126.9351],
  ['서강대교', 37.5377, 126.9238], ['양화대교', 37.5393, 126.9112], ['성산대교', 37.5551, 126.8853],
  ['가양대교', 37.5675, 126.8660], ['방화대교', 37.5910, 126.8130],
];

/*--- 한강 물결 셰이더 ---*/
const waterUniforms = {
  uTime: { value: 0 }, uCamPos: { value: new THREE.Vector3() },
  uWaveAmp: { value: 1 }, uFresnel: { value: 1 }, uGlint: { value: 1 },
  uFogDensity: { value: 0.000022 },
  uSunDir: { value: new THREE.Vector3() }, uSunColor: { value: new THREE.Color('#ffb36c') },
  uDeep: { value: new THREE.Color('#0c1230') }, uMid: { value: new THREE.Color('#3a2a5c') },
  uSkyZenith: { value: new THREE.Color('#070b26') }, uSkyMid: { value: new THREE.Color('#2a2260') }, uSkyHorizon: { value: new THREE.Color('#ff8c66') },
  uFogColor: { value: new THREE.Color('#cf8d7c') },
};
const waterMat = new THREE.ShaderMaterial({
  uniforms: waterUniforms, transparent: false, depthWrite: true, side: THREE.DoubleSide,
  vertexShader: /* glsl */`
    uniform float uTime, uWaveAmp;
    varying vec3 vWPos;
    void main() {
      vec4 base = modelMatrix * vec4(position, 1.0);
      vec3 p = base.xyz;
      float k1 = 6.28318 / 620.0;
      p.y += sin(k1 * (p.x * 0.94 + p.z * 0.34) - sqrt(9.8 * k1) * uTime) * 1.0 * uWaveAmp;
      float k2 = 6.28318 / 380.0;
      p.y += sin(k2 * (p.x * 0.56 - p.z * 0.83) - sqrt(9.8 * k2) * uTime) * 0.55 * uWaveAmp;
      vWPos = p;
      gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
    }`,
  fragmentShader: /* glsl */`
    uniform float uTime, uWaveAmp, uFresnel, uGlint, uFogDensity;
    uniform vec3 uCamPos, uSunDir, uSunColor, uDeep, uMid, uSkyZenith, uSkyMid, uSkyHorizon, uFogColor;
    varying vec3 vWPos;
    float hash21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float vnoise(vec2 p){
      vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
      float a = hash21(i); float b = hash21(i + vec2(1.0, 0.0));
      float c = hash21(i + vec2(0.0, 1.0)); float d = hash21(i + vec2(1.0, 1.0));
      return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
    }
    void main() {
      vec2 xz = vWPos.xz;
      vec3 L = normalize(uSunDir);
      float distC = length(vWPos - uCamPos);
      float nearK = 1.0 - smoothstep(3500.0, 11000.0, distC);

      // 거스트너 방향성 파도 4겹 → 해석적 노멀
      vec2 D[4];
      D[0] = normalize(vec2(0.94, 0.34)); D[1] = normalize(vec2(0.58, -0.81));
      D[2] = normalize(vec2(-0.42, 0.91)); D[3] = normalize(vec2(0.86, 0.50));
      float k[4]; k[0] = 6.28318 / 150.0; k[1] = 6.28318 / 84.0; k[2] = 6.28318 / 44.0; k[3] = 6.28318 / 22.0;
      float A[4]; A[0] = 1.35; A[1] = 0.72; A[2] = 0.30; A[3] = 0.10;
      vec2 slope = vec2(0.0);
      for (int i = 0; i < 4; i++) {
        float ph = k[i] * dot(D[i], xz) - sqrt(9.8 * k[i]) * uTime;
        slope += D[i] * (A[i] * k[i] * cos(ph));
      }
      slope *= mix(0.32, 1.0, nearK);
      slope += vec2(0.62, 0.31) * (0.050 * cos(xz.x * 0.62 + xz.y * 0.31 + uTime * 1.8)) * nearK;
      slope += vec2(0.37, -0.58) * (0.038 * cos(xz.x * 0.37 - xz.y * 0.58 - uTime * 1.3)) * nearK;

      vec3 N = normalize(vec3(-slope.x * uWaveAmp, 1.0, -slope.y * uWaveAmp));
      vec3 V = normalize(uCamPos - vWPos);
      float ndv = clamp(dot(N, V), 0.0, 1.0);
      float fres = 0.02 + 0.98 * pow(1.0 - ndv, 5.0);
      float ndl = max(dot(N, L), 0.0);

      vec3 body = mix(uDeep, uMid, 0.20 + 0.30 * ndl);
      vec3 R = reflect(-V, N);
      float ry = clamp(R.y, 0.0, 1.0);
      vec3 skyCol = mix(uSkyHorizon * 0.64, uSkyMid, smoothstep(0.0, 0.22, ry));
      skyCol = mix(skyCol, uSkyZenith, smoothstep(0.08, 0.58, ry));
      float sd = max(dot(R, L), 0.0);
      skyCol += uSunColor * (pow(sd, 260.0) * 0.35 + pow(sd, 22.0) * 0.10);
      float refl = clamp(fres * 0.76 + 0.04, 0.0, 0.52) * uFresnel;
      vec3 col = mix(body, skyCol, refl);

      float sparkA = vnoise(xz * vec2(0.026, 0.040) + vec2(uTime * 0.16, -uTime * 0.10));
      float sparkB = vnoise(xz * vec2(0.062, 0.086) - vec2(uTime * 0.26, uTime * 0.16));

      // 잔물결 반짝임 (미세)
      vec3 H = normalize(L + V);
      float nh = max(dot(N, H), 0.0);
      float facet = (pow(nh, 110.0) * 0.32 + pow(nh, 440.0) * 0.55) * (0.40 + 0.9 * sparkB);
      col += uSunColor * facet * uGlint;

      // 윤슬 — 태양 방위각 아래로 일렁이는 부드러운 금빛 물결 띠 (끊김 없는 반짝임)
      vec2 Lh = normalize(L.xz + vec2(1e-5));
      vec2 toP = vWPos.xz - uCamPos.xz;
      float fwd = dot(toP, Lh);
      float lat = abs(toP.x * Lh.y - toP.y * Lh.x);
      float ang = atan(lat, max(fwd, 1.0));
      float path = exp(-pow(ang / 0.055, 2.0)) * smoothstep(0.0, 200.0, fwd);
      float bandPhase = fwd * 0.078 + (sparkA - 0.5) * 4.6 + sin(xz.x * 0.011 + xz.y * 0.007) * 2.6 + uTime * 0.85;
      float band = smoothstep(0.40, 0.95, 0.5 + 0.5 * sin(bandPhase));
      float patchy = 0.22 + 0.78 * smoothstep(0.22, 0.80, sparkB);
      float glintPath = path * (0.04 + 0.96 * band * patchy);
      float nearFade = 1.0 - smoothstep(3000.0, 6500.0, distC) * 0.25;

      // 대기 안개
      float ff = 1.0 - exp(-uFogDensity * uFogDensity * distC * distC);
      col = mix(col, uFogColor, clamp(ff, 0.0, 1.0));
      vec3 gold = vec3(1.0, 0.50, 0.14);
      col += gold * glintPath * 0.62 * nearFade * uGlint * (1.0 - 0.18 * clamp(ff, 0.0, 1.0));

      gl_FragColor = vec4(col, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
});
const waterMesh = new THREE.Mesh(new THREE.BufferGeometry(), waterMat);
waterMesh.renderOrder = 2;
waterMesh.frustumCulled = false;
scene.add(waterMesh);

/* --- 자치구 메시 --- */
const districtRoot = new THREE.Group();
scene.add(districtRoot);
const PLATE_BASE_H = 14;
const districts = [];
const districtByKey = new Map();
const districtByName = new Map();
const districtHitMeshes = [];
const guLabels = [];
let guLabelsByKey = new Map();

const plateBaseMat = new THREE.MeshStandardMaterial({ color: '#182042', roughness: 0.92, metalness: 0.02 });

/* 자치구 경계 라인 — 픽셀 단위 굵기를 유지하는 LineSegments2(LineMaterial) */
function makeDistrictEdgeMaterial() {
  const m = new LineMaterial({ color: 0x9db4ff, linewidth: 1.6, transparent: true, opacity: 0.42, depthWrite: false });
  m.resolution.set(window.innerWidth, window.innerHeight);
  return m;
}
function makeDistrictOutline(edgesGeo, mat) {
  const line = new LineSegments2(new LineSegmentsGeometry().fromEdgesGeometry(edgesGeo), mat);
  line.renderOrder = 4;
  line.frustumCulled = false;
  return line;
}

function ringCentroid(ring) {
  let a = 0, cx = 0, cz = 0;
  for (let i = 0; i < ring.length - 1; i++) {
    const x1 = ring[i][0], z1 = ring[i][1], x2 = ring[i + 1][0], z2 = ring[i + 1][1];
    const f = x1 * z2 - x2 * z1; a += f; cx += (x1 + x2) * f; cz += (z1 + z2) * f;
  }
  a *= 0.5;
  if (Math.abs(a) < 1e-6) { let sx = 0, sz = 0; ring.forEach((p) => { sx += p[0]; sz += p[1]; }); return [sx / ring.length, sz / ring.length]; }
  return [cx / (6 * a), cz / (6 * a)];
}
function ringArea(ring) {
  let a = 0;
  for (let i = 0; i < ring.length - 1; i++) a += ring[i][0] * ring[i + 1][1] - ring[i + 1][0] * ring[i][1];
  return Math.abs(a * 0.5);
}
function pointInRing(x, z, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0], zi = ring[i][1], xj = ring[j][0], zj = ring[j][1];
    if (((zi > z) !== (zj > z)) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

function buildDistricts(geojson) {
  for (const f of geojson.features) {
    const p = f.properties;
    const polysRaw = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
    // 월드 좌표 폴리곤으로 변환
    const polyWorld = polysRaw.map((poly) => ({
      outer: poly[0].map((c) => project(c[0], c[1])),
      holes: poly.slice(1).map((h) => h.map((c) => project(c[0], c[1]))),
    })).filter((poly) => poly.outer.length > 3);
    if (!polyWorld.length) continue;

    function makeShapes(inset) {
      const shapes = [];
      for (const poly of polyWorld) {
        const [cx, cz] = ringCentroid(poly.outer);
        const tr = (pt) => [cx + (pt[0] - cx) * inset, cz + (pt[1] - cz) * inset];
        const shape = new THREE.Shape();
        poly.outer.forEach((pt, i) => { const [x, z] = tr(pt); if (i === 0) shape.moveTo(x, -z); else shape.lineTo(x, -z); });
        for (const hole of poly.holes) {
          const hp = new THREE.Path();
          hole.forEach((pt, i) => { const [x, z] = tr(pt); if (i === 0) hp.moveTo(x, -z); else hp.lineTo(x, -z); });
          shape.holes.push(hp);
        }
        shapes.push(shape);
      }
      return shapes;
    }

    // 1단: 낮은 베이스 플리츠 (14m) — 구별 틴트를 위해 구마다 재질을 복제한다
    const baseGeo = new THREE.ExtrudeGeometry(makeShapes(1.0), { depth: 1, bevelEnabled: false, steps: 1, curveSegments: 1 });
    baseGeo.rotateX(-Math.PI / 2);
    const baseMat = plateBaseMat.clone();
    const baseMesh = new THREE.Mesh(baseGeo, baseMat);
    baseMesh.scale.y = PLATE_BASE_H;
    baseMesh.castShadow = true;
    baseMesh.receiveShadow = false;
    baseMesh.userData.districtKey = p.key;
    districtRoot.add(baseMesh);

    // 2단: 데이터 플레이트 (살짝 인셋 + 데이터 높이)
    const upperGeo = new THREE.ExtrudeGeometry(makeShapes(0.955), { depth: 1, bevelEnabled: false, steps: 1, curveSegments: 1 });
    upperGeo.rotateX(-Math.PI / 2);
    const roofMat = new THREE.MeshStandardMaterial({ color: '#2c3562', roughness: 0.9, metalness: 0.02 });
    /* 자치구 상판 = 도시 지도 — 간선·대각선 도로망, 골목 격자, 실제 위치의 대표 공원, 미세 블록 톤 */
    roofMat.onBeforeCompile = (shader) => {
      shader.uniforms.uRoadColor = shared.roadColor;
      shader.uniforms.uParkColor = shared.parkColor;
      shader.uniforms.uGridStrength = shared.gridStrength;
      shader.uniforms.uParkStrength = shared.parkStrength;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>\nvarying vec3 vRoofWPos;`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>\nvRoofWPos = (modelMatrix * vec4(position, 1.0)).xyz;`);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>
          varying vec3 vRoofWPos;
          uniform vec3 uRoadColor, uParkColor;
          uniform float uGridStrength, uParkStrength;
          float rHash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
          float rLine(float v, float period, float w) {
            float m = abs(mod(v + period * 0.5, period) - period * 0.5);
            return 1.0 - smoothstep(w, w + 18.0, m);
          }
          float rPark(vec2 p, vec2 c, vec2 r) {
            vec2 d = (p - c) / r;
            return 1.0 - smoothstep(0.80, 1.05, dot(d, d));
          }`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          {
            vec2 p = vRoofWPos.xz;
            float distC = length(cameraPosition - vRoofWPos);
            float nearFade = 1.0 - smoothstep(2600.0, 15000.0, distC);
            float farFade = 1.0 - smoothstep(38000.0, 62000.0, distC);
            float major = max(rLine(p.x, 1450.0, 24.0), rLine(p.y, 1450.0, 24.0));
            vec2 q = mat2(0.82, -0.57, 0.57, 0.82) * p;
            float diag = rLine(q.x, 2250.0, 17.0);
            float minor = max(rLine(p.x, 272.0, 5.0), rLine(p.y, 272.0, 5.0));
            float road = clamp(major * 0.95 + diag * 0.62 + minor * 0.32 * nearFade, 0.0, 1.0);
            float parks = 0.0;
            parks = max(parks, rPark(p, vec2(865.0, 1669.0), vec2(760.0, 760.0)));      // 남산
            parks = max(parks, rPark(p, vec2(-124.0, -1382.0), vec2(330.0, 470.0)));    // 경복궁
            parks = max(parks, rPark(p, vec2(1112.0, -1293.0), vec2(420.0, 480.0)));    // 창덕궁·종묘
            parks = max(parks, rPark(p, vec2(5524.0, 2421.0), vec2(460.0, 390.0)));     // 서울숲
            parks = max(parks, rPark(p, vec2(8259.0, 5118.0), vec2(560.0, 480.0)));     // 올림픽공원
            parks = max(parks, rPark(p, vec2(-9741.0, -520.0), vec2(600.0, 520.0)));    // 월드컵공원
            parks = max(parks, rPark(p, vec2(-4977.0, 7992.0), vec2(260.0, 250.0)));    // 보라매공원
            parks = max(parks, rPark(p, vec2(8436.0, 2244.0), vec2(430.0, 370.0)));     // 어린이대공원
            parks = max(parks, rPark(p, vec2(-4447.0, 4565.0), vec2(360.0, 620.0)));    // 여의도공원
            parks = max(parks, rPark(p, vec2(10994.0, 6334.0), vec2(420.0, 330.0)));    // 석촌호수
            float blk = rHash(floor(p / 205.0));
            totalEmissiveRadiance += (uRoadColor * road * uGridStrength + uParkColor * parks * uParkStrength) * farFade;
            totalEmissiveRadiance += diffuseColor.rgb * (blk - 0.5) * 0.16 * nearFade;
            float lane = road * major * (0.5 + 0.5 * step(0.5, fract((p.x + p.y) / 46.0)));
            totalEmissiveRadiance += uRoadColor * lane * 0.10 * uGridStrength * nearFade;
          }`);
    };
    roofMat.customProgramCacheKey = () => 'ai-seoul-roof-v1';
    const wallMat = makeWindowMaterial({ color: '#1d2446', cellU: 26, cellV: 15, far0: 3500, far1: 9500, roughness: 0.9, metalness: 0.02 });
    const upperMesh = new THREE.Mesh(upperGeo, [roofMat, wallMat]);
    upperMesh.position.y = PLATE_BASE_H;
    upperMesh.scale.y = 12;
    upperMesh.castShadow = true;
    upperMesh.receiveShadow = false;
    upperMesh.userData.districtKey = p.key;
    districtRoot.add(upperMesh);

    const edgeMat = makeDistrictEdgeMaterial();
    const edgeLines = makeDistrictOutline(new THREE.EdgesGeometry(upperGeo, 25), edgeMat);
    upperMesh.add(edgeLines);
    const baseEdgeLines = makeDistrictOutline(new THREE.EdgesGeometry(baseGeo, 25), edgeMat);
    baseMesh.add(baseEdgeLines);

    districtHitMeshes.push(baseMesh, upperMesh);

    const [cx, cz] = project(p.centroid[0], p.centroid[1]);
    const d = {
      key: p.key, name: p.name, name_eng: p.name_eng,
      baseMesh, baseMat, upperMesh, roofMat, wallMat, edgeMat, edgeLines, baseEdgeLines, x: cx, z: cz, mappedNow: false,
      polyWorld, curH: 12, targetH: 12, topY: PLATE_BASE_H + 12,
      area: polyWorld.reduce((s, poly) => s + ringArea(poly.outer) - poly.holes.reduce((h, r) => h + ringArea(r), 0), 0),
      tintIndex: 0, buildingMesh: null, buildingData: null,
    };
    districts.push(d);
    districtByKey.set(d.key, d);
    districtByName.set(d.name, d);
  }
  assignDistrictTints();
  buildDistrictLabels();
  setSeoulBoundsFromDistricts();
}

/* 인접 구(경계 정점 공유)가 서로 다른 색이 되도록 5색 균형 그리디 채색 */
function assignDistrictTints() {
  const CELL = 30;
  const keysets = new Map();
  for (const d of districts) {
    const set = new Set();
    for (const poly of d.polyWorld) {
      for (const ring of [poly.outer, ...poly.holes]) {
        for (const [x, z] of ring) set.add(`${Math.round(x / CELL)},${Math.round(z / CELL)}`);
      }
    }
    keysets.set(d.key, set);
  }
  const adj = new Map(districts.map((d) => [d.key, new Set()]));
  for (let i = 0; i < districts.length; i++) {
    for (let j = i + 1; j < districts.length; j++) {
      const a = keysets.get(districts[i].key), b = keysets.get(districts[j].key);
      let touch = false;
      for (const k of a) if (b.has(k)) { touch = true; break; }
      if (touch) { adj.get(districts[i].key).add(districts[j].key); adj.get(districts[j].key).add(districts[i].key); }
    }
  }
  const order = [...districts].sort((a, b) => (adj.get(b.key).size - adj.get(a.key).size) || (b.area - a.area) || a.key.localeCompare(b.key));
  const colorOf = new Map();
  const counts = [0, 0, 0, 0, 0];
  for (const d of order) {
    const used = new Set();
    for (const k of adj.get(d.key)) { const c = colorOf.get(k); if (c != null) used.add(c); }
    const feas = [0, 1, 2, 3, 4].filter((c) => !used.has(c));
    let best = feas[0];
    for (const c of feas) if (counts[c] < counts[best]) best = c;
    colorOf.set(d.key, best);
    counts[best]++;
  }
  for (const d of districts) d.tintIndex = colorOf.get(d.key) ?? 0;
}

/* 25개 자치구 지도 타이포그래피 라벨 (개요 줌 → 짧은 이름 / 확대·호버 → 전체 구 이름) */
function buildDistrictLabels() {
  const root = $('#district-labels');
  if (!root) return;
  root.innerHTML = '';
  guLabels.length = 0;
  guLabelsByKey = new Map();
  for (const d of districts) {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'gu-label';
    el.dataset.key = d.key;
    el.setAttribute('aria-label', `${d.name} — 지도에서 보기`);
    el.title = `${d.name} 보기`;
    const short = d.name.replace(/구$/, '');
    el.textContent = short;
    el.addEventListener('click', (e) => { e.stopPropagation(); stopTour(true); selectDistrict(d); });
    root.appendChild(el);
    const L = { d, el, short, full: d.name, shown: short, fullMode: false, first: true };
    guLabels.push(L);
    guLabelsByKey.set(d.key, L);
  }
}

/* --- 절차적 도시 블록 (InstancedMesh) --- */
const buildingBoxGeo = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
const buildingMat = makeBuildingMaterial();

const CORE_BOOST = {
  '강남구': 1.32, '서초구': 1.14, '종로구': 1.20, '중구': 1.20, '영등포구': 1.24, '송파구': 1.20,
  '마포구': 1.06, '용산구': 1.10, '성동구': 1.04, '강서구': 0.98, '양천구': 0.94, '광진구': 0.94,
  '동작구': 0.90, '관악구': 0.92, '노원구': 0.90, '서대문구': 0.92, '성북구': 0.88, '은평구': 0.86,
  '구로구': 0.90, '금천구': 0.94, '강동구': 0.88, '중랑구': 0.82, '동대문구': 0.90, '강북구': 0.80, '도봉구': 0.78,
};

function buildCityBuildings() {
  for (const d of districts) {
    const rng = mulberry32(hashStr('seoul-' + d.key));
    const core = CORE_BOOST[d.name] || 0.9;
    const cell = core > 1.08 ? 205 : (core > 0.94 ? 220 : 240);
    const polys = d.polyWorld;
    const bbox = { minX: Infinity, maxX: -Infinity, minZ: Infinity, maxZ: -Infinity };
    for (const poly of polys) for (const [x, z] of poly.outer) {
      if (x < bbox.minX) bbox.minX = x; if (x > bbox.maxX) bbox.maxX = x;
      if (z < bbox.minZ) bbox.minZ = z; if (z > bbox.maxZ) bbox.maxZ = z;
    }
    // 핫스팟(중심 + 주변 4곳) — 도심 밀집도 가중
    const hotspots = [{ x: d.x, z: d.z, r: 1200 }];
    for (let i = 0; i < 4; i++) {
      hotspots.push({
        x: d.x + (rng() - 0.5) * (bbox.maxX - bbox.minX) * 0.72,
        z: d.z + (rng() - 0.5) * (bbox.maxZ - bbox.minZ) * 0.72,
        r: 800 + rng() * 700,
      });
    }
    const insideDistrict = (x, z) => {
      for (const poly of polys) {
        if (!pointInRing(x, z, poly.outer)) continue;
        let inHole = false;
        for (const h of poly.holes) if (pointInRing(x, z, h)) { inHole = true; break; }
        return !inHole;
      }
      return false;
    };
    const lowPlaced = [], towerPlaced = [];
    const jitter = cell * 0.085;
    for (let gx = bbox.minX + cell * 0.5; gx < bbox.maxX; gx += cell) {
      for (let gz = bbox.minZ + cell * 0.5; gz < bbox.maxZ; gz += cell) {
        const cx = gx + (rng() - 0.5) * 2 * jitter;
        const cz = gz + (rng() - 0.5) * 2 * jitter;
        if (!insideDistrict(cx, cz)) continue;
        // 밀집 가중치
        let hot = 0;
        for (const hs of hotspots) {
          const dd = (cx - hs.x) ** 2 + (cz - hs.z) ** 2;
          hot = Math.max(hot, Math.exp(-dd / (2 * hs.r * hs.r)));
        }
        const occProb = clamp(0.40 + 0.34 * hot + 0.14 * (core - 0.9), 0.14, 0.90);
        if (rng() > occProb) continue;
        const isTower = rng() < (0.050 * core + 0.022 * hot + (core > 1.05 ? 0.02 : 0));
        const w = isTower ? cell * (0.24 + rng() * 0.10) : cell * (0.50 + rng() * 0.22);
        const dd2 = isTower ? cell * (0.24 + rng() * 0.10) : cell * (0.50 + rng() * 0.22);
        // 4모서리 내부 확인
        let ok = true;
        const hw = w / 2 + 2, hd = dd2 / 2 + 2;
        for (const [lx, lz] of [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]]) {
          if (!insideDistrict(cx + lx, cz + lz)) { ok = false; break; }
        }
        if (!ok) continue;
        let h;
        if (isTower) h = (145 + Math.pow(rng(), 1.55) * 255) * core;
        else h = (18 + Math.pow(rng(), 1.4) * 52) * core * (0.72 + 0.5 * hot);
        const rec = { x: cx, z: cz, w, d: dd2, h, rot: 0, tone: rng(), bright: 0.84 + rng() * 0.32 };
        (isTower ? towerPlaced : lowPlaced).push(rec);
      }
    }
    d.buildingSets = [];
    const palette = THEME_DEFS[state.theme].buildingColors;
    const tintColor = new THREE.Color(THEME_DEFS[state.theme].districtTints[d.tintIndex]);
    const color = new THREE.Color();
    const dummy = new THREE.Object3D();
    const makeSet = (list, castShadow) => {
      if (!list.length) return;
      const mesh = new THREE.InstancedMesh(buildingBoxGeo, buildingMat, list.length);
      for (let i = 0; i < list.length; i++) {
        const b = list[i];
        dummy.position.set(b.x, 0, b.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(b.w, b.h, b.d);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
        color.set(palette[Math.floor(b.tone * palette.length) % palette.length]).multiplyScalar(b.bright);
        color.lerp(tintColor, THEME_DEFS[state.theme].tintMix ?? BUILDING_TINT_MIX);
        mesh.setColorAt(i, color);
      }
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.position.set(0, d.topY, 0);
      mesh.castShadow = castShadow;
      mesh.receiveShadow = castShadow;
      districtRoot.add(mesh);
      d.buildingSets.push({ mesh, data: list });
    };
    makeSet(lowPlaced, false);
    makeSet(towerPlaced, true);
    d.buildingCount = lowPlaced.length + towerPlaced.length;
  }
  applyBuildingTheme(state.theme);
}

const BUILDING_TINT_MIX = 0.45; // 구 건물에도 은은한 구별 틴트를 섞어 지역 경계를 한눈에
function applyBuildingTheme(themeName) {
  const pal = THEME_DEFS[themeName].buildingColors;
  const tints = THEME_DEFS[themeName].districtTints;
  const mix = THEME_DEFS[themeName].tintMix ?? BUILDING_TINT_MIX;
  const color = new THREE.Color();
  for (const d of districts) {
    if (!d.buildingSets) continue;
    const tintColor = new THREE.Color(tints[d.tintIndex % tints.length]);
    for (const set of d.buildingSets) {
      for (let i = 0; i < set.data.length; i++) {
        const b = set.data[i];
        color.set(pal[Math.floor(b.tone * pal.length) % pal.length]).multiplyScalar(b.bright).lerp(tintColor, mix);
        set.mesh.setColorAt(i, color);
      }
      if (set.mesh.instanceColor) set.mesh.instanceColor.needsUpdate = true;
    }
  }
}

/* ================================================================== */
/* 5b. 25개 자치구 절차적 3D 랜드마크 (외부 모델 다운로드 0)               */
/* ================================================================== */
const landmarkRoot = new THREE.Group();
landmarkRoot.name = 'landmarks';
scene.add(landmarkRoot);
const lmGeo = {
  box: buildingBoxGeo,
  cyl: new THREE.CylinderGeometry(1, 1, 1, 12, 1).translate(0, 0.5, 0),
  cyl8: new THREE.CylinderGeometry(1, 1, 1, 8, 1).translate(0, 0.5, 0),
  cone: new THREE.ConeGeometry(1, 1, 12, 1).translate(0, 0.5, 0),
  cone4: new THREE.ConeGeometry(1, 1, 4, 1).translate(0, 0.5, 0).rotateY(Math.PI / 4),
  sphere: new THREE.SphereGeometry(1, 12, 8),
  half: new THREE.SphereGeometry(1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2),
  torus: new THREE.TorusGeometry(1, 0.12, 8, 24).rotateX(Math.PI / 2),
  ring: new THREE.RingGeometry(0.84, 1.0, 40).rotateX(-Math.PI / 2),
};
/* 랜드마크 전용 웜 건축 재질 — 건물 큐브(채러콜·슬레이트)와 구분되는 샴페인골드·테라코타·아이보리 */
const lmMat = {
  glass: new THREE.MeshStandardMaterial({ color: '#f2c48a', emissive: '#9a5a1e', emissiveIntensity: 0.58, roughness: 0.26, metalness: 0.50 }),
  stone: new THREE.MeshStandardMaterial({ color: '#ecd9b8', emissive: '#5c4322', emissiveIntensity: 0.18, roughness: 0.82, metalness: 0.05 }),
  tile: new THREE.MeshStandardMaterial({ color: '#b9573d', emissive: '#5e2112', emissiveIntensity: 0.36, roughness: 0.60, metalness: 0.12 }),
  metal: new THREE.MeshStandardMaterial({ color: '#e8bb80', emissive: '#8a5a22', emissiveIntensity: 0.42, roughness: 0.28, metalness: 0.72 }),
  gold: new THREE.MeshStandardMaterial({ color: '#ffe0a0', emissive: '#d18a24', emissiveIntensity: 0.85, roughness: 0.30, metalness: 0.55 }),
  green: new THREE.MeshStandardMaterial({ color: '#6b7d4a', emissive: '#2e3a1a', emissiveIntensity: 0.22, roughness: 0.88, metalness: 0.02 }),
  trim: new THREE.MeshStandardMaterial({ color: '#ffe6b4', emissive: '#ffb24a', emissiveIntensity: 0.92, roughness: 0.35, metalness: 0.42 }),
  glow: new THREE.MeshBasicMaterial({ color: '#ffd28a', transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
};
for (const m of Object.values(lmMat)) { if (m.emissive) m.userData.baseEmissive = m.emissiveIntensity; }
/* 아이코닉 실루엣(궁궐·DDP·타워·코엑스 등)은 살짝 키우고 바닥에 샴페인 골드 링을 두른다. */
const LM_KIND_SCALE = {
  palace: 1.14, gate: 1.20, fortgate: 1.18, ddp: 1.24, cityhall: 1.14, tv: 1.16, tower: 1.0,
  museum: 1.14, boxhall: 1.12, stepped: 1.04, goldprism: 1.06, dome: 1.10, ring: 1.08, soccer: 1.08,
  coneHall: 1.22, twin: 1.04, cluster: 1.04, pavilion: 1.30, hanok: 1.22, hut: 1.32, beacon: 1.30,
  manor: 1.18, spire: 1.18, market: 1.08, islands: 1.20, gateSculpture: 1.22, wall: 1.16, greenhouse: 1.12,
  park: 1.04, rock: 0.78,
};
const LM_RING_RADIUS = {
  palace: 122, gate: 70, fortgate: 66, ddp: 112, cityhall: 86, tv: 100, tower: 64, museum: 130,
  boxhall: 140, stepped: 80, goldprism: 62, dome: 94, ring: 122, soccer: 128, coneHall: 90, twin: 96,
};
function lmAdd(g, geo, mat, x, y, z, sx, sy, sz, ry = 0, rz = 0) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.y = ry; m.rotation.z = rz;
  m.castShadow = false; m.receiveShadow = false; g.add(m); return m;
}
const LANDMARK_SPECS = [
  { gu: '종로구', lon: 126.9770, lat: 37.5788, k: 'palace' },      // 경복궁 근정전
  { gu: '종로구', lon: 126.9769, lat: 37.5759, k: 'gate' },        // 광화문
  { gu: '종로구', lon: 126.9815, lat: 37.5925, k: 'rock', s: 1.15 }, // 북악산
  { gu: '중구', lon: 127.0095, lat: 37.5665, k: 'ddp' },           // DDP
  { gu: '중구', lon: 126.9752, lat: 37.5600, k: 'gate', s: 0.85 }, // 숭례문
  { gu: '중구', lon: 126.9779, lat: 37.5663, k: 'cityhall' },      // 서울시청
  { gu: '용산구', lon: 126.9882, lat: 37.5512, k: 'tv', shadow: true }, // N서울타워
  { gu: '용산구', lon: 126.9805, lat: 37.5240, k: 'museum' },      // 국립중앙박물관
  { gu: '송파구', lon: 127.1025, lat: 37.5126, k: 'tower', s: 1.16, shadow: true }, // 롯데월드타워
  { gu: '송파구', lon: 127.0719, lat: 37.5157, k: 'ring' },        // 잠실주경기장
  { gu: '영등포구', lon: 126.9400, lat: 37.5196, k: 'goldprism' }, // 63빌딩
  { gu: '영등포구', lon: 126.9141, lat: 37.5318, k: 'dome', s: 0.85 }, // 국회의사당
  { gu: '강남구', lon: 127.0617, lat: 37.5116, k: 'stepped', shadow: true }, // 트레이드타워
  { gu: '강남구', lon: 127.0590, lat: 37.5115, k: 'boxhall' },     // 코엑스
  { gu: '서초구', lon: 127.0135, lat: 37.4804, k: 'coneHall' },    // 예술의전당
  { gu: '서초구', lon: 126.9945, lat: 37.5120, k: 'islands' },     // 세빛섬
  { gu: '마포구', lon: 126.8973, lat: 37.5683, k: 'soccer' },      // 서울월드컵경기장
  { gu: '마포구', lon: 126.8895, lat: 37.5775, k: 'cluster', s: 0.8 }, // 상암 DMC
  { gu: '성동구', lon: 127.0410, lat: 37.5444, k: 'park' },        // 서울숲
  { gu: '성동구', lon: 127.0390, lat: 37.5345, k: 'twin' },        // 아크로서울포레스트·트리마제
  { gu: '구로구', lon: 126.8652, lat: 37.4981, k: 'dome' },        // 고척스카이돔
  { gu: '강서구', lon: 126.8320, lat: 37.5680, k: 'greenhouse' },  // 서울식물원 마곡 온실
  { gu: '관악구', lon: 126.9527, lat: 37.4655, k: 'gateSculpture' }, // 서울대 정문 샤
  { gu: '동대문구', lon: 127.0473, lat: 37.5802, k: 'twin', s: 1.1, shadow: true }, // 청량리 L65
  { gu: '동대문구', lon: 127.0097, lat: 37.5711, k: 'fortgate' },  // 흥인지문
  { gu: '도봉구', lon: 126.9995, lat: 37.6995, k: 'rock', s: 1.25 }, // 도봉산 자운봉
  { gu: '도봉구', lon: 127.0355, lat: 37.6805, k: 'park', s: 0.7 }, // 서울창포원
  { gu: '강북구', lon: 126.9910, lat: 37.6580, k: 'rock', s: 1.35 }, // 북한산 백운대·인수봉
  { gu: '노원구', lon: 127.0880, lat: 37.6550, k: 'rock', s: 1.1 }, // 불암산·수락산
  { gu: '광진구', lon: 127.0695, lat: 37.5406, k: 'cluster', s: 0.95 }, // 건대 스타시티
  { gu: '광진구', lon: 127.0750, lat: 37.5455, k: 'pavilion' },    // 어린이대공원 팔각정
  { gu: '동작구', lon: 126.9645, lat: 37.5015, k: 'spire' },       // 국립현충원 현충탑
  { gu: '동작구', lon: 126.9395, lat: 37.5125, k: 'market' },      // 노량진수산시장
  { gu: '서대문구', lon: 126.9597, lat: 37.5737, k: 'gate', s: 0.7 }, // 독립문
  { gu: '서대문구', lon: 126.9372, lat: 37.5650, k: 'manor' },     // 연세대 언더우드관
  { gu: '성북구', lon: 127.0030, lat: 37.6000, k: 'wall' },        // 한양도성 성곽선
  { gu: '양천구', lon: 126.8780, lat: 37.5280, k: 'twin', s: 0.9 }, // 목동 하이페리온
  { gu: '은평구', lon: 126.9350, lat: 37.6350, k: 'hanok' },       // 은평한옥마을
  { gu: '은평구', lon: 126.9200, lat: 37.6250, k: 'rock', s: 0.8 }, // 북한산 자락
  { gu: '강동구', lon: 127.1310, lat: 37.5580, k: 'hut' },         // 암사동 선사주거지
  { gu: '금천구', lon: 126.8950, lat: 37.4800, k: 'cluster', s: 0.85 }, // 가산 G밸리
  { gu: '중랑구', lon: 127.0915, lat: 37.5830, k: 'beacon' },      // 용마산 봉수대
];
function makeLandmark(kind, s, shadow) {
  const g = new THREE.Group(); const q = s || 1;
  const B = lmGeo.box, C = lmGeo.cyl, C8 = lmGeo.cyl8, K = lmGeo.cone, K4 = lmGeo.cone4, S = lmGeo.sphere, H = lmGeo.half, T = lmGeo.torus;
  const gl = lmMat.glass, st = lmMat.stone, ti = lmMat.tile, me = lmMat.metal, go = lmMat.gold, gr = lmMat.green;
  switch (kind) {
    case 'palace': // 경복궁 근정전 — 2층 기와 팔작지붕 + 마당
      lmAdd(g, B, st, 0, 0, 0, 94, 4, 72); lmAdd(g, B, st, 0, 4, -4, 62, 7, 40);
      lmAdd(g, B, ti, 0, 11, -4, 52, 22, 30);
      lmAdd(g, K4, ti, 0, 33, -4, 46, 14, 36); lmAdd(g, K4, ti, 0, 47, -4, 34, 16, 24);
      lmAdd(g, B, go, 0, 63, -4, 22, 2.6, 4); lmAdd(g, B, st, 0, 4, 24, 20, 3, 8);
      break;
    case 'gate': // 광화문·숭례문·독립문
      lmAdd(g, B, st, 0, 0, 0, 46, 24, 16); lmAdd(g, B, ti, 0, 0, 8.4, 10, 14, 3);
      lmAdd(g, B, ti, 0, 24, 0, 38, 12, 12); lmAdd(g, K4, ti, 0, 36, 0, 46, 13, 22);
      lmAdd(g, B, go, 0, 49, 0, 30, 2, 3);
      break;
    case 'fortgate': // 흥인지문 — 반원 옹성
      lmAdd(g, B, st, 0, 0, 0, 44, 22, 16); lmAdd(g, C8, st, 0, 0, 12, 16, 10, 16);
      lmAdd(g, B, ti, 0, 22, 0, 36, 12, 12); lmAdd(g, K4, ti, 0, 34, 0, 44, 13, 21);
      lmAdd(g, B, go, 0, 47, 0, 28, 2, 3);
      break;
    case 'rock': // 북악산·도봉산·북한산·불암산 바위 능선
      lmAdd(g, S, gr, 0, 0, 0, 120, 28, 95);
      lmAdd(g, K, st, -44, 12, 0, 46, 150, 46); lmAdd(g, K, st, 8, 12, 12, 58, 200, 52);
      lmAdd(g, K, st, 56, 12, -10, 42, 148, 42); lmAdd(g, S, gr, 68, 4, 22, 46, 26, 40);
      break;
    case 'tower': // 롯데월드타워 — 테이퍼드 + 상단 V 슬릿
      lmAdd(g, C, gl, 0, 0, 0, 30, 310, 30); lmAdd(g, C, gl, 0, 310, 0, 20, 190, 20);
      lmAdd(g, K, gl, 0, 500, 0, 17, 100, 17); lmAdd(g, B, ti, 0, 570, 0, 5, 44, 5);
      lmAdd(g, C, me, 0, 0, 0, 42, 18, 42); lmAdd(g, T, go, 0, 506, 0, 17, 1.5, 17);
      break;
    case 'tv': // N서울타워 — 남산 봉우리 + 슬림 타워 + 팔각 전망대 + 안테나
      lmAdd(g, K, gr, 0, 0, 0, 250, 120, 220); lmAdd(g, C8, me, 0, 110, 0, 16, 190, 16);
      lmAdd(g, C8, gl, 0, 290, 0, 42, 22, 42); lmAdd(g, C8, ti, 0, 312, 0, 34, 12, 34);
      lmAdd(g, C8, me, 0, 324, 0, 5, 86, 5);
      break;
    case 'twin': // 아크로/트리마제·청량리 L65·목동 하이페리온
      lmAdd(g, B, gl, -28, 0, 0, 30, 250, 30); lmAdd(g, B, gl, 20, 0, 8, 28, 290, 28);
      lmAdd(g, B, gl, 0, 0, -26, 22, 210, 22); lmAdd(g, B, go, 20, 290, 8, 12, 5, 12);
      lmAdd(g, B, st, 0, 0, 0, 90, 8, 70);
      break;
    case 'cluster': // 상암 DMC·건대 스타시티·G밸리
      lmAdd(g, B, gl, -36, 0, -8, 26, 150, 26); lmAdd(g, B, gl, -4, 0, 14, 30, 205, 30);
      lmAdd(g, B, gl, 32, 0, -16, 24, 175, 24); lmAdd(g, B, gl, 54, 0, 22, 22, 120, 22);
      lmAdd(g, B, st, 0, 0, 0, 120, 6, 90);
      break;
    case 'stepped': // 무역센터 트레이드타워
      lmAdd(g, B, gl, 0, 0, 0, 64, 100, 64); lmAdd(g, B, gl, 0, 100, 0, 48, 90, 48);
      lmAdd(g, B, gl, 0, 190, 0, 34, 100, 34); lmAdd(g, K4, me, 0, 290, 0, 32, 34, 32);
      lmAdd(g, C, me, 0, 324, 0, 3, 70, 3);
      break;
    case 'boxhall': // 코엑스·국립중앙박물관
      lmAdd(g, B, st, 0, 0, 0, 210, 8, 110); lmAdd(g, B, gl, 0, 8, 0, 196, 42, 94);
      lmAdd(g, B, ti, 0, 50, 0, 204, 5, 100); lmAdd(g, B, go, 0, 55, 40, 120, 2, 4);
      break;
    case 'museum':
      lmAdd(g, B, st, 0, 0, 0, 190, 8, 130); lmAdd(g, B, st, 0, 8, -18, 160, 36, 78);
      lmAdd(g, B, gl, 0, 8, 38, 70, 28, 16); lmAdd(g, C, gl, 0, 8, 52, 34, 2, 22);
      lmAdd(g, B, st, -58, 44, -18, 20, 8, 20); lmAdd(g, B, st, 58, 44, -18, 20, 8, 20);
      break;
    case 'ddp': // DDP — 은빛 유선형 곡선
      for (let i = 0; i < 4; i++) {
        const m = lmAdd(g, lmGeo.cyl, me, -60 + i * 40, 4, (i % 2) * 18 - 8, 26, 30 + i * 5, 88, 0.3);
        m.rotation.z = 0.24; m.rotation.x = 0.08;
      }
      lmAdd(g, B, st, 0, 0, 0, 180, 4, 110);
      break;
    case 'cityhall': // 서울시청 — 곡선 유리 파도
      lmAdd(g, B, gl, 0, 0, 0, 84, 68, 44);
      const w1 = lmAdd(g, B, gl, 0, 68, 0, 76, 26, 40); w1.rotation.z = 0.24;
      lmAdd(g, B, st, -34, 0, 24, 22, 46, 18); lmAdd(g, H, go, 0, 0, 24, 44, 26, 30);
      break;
    case 'goldprism': // 63빌딩
      lmAdd(g, C, go, 0, 0, 0, 26, 240, 26); lmAdd(g, K4, go, 0, 240, 0, 26, 30, 26);
      lmAdd(g, C, me, 0, 270, 0, 4, 52, 4); lmAdd(g, B, st, 0, 0, 0, 70, 6, 60);
      break;
    case 'ring': // 잠실주경기장
      lmAdd(g, C, st, 0, 0, 0, 92, 16, 92); lmAdd(g, T, me, 0, 32, 0, 86, 16, 86);
      lmAdd(g, C, ti, 0, 12, 0, 64, 8, 64); lmAdd(g, C, gr, 0, 6, 0, 50, 4, 50);
      break;
    case 'dome': // 국회의사당 돔·고척스카이돔·온실
      lmAdd(g, C, st, 0, 0, 0, 78, 24, 78); lmAdd(g, H, goldprismMat(), 0, 24, 0, 66, 50, 66);
      lmAdd(g, C8, st, 0, 48, 66, 12, 36, 12);
      break;
    case 'greenhouse':
      lmAdd(g, C, st, 0, 0, 0, 86, 10, 70); lmAdd(g, H, gl, 0, 10, 0, 78, 52, 62);
      lmAdd(g, H, gl, -60, 10, 10, 42, 30, 42);
      break;
    case 'coneHall': // 예술의전당 오페라하우스
      lmAdd(g, B, st, 0, 0, 0, 100, 16, 80); lmAdd(g, K, ti, 0, 16, 0, 58, 54, 58);
      lmAdd(g, C, gl, 0, 16, 30, 40, 22, 26); lmAdd(g, B, go, 0, 70, 0, 4, 10, 4);
      break;
    case 'islands': // 세빛섬 — 한강 위 3개 유리 섬
      lmAdd(g, B, gl, -42, 0, 0, 32, 18, 26); lmAdd(g, B, gl, 0, 0, 8, 38, 22, 28);
      lmAdd(g, B, gl, 42, 0, -4, 30, 16, 24); lmAdd(g, H, me, 0, 22, 8, 16, 8, 14);
      break;
    case 'soccer': // 서울월드컵경기장 — 방패연 링 + 마스트
      lmAdd(g, T, me, 0, 26, 0, 96, 22, 78); lmAdd(g, C, st, 0, 0, 0, 92, 14, 74);
      lmAdd(g, C, gr, 0, 8, 0, 64, 4, 50);
      for (const [mx, mz] of [[-66, -44], [66, -44], [-66, 44], [66, 44]]) { lmAdd(g, C, me, mx, 26, mz, 3, 56, 3); }
      break;
    case 'gateSculpture': // 서울대 정문 샤 + 관악산 능선
      lmAdd(g, B, st, -24, 0, 0, 12, 58, 12); lmAdd(g, B, st, 24, 0, 0, 12, 58, 12);
      const ring = lmAdd(g, T, me, 0, 70, 0, 32, 14, 32, 0, 0.5);
      lmAdd(g, B, st, 0, 0, 0, 86, 5, 40);
      lmAdd(g, K, gr, -120, 0, -80, 80, 90, 80); lmAdd(g, K, st, -120, 50, -80, 36, 66, 36);
      break;
    case 'spire': // 현충탑
      lmAdd(g, C, st, 0, 0, 0, 48, 10, 48); lmAdd(g, C8, st, 0, 10, 0, 16, 56, 16);
      lmAdd(g, K4, st, 0, 66, 0, 18, 20, 18); lmAdd(g, C, go, 0, 10, 0, 4, 66, 4);
      break;
    case 'market': // 노량진수산시장 — 곡선 지붕
      lmAdd(g, B, st, 0, 0, 0, 170, 10, 80); lmAdd(g, B, gl, 0, 10, 0, 158, 22, 68);
      const r1 = lmAdd(g, B, me, 0, 32, -24, 162, 5, 36); r1.rotation.x = 0.32;
      const r2 = lmAdd(g, B, me, 0, 32, 24, 162, 5, 36); r2.rotation.x = -0.32;
      break;
    case 'manor': // 연세대 언더우드관
      lmAdd(g, B, st, 0, 0, 0, 86, 34, 36); lmAdd(g, K4, ti, 0, 34, 0, 64, 20, 28);
      lmAdd(g, B, st, 0, 0, -2, 24, 48, 24); lmAdd(g, K4, ti, 0, 48, -2, 20, 16, 20);
      break;
    case 'wall': // 한양도성 성곽선
      for (let i = 0; i < 5; i++) {
        lmAdd(g, B, st, -120 + i * 60, 0, -(i % 2) * 14, 56, 20 + (i % 2) * 4, 16);
        lmAdd(g, B, ti, -120 + i * 60, 20 + (i % 2) * 4, -(i % 2) * 14, 60, 4, 20);
      }
      break;
    case 'hanok': // 은평한옥마을 기와 지붕군
      for (const [hx, hz, hw] of [[-46, -10, 36], [4, -18, 40], [52, -6, 34], [-18, 32, 32], [38, 34, 30]]) {
        lmAdd(g, B, st, hx, 0, hz, hw, 14, 22); lmAdd(g, K4, ti, hx, 14, hz, hw + 8, 10, 28);
      }
      break;
    case 'hut': // 암사동 선사주거지 원뿔 움집 3채
      for (const [hx, hz, hr] of [[-32, 0, 26], [26, -14, 24], [8, 26, 24]]) {
        lmAdd(g, C, st, hx, 0, hz, hr, 8, hr); lmAdd(g, K, ti, hx, 8, hz, hr, hr * 1.5, hr);
      }
      break;
    case 'pavilion': // 어린이대공원 팔각정
      lmAdd(g, C8, st, 0, 0, 0, 26, 10, 26); lmAdd(g, C8, ti, 0, 10, 0, 18, 18, 18);
      lmAdd(g, K, ti, 0, 28, 0, 32, 20, 32); lmAdd(g, C, go, 0, 48, 0, 3, 10, 3);
      lmAdd(g, S, gr, -46, 0, 12, 26, 18, 26); lmAdd(g, S, gr, 42, 0, -16, 24, 16, 24);
      break;
    case 'beacon': // 용마산 봉수대
      lmAdd(g, K, gr, 0, 0, 0, 110, 54, 96); lmAdd(g, B, st, 0, 46, 0, 34, 22, 34);
      lmAdd(g, K4, ti, 0, 68, 0, 30, 12, 30); lmAdd(g, C, go, -30, 48, 22, 3, 16, 3);
      break;
    case 'park': // 서울숲·서울창포원 — 나무 숲 패치
      lmAdd(g, B, gr, 0, 0, 0, 170, 4, 130);
      for (const [tx, tz, tr] of [[-52, -30, 24], [-16, 10, 28], [26, -18, 26], [54, 24, 22], [6, 40, 20], [-40, 38, 18], [72, -22, 18]]) {
        lmAdd(g, C, ti, tx, 4, tz, 4, 18, 4); lmAdd(g, S, gr, tx, 4 + 34, tz, tr, tr * 1.15, tr);
      }
      break;
    default:
      lmAdd(g, B, gl, 0, 0, 0, 40, 120, 40);
  }
  g.scale.setScalar(1.85 * q * (LM_KIND_SCALE[kind] || 1));
  /* 아이코닉 랜드마크 바닥 강조 링 — 노을빛 샴페인 골드, 건물 큐브와 즉시 구분 */
  const ringR = LM_RING_RADIUS[kind];
  if (ringR) {
    const ring = new THREE.Mesh(lmGeo.ring, lmMat.glow);
    ring.position.y = 2.2; ring.scale.set(ringR, 1, ringR); ring.renderOrder = 3;
    ring.castShadow = false; ring.receiveShadow = false; g.add(ring);
  }
  if (shadow) g.children.forEach((m) => { if (m.scale.y > 120) m.castShadow = true; });
  return g;
}
function goldprismMat() { return lmMat.gold; }
function buildLandmarks() {
  for (const d of districts) d.landmarkGroups = [];
  for (const spec of LANDMARK_SPECS) {
    const d = districtByName.get(spec.gu); if (!d) continue;
    const [x, z] = project(spec.lon, spec.lat);
    const g = makeLandmark(spec.k, spec.s || 1, !!spec.shadow);
    g.position.set(x, d.topY, z); g.userData.landmark = true;
    landmarkRoot.add(g); d.landmarkGroups.push(g);
  }
}

function buildRiver(river) {
  const coords = river.coordinates;
  const rough = [];
  for (const c of coords) {
    const [x, z] = project(c[0], c[1]);
    if (x < -32000 || x > 32000 || z < -28000 || z > 30000) continue;
    rough.push(new THREE.Vector2(x, z));
  }
  const pts = [];
  const SUB = 4;
  for (let i = 0; i < rough.length - 1; i++) {
    const p0 = rough[Math.max(0, i - 1)], p1 = rough[i], p2 = rough[i + 1], p3 = rough[Math.min(rough.length - 1, i + 2)];
    for (let k = 0; k < SUB; k++) {
      const t = k / SUB, t2 = t * t, t3 = t2 * t;
      const x = 0.5 * ((2 * p1.x) + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3);
      const y = 0.5 * ((2 * p1.y) + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3);
      pts.push(new THREE.Vector2(x, y));
    }
  }
  pts.push(rough[rough.length - 1]);

  const across = 6;
  const positions = [], indices = [];
  const halfW = (river.half_width_m || 560) * 0.90;
  const leftBank = [], rightBank = [];
  riverWorldPts = [];
  for (let i = 0; i < pts.length; i++) {
    const prev = pts[Math.max(0, i - 1)], next = pts[Math.min(pts.length - 1, i + 1)];
    const tx = next.x - prev.x, tz = next.y - prev.y;
    const tl = Math.hypot(tx, tz) || 1;
    const nx = -tz / tl, nz = tx / tl;
    const wScale = halfW * (0.95 + 0.045 * Math.sin(i * 0.15) + 0.018 * Math.sin(i * 0.43 + 1.3));
    for (let j = 0; j <= across; j++) {
      const t = (j / across) * 2 - 1;
      positions.push(pts[i].x + nx * wScale * t, 7.5, pts[i].y + nz * wScale * t);
    }
    leftBank.push(new THREE.Vector3(pts[i].x + nx * (wScale + 6), 9.4, pts[i].y + nz * (wScale + 6)));
    rightBank.push(new THREE.Vector3(pts[i].x - nx * (wScale + 6), 9.4, pts[i].y - nz * (wScale + 6)));
    riverWorldPts.push({ x: pts[i].x, z: pts[i].y, nx, nz, tx: tx / tl, tz: tz / tl, hw: wScale });
  }
  const row = across + 1;
  for (let i = 0; i < pts.length - 1; i++) {
    for (let j = 0; j < across; j++) {
      const a = i * row + j, b = a + 1, c = a + row, d2 = c + 1;
      indices.push(a, c, b, b, c, d2);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  waterMesh.geometry.dispose();
  waterMesh.geometry = geo;

  // 강변 라인
  for (const bank of [leftBank, rightBank]) {
    const lg = new THREE.BufferGeometry().setFromPoints(bank);
    const line = new THREE.Line(lg, riverRimMat);
    line.renderOrder = 4;
    scene.add(line);
    riverBankLines.push(line);
  }

  // 한강 다리 (실제 강 중심선에 수직으로 걸치게)
  const deckGeo = new THREE.BoxGeometry(1, 22, 64);
  const stripGeo = new THREE.BoxGeometry(1, 4.5, 12);
  const used = new Set();
  for (const [name, lat, lon] of BRIDGES) {
    const [bx, bz] = project(lon, lat);
    let best = -1, bestD = 1e18;
    for (let i = 2; i < riverWorldPts.length - 2; i++) {
      const rp = riverWorldPts[i];
      const dist = (rp.x - bx) ** 2 + (rp.z - bz) ** 2;
      if (dist < bestD) { bestD = dist; best = i; }
    }
    if (best < 0 || used.has(best)) continue;
    used.add(best);
    const rp = riverWorldPts[best];
    const L = (rp.hw + 36) * 2 + 90;
    const g = new THREE.Group();
    g.position.set(rp.x, 13, rp.z);
    g.rotation.y = Math.atan2(-rp.nz, rp.nx);
    const deck = new THREE.Mesh(deckGeo, bridgeDeckMat);
    deck.scale.x = L;
    deck.castShadow = true;
    g.add(deck);
    const strip = new THREE.Mesh(stripGeo, bridgeLightMat);
    strip.scale.x = L;
    strip.position.y = 13.2;
    g.add(strip);
    g.userData.bridgeName = name;
    bridgeRoot.add(g);
  }
}

/* ================================================================== */
/* 6. 순위 스파이어(비콘) + 핀 라벨                                     */
/* ================================================================== */
const beaconRoot = new THREE.Group();
scene.add(beaconRoot);

const spireGeo = new THREE.CylinderGeometry(7, 21, 1, 6, 1, false).translate(0, 0.5, 0);
const crystalGeo = new THREE.OctahedronGeometry(24, 0);
const haloGeo = new THREE.SphereGeometry(64, 16, 12);
const pinGeo = new THREE.CylinderGeometry(1.0, 2.3, 1, 6, 1, true).translate(0, 0.5, 0);
const beamGeo = new THREE.CylinderGeometry(10, 42, 1, 8, 1, true).translate(0, 0.5, 0);
const ringGeo = new THREE.RingGeometry(52, 76, 40).rotateX(-Math.PI / 2);
/* 마커 클릭용 넉넉한 투명 히트 실린더 — 위에서 볼 때 얇은 빛기둥이 점으로 줄어도 잘 잡히게 */
const beaconHitGeo = new THREE.CylinderGeometry(46, 46, 1, 10, 1, false).translate(0, 0.5, 0);
const beaconHitMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false });

const catRuntime = {};
let labels = [];
const labelsRoot = $('#labels');
const extraLabelsRoot = $('#extra-labels');
let extraLabels = [];
let extraBeacons = [];
let hospExtraRoot = null;
const HOSP_EXTRA_COLORS = { missing: '#ff6579', top: '#53e0b0' };
function shortHospLabel(h) { return (h && (h.shortName || h.name)) || ''; }

function initCategoryRuntime(genrank) {
  for (const catId of CAT_ORDER) {
    const cat = genrank.categories[catId];
    const visual = CAT_VISUAL[catId];
    const accent = new THREE.Color(visual.color);
    const group = new THREE.Group();
    group.visible = false;
    beaconRoot.add(group);

    let maxScore = 0;
    for (const it of cat.items) {
      if (typeof it.score === 'number') maxScore = Math.max(maxScore, it.score);
      for (const s of it.series || []) if (s && typeof s.score === 'number') maxScore = Math.max(maxScore, s.score);
    }
    if (!maxScore) maxScore = 100;

    const bodyMat = new THREE.MeshStandardMaterial({
      color: accent.clone().lerp(new THREE.Color('#12182e'), 0.55),
      emissive: accent.clone(), emissiveIntensity: 0.72, roughness: 0.28, metalness: 0.5,
    });
    const crystalMat = new THREE.MeshBasicMaterial({ color: accent.clone().lerp(new THREE.Color('#ffffff'), 0.45) });
    const haloMat = new THREE.MeshBasicMaterial({ color: accent.clone(), transparent: true, opacity: 0.17, blending: THREE.AdditiveBlending, depthWrite: false });
    const ringMat = new THREE.MeshBasicMaterial({ color: accent.clone(), transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });

    const beacons = [];
    const districtItems = {};
    const itemsByDistrict = {};
    const markerByDistrict = {};

    for (const item of cat.items) {
      if (!itemsByDistrict[item.district]) itemsByDistrict[item.district] = [];
      itemsByDistrict[item.district].push(item);
      const d = districtByName.get(item.district);
      if (!d) continue;

      const isDistrictItem = catId === 'realestate' && item.kind === 'district';
      if (isDistrictItem) districtItems[item.district] = item;

      const [x, z] = isDistrictItem ? [d.x, d.z] : project(item.lon, item.lat);

      const g = new THREE.Group();
      g.position.set(x, d.topY, z);

      const body = new THREE.Mesh(spireGeo, bodyMat);
      body.scale.y = 1;
      body.castShadow = true;
      body.userData.beaconKey = item.key;
      g.add(body);

      const crystal = new THREE.Mesh(crystalGeo, crystalMat);
      crystal.position.y = 1;
      crystal.scale.set(1, 1.7, 1);
      g.add(crystal);

      const halo = new THREE.Mesh(haloGeo, haloMat);
      halo.position.y = 1;
      g.add(halo);

      const pinMat = new THREE.MeshBasicMaterial({ color: accent.clone(), transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
      const pin = new THREE.Mesh(pinGeo, pinMat);
      pin.visible = true;
      g.add(pin);

      const beamMat = new THREE.MeshBasicMaterial({ color: '#ffd46b', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
      const beam = new THREE.Mesh(beamGeo, beamMat);
      beam.visible = false;
      g.add(beam);

      let ring = null;
      if (isDistrictItem) {
        ring = new THREE.Mesh(ringGeo, ringMat);
        ring.position.y = 2.5;
        g.add(ring);
      }

      group.add(g);
      const b = { item, isDistrictItem, group: g, body, crystal, halo, pin, pinMat, beam, beamMat, ring, x, z, curH: 40, district: d };
      const hit = new THREE.Mesh(beaconHitGeo, beaconHitMat);
      hit.userData.beaconKey = item.key;
      hit.scale.y = 420;
      g.add(hit);
      b.hit = hit;
      beacons.push(b);
      if (isDistrictItem) markerByDistrict[item.district] = b;
    }

    catRuntime[catId] = {
      cat, visual, accent, group, beacons, districtItems, itemsByDistrict, markerByDistrict,
      maxScore, bodyMat, crystalMat, haloMat, ringMat, itemByKey: new Map(cat.items.map((i) => [i.key, i])),
    };
  }
}

/* ================================================================== */
/* 6b. 우리 동네 진짜 큰 병원 — 심평원 서울 19,968건 실측 + AI 누락 TOP 20 */
/* ================================================================== */
function hospTopMax() { return (state.hospTop && state.hospTop.specialistMax) || 1135; }
function extraHospHeight(h) {
  const norm = clamp((h.specialists || 0) / hospTopMax(), 0, 1);
  return 14 + (70 + 630 * Math.pow(norm, 0.9));
}
function ensureHospExtraRuntime() {
  if (hospExtraRoot) return;
  hospExtraRoot = new THREE.Group();
  hospExtraRoot.visible = false;
  scene.add(hospExtraRoot);
  const mats = {};
  for (const kind of ['missing', 'top']) {
    const col = new THREE.Color(HOSP_EXTRA_COLORS[kind]);
    mats[kind] = {
      body: kind === 'missing'
        ? new THREE.MeshStandardMaterial({ color: col.clone(), emissive: col.clone(), emissiveIntensity: 0.55, roughness: 0.4, metalness: 0.1, transparent: true, opacity: 0.34, depthWrite: false })
        : new THREE.MeshStandardMaterial({ color: col.clone().lerp(new THREE.Color('#12182e'), 0.42), emissive: col.clone(), emissiveIntensity: 0.92, roughness: 0.26, metalness: 0.45 }),
      crystal: new THREE.MeshBasicMaterial({ color: col.clone().lerp(new THREE.Color('#ffffff'), 0.5) }),
      halo: new THREE.MeshBasicMaterial({ color: col.clone(), transparent: true, opacity: 0.24, blending: THREE.AdditiveBlending, depthWrite: false }),
    };
  }
  hospExtraRoot.userData.mats = mats;
}
function currentExtraList() {
  if (!state.hospTop || state.category !== 'healthcare') return [];
  const out = []; const seen = new Set();
  const add = (h) => {
    if (!h || !h.ykiho || seen.has(h.ykiho)) return;
    seen.add(h.ykiho);
    out.push({ h, kind: h.inGenRankTop60 ? 'top' : 'missing' });
  };
  if (state.selectedGu) for (const h of (state.hospTop.byGu && state.hospTop.byGu[state.selectedGu]) || []) add(h);
  if (state.showMissing) for (const h of state.hospTop.missingTop20 || []) add(h);
  return out;
}
function rebuildHospExtras() {
  ensureHospExtraRuntime();
  const mats = hospExtraRoot.userData.mats;
  for (const old of [...hospExtraRoot.children]) hospExtraRoot.remove(old);
  extraLabelsRoot.innerHTML = '';
  extraLabels = [];
  extraBeacons = [];
  const list = currentExtraList();
  hospExtraRoot.visible = state.category === 'healthcare' && list.length > 0;
  if (!hospExtraRoot.visible) return;
  for (const rec of list) {
    const h = rec.h; const kind = rec.kind;
    const d = districtByName.get(h.sgguCdNm);
    if (!d || typeof h.lon !== 'number' || typeof h.lat !== 'number') continue;
    const [x, z] = project(h.lon, h.lat);
    const g = new THREE.Group();
    g.position.set(x, d.topY, z);
    const body = new THREE.Mesh(spireGeo, mats[kind].body);
    body.scale.set(0.86, extraHospHeight(h), 0.86);
    body.castShadow = true;
    body.userData.extraHospYkiho = h.ykiho;
    g.add(body);
    const crystal = new THREE.Mesh(crystalGeo, mats[kind].crystal);
    crystal.position.y = extraHospHeight(h) + 12;
    crystal.scale.set(0.86, 1.7, 0.86);
    g.add(crystal);
    const halo = new THREE.Mesh(haloGeo, mats[kind].halo);
    halo.position.y = extraHospHeight(h) + 14;
    halo.scale.setScalar(0.86);
    g.add(halo);
    const pinMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(HOSP_EXTRA_COLORS[kind]), transparent: true, opacity: 0.62, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const pin = new THREE.Mesh(pinGeo, pinMat);
    pin.scale.y = extraHospHeight(h) * 1.12 + 320;
    g.add(pin);
    if (kind === 'missing') {
      /* 유령 표현 — 점선 링으로 'AI 추천에 없는 것'임을 읽히게 한다 */
      const pts = [];
      for (let i = 0; i <= 48; i++) { const t = (i / 48) * Math.PI * 2; pts.push(new THREE.Vector3(Math.cos(t) * 66, 3, Math.sin(t) * 66)); }
      const ringLine = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(pts),
        new THREE.LineDashedMaterial({ color: new THREE.Color(HOSP_EXTRA_COLORS.missing), dashSize: 16, gapSize: 12, transparent: true, opacity: 0.95 }));
      ringLine.computeLineDistances();
      g.add(ringLine);
    }
    hospExtraRoot.add(g);
    const b = { h, kind, group: g, body, crystal, halo, pin, pinMat, x, z, district: d, curH: extraHospHeight(h) };
    const hit = new THREE.Mesh(beaconHitGeo, beaconHitMat);
    hit.userData.extraHospYkiho = h.ykiho;
    hit.scale.y = Math.max(extraHospHeight(h) + 90, 180);
    g.add(hit);
    b.hit = hit;
    extraBeacons.push(b);

    const el = document.createElement('button');
    el.type = 'button';
    el.className = `pin pin-extra ${kind}${state.selectedExtraKey === h.ykiho ? ' selected' : ''}`;
    el.dataset.ykiho = h.ykiho;
    el.style.setProperty('--pin-color', HOSP_EXTRA_COLORS[kind]);
    const rankTxt = h.inGenRankTop60 ? `AI ${h.genrankRank}위` : 'AI 누락';
    el.innerHTML = `<span class="pin-body"><span class="pin-rank">${esc(rankTxt)}</span><span class="pin-name">${esc(shortHospLabel(h))}</span><span class="pin-dl">${fmtInt(h.specialists)}명</span></span><span class="pin-line"></span><span class="pin-dot"></span>`;
    extraLabelsRoot.appendChild(el);
    extraLabels.push({ h, el, beacon: b, kind });
  }
}
function updateHospExtras(dt) {
  if (!hospExtraRoot || !hospExtraRoot.visible) return;
  const t = shared.time.value;
  for (const b of extraBeacons) {
    b.curH = damp(b.curH, extraHospHeight(b.h), 6.0, dt);
    b.body.scale.y = b.curH;
    b.crystal.position.y = b.curH + 12;
    b.halo.position.y = b.curH + 14;
    b.halo.scale.setScalar(0.82 + 0.12 * Math.sin(t * 2.1 + b.x * 0.001));
    if (b.hit) b.hit.scale.y = Math.max(b.curH + 90, 180);
    const sel = state.selectedExtraKey === b.h.ykiho;
    b.pin.scale.y = b.curH * 1.12 + 320;
    b.pinMat.opacity = (sel ? 0.95 : 0.60) + 0.10 * Math.sin(t * 2.4 + b.x * 0.002);
  }
}
function updateExtraLabels() {
  if (!extraLabels.length) return;
  const W = window.innerWidth, H = window.innerHeight;
  const mob = W <= 760;
  const detailOpen = document.body.classList.contains('detail-open');
  const heroEl = mob ? document.querySelector('#heroDiscovery') : null;
  const topSafe = mob ? Math.ceil((heroEl && !heroEl.hidden ? heroEl.getBoundingClientRect().bottom : 220) + 10) : 66;
  let bottomPad = W <= 560 ? 230 : 90;
  if (mob && detailOpen) {
    const dr = $('#detail').getBoundingClientRect();
    bottomPad = Math.max(bottomPad, H - dr.top + 12);
  }
  const cands = [];
  for (const L of extraLabels) {
    L.el.style.display = 'none';
    const b = L.beacon;
    const anchorY = b.district.topY + b.curH + 26;
    _proj.set(b.x, anchorY, b.z).project(camera);
    const inFront = _proj.z > -1 && _proj.z < 1;
    const sx = (_proj.x * 0.5 + 0.5) * W;
    const sy = (-_proj.y * 0.5 + 0.5) * H;
    const onScreen = inFront && sx > 52 && sx < W - 52 && sy > topSafe && sy < H - bottomPad;
    const rank = L.kind === 'gu' ? (L.h.guRank || 99) : 50 + (L.h.seoulRank || 99);
    cands.push({ L, sx, sy, onScreen, selected: state.selectedExtraKey === L.h.ykiho, rank });
  }
  cands.sort((a, b) => (Number(b.selected) - Number(a.selected)) || (a.rank - b.rank));
  const placed = [];
  for (const c of cands) {
    if (!c.onScreen) continue;
    const w = 44 + Math.min(shortHospLabel(c.L.h).length, 16) * 11 + 38;
    const h = 62;
    let chosen = null;
    for (const dy of [0, -26, -52, -78, -104]) {
      const ty = c.sy + dy;
      if (ty - h < topSafe) continue;
      const rect = { l: c.sx - w / 2, r: c.sx + w / 2, t: ty - h, b: ty + 2 };
      if (mob && rect.t < topSafe) continue;
      if (W > 760 && rect.l < 660 && rect.t < 300) continue; // 상단 좌 브랜드·콜아웃·모프 바·구 선택기 뒤로 숨지 않게
      if (W > 760 && detailOpen && rect.r > W - 368 && rect.t < 740) continue; // 우측 상세 카드 뒤
      const hit = !c.selected && placed.some((p) => !(rect.r < p.l - 4 || rect.l > p.r + 4 || rect.b < p.t - 4 || rect.t > p.b + 6));
      if (!hit) { chosen = { ty, rect, dy }; break; }
    }
    if (!chosen) continue;
    placed.push(chosen.rect);
    pinRects.push({ l: chosen.rect.l - 8, r: chosen.rect.r + 8, t: chosen.rect.t - 8, b: chosen.rect.b + 2 });
    c.L.el.style.setProperty('--extra-stagger', `${-chosen.dy}px`);
    c.L.el.style.display = '';
    c.L.el.style.transform = `translate(${c.sx.toFixed(1)}px, ${chosen.ty.toFixed(1)}px) translate(-50%, -100%)`;
  }
}
function extraPinAt(clientX, clientY) {
  for (const L of extraLabels) {
    if (L.el.style.display === 'none') continue;
    const r = L.el.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) continue;
    if (clientX >= r.left && clientX <= r.right && clientY >= r.top && clientY <= r.bottom) return L.h;
  }
  return null;
}

function telHrefOf(tel) { return String(tel || '').replace(/[^0-9+]/g, ''); }
function naverMapUrlOf(name, addr) { return `https://map.naver.com/p/search/${encodeURIComponent(`${name} ${addr || '서울'}`)}`; }
function extraHospActionsHtml(h, { back = false } = {}) {
  const tel = telHrefOf(h.telno);
  return `<div class="d-actions">
    ${tel ? `<a class="d-act" href="tel:${esc(tel)}" aria-label="${esc(shortHospLabel(h))} 전화 걸기">${ICON.phone}전화 걸기</a>` : ''}
    <a class="d-act" href="${naverMapUrlOf(shortHospLabel(h), h.addr)}" target="_blank" rel="noopener" aria-label="${esc(shortHospLabel(h))} 길찾기">${ICON.directions}길찾기</a>
    ${back && state.selectedGu ? `<button type="button" class="d-act" id="backGuBtn">${esc(state.selectedGu)} 목록</button>` : ''}
  </div>`;
}
function renderExtraHospDetail(h) {
  const detail = $('#detail'); const body = $('#detailBody');
  const missing = !h.inGenRankTop60;
  const etc = [h.mdeptSdrCnt ? `의과 ${fmtInt(h.mdeptSdrCnt)}명` : '', h.detySdrCnt ? `치과 ${fmtInt(h.detySdrCnt)}명` : '', h.cmdcSdrCnt ? `한방 ${fmtInt(h.cmdcSdrCnt)}명` : ''].filter(Boolean).join(' · ');
  body.innerHTML = `
    <div class="d-top">
      <span class="d-chip">병원 · 우리 동네 진짜 큰 병원</span>
      <span class="d-chip kind">심평원 실측</span>
      <span class="d-chip kind">서울 전문의 ${h.seoulRank || '—'}위</span>
    </div>
    <h2 class="d-name">${esc(shortHospLabel(h))}</h2>
    <div class="d-district">서울 ${esc(h.sgguCdNm)} · ${esc(h.clCdNm)} · 건강보험심사평가원 병원정보서비스(15001698)</div>
    <div class="extra-hosp-badge ${missing ? 'missing' : 'ai'}">${esc(h.badge)}</div>
    <p class="extra-plain">${esc(h.plainLine)}</p>
    ${extraHospActionsHtml(h, { back: true })}
    <div class="d-section">
      <div class="hira">
        <div class="hira-head"><span class="seal">${ICON.check}</span>건강보험심사평가원 공식 데이터 · 병원정보서비스(15001698)</div>
        <div class="hira-big">
          <div class="hb"><span>전문의 (과목별)</span><b>${fmtInt(h.specialists)}<small>명</small></b></div>
          <div class="hb"><span>총 의사 수</span><b>${fmtInt(h.drTotCnt)}<small>명</small></b></div>
        </div>
        <dl class="hira-rows">
          <div><dt>종별</dt><dd>${esc(h.clCdNm || '—')}</dd></div>
          <div><dt>전문의</dt><dd>${fmtInt(h.specialists)}명${etc ? ` (${etc})` : ''}</dd></div>
          <div><dt>주소</dt><dd>${esc(h.addr || '—')}</dd></div>
          <div><dt>전화</dt><dd>${esc(h.telno || '—')}</dd></div>
          <div><dt>심평원 원문명</dt><dd>${esc(h.name || '')}</dd></div>
        </dl>
        <div class="hira-sub">기준: ${esc((state.hospTop && state.hospTop.genrankBasis) || 'GenRank.com AI 추천 병원 60위(전국 214곳 중) · 측정 주 2026-12-27')}. 값은 심평원 API 원문 그대로입니다. AI 추천 순위는 품질·판매 순위가 아닙니다.</div>
      </div>
    </div>
    <p class="d-note">출처: 건강보험심사평가원 병원정보서비스(15001698) · ${esc((state.hospTop && state.hospTop.periodLabel) || '2026-12-29 수집')} · 서울 ${fmtInt((state.hospTop && state.hospTop.coverage && state.hospTop.coverage.seoulTotalCount) || 19968)}곳 중 전문의 수 서울 ${h.seoulRank || '—'}위 · ${esc(h.sgguCdNm)} ${h.guRank ? h.guRank + '위' : ''}</p>
    <div class="d-links"><a class="primary" href="https://www.genrank.com/ko-kr/c/places-healthcare" target="_blank" rel="noopener">이 순위의 GenRank 원문 ↗</a><a href="https://www.data.go.kr/data/15001698/openapi.do" target="_blank" rel="noopener">건강보험심사평가원 원문 보기${ICON.external}</a></div>`;
  detail.hidden = false;
  setDetailOpen(true);
  detail.scrollTop = 0;
  const back = body.querySelector('#backGuBtn');
  if (back) back.addEventListener('click', () => { if (state.selectedGu) renderGuHospCard(state.selectedGu); });
}
function guHospRowHtml(h, idx) {
  const tel = telHrefOf(h.telno);
  const missing = !h.inGenRankTop60;
  return `<div class="gu-hosp-row" data-ykiho="${esc(h.ykiho)}">
    <div class="gh-top">
      <span class="gh-rank">${pad2(idx + 1)}</span>
      <div class="gh-main"><button type="button" class="gh-name" data-extra-open="${esc(h.ykiho)}">${esc(shortHospLabel(h))}</button><span class="gu-badge ${missing ? 'missing' : 'ai'}">${esc(h.badge)}</span></div>
      <div class="gh-spec"><b>${fmtInt(h.specialists)}</b><small>명</small></div>
    </div>
    <p class="gh-line">${esc(h.plainLine)}</p>
    <div class="gh-actions">
      ${tel ? `<a class="d-act" href="tel:${esc(tel)}" aria-label="${esc(shortHospLabel(h))} 전화 걸기">${ICON.phone}전화 걸기</a>` : ''}
      <a class="d-act" href="${naverMapUrlOf(shortHospLabel(h), h.addr)}" target="_blank" rel="noopener" aria-label="${esc(shortHospLabel(h))} 길찾기">${ICON.directions}길찾기</a>
      <button type="button" class="d-act" data-extra-open="${esc(h.ykiho)}">지도에서 보기</button>
    </div>
  </div>`;
}
function findExtraHospByYkiho(ykiho) {
  const list = currentExtraList();
  const hit = list.find((x) => x.h.ykiho === ykiho);
  if (hit) return hit.h;
  for (const gu of Object.keys((state.hospTop && state.hospTop.byGu) || {})) {
    const h = state.hospTop.byGu[gu].find((x) => x.ykiho === ykiho);
    if (h) return h;
  }
  for (const h of (state.hospTop && state.hospTop.missingTop20) || []) if (h.ykiho === ykiho) return h;
  return null;
}

/* 반사실 비교 — AI 추천만 믿었다면 vs 공식 기록으로 보면 (선택 구 실측 계산) */
function counterfactualHtml(gu, list) {
  if (!list || !list.length) return '';
  const officialTop = list[0];
  const aiInGu = list.filter((h) => h.inGenRankTop60).sort((x, y) => (x.genrankRank ?? 999) - (y.genrankRank ?? 999))[0];
  let line;
  if (!aiInGu) {
    line = `AI 추천만 보고 찾았다면 ${esc(gu)} 병원은 추천 60위 안에 없어 보이지도 않았습니다. 공식 기록으로 보면 ${esc(shortHospLabel(officialTop))} 전문의 ${fmtInt(officialTop.specialists)}명이 이 구에서 가장 큽니다.`;
  } else if (aiInGu.ykiho === officialTop.ykiho) {
    line = `이 구는 AI 추천과 공식 기록이 일치합니다 — ${esc(shortHospLabel(officialTop))} 전문의 ${fmtInt(officialTop.specialists)}명, AI ${aiInGu.genrankRank}위.`;
  } else {
    const mult = aiInGu.specialists ? (officialTop.specialists / aiInGu.specialists).toFixed(1) : '—';
    line = `AI 추천만 보고 갔다면 ${esc(shortHospLabel(aiInGu))}(AI ${aiInGu.genrankRank}위 · 전문의 ${fmtInt(aiInGu.specialists)}명), 공식 기록으로 보면 ${esc(shortHospLabel(officialTop))} 전문의 ${fmtInt(officialTop.specialists)}명 — ${mult}배 차이입니다.`;
  }
  return `<div class="counterfactual"><span class="cf-tag">AI만 믿었다면</span><p>${line}</p></div>`;
}
function renderGuHospCard(gu) {
  const list = ((state.hospTop && state.hospTop.byGu && state.hospTop.byGu[gu]) || []);
  const missingHere = ((state.hospTop && state.hospTop.missingTop20) || []).filter((h) => h.sgguCdNm === gu).length;
  const detail = $('#detail'); const body = $('#detailBody');
  body.innerHTML = `
    <div class="d-top"><span class="d-chip">서울 25개 자치구</span><span class="d-chip kind">병원 · 심평원 실측</span>${missingHere ? `<span class="d-chip kind">AI 누락 ${missingHere}곳</span>` : ''}</div>
    <h2 class="d-name">${esc(gu)} 우리 동네 진짜 큰 병원</h2>
    <div class="d-district">서울 ${fmtInt((state.hospTop && state.hospTop.coverage && state.hospTop.coverage.seoulTotalCount) || 19968)}곳 중 ${esc(gu)} 전문의 수 상위 ${list.length}곳 · 건강보험심사평가원(15001698)</div>
    ${counterfactualHtml(gu, list)}
    <p class="gu-basis">AI 추천 60위(전국 214곳 중) 기준 — GenRank.com 측정 주 2026-12-27. AI 60위 안에 없어도 실제 전문의가 많은 병원을 전문의 수 순으로 보여 줍니다.</p>
    <div class="gu-hosp-list">${list.map((h, i) => guHospRowHtml(h, i)).join('')}</div>
    <p class="d-note">전문의 수 = 과목별 전문의(의과+치과+한방) 합, 값은 심평원 병원정보서비스 원문 그대로입니다. 상급종합·종합병원·병원만 집계했습니다.</p>
    <div class="d-links"><a class="primary" href="https://www.genrank.com/ko-kr/c/places-healthcare" target="_blank" rel="noopener">이 순위의 GenRank 원문 ↗</a><a href="https://www.data.go.kr/data/15001698/openapi.do" target="_blank" rel="noopener">건강보험심사평가원 원문 보기${ICON.external}</a></div>`;
  detail.hidden = false;
  setDetailOpen(true);
  detail.scrollTop = 0;
  body.querySelectorAll('[data-extra-open]').forEach((b) => b.addEventListener('click', () => {
    const h = findExtraHospByYkiho(b.dataset.extraOpen);
    if (h) selectExtraHospital(h);
  }));
}
function selectExtraHospital(h) {
  if (!h) return;
  if (state.rankOpen) closeRankPanel();
  if (state.category !== 'healthcare') setCategory('healthcare', { keepSelection: true, silent: true });
  if (state.compareKeys) setCompareHighlight(null);
  state.selectedKey = null;
  state.selectedExtraKey = h.ykiho;
  const d = districtByName.get(h.sgguCdNm);
  state.selectedDistrictKey = d ? d.key : null;
  hideSearch();
  for (const L of extraLabels) L.el.classList.toggle('selected', L.h.ykiho === h.ykiho);
  renderExtraHospDetail(h);
  const [x, z] = project(h.lon, h.lat);
  const baseTop = d ? d.topY : 24;
  const focus = new THREE.Vector3(x, Math.max(140, baseTop + 240), z);
  const dir = new THREE.Vector3(0.50, 0.60, 0.62).normalize();
  flyToFramed(focus, 1750 * narrowDistanceScale(), dir, 0.55);
  history.replaceState(null, '', '#healthcare');
  stopTour(true);
}
function selectGuHospitals(gu) {
  if (!state.hospTop) return;
  if (state.rankOpen) closeRankPanel();
  if (state.category !== 'healthcare') setCategory('healthcare', { keepSelection: true, silent: true });
  state.selectedGu = gu || null;
  state.selectedExtraKey = null;
  if (state.selectedGu && state.showMissing) {
    state.showMissing = false;
    const mb = $('#missingBtn'); if (mb) { mb.classList.remove('active'); mb.setAttribute('aria-pressed', 'false'); }
  }
  if (state.compareKeys) setCompareHighlight(null);
  const sel = $('#guSelect'); if (sel && sel.value !== (gu || '')) sel.value = gu || '';
  rebuildHospExtras();
  renderDiscoveryStrip();
  if (state.selectedGu) {
    const d = districtByName.get(state.selectedGu);
    if (d) state.selectedDistrictKey = d.key;
    renderGuHospCard(state.selectedGu);
    if (d) {
      const focus = new THREE.Vector3(d.x, Math.max(90, d.topY * 0.55 + 110), d.z);
      const dir = new THREE.Vector3(0.50, 0.60, 0.62).normalize();
      flyToFramed(focus, 2950 * narrowDistanceScale(), dir, 0.55);
    }
  } else {
    state.selectedDistrictKey = null;
    hideDetail();
    history.replaceState(null, '', '#healthcare');
  }
}

/* 누락 모드 — 기존 AI 추천 항목을 흐려 '빠뜨린 것'이 주인공이 되게 한다 */
function applyMissingDim() {
  const on = !!state.showMissing && state.category === 'healthcare';
  document.body.classList.toggle('missing-mode', on);
  const rt = catRuntime.healthcare;
  if (!rt) return;
  rt.bodyMat.transparent = on; rt.bodyMat.opacity = on ? 0.28 : 1; rt.bodyMat.needsUpdate = true;
  rt.crystalMat.transparent = on; rt.crystalMat.opacity = on ? 0.3 : 1; rt.crystalMat.needsUpdate = true;
  rt.haloMat.opacity = on ? 0.05 : 0.17;
  for (const b of rt.beacons) if (b.pinMat) b.pinMat.opacity = on ? 0.12 : 0.42;
}
function toggleMissingTop20(force) {
  if (!state.hospTop) return;
  state.showMissing = typeof force === 'boolean' ? force : !state.showMissing;
  if (state.category !== 'healthcare') setCategory('healthcare', { keepSelection: true, silent: true });
  const btn = $('#missingBtn');
  if (btn) { btn.classList.toggle('active', state.showMissing); btn.setAttribute('aria-pressed', state.showMissing ? 'true' : 'false'); }
  state.selectedExtraKey = null;
  if (state.showMissing && state.selectedGu) {
    state.selectedGu = null;
    state.selectedDistrictKey = null;
    const sel = $('#guSelect'); if (sel) sel.value = '';
    hideDetail();
  }
  rebuildHospExtras();
  applyMissingDim();
  renderDiscoveryStrip();
  if (state.showMissing) {
    if (!state.selectedGu) hideDetail();
    const view = tabView('healthcare');
    flyTo(view.position, view.target, REDUCED_MOTION ? 0.01 : 0.45);
    showToast(`AI가 빠뜨린 서울 — 추천에 없는 대형병원 ${state.hospTop.missingTop20.length}곳이 유령처럼 나타납니다`);
  } else {
    showToast('AI 누락 병원 표시를 껐습니다');
  }
}
function clearHospExtraModes() {
  if (!state.selectedGu && !state.showMissing && !state.selectedExtraKey) return;
  state.selectedGu = null; state.showMissing = false; state.selectedExtraKey = null;
  const sel = $('#guSelect'); if (sel) sel.value = '';
  const btn = $('#missingBtn'); if (btn) { btn.classList.remove('active'); btn.setAttribute('aria-pressed', 'false'); }
  rebuildHospExtras();
  applyMissingDim();
  renderDiscoveryStrip();
}
function refreshExtraHospUI() {
  const picker = $('#hospPicker');
  if (picker) picker.hidden = !(state.category === 'healthcare' && state.hospTop);
  if (state.category !== 'healthcare') state.selectedExtraKey = null;
  ensureHospExtraRuntime();
  rebuildHospExtras();
}
function initHospExtras(hospTop) {
  state.hospTop = hospTop || null;
  const sel = $('#guSelect');
  if (sel && state.hospTop) {
    const gus = (state.hospTop.districts || []).map((d) => d.gu);
    sel.innerHTML = `<option value="">25개 구 선택</option>` + gus.map((g) => `<option value="${esc(g)}">${esc(g)}</option>`).join('');
  }
  ensureHospExtraRuntime();
  const btn = $('#missingBtn');
  if (btn) { btn.classList.toggle('active', !!state.showMissing); btn.setAttribute('aria-pressed', state.showMissing ? 'true' : 'false'); }
}

/* 탭별 카메라 홈 앵글 — 400ms 안에 짠 하고 방향이 바뀐다 */
function tabView(catId) {
  const copy = TAB_COPY[catId] || TAB_COPY.healthcare;
  const v = copy.view || { az: 0, zoom: 1 };
  const off = LANDING.position.clone().sub(LANDING.target);
  off.applyAxisAngle(new THREE.Vector3(0, 1, 0), (v.az || 0) * DEG).multiplyScalar(v.zoom || 1);
  return { target: LANDING.target.clone(), position: LANDING.target.clone().add(off) };
}
function flyToTabView(catId, dur = TAB_VIEW_MS / 1000) {
  const v = tabView(catId || state.category);
  flyTo(v.position, v.target, REDUCED_MOTION ? 0.01 : dur);
}
function updateTabChrome(catId, { animate = true } = {}) {
  const copy = TAB_COPY[catId] || TAB_COPY.healthcare;
  document.body.dataset.cat = catId;
  const hl = $('#brandHeadline'); if (hl) hl.textContent = copy.headline;
  const pp = $('#brandPurpose'); if (pp) pp.textContent = copy.purpose;
  if (animate) {
    const brand = document.querySelector('.brand');
    if (brand) { brand.classList.remove('snap'); void brand.offsetWidth; brand.classList.add('snap'); }
  }
  const picker = $('#hospPicker');
  if (picker) picker.hidden = !(catId === 'healthcare' && state.hospTop);
}

/* ================================================================== */
/* 6c. 순위 목록 — 5개 탭 전체 서울 리스트 (AI 추천순 ↔ 공식 기록순)         */
/* ================================================================== */
function genrankEntityUrl(item) {
  return `https://www.genrank.com/ko-kr/e/${encodeURIComponent((item && (item.slug || item.name)) || '')}`;
}
function genrankCategoryUrl(cat) {
  return `https://www.genrank.com/ko-kr/c/${esc((cat && cat.key) || 'places-healthcare')}`;
}
/* 지난주 대비 순위 변동 — 8주 히스토리(series) 기준, 최신 주는 rank_delta 사용 */
function weekDelta(item) {
  const wi = state.weekIndex;
  const cur = itemAt(item, wi);
  if (!cur) return null;
  const prev = wi > 0 ? itemAt(item, wi - 1) : null;
  if (prev) return prev.rank - cur.rank;
  return wi === state.weeks.length - 1 && typeof item.rank_delta === 'number' ? item.rank_delta : null;
}
function weekDeltaHtml(delta) {
  if (delta == null) return '';
  if (delta > 0) return `<em class="rr-delta up" title="지난주 대비 ${delta}계단 상승">전주 ▲${delta}</em>`;
  if (delta < 0) return `<em class="rr-delta down" title="지난주 대비 ${-delta}계단 하락">전주 ▼${-delta}</em>`;
  return `<em class="rr-delta flat" title="지난주와 같은 순위">전주 —</em>`;
}
function rankGapHtml(gap) {
  if (gap == null) return '';
  if (gap > 0) return `<em class="rr-gap up">▲${gap}</em>`;
  if (gap < 0) return `<em class="rr-gap down">▼${-gap}</em>`;
  return `<em class="rr-gap flat">—</em>`;
}
function rankPanelRows(catId, sort) {
  const cat = state.cats[catId]; const wi = state.weekIndex; const off = state.officialByCat ? state.officialByCat[catId] : null;
  if (!cat) return { main: [], extra: [], extraLabel: '', officialAvailable: false };
  if (catId === 'healthcare') {
    const base = cat.items.map((it) => {
      const s = itemAt(it, wi) || { rank: it.rank, score: it.score };
      const o = off && off.byKey[it.key];
      return { type: 'item', item: it, key: it.key, name: it.name, district: it.district, kind: it.kind || 'hospital',
        aiRank: s.rank, score: s.score, delta: weekDelta(it),
        official: o ? { value: o.value, unit: '명', metric: '전문의', officialRank: o.officialRank, gap: o.gap, clCdNm: (it.hira && it.hira.clCdNm) || '' } : null };
    });
    if (sort === 'official' && off) base.sort((a, b) => ((a.official && a.official.officialRank) || 999) - ((b.official && b.official.officialRank) || 999));
    else base.sort((a, b) => (a.aiRank ?? 999) - (b.aiRank ?? 999));
    const extra = ((state.hospTop && state.hospTop.missingTop20) || []).map((h) => ({
      type: 'extra', h, key: h.ykiho, name: h.shortName, district: h.sgguCdNm, kind: 'hospital', aiRank: null, score: null, delta: null,
      official: { value: h.specialists, unit: '명', metric: '전문의', officialRank: h.seoulRank, gap: null, clCdNm: h.clCdNm, missing: true },
    }));
    extra.sort((a, b) => ((a.official.officialRank) || 999) - ((b.official.officialRank) || 999) || b.official.value - a.official.value);
    return { main: base, extra, extraLabel: `AI 추천 60위 밖 · 서울 전문의 상위 ${extra.length}곳`, officialAvailable: !!off };
  }
  const rows = cat.items.map((it) => {
    const s = itemAt(it, wi) || { rank: it.rank, score: it.score };
    const o = off && off.byKey[it.key];
    return { type: 'item', item: it, key: it.key, name: it.name, district: it.district, kind: it.kind,
      aiRank: s.rank, score: s.score, delta: weekDelta(it),
      official: o ? { value: o.value, unit: (off.ds && off.ds.unit) || '', metric: (off.ds && (off.ds.metricShort || off.ds.metric)) || '공식', officialRank: o.officialRank, gap: o.gap } : null };
  });
  if (sort === 'official' && off) rows.sort((a, b) => ((a.official && a.official.officialRank) || 9999) - ((b.official && b.official.officialRank) || 9999) || (a.aiRank ?? 9999) - (b.aiRank ?? 9999));
  else rows.sort((a, b) => (a.aiRank ?? 9999) - (b.aiRank ?? 9999));
  return { main: rows, extra: [], extraLabel: '', officialAvailable: !!off };
}
function rankRowHtml(row, sort, hasOfficial) {
  const o = row.official;
  const isExtra = row.type === 'extra';
  let rankTxt;
  if (isExtra) rankTxt = '<span class="rr-rank missing">누락</span>';
  else if (sort === 'official') rankTxt = `<span class="rr-rank">#${o && o.officialRank != null ? o.officialRank : '–'}</span>`;
  else rankTxt = `<span class="rr-rank">#${row.aiRank != null ? row.aiRank : '–'}</span>`;
  const badge = isExtra ? '<span class="rr-badge missing">AI 추천엔 없음</span>' : (!o ? '<span class="rr-badge none">공식 없음</span>' : '');
  const meta = `<span class="rr-meta">${esc(row.district || '서울')}${badge}</span>`;
  let aiLine = '';
  if (row.aiRank != null) aiLine = `<span class="rr-ai">AI #${row.aiRank}${row.score != null ? ` · ${fmtScore(row.score)}점` : ''}${weekDeltaHtml(row.delta)}</span>`;
  else if (isExtra) aiLine = `<span class="rr-ai">AI 60위 밖</span>`;
  const offLine = o
    ? `<span class="rr-off">${isExtra ? `서울 ${o.officialRank}위 · ` : `${esc(o.metric)} `}${fmtInt(o.value)}${esc(o.unit || '')}${isExtra ? ` · ${esc(o.clCdNm || '')}` : rankGapHtml(o.gap)}</span>`
    : '';
  const cat = state.cats[state.category];
  const originUrl = isExtra ? genrankCategoryUrl(cat) : genrankEntityUrl(row.item);
  const originTitle = isExtra ? 'GenRank 병원 순위 원문에서 확인 (이 병원은 AI 추천 60위 밖)' : `GenRank 원문에서 ${row.name} 보기`;
  return `<div class="rank-row"><button type="button" class="rr-open" data-rank-key="${esc(row.key)}" data-rank-type="${row.type}" aria-label="${esc(row.name)} 상세 보기">${rankTxt}<span class="rr-main"><span class="rr-name">${esc(row.name)}</span>${meta}</span><span class="rr-right">${aiLine}${offLine}</span></button><a class="rr-origin" href="${originUrl}" target="_blank" rel="noopener" title="${esc(originTitle)}" aria-label="${esc(originTitle)}">GenRank 원문 ↗</a></div>`;
}
function renderRankPanel() {
  if (!state.rankOpen) return;
  const catId = state.category; const cat = state.cats && state.cats[catId]; if (!cat) return;
  const off = state.officialByCat ? state.officialByCat[catId] : null;
  const sort = state.rankSort === 'official' && off ? 'official' : 'ai';
  state.rankSort = sort;
  const rule = rankPanelRows(catId, sort);
  const panel = $('#rankPanel'); if (!panel) return;
  $('#rankChip').textContent = `${cat.label} · 순위 목록`;
  $('#rankCount').textContent = `${rule.main.length + rule.extra.length}곳`;
  $('#rankTitle').textContent = (TAB_COPY[catId] || TAB_COPY.healthcare).headline;
  const wi = state.weekIndex; const week = state.weeks[wi] || cat.week_start;
  $('#rankSub').textContent = `서울 매핑 ${cat.mappedCount}/${cat.rankingCount} · GenRank 측정 주 ${week} · 매주 갱신 · 전주 대비 변동 표시 · ${sort === 'official' ? '공식 기록순' : 'AI 추천순'}`;
  const rol = $('#rankOriginLink'); if (rol) rol.href = genrankCategoryUrl(cat);
  const sortWrap = $('#rankSort');
  sortWrap.classList.toggle('hidden', !rule.officialAvailable);
  sortWrap.querySelectorAll('button').forEach((b) => { const on = b.dataset.sort === sort; b.classList.toggle('active', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
  let html = rule.main.map((r) => rankRowHtml(r, sort, rule.officialAvailable)).join('');
  if (rule.extra.length) html += `<div class="rank-section">${esc(rule.extraLabel)}</div>` + rule.extra.map((r) => rankRowHtml(r, sort, rule.officialAvailable)).join('');
  $('#rankList').innerHTML = html;
  let foot;
  if (catId === 'healthcare') {
    foot = '공식 기록순 = 건강보험심사평가원 병원정보서비스(15001698) 전문의 수 · 서울 매핑 15곳 기준. AI 누락 14곳은 서울 전문의 상위 20곳 중 GenRank AI 추천 60위(전국 214곳 중) 밖 병원입니다. AI 추천 순위는 품질·판매 순위가 아닙니다.';
  } else if (off) {
    foot = `공식 수치: ${off.ds.publisher} — ${off.ds.source} (${off.ds.periodLabel}). 공식 수치가 없는 항목은 “공식 없음”으로 표기합니다. AI 추천 순위는 품질·판매 순위가 아닙니다.`;
  } else {
    foot = '공개 무인증 공식 수치 없음 — AI 추천 추세만 표시합니다. AI 추천 순위는 품질·판매 순위가 아닙니다.';
  }
  $('#rankFoot').textContent = foot;
  $('#rankList').querySelectorAll('.rr-open').forEach((b) => b.addEventListener('click', () => openRankRow(b.dataset.rankKey, b.dataset.rankType)));
}
function openRankRow(key, type) {
  if (type === 'extra') {
    const h = findExtraHospByYkiho(key);
    if (h) selectExtraHospital(h);
    return;
  }
  const rt = catRuntime[state.category];
  const it = rt && rt.itemByKey.get(key);
  if (it) selectItem(it, { fly: true, source: 'rank-list' });
}
function openRankPanel() {
  if (!state.loaded || !state.cats) return;
  stopTour(true);
  hideDetail();
  state.rankOpen = true;
  state.rankSort = (state.heightMode === 'official' && officialAvailable(state.category)) ? 'official' : 'ai';
  const panel = $('#rankPanel'); if (panel) panel.hidden = false;
  renderRankPanel();
  const btn = $('#rankBtn'); if (btn) { btn.classList.add('active'); btn.setAttribute('aria-expanded', 'true'); }
  setDetailOpen(true);
  hideSearch();
}
function closeRankPanel() {
  const panel = $('#rankPanel'); if (panel) panel.hidden = true;
  state.rankOpen = false;
  const btn = $('#rankBtn'); if (btn) { btn.classList.remove('active'); btn.setAttribute('aria-expanded', 'false'); }
  setDetailOpen(!$('#detail').hidden);
}
function toggleRankPanel() { if (state.rankOpen) closeRankPanel(); else openRankPanel(); }
function setRankSort(sort) {
  if (sort === 'official' && !officialAvailable(state.category)) return;
  if (sort === 'official' || sort === 'ai') {
    if (state.heightMode !== sort) setHeightMode(sort);
  }
  state.rankSort = sort;
  if (state.rankOpen) renderRankPanel();
}

/* 핀 라벨 */
function rebuildLabels() {
  labelsRoot.innerHTML = '';
  labels = [];
  const catId = state.category;
  const rt = catRuntime[catId];
  if (!rt) return;
  const sorted = [...rt.cat.items].sort((a, b) => (a.rank ?? 999) - (b.rank ?? 999));
  for (const item of sorted) {
    const beacon = rt.beacons.find((b) => b.item.key === item.key);
    if (!beacon) continue;
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'pin';
    el.dataset.key = item.key;
    el.style.setProperty('--pin-color', CAT_VISUAL[catId].color);
    el.innerHTML = `<span class="pin-body"><span class="pin-rank"></span><span class="pin-name">${esc(item.name)}</span><span class="pin-dl"></span></span><span class="pin-line"></span><span class="pin-dot"></span>`;
    el.addEventListener('click', (e) => { e.stopPropagation(); selectItem(item, { fly: true, source: 'label' }); });
    el.addEventListener('pointerenter', () => { const d = item.district ? districtByName.get(item.district) : null; if (d) state.hoverDistrictKey = d.key; });
    el.addEventListener('pointerleave', () => { state.hoverDistrictKey = null; });
    labelsRoot.appendChild(el);
    labels.push({ item, el, rkEl: el.querySelector('.pin-rank'), dlEl: el.querySelector('.pin-dl'), beacon, lastContent: '' });
  }
  updateLabelContent();
}

function labelDelta(item, wi) {
  const s = itemAt(item, wi);
  if (!s) return null;
  const prev = wi > 0 ? itemAt(item, wi - 1) : null;
  if (!prev) return wi === state.weeks.length - 1 ? item.rank_delta : null;
  return prev.rank - s.rank;
}

function updateLabelContent() {
  const wi = state.weekIndex;
  const off = state.officialByCat ? state.officialByCat[state.category] : null;
  const useOff = state.heightMode === 'official' && !!off;
  for (const L of labels) {
    const s = itemAt(L.item, wi);
    const rank = s ? s.rank : null;
    const d = labelDelta(L.item, wi);
    const o = useOff ? off.byKey[L.item.key] : null;
    const key = `${rank}|${d}|${state.selectedKey === L.item.key}|${useOff ? (o ? 'o' + o.officialRank + ':' + o.gap : 'x') : 'ai'}`;
    if (L.lastContent === key) continue;
    L.lastContent = key;
    if (useOff) {
      if (o) {
        L.rkEl.textContent = pad2(o.officialRank);
        L.dlEl.innerHTML = deltaHtml(o.gap);
      } else {
        L.rkEl.textContent = '–';
        L.dlEl.innerHTML = '<span class="pin-delta missing">공식 없음</span>';
      }
    } else {
      L.rkEl.textContent = rank != null ? pad2(rank) : '–';
      L.dlEl.innerHTML = rank != null ? deltaHtml(d) : '';
    }
    L.el.classList.toggle('top1', useOff ? !!(o && o.officialRank === 1) : rank === 1);
    L.el.classList.toggle('selected', state.selectedKey === L.item.key);
    L.el.classList.toggle('compare', !!(state.compareKeys && state.compareKeys.includes(L.item.key)));
  }
}

function setCompareHighlight(keys) {
  state.compareKeys = keys && keys.length ? keys : null;
  for (const L of labels) L.el.classList.toggle('compare', !!(state.compareKeys && state.compareKeys.includes(L.item.key)));
}

/* ================================================================== */
/* 7. 테마 상태 & 적용                                                 */
/* ================================================================== */
const themeCur = {
  zenith: new THREE.Color(), mid: new THREE.Color(), horizon: new THREE.Color(), low: new THREE.Color(), flat: new THREE.Color(),
  sunDisc: new THREE.Color(), sunHalo: new THREE.Color(), sunColor: new THREE.Color(), sunDir: new THREE.Vector3(),
  sunStrength: 1, sunSize: 0.028,
  fogColor: new THREE.Color(), fogDensity: 0.000023,
  waterDeep: new THREE.Color(), waterMid: new THREE.Color(), waterShallow: new THREE.Color(),
  hemiSky: new THREE.Color(), hemiGround: new THREE.Color(), hemiInt: 1,
  ambientColor: new THREE.Color(), ambientInt: 0.5,
  dirColor: new THREE.Color(), dirInt: 2.5,
  ground: new THREE.Color(), plateBase: new THREE.Color(), plateTop: new THREE.Color(), wall: new THREE.Color(),
  districtTints: [new THREE.Color(), new THREE.Color(), new THREE.Color(), new THREE.Color(), new THREE.Color()],
  edgeColor: new THREE.Color(), edgeOpacity: 0.2,
  riverRim: new THREE.Color(), bridge: new THREE.Color(), bridgeLight: new THREE.Color(),
  rimColor: new THREE.Color(), rimStrength: 0.7, windowColor: new THREE.Color(), windowGlow: 1.5, windowDensity: 0.86,
  roadColor: new THREE.Color(), parkColor: new THREE.Color(), gridStrength: 0.3, parkStrength: 0.5,
  exposure: 1.06, plateMappedMix: 0.34,
};
let themeTarget = THEME_DEFS.sunset;
const COLOR_KEYS = ['zenith', 'mid', 'horizon', 'low', 'flat', 'sunDisc', 'sunHalo', 'sunColor', 'fogColor', 'waterDeep', 'waterMid', 'waterShallow', 'hemiSky', 'hemiGround', 'ambientColor', 'dirColor', 'ground', 'plateBase', 'plateTop', 'wall', 'edgeColor', 'riverRim', 'bridge', 'bridgeLight', 'rimColor', 'windowColor', 'roadColor', 'parkColor'];
const SCALAR_KEYS = ['sunStrength', 'sunSize', 'fogDensity', 'hemiInt', 'ambientInt', 'dirInt', 'edgeOpacity', 'rimStrength', 'windowGlow', 'windowDensity', 'gridStrength', 'parkStrength', 'exposure', 'plateMappedMix'];
const THEME_COLOR_MAP = {
  zenith: 'skyZenith', mid: 'skyMid', horizon: 'skyHorizon', low: 'skyLow', flat: 'skyFlat', fogColor: 'fogColor',
  waterDeep: 'waterDeep', waterMid: 'waterMid', waterShallow: 'waterShallow', hemiSky: 'hemiSky', hemiGround: 'hemiGround',
  ambientColor: 'ambientColor', dirColor: 'dirColor', ground: 'ground', plateBase: 'plateBase', plateTop: 'plateTop',
  wall: 'wall', edgeColor: 'edgeColor', riverRim: 'riverRim', bridge: 'bridge', bridgeLight: 'bridgeLight',
  rimColor: 'rimColor', windowColor: 'windowColor', sunDisc: 'sunDisc', sunHalo: 'sunHalo', sunColor: 'sunColor',
  roadColor: 'roadColor', parkColor: 'parkColor',
};

function setThemeCurFrom(t) {
  for (const k of COLOR_KEYS) themeCur[k].set(t[THEME_COLOR_MAP[k]]);
  for (let i = 0; i < themeCur.districtTints.length; i++) themeCur.districtTints[i].set(t.districtTints[i % t.districtTints.length]);
  themeCur.sunDir.copy(dirFromAzEl(t.sunAz, t.sunEl));
  for (const k of SCALAR_KEYS) themeCur[k] = t[k];
}
setThemeCurFrom(THEME_DEFS.sunset);
const _c1 = new THREE.Color(), _c2 = new THREE.Color(), _v1 = new THREE.Vector3();

function lerpTheme(dt) {
  const k = 1 - Math.exp(-dt * 3.0);
  const t = themeTarget;
  for (const ck of COLOR_KEYS) {
    _c1.set(t[THEME_COLOR_MAP[ck]]);
    themeCur[ck].lerp(_c1, k);
  }
  for (let i = 0; i < themeCur.districtTints.length; i++) {
    _c1.set(t.districtTints[i % t.districtTints.length]);
    themeCur.districtTints[i].lerp(_c1, k);
  }
  const sd = dirFromAzEl(t.sunAz, t.sunEl);
  themeCur.sunDir.lerp(sd, k).normalize();
  for (const sk of SCALAR_KEYS) themeCur[sk] = damp(themeCur[sk], t[sk], 3.0, dt);
}

function applyThemeAndFx(dt) {
  fx.height = damp(fx.height, state.toggles.height ? 1 : 0, 5.0, dt);
  fx.waves = damp(fx.waves, state.toggles.waves ? 1 : 0, 5.0, dt);
  fx.glint = damp(fx.glint, state.toggles.glint ? 1 : 0, 5.0, dt);
  fx.sky = damp(fx.sky, state.toggles.sky ? 1 : 0, 5.0, dt);
  fx.fog = damp(fx.fog, state.toggles.fog ? 1 : 0, 5.0, dt);
  fx.windows = damp(fx.windows, state.toggles.windows ? 1 : 0, 5.0, dt);
  fx.spires = damp(fx.spires, state.toggles.spires ? 1 : 0, 5.0, dt);

  // sky
  skyUniforms.uZenith.value.copy(themeCur.zenith);
  skyUniforms.uMid.value.copy(themeCur.mid);
  skyUniforms.uHorizon.value.copy(themeCur.horizon);
  skyUniforms.uLow.value.copy(themeCur.low);
  skyUniforms.uFlat.value.copy(themeCur.flat);
  skyUniforms.uSunDir.value.copy(themeCur.sunDir);
  skyUniforms.uSunDisc.value.copy(themeCur.sunDisc);
  skyUniforms.uSunHalo.value.copy(themeCur.sunHalo);
  skyUniforms.uSunColor.value.copy(themeCur.sunColor);
  skyUniforms.uSunSize.value = themeCur.sunSize;
  skyUniforms.uFogColor.value.copy(themeCur.fogColor);
  skyUniforms.uStrength.value = themeCur.sunStrength * fx.sky;
  skyUniforms.uSkyOn.value = fx.sky;
  skyUniforms.uTime.value = shared.time.value;

  // water
  waterUniforms.uTime.value = shared.time.value;
  waterUniforms.uCamPos.value.copy(camera.position);
  waterUniforms.uWaveAmp.value = fx.waves;
  waterUniforms.uFresnel.value = fx.glint;
  waterUniforms.uGlint.value = fx.glint * (0.55 + 0.45 * themeCur.sunStrength);
  waterUniforms.uSunDir.value.copy(themeCur.sunDir);
  waterUniforms.uSunColor.value.copy(themeCur.sunColor);
  waterUniforms.uDeep.value.copy(themeCur.waterDeep);
  waterUniforms.uMid.value.copy(themeCur.waterMid);
  waterUniforms.uSkyZenith.value.copy(themeCur.zenith);
  waterUniforms.uSkyMid.value.copy(themeCur.mid);
  waterUniforms.uSkyHorizon.value.copy(themeCur.horizon);
  waterUniforms.uFogColor.value.copy(themeCur.fogColor);
  waterUniforms.uFogDensity.value = themeCur.fogDensity * fx.fog;

  // fog & lights
  scene.fog.color.copy(themeCur.fogColor);
  scene.fog.density = themeCur.fogDensity * fx.fog;
  hemiLight.color.copy(themeCur.hemiSky);
  hemiLight.groundColor.copy(themeCur.hemiGround);
  hemiLight.intensity = themeCur.hemiInt;
  ambientLight.color.copy(themeCur.ambientColor);
  ambientLight.intensity = themeCur.ambientInt;
  sunLight.color.copy(themeCur.dirColor);
  sunLight.intensity = themeCur.dirInt;
  sunLight.position.copy(themeCur.sunDir).multiplyScalar(32000).add(_v1.set(0, 0, 1500));
  sunLight.target.position.set(0, 0, 1500);
  sunLight.target.updateMatrixWorld();

  renderer.toneMappingExposure = state.toggles.shadows ? themeCur.exposure : 1.0;

  // world materials
  groundMat.color.copy(themeCur.ground);
  plateBaseMat.color.copy(themeCur.plateBase);
  riverRimMat.color.copy(themeCur.riverRim);
  riverRimMat.opacity = 0.52 * Math.max(0.35, themeCur.sunStrength);
  bridgeDeckMat.color.copy(themeCur.bridge);
  bridgeLightMat.color.copy(themeCur.bridgeLight);

  // 랜드마크 웜 하이라이트 — 낮에는 은은하게, 밤에는 조금 더 밝게
  const lmK = state.theme === 'day' ? 0.35 : (state.theme === 'night' ? 1.15 : 1.0);
  for (const m of Object.values(lmMat)) {
    if (m.userData && typeof m.userData.baseEmissive === 'number') m.emissiveIntensity = m.userData.baseEmissive * lmK;
  }
  lmMat.glow.opacity = state.theme === 'day' ? 0.22 : (state.theme === 'night' ? 0.62 : 0.52);

  shared.winGlow.value = themeCur.windowGlow * fx.windows;
  shared.winColor.value.copy(themeCur.windowColor);
  shared.winDensity.value = themeCur.windowDensity;
  shared.rimColor.value.copy(themeCur.rimColor);
  shared.rimStrength.value = fx.windows * themeCur.rimStrength;
  shared.roadColor.value.copy(themeCur.roadColor);
  shared.parkColor.value.copy(themeCur.parkColor);
  shared.gridStrength.value = themeCur.gridStrength;
  shared.parkStrength.value = themeCur.parkStrength;
}

/* ================================================================== */
/* 8. 높이 · 색 · 스파이어 애니메이션                                   */
/* ================================================================== */
function districtTargetHeight(d) {
  const catId = state.category;
  const rt = catRuntime[catId];
  const wi = state.weekIndex;
  let bonus = 0;
  if (rt) {
    if (catId === 'realestate') {
      const item = rt.districtItems[d.name];
      if (item) {
        const s = itemAt(item, wi);
        if (s) bonus = 18 + 160 * Math.pow(clamp(s.score / rt.maxScore, 0, 1.1), 0.9);
      }
    } else {
      let sum = 0;
      for (const it of rt.itemsByDistrict[d.name] || []) {
        const s = itemAt(it, wi);
        if (s) sum += s.score;
      }
      if (sum > 0) bonus = 8 + 58 * Math.pow(Math.min(1, sum / (rt.maxScore * 2.2)), 0.8);
    }
  }
  return 11 + bonus * clamp(fx.height, 0, 1);
}

function updateDistricts(dt) {
  const rt = catRuntime[state.category];
  const kc = 1 - Math.exp(-dt * 3.0);
  const accent = rt ? rt.accent : _c2.set('#ffae5e');
  const wi = state.weekIndex;
  for (const d of districts) {
    d.targetH = districtTargetHeight(d);
    d.curH = damp(d.curH, d.targetH, 3.4, dt);
    d.upperMesh.scale.y = Math.max(2, d.curH);
    d.topY = PLATE_BASE_H + d.curH;
    if (d.buildingSets) for (const set of d.buildingSets) set.mesh.position.y = d.topY;
    if (d.landmarkGroups) for (const lg of d.landmarkGroups) lg.position.y = d.topY;

    let mapped = false;
    if (rt) {
      if (state.category === 'realestate') {
        const item = rt.districtItems[d.name];
        mapped = !!(item && itemAt(item, wi));
      } else {
        mapped = (rt.itemsByDistrict[d.name] || []).some((it) => itemAt(it, wi));
      }
    }
    d.mappedNow = mapped;

    // 선택·호버된 구/항목의 구 — 경계와 틴트를 끌어올려 정확한 구 윤곽을 보여 준다
    let selectedHere = false;
    if (state.selectedKey && rt) {
      const sel = rt.itemByKey.get(state.selectedKey);
      if (sel && sel.district === d.name) selectedHere = true;
    }
    if (state.selectedDistrictKey === d.key) selectedHere = true;
    const hoveredHere = state.hoverDistrictKey === d.key;
    const highlight = selectedHere || hoveredHere;

    const tint = themeCur.districtTints[d.tintIndex] || themeCur.plateTop;
    _c1.copy(tint).lerp(themeCur.plateTop, 0.24);
    if (mapped) _c1.lerp(accent, themeCur.plateMappedMix).multiplyScalar(1.05);
    if (highlight) _c1.lerp(accent, selectedHere ? 0.24 : 0.17).multiplyScalar(1.12);
    d.roofMat.color.lerp(_c1, kc);
    // 베이스 플레이트 — 같은 틴트를 눌러서 2단 플레이트의 단차를 살린다
    _c2.copy(tint).lerp(themeCur.plateBase, 0.52).multiplyScalar(0.92);
    if (highlight) _c2.lerp(accent, 0.2);
    d.baseMat.color.lerp(_c2, kc);
    d.wallMat.color.lerp(themeCur.wall, kc);
    // 가장자리 라인: 매핑된 구는 카테고리 색으로 또렷하게, 선택·호버 시 카테고리 색 경계로 강조
    _c2.copy(themeCur.edgeColor);
    if (mapped) _c2.lerp(accent, 0.42);
    if (highlight) _c2.copy(accent).lerp(themeCur.edgeColor, 0.12);
    d.edgeMat.color.lerp(_c2, kc);
    const targetEdgeOp = highlight ? 1.0 : (mapped ? Math.min(0.96, Math.max(themeCur.edgeOpacity * 1.35, 0.6)) : themeCur.edgeOpacity);
    d.edgeMat.opacity = damp(d.edgeMat.opacity, targetEdgeOp, 4.0, dt);
    const targetWidth = highlight ? (selectedHere ? 3.4 : 2.9) : (mapped ? 2.1 : 1.5);
    d.edgeMat.linewidth = damp(d.edgeMat.linewidth, targetWidth, 4.0, dt);
  }
}

function updateBeacons(dt) {
  const rt = catRuntime[state.category];
  if (!rt) return;
  const wi = state.weekIndex;
  const tNow = shared.time.value;
  const nowMs = performance.now();
  const blend = morphBlend(nowMs);
  const tweening = morphRunning(nowMs);
  const off = state.officialByCat ? state.officialByCat[state.category] : null;
  /* 발광(글로우) 강도 — 모드에 따라 부드럽게 보간 */
  rt.bodyMat.emissiveIntensity = 0.72 + 0.26 * blend;
  rt.haloMat.opacity = 0.17 + 0.10 * blend;
  const hMul = clamp(fx.height, 0, 1);

  for (const b of rt.beacons) {
    const d = b.district;
    const s = itemAt(b.item, wi);
    const prev = wi > 0 ? itemAt(b.item, wi - 1) : null;
    const delta = (s && prev) ? prev.rank - s.rank : (s && wi === state.weeks.length - 1 ? b.item.rank_delta : null);

    /* AI 추천 높이 (GenRank 점수) */
    let aiH = 14;
    if (s) {
      const norm = clamp(s.score / rt.maxScore, 0, 1.1);
      const base = b.isDistrictItem ? (46 + 330 * Math.pow(norm, 0.9)) : (70 + 630 * Math.pow(norm, 0.9));
      aiH = 14 + base * hMul;
    }
    /* 실제 공식 높이 (심평원 전문의 · 주민등록 인구 · 연간 입장객) — 공식 수치가 없는 항목은 14(작은 눈금) */
    let offH = aiH;
    let offValNorm = -1;
    if (off) {
      const o = off.byKey[b.item.key];
      if (o) {
        offValNorm = clamp(o.value / off.maxValue, 0, 1);
        const baseOff = b.isDistrictItem ? (46 + 330 * Math.pow(offValNorm, 0.9)) : (70 + 630 * Math.pow(offValNorm, 0.9));
        offH = 14 + baseOff * hMul;
      } else {
        offH = 14 + 10 * hMul;
      }
    }
    const targetH = aiH + (offH - aiH) * blend;
    if (tweening) b.curH = targetH; else b.curH = damp(b.curH, targetH, 3.2, dt);
    b.group.position.set(b.x, d.topY, b.z);

    b.body.scale.y = b.curH;
    b.crystal.position.y = b.curH + 12;
    b.halo.position.y = b.curH + 14;
    const pulse = 0.85 + 0.15 * Math.sin(tNow * 2.2 + b.x * 0.001);
    let glowMul = 1;
    if (off) {
      const gOff = offValNorm >= 0 ? (0.7 + 0.9 * Math.pow(offValNorm, 0.9)) : 0.35;
      glowMul = 1 + (gOff - 1) * blend;
    }
    b.halo.scale.setScalar(pulse * glowMul);

    // 가는 빛 핀 (모든 순위 지점)
    const missingOff = !!(off && offValNorm < 0);
    b.pin.scale.y = b.curH * 1.12 + 320 * (1 - (missingOff ? 0.75 * blend : 0));
    if (b.hit) b.hit.scale.y = Math.max(b.curH + 110, 220);
    b.pin.position.y = 0;
    const mover = s && delta != null && Math.abs(delta) >= 2;
    const activeMover = mover && fx.spires > 0.02;
    b.pinMat.color.copy(activeMover ? _c2.set(delta > 0 ? '#ffd56b' : '#ff7d95') : rt.accent);
    b.pinMat.opacity = ((0.42 + 0.10 * pulse + (b.item.key === state.selectedKey ? 0.22 : 0)) + (activeMover ? 0.24 * fx.spires : 0)) * (missingOff ? (1 - 0.72 * blend) : 1);

    // 급등/급락 빛기둥
    b.beam.visible = activeMover;
    if (activeMover) {
      b.beam.position.y = 0;
      b.beam.scale.y = b.curH * 1.28 + 440;
      b.beamMat.color.set(delta > 0 ? '#ffd56b' : '#ff7d95');
      b.beamMat.opacity = fx.spires * (0.16 + 0.22 * clamp(Math.abs(delta) / 6, 0.4, 1)) * (0.82 + 0.18 * Math.sin(tNow * 2.8 + b.x * 0.002));
    }
    if (b.ring) b.ring.scale.setScalar(0.9 + 0.12 * Math.sin(tNow * 2.0 + b.x * 0.001));
  }
}

const _proj = new THREE.Vector3();
let pinRects = [];
function updateLabels() {
  pinRects = [];
  if (state.category === 'healthcare' && (state.selectedGu || state.showMissing)) { for (const L of labels) L.el.style.display = 'none'; return; }
  if (!labels.length) return;
  const W = window.innerWidth, H = window.innerHeight;
  const bottomPad = W <= 560 ? 200 : 78;
  const wi = state.weekIndex;
  const offMode = state.officialByCat ? state.officialByCat[state.category] : null;
  const useOff = state.heightMode === 'official' && !!offMode;
  const effLabelRank = (c) => {
    if (useOff) { const o = offMode.byKey[c.L.item.key]; return o ? o.officialRank : 999; }
    return c.s.rank;
  };
  const candidates = [];
  for (const L of labels) {
    const s = itemAt(L.item, wi);
    if (!s) { L.el.style.display = 'none'; continue; }
    const b = L.beacon;
    const anchorY = b.district.topY + b.curH + 26;
    _proj.set(b.x, anchorY, b.z).project(camera);
    const inFront = _proj.z > -1 && _proj.z < 1;
    const sx = (_proj.x * 0.5 + 0.5) * W;
    const sy = (-_proj.y * 0.5 + 0.5) * H;
    const onScreen = inFront && sx > 44 && sx < W - 44 && sy > 64 && sy < H - bottomPad;
    const dist = camera.position.distanceTo(_v1.set(b.x, anchorY, b.z));
    candidates.push({ L, s, sx, sy, onScreen, dist, selected: L.item.key === state.selectedKey });
    L.el.style.display = 'none';
  }
  candidates.sort((a, b) => {
    if (Number(b.selected) !== Number(a.selected)) return Number(b.selected) - Number(a.selected);
    const ra = effLabelRank(a), rb = effLabelRank(b);
    return ra - rb;
  });
  const placed = [];
  for (const c of candidates) {
    if (!c.onScreen) continue;
    const rk = effLabelRank(c);
    const show = c.selected || rk <= 8 || (c.dist < 5200 && rk <= 14);
    if (!show) continue;
    const w = 28 + Math.min(c.L.item.name.length, 18) * 11 + 24;
    const h = 62; // body + line + dot
    const rect = { l: c.sx - w / 2, r: c.sx + w / 2, t: c.sy - h, b: c.sy + 2 };
    if (!c.selected) {
      const hit = placed.some((p) => !(rect.r < p.l - 4 || rect.l > p.r + 4 || rect.b < p.t - 4 || rect.t > p.b + 6));
      if (hit) continue;
    }
    placed.push(rect);
    pinRects.push({ l: rect.l - 8, r: rect.r + 8, t: rect.t - 8, b: rect.b + 2 });
    c.L.el.style.display = '';
    c.L.el.style.transform = `translate(${c.sx.toFixed(1)}px, ${c.sy.toFixed(1)}px) translate(-50%, -100%)`;
  }
}

/* 자치구 이름 라벨 — 핀 라벨과 겹치면 부드럽게 사라지고, 줌인·호버 시 전체 구 이름 */
const _projGu = new THREE.Vector3();
const _guWorld = new THREE.Vector3();
function updateDistrictLabels() {
  if (!guLabels.length) return;
  const W = window.innerWidth, H = window.innerHeight;
  const camDist = camera.position.distanceTo(controls.target);
  const zoomedIn = camDist < 9500;
  const cands = [];
  for (const L of guLabels) {
    const d = L.d;
    _guWorld.set(d.x, d.topY + 2, d.z);
    _projGu.copy(_guWorld).project(camera);
    const inFront = _projGu.z > -1 && _projGu.z < 1;
    const sx = (_projGu.x * 0.5 + 0.5) * W;
    const sy = (-_projGu.y * 0.5 + 0.5) * H + 11;
    const bottomPad = W <= 560 ? 210 : 70;
    const onScreen = inFront && sx > 18 && sx < W - 18 && sy > 40 && sy < H - bottomPad;
    const hovered = state.hoverDistrictKey === d.key;
    const selected = state.selectedDistrictKey === d.key;
    cands.push({ L, sx, sy, onScreen, full: hovered || selected || zoomedIn, active: hovered || selected, area: d.area });
  }
  cands.sort((a, b) => b.area - a.area);
  const placed = [];
  for (const c of cands) {
    const L = c.L;
    if (!c.onScreen) {
      if (!L.el.classList.contains('dim')) L.el.classList.add('dim');
      continue;
    }
    const text = c.full ? L.full : L.short;
    if (L.shown !== text) { L.shown = text; L.el.textContent = text; }
    if (L.fullMode !== c.full) { L.fullMode = c.full; L.el.classList.toggle('full', c.full); }
    L.el.classList.toggle('active', c.active);
    L.el.style.transform = `translate(${c.sx.toFixed(1)}px, ${c.sy.toFixed(1)}px) translate(-50%, -50%)`;
    const w = (c.full ? 14 : 13) * text.length + 12;
    const h = c.full ? 26 : 18;
    const rect = { l: c.sx - w / 2, r: c.sx + w / 2, t: c.sy - h / 2, b: c.sy + h / 2 };
    const hitPin = pinRects.some((p) => !(rect.r < p.l || rect.l > p.r || rect.b < p.t || rect.t > p.b));
    const hitLabel = placed.some((p) => !(rect.r < p.l - 4 || rect.l > p.r + 4 || rect.b < p.t - 4 || rect.t > p.b + 4));
    const occluded = !c.active && (hitPin || hitLabel);
    L.el.classList.toggle('dim', occluded);
    if (!occluded) placed.push(rect);
  }
}

/* ================================================================== */
/* 9. 상세 카드                                                         */
/* ================================================================== */
function sparklineSvg(item, wi) {
  const weeks = state.weeks;
  const vals = item.series.map((s) => (s && typeof s.rank === 'number' ? s.rank : null));
  const nums = vals.filter((v) => v != null);
  if (!nums.length) return '<div class="d-note">주간 히스토리가 없습니다.</div>';
  const maxRank = Math.max(10, ...nums);
  // padT/padB 에 여유를 둬 상단 '#1' 라벨과 하단 '10위'·날짜 라벨이 겹치지 않게 한다.
  const W = 320, H = 134, padL = 10, padR = 10, padT = 22, padB = 40;
  const n = weeks.length;
  const X = (i) => padL + (i / Math.max(1, n - 1)) * (W - padL - padR);
  const Y = (r) => padT + ((r - 1) / Math.max(1, maxRank - 1)) * (H - padT - padB);
  let segs = [], seg = [];
  for (let i = 0; i < n; i++) {
    if (vals[i] == null) { if (seg.length > 1) segs.push(seg); seg = []; }
    else seg.push([X(i), Y(vals[i]), i, vals[i]]);
  }
  if (seg.length > 1) segs.push(seg);
  const path = segs.map((sg) => `<polyline points="${sg.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ')}" fill="none" stroke="var(--accent)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`).join('');
  const area = segs.map((sg) => {
    if (sg.length < 2) return '';
    const top = sg.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
    const base = H - padB;
    return `<polygon points="${sg[0][0].toFixed(1)},${base} ${top} ${sg[sg.length - 1][0].toFixed(1)},${base}" fill="url(#sparkGrad)" opacity="0.5"/>`;
  }).join('');
  let dots = '';
  for (let i = 0; i < n; i++) {
    if (vals[i] == null) continue;
    const cur = i === wi;
    dots += `<circle cx="${X(i).toFixed(1)}" cy="${Y(vals[i]).toFixed(1)}" r="${cur ? 4.5 : 2.8}" fill="${cur ? 'var(--accent)' : 'var(--glass-strong)'}" stroke="var(--accent)" stroke-width="1.8"/>`;
    if (cur) {
      const anchor = i >= n - 2 ? 'end' : (i === 0 ? 'start' : 'middle');
      dots += `<text x="${X(i).toFixed(1)}" y="${(Y(vals[i]) - 9).toFixed(1)}" text-anchor="${anchor}" font-size="11" font-weight="800" fill="var(--ink)">#${vals[i]}</text>`;
    }
  }
  const grid = `<line x1="${padL}" y1="${Y(1).toFixed(1)}" x2="${W - padR}" y2="${Y(1).toFixed(1)}" stroke="var(--line)" stroke-dasharray="3 4" stroke-width="1"/>
    <line x1="${padL}" y1="${(H - padB).toFixed(1)}" x2="${W - padR}" y2="${(H - padB).toFixed(1)}" stroke="var(--line)" stroke-width="1"/>
    <text x="${padL}" y="${(Y(1) - 4).toFixed(1)}" font-size="9" fill="var(--ink-faint)">1위</text>
    <text x="${W - padR}" y="${(H - padB + 12).toFixed(1)}" text-anchor="end" font-size="9" fill="var(--ink-faint)">${maxRank}위</text>
    <text x="${padL}" y="${H - 6}" font-size="9" fill="var(--ink-faint)">${shortDate(weeks[0])}</text>
    <text x="${W - padR}" y="${H - 6}" text-anchor="end" font-size="9" fill="var(--ink-faint)">${shortDate(weeks[n - 1])}</text>`;
  return `<svg class="spark" viewBox="0 0 ${W} ${H}" role="img" aria-label="최근 8주 순위 추이">
    <defs><linearGradient id="sparkGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="var(--accent)" stop-opacity="0.40"/><stop offset="100%" stop-color="var(--accent)" stop-opacity="0"/>
    </linearGradient></defs>
    ${grid}${area}${path}${dots}</svg>`;
}

/* ================================================================== */
/* 8c. 발견 사실 · 저장(북마크)                                         */
/* ================================================================== */
function shortHospName(name) {
  const s = String(name || '');
  if (/한강성심/.test(s)) return '한강성심';
  return s.replace(/\s*병원$/, '').trim();
}
function shortSpecName(name) {
  const s = String(name || '').replace(/\s*\([^)]*\)\s*$/, '').trim();
  if (/한강성심/.test(s)) return '한강성심';
  if (/서울대학교병원/.test(s)) return '서울대병원';
  if (/신촌세브란스/.test(s)) return '신촌세브란스';
  if (/서울성모/.test(s)) return '서울성모';
  if (/고려대구로/.test(s)) return '고려대구로';
  return s.replace(/\s*병원$/, '').trim();
}

function disc0SpecRank(key) {
  const hc = state.discoveries && state.discoveries.healthcare;
  return hc && hc.specRankByKey ? (hc.specRankByKey[key] || null) : null;
}

/* ================================================================== */
/* 8b. 실제 공식 데이터 런타임 — 병원(심평원) + 주거·문화·관광(공식)     */
/* ================================================================== */
const SHOPPING_NO_DATA_NOTE = '공개된 무인증 공식 수치 없음 · AI 추천 추세만 표시';

function shortMetricName(name) {
  let s = String(name || '').replace(/\s*\([^)]*\)\s*$/, '').trim();
  if (/한강성심/.test(s)) return '한강성심';
  if (/서울대학교병원/.test(s)) return '서울대병원';
  if (/고려대구로/.test(s)) return '고려대구로';
  if (/국립중앙박물관/.test(s)) return '국립중앙박물관';
  if (/서울시립미술관/.test(s)) return '서울시립미술관';
  if (/서울스카이/.test(s)) return '서울스카이';
  if (/롯데월드/.test(s)) return '롯데월드';
  if (/서대문자연사박물관/.test(s)) return '서대문자연사박물관';
  if (/창덕궁/.test(s)) return '창덕궁';
  if (/국립현대미술관/.test(s)) return '국립현대미술관';
  return s.replace(/\s*병원$/, '').trim();
}

/* 카테고리별 공식 데이터 런타임을 만든다 — 모든 수치는 실측 JSON(hira · seoul_official_extra)에서 읽는다 */
function buildOfficialRuntime() {
  const out = {};
  const datasets = (state.official && state.official.datasets) || null;
  for (const cid of CAT_ORDER) {
    const cat = state.cats && state.cats[cid];
    if (!cat) continue;
    if (cid === 'healthcare') {
      const rows = [];
      for (const it of cat.items) {
        const h = it.hira;
        if (!h || typeof h.specialists !== 'number') continue;
        rows.push({ key: it.key, name: it.name, short: shortMetricName(it.name), value: h.specialists, aiRank: it.rank ?? null, officialRank: 0, gap: 0 });
      }
      if (!rows.length) { out[cid] = null; continue; }
      rows.sort((a, b) => (b.value - a.value) || ((a.aiRank ?? 999) - (b.aiRank ?? 999)));
      rows.forEach((r, i) => { r.officialRank = i + 1; r.gap = (r.aiRank ?? r.officialRank) - r.officialRank; });
      out[cid] = {
        ds: {
          source: '건강보험심사평가원 병원정보서비스(15001698)', sourceShort: '심평원 전문의 수',
          metric: '전문의 수', metricShort: '전문의 수', unit: '명', periodLabel: '심평원 병원정보서비스',
          publisher: '건강보험심사평가원', url: 'https://www.data.go.kr/data/15001698/openapi.do',
          scopeLabel: `서울 매핑 ${rows.length}곳`, scopeCount: rows.length, method: '',
        },
        rows, byKey: Object.fromEntries(rows.map((r) => [r.key, r])), maxValue: rows[0].value,
        climb: rows.filter((r) => r.gap > 0).sort((a, b) => b.gap - a.gap)[0] || null,
        drop: rows.filter((r) => r.gap < 0).sort((a, b) => a.gap - b.gap)[0] || null,
        matched: rows.length, missing: cat.items.length - rows.length,
      };
      continue;
    }
    const d = datasets && datasets[cid];
    if (!d || !d.available) { out[cid] = null; continue; }
    const rows = [];
    for (const it of cat.items) {
      const o = d.items && d.items[it.key];
      if (!o) continue;
      rows.push({ key: it.key, name: it.name, short: shortMetricName(it.name), value: o.value, value2: o.value2, aiRank: it.rank ?? null, officialRank: o.officialRank, gap: (it.rank ?? o.officialRank) - o.officialRank });
    }
    if (!rows.length) { out[cid] = null; continue; }
    rows.sort((a, b) => a.officialRank - b.officialRank);
    const maxValue = Math.max(...rows.map((r) => r.value));
    out[cid] = {
      ds: d, rows, byKey: Object.fromEntries(rows.map((r) => [r.key, r])), maxValue,
      climb: rows.filter((r) => r.gap > 0).sort((a, b) => b.gap - a.gap)[0] || null,
      drop: rows.filter((r) => r.gap < 0).sort((a, b) => a.gap - b.gap)[0] || null,
      matched: rows.length, missing: cat.items.length - rows.length,
    };
  }
  return out;
}

function officialAvailable(catId) { return !!(state.officialByCat && state.officialByCat[catId]); }

function officialBannerHtml(catId) {
  const off = state.officialByCat && state.officialByCat[catId];
  if (!off) return '';
  const ds = off.ds;
  const parts = [];
  if (off.climb) parts.push(`<span class="up">${esc(off.climb.short)} ▲${off.climb.gap}</span> 상승`);
  if (off.drop) parts.push(`<span class="down">${esc(off.drop.short)} ▼${-off.drop.gap}</span> 하락`);
  const lead = catId === 'healthcare'
    ? '높이 기준: <b>심평원 전문의 수</b>'
    : `높이 기준: <b>${esc(ds.sourceShort || ds.metric)}</b> (${esc(ds.periodLabel)})`;
  const scope = catId === 'healthcare'
    ? `${esc(ds.scopeLabel)}`
    : `${esc(ds.metric)} · ${esc(ds.scopeLabel)} 중 ${off.matched}곳 매칭` + (off.missing ? ` · 나머지 ${off.missing}곳 공식 수치 없음` : '');
  const move = parts.length ? ` — ${parts.join(' · ')}` : '';
  return `${lead}${move} · ${scope}`;
}

function updateMorphUI() {
  const cid = state.category;
  const off = state.officialByCat && state.officialByCat[cid];
  const avail = !!off;
  const mode = state.heightMode === 'official' && avail ? 'official' : 'ai';
  document.querySelectorAll('#morphSwitch button').forEach((b) => {
    const on = b.dataset.mode === mode;
    b.classList.toggle('active', on);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
    if (b.dataset.mode === 'official') {
      b.disabled = !avail;
      b.title = avail
        ? `${off.ds.source || '공식 데이터'}${off.ds.periodLabel ? ' · ' + off.ds.periodLabel : ''} — 높이와 발광을 공식 수치 기준으로 다시 세웁니다`
        : SHOPPING_NO_DATA_NOTE;
    }
  });
  const src = $('#morphSrc');
  if (src) {
    src.textContent = mode === 'official'
      ? (off.ds.sourceShort || off.ds.metric)
      : (avail ? 'GenRank AI 점수' : '공식 수치 없음 · AI 추세만');
    src.title = mode === 'official' && avail ? off.ds.source : '';
  }
  const banner = $('#morphBanner');
  if (banner) {
    if (mode === 'official' && off) { banner.innerHTML = officialBannerHtml(cid); banner.hidden = false; }
    else { banner.hidden = true; banner.innerHTML = ''; }
  }
  labelsRoot.classList.toggle('off-mode', mode === 'official');
}

function setHeightMode(mode, { silent = false } = {}) {
  if (mode === 'official' && !officialAvailable(state.category)) {
    if (!silent) showToast(SHOPPING_NO_DATA_NOTE);
    mode = 'ai';
  }
  if (state.heightMode === mode) return;
  state.heightMode = mode;
  startMorph(mode === 'official' ? 1 : 0);
  updateMorphUI();
  updateLabelContent();
  updateAttribution();
  renderDiscoveryStrip();
  if (state.rankOpen) {
    state.rankSort = (mode === 'official' && officialAvailable(state.category)) ? 'official' : 'ai';
    renderRankPanel();
  }
  if (!silent) showToast(mode === 'official' ? '실제 공식 데이터 기준으로 높이를 다시 세웁니다' : 'AI 추천 점수 기준 높이로 돌아왔습니다');
}

/* 모든 발견 문장은 실측 JSON(seoul_genrank.json · hira)에서 계산한다 — 숫자를 하드코딩하지 않는다 */
function computeDiscoveries(genrank) {
  const cats = genrank.categories || {};
  const out = { byCat: {}, healthcare: null };
  const hc = cats.healthcare;
  if (hc && hc.items && hc.items.length) {
    const items = [...hc.items].sort((a, b) => (a.rank ?? 999) - (b.rank ?? 999));
    const top = items[0];
    const topSpec = (top.hira && top.hira.specialists) || 0;
    const r46 = items.filter((it) => it.rank >= 4 && it.rank <= 6 && it.hira);
    const sum46 = r46.reduce((s, it) => s + (it.hira.specialists || 0), 0);
    const pct = topSpec ? (sum46 / topSpec * 100).toFixed(1) : '0.0';
    const names = r46.map((it) => `${shortHospName(it.name)} ${fmtInt(it.hira.specialists)}명`).join('·');
    const below100 = items.filter((it) => it.hira && typeof it.hira.specialists === 'number' && it.hira.specialists < 100).length;
    const sumAll = items.reduce((s, it) => s + ((it.hira && it.hira.specialists) || 0), 0);
    const rk46a = r46[0] ? r46[0].rank : 4, rk46b = r46.length ? r46[r46.length - 1].rank : 6;
    const specSorted = items.filter((it) => it.hira && typeof it.hira.specialists === 'number')
      .sort((a, b) => (b.hira.specialists - a.hira.specialists) || ((a.rank ?? 999) - (b.rank ?? 999)));
    const specOrder = specSorted.map((it, i) => {
      const specRank = i + 1;
      const aiRank = it.rank ?? null;
      return { key: it.key, name: it.name, short: shortSpecName(it.name), specialists: it.hira.specialists, aiRank, specRank, gap: (aiRank ?? specRank) - specRank };
    });
    const specRankByKey = Object.fromEntries(specOrder.map((r) => [r.key, r.specRank]));
    const climb = [...specOrder].sort((a, b) => b.gap - a.gap)[0];
    const drop = [...specOrder].sort((a, b) => a.gap - b.gap)[0];
    const specParts = [];
    if (climb && climb.gap > 0) specParts.push(`${climb.short} ${climb.specRank}위(▲${climb.gap} · AI ${climb.aiRank}위)`);
    if (drop && drop.gap < 0) specParts.push(`${drop.short} ${drop.specRank}위(▼${-drop.gap} · AI ${drop.aiRank}위)`);
    const specFact = specParts.length ? `공식 기록(심평원 전문의 수)으로 다시 세우면 — ${specParts.join(', ')}` : '';
    out.healthcare = {
      topName: top.name, topShort: shortHospName(top.name), topSpec, sum46, pct, below100, total: items.length, sumAll,
      specOrder, specRankByKey, specFact,
      ratioTopSum46: sum46 ? (topSpec / sum46).toFixed(1) : '—',
      r46Names: r46.map((it) => shortHospName(it.name)),
      heroLine: `AI 추천 ${rk46a}~${rk46b}위 병원 전문의 합 ${fmtInt(sum46)}명 = 1위 ${shortHospName(top.name)}(${fmtInt(topSpec)}명)의 ${pct}%`,
      line1: `GenRank 병원 ${r46[0] ? r46[0].rank : 4}~${r46.length ? r46[r46.length - 1].rank : 6}위(${names}) 전문의 합 ${fmtInt(sum46)}명 = 1위 ${top.name}(${fmtInt(topSpec)}명)의 ${pct}%`,
      line2: `상위 ${items.length}곳 중 ${below100}곳이 전문의 100명 미만`,
    };
    out.byCat.healthcare = [out.healthcare.line1, out.healthcare.line2];
  }
  const re = cats.realestate;
  if (re && re.items && re.items.length > 1) {
    const top10 = re.items.slice(0, 10);
    const guN = top10.filter((it) => it.kind === 'district').length;
    const a = re.items[0], b = re.items[1];
    out.byCat.realestate = [`주거 상위 ${top10.length}곳 중 ${guN}곳이 자치구 — 1위 ${a.name}(${fmt1(a.score)}), 2위 ${b.name}(${fmt1(b.score)})`];
  }
  const sh = cats.shopping;
  if (sh && sh.items && sh.items.length) {
    const top = sh.items[0];
    const mv = [...sh.items].filter((it) => typeof it.rank_delta === 'number').sort((a, b) => b.rank_delta - a.rank_delta)[0];
    out.byCat.shopping = [`쇼핑 1위 ${top.name}(${fmt1(top.score)})${mv && mv.rank_delta >= 2 ? ` · 이번 주 최대 상승 ${mv.name} +${mv.rank_delta}계단 (전국 ${mv.rank}위)` : ''}`];
  }
  const cu = cats.cultural;
  if (cu && cu.items && cu.items.length > 1) {
    const top = cu.items[0], second = cu.items[1];
    const ratio = second.score ? (top.score / second.score).toFixed(1) : '—';
    out.byCat.cultural = [`문화 1위 ${top.name}(${fmt1(top.score)})은 2위 ${second.name}(${fmt1(second.score)})의 ${ratio}배`];
  }
  const tr = cats.travel;
  if (tr && tr.items && tr.items.length) {
    const top = tr.items[0];
    const mv = [...tr.items].filter((it) => typeof it.rank_delta === 'number').sort((a, b) => b.rank_delta - a.rank_delta)[0];
    out.byCat.travel = [`관광 1위 ${top.name}(${fmt1(top.score)})${mv && mv.rank_delta >= 2 ? ` · 이번 주 최대 상승 ${mv.name} +${mv.rank_delta}계단 (전국 ${mv.rank}위)` : ''}`];
  }

  /* 병원 외 탭 — 공식 데이터(행정안전부 주민등록 인구 · 주요관광지점 입장객) 대조 발견.
   * 모든 문장은 state.officialByCat(실측 JSON에서 계산)에서 만들고 숫자를 하드코딩하지 않는다. */
  out.official = {};
  const off = state.officialByCat || {};
  const moveText = (o) => {
    const bits = [];
    if (o.climb) bits.push(`${o.climb.short} ▲${o.climb.gap}(공식 ${o.climb.officialRank}위 · AI ${o.climb.aiRank}위)`);
    if (o.drop) bits.push(`${o.drop.short} ▼${-o.drop.gap}(공식 ${o.drop.officialRank}위 · AI ${o.drop.aiRank}위)`);
    return bits.join(', ');
  };
  const topAiItem = (cid) => [...(cats[cid]?.items || [])].sort((a, b) => (a.rank ?? 999) - (b.rank ?? 999))[0];
  const reOff = off.realestate;
  if (reOff) {
    const top = reOff.rows[0];
    const aiTop = topAiItem('realestate');
    const aiTopO = aiTop ? reOff.byKey[aiTop.key] : null;
    const hero = aiTopO
      ? `AI 1위 ${aiTop.name}(인구 ${fmtInt(aiTopO.value)}명 · 공식 ${aiTopO.officialRank}위) vs 인구 1위 ${top.short}(${fmtInt(top.value)}명 · AI ${top.aiRank}위)`
      : `인구 1위 ${top.short} ${fmtInt(top.value)}명 · AI ${top.aiRank}위`;
    const strip = `공식 기록(행정안전부 주민등록 인구 ${reOff.ds.periodLabel})으로 다시 세우면 — ${moveText(reOff)} · 자치구 ${reOff.matched}곳만 공식 수치 있음`;
    out.official.realestate = { heroLine: hero, stripLine: strip, title: `${top.short} ${fmtInt(top.value)}명이 서울 25개 자치구 중 인구 1위 · GenRank AI 순위는 ${top.aiRank}위` };
  }
  const cuOff = off.cultural;
  if (cuOff) {
    const top = cuOff.rows[0];
    const aiTop = topAiItem('cultural');
    const aiTopO = aiTop ? cuOff.byKey[aiTop.key] : null;
    let hero = `2025년 입장객 1위 ${top.short} ${fmtInt(top.value)}명 · AI ${top.aiRank}위`;
    if (aiTopO && aiTop.key !== top.key) {
      const diff = top.value - aiTopO.value;
      hero = `AI 1위 ${aiTop.name}(${fmtInt(aiTopO.value)}명) vs 2025년 입장객 1위 ${top.short}(${fmtInt(top.value)}명) — ${diff > 0 ? fmtInt(diff) + '명 차이' : 'AI 우세'}`;
    }
    const strip = `공식 기록(주요관광지점 입장객 ${cuOff.ds.periodLabel})으로 다시 세우면 — ${moveText(cuOff)} · 공식 수치 ${cuOff.matched}곳만 있음`;
    out.official.cultural = { heroLine: hero, stripLine: strip, title: `${top.short} ${fmtInt(top.value)}명이 2025년 서울 주요관광지점 입장객 1위` };
  }
  const trOff = off.travel;
  if (trOff) {
    const top = trOff.rows[0];
    const aiTop = topAiItem('travel');
    const aiHasOfficial = aiTop && trOff.byKey[aiTop.key];
    const hero = `2025년 입장객 1위 ${top.short} ${fmtInt(top.value)}명(AI ${top.aiRank}위)${aiTop && !aiHasOfficial ? ` · AI 1위 ${aiTop.name}는 공식 입장객 통계 미집계` : ''}`;
    const strip = `공식 기록(주요관광지점 입장객 ${trOff.ds.periodLabel})으로 다시 세우면 — ${moveText(trOff)} · 공식 수치 ${trOff.matched}곳만 있음`;
    out.official.travel = { heroLine: hero, stripLine: strip, title: `${top.short} ${fmtInt(top.value)}명이 2025년 서울 주요관광지점 입장객 1위` };
  }
  out.official.shopping = { heroLine: '', stripLine: SHOPPING_NO_DATA_NOTE, title: SHOPPING_NO_DATA_NOTE, none: true };
  return out;
}

function renderDiscoveryStrip() {
  const el = $('#discovery');
  if (!el) return;
  const cid = state.category;
  const off = state.officialByCat && state.officialByCat[cid];
  const odisc = state.discoveries && state.discoveries.official && state.discoveries.official[cid];
  if (cid === 'healthcare' && state.hospTop && (state.showMissing || state.selectedGu)) {
    if (state.selectedGu) {
      const list = state.hospTop.byGu[state.selectedGu] || [];
      const topNames = list.slice(0, 3).map((h) => `${h.shortName} ${fmtInt(h.specialists)}명`).join(' · ');
      const miss = list.filter((h) => !h.inGenRankTop60).length;
      el.innerHTML = `<div class="disc-line"><span class="disc-tag">${esc(state.selectedGu)}:</span> <span class="disc-text">${esc(topNames)}${list.length > 3 ? ' …' : ''} — ${miss ? `상위 ${list.length}곳 중 ${miss}곳이 AI 추천엔 없음` : '모두 GenRank AI 추천 60위 안'}</span></div>`
        + `<div class="disc-src">서울 19,968곳 실측 · 심평원 전문의 수 기준 · GenRank AI 추천 60위(전국 214곳 중)</div>`;
      el.hidden = false;
      return;
    }
    const ms = state.hospTop.missingTop20 || [];
    el.innerHTML = `<div class="disc-line"><span class="disc-tag">AI 누락:</span> <span class="disc-text">서울 전문의 상위 20곳 중 ${ms.length}곳이 GenRank 60위 밖 — ${esc(ms.slice(0, 3).map((h) => `${h.shortName} ${fmtInt(h.specialists)}명`).join(' · '))} …</span></div>`
      + `<div class="disc-src">기준: GenRank AI 추천 60위(전국 214곳 중) · 출처: 건강보험심사평가원</div>`;
    el.hidden = false;
    return;
  }
  if (cid !== 'healthcare' && odisc) {
    const none = !!odisc.none;
    const src = none
      ? '출처: GenRank.com · 공개 공식 수치 없음'
      : `출처: GenRank.com · ${off ? off.ds.publisher : ''}`;
    el.innerHTML = `<div class="disc-line"><span class="disc-tag">${none ? '안내:' : '발견:'}</span> <span class="disc-text">${esc(odisc.stripLine || '')}</span></div>`
      + `<div class="disc-src">${esc(src)}</div>`;
    el.hidden = false;
    return;
  }
  const lines = (state.discoveries && state.discoveries.byCat[cid]) || [];
  if (!lines.length) { el.hidden = true; el.innerHTML = ''; return; }
  const isHealth = cid === 'healthcare';
  const src = isHealth ? '출처: GenRank.com · 건강보험심사평가원' : '출처: GenRank.com';
  /* 한 줄로 정리 — 병원 탭은 교차 데이터 '발견'(1위 vs 4~6위 문장은 상단 콜아웃이 맡고, 여기엔 두 번째 사실),
   * 나머지 탭은 순위 '요약'으로 정직하게 구분한다. */
  const text = isHealth && state.discoveries.healthcare ? (lines[1] || state.discoveries.healthcare.line2) : lines[0];
  el.innerHTML = `<div class="disc-line"><span class="disc-tag">${isHealth ? '발견:' : '요약:'}</span> <span class="disc-text">${esc(text)}</span></div>`
    + `<div class="disc-src">${esc(src)}</div>`;
  el.hidden = false;
}


/* AI 추천 신뢰도 성적표 — 카테고리별 감사 결과를 등급 하나로 압축한다.
 * 산출식(화면에 병기): 신뢰도 = 100 − 누락 감점(최대 50) − 순위 괴리 감점(최대 50)
 *  · 누락 감점 = 50 × (공식 상위권 중 AI 추천 60위 밖 비율) — 병원은 서울 전문의 상위 20곳 기준 실측.
 *    다른 카테고리는 공식 상위권 누락을 셀 수 없어 0으로 두고 대조 범위를 근거에 명시한다.
 *  · 괴리 감점 = 50 × min(1, 평균 |AI 순위 − 공식 순위| / 30) — 공식 대조 항목 실측.
 * 공식 수치가 없는 쇼핑은 채점 불가로 정직하게 표기한다. 모든 수치는 데이터에서 계산한다. */
function auditGrade(cid) {
  const cat = state.cats && state.cats[cid];
  const off = state.officialByCat && state.officialByCat[cid];
  if (!cat) return null;
  if (!off || !off.rows || !off.rows.length) {
    return { cid, label: cat.label, grade: null, score: null,
      basis: '채점 불가 — 공개된 공식 수치가 없어 AI 추세만 표시합니다',
      formula: '공식 기록이 있어야 감사할 수 있습니다' };
  }
  const gaps = off.rows.map((r) => Math.abs((r.aiRank ?? r.officialRank) - r.officialRank));
  const meanGap = gaps.reduce((x, y) => x + y, 0) / gaps.length;
  const gapPenalty = 50 * Math.min(1, meanGap / 30);
  let missingPenalty = 0, missingTxt = '';
  if (cid === 'healthcare' && state.hospTop && state.hospTop.missingTop20) {
    const miss = state.hospTop.missingTop20.length;
    missingPenalty = 50 * (miss / 20);
    const d = state.discoveries && state.discoveries.healthcare;
    missingTxt = `서울 전문의 상위 20곳 중 ${miss}곳 누락` + (d ? ` · AI 4~6위 전문의 합 ${fmtInt(d.sum46)}명 = 1위 ${fmtInt(d.topSpec)}명의 ${d.pct}%` : '');
  }
  const score = Math.max(0, Math.round(100 - missingPenalty - gapPenalty));
  const grade = score >= 85 ? 'A' : score >= 70 ? 'B' : score >= 55 ? 'C' : score >= 40 ? 'D' : 'F';
  const scopeTxt = cid === 'healthcare'
    ? `서울 매핑 ${off.matched}곳 대조`
    : `공식 대조 ${off.matched}곳뿐 (서울 매핑 ${cat.items.length}곳 중)`;
  const basis = [missingTxt, `평균 순위 괴리 ${meanGap.toFixed(1)}계단`, scopeTxt].filter(Boolean).join(' · ');
  const formula = `신뢰도 ${score} = 100 − 누락 감점 ${missingPenalty.toFixed(0)} − 괴리 감점 ${gapPenalty.toFixed(0)} (평균 괴리 ${meanGap.toFixed(1)}계단) · 측정 주 ${cat.week_start}`;
  return { cid, label: cat.label, grade, score, basis, formula, meanGap, missingPenalty, gapPenalty, matched: off.matched };
}
function renderAuditStrip() {
  const el = $('#auditStrip');
  if (!el) return;
  const a = auditGrade(state.category);
  if (!a) { el.hidden = true; el.innerHTML = ''; return; }
  if (!a.grade) {
    el.innerHTML = `<span class="audit-grade none" aria-hidden="true">—</span><span class="audit-main"><b>${esc(a.label)} AI 추천 신뢰도 · 채점 불가</b><span>${esc(a.basis)}</span></span>`;
  } else {
    el.innerHTML = `<span class="audit-grade g${a.grade}" aria-hidden="true">${a.grade}</span>`
      + `<span class="audit-main"><b>${esc(a.label)} AI 추천 신뢰도 ${a.grade} · ${a.score}점</b><span>${esc(a.basis)}</span><span class="audit-formula">${esc(a.formula)}</span></span>`
      + `<button type="button" class="audit-card-btn" id="auditCardBtn" title="신뢰도 성적표 공유 카드 PNG 저장">성적표 카드</button>`;
    const btn = el.querySelector('#auditCardBtn');
    if (btn) btn.addEventListener('click', () => downloadAuditCard(state.category));
  }
  el.hidden = false;
}
function drawAuditCardCanvas(cid) {
  const a = auditGrade(cid);
  const cat = state.cats[cid] || {};
  const W = 1080, H = 1080, P = 72;
  const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
  const c = canvas.getContext('2d');
  c.fillStyle = '#0c1024'; c.fillRect(0, 0, W, H);
  c.fillStyle = '#ff6579'; c.fillRect(0, 0, W, 10);
  c.textBaseline = 'middle'; c.textAlign = 'left';
  c.font = '800 26px ' + SHARE_FONT;
  const eyebrow = 'AI 추천 신뢰도 성적표';
  const ew = c.measureText(eyebrow).width + 36;
  c.fillStyle = '#ffb469'; _cardRoundRect(c, P, 58, ew, 46, 23); c.fill();
  c.fillStyle = '#2a1307'; c.fillText(eyebrow, P + 18, 82);
  c.fillStyle = 'rgba(253,244,233,.78)'; c.font = '800 28px ' + SHARE_FONT; c.textAlign = 'right';
  c.fillText('AI가 그린 서울', W - P, 82);
  c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  c.fillStyle = '#fdf4e9'; c.font = '850 76px ' + SHARE_FONT;
  c.fillText(`${a.label} AI 추천`, P, 220);
  c.fillStyle = a.grade === 'D' || a.grade === 'F' ? '#ff8d9c' : '#5ce3b6';
  c.font = '850 340px ' + SHARE_FONT;
  c.fillText(a.grade || '—', P, 580);
  c.fillStyle = '#fdf4e9'; c.font = '850 92px ' + SHARE_FONT;
  c.fillText(a.score != null ? `${a.score}점` : '채점 불가', P + 300, 520);
  c.fillStyle = 'rgba(253,240,226,.72)'; c.font = '700 30px ' + SHARE_FONT;
  c.fillText('공식 기록으로 감사한 결과', P + 302, 572);
  let y = 660;
  c.fillStyle = '#fdf4e9'; c.font = '800 36px ' + SHARE_FONT;
  for (const ln of _cardWrap(c, a.basis, W - P * 2).slice(0, 3)) { c.fillText(ln, P, y); y += 50; }
  y += 10;
  c.fillStyle = 'rgba(253,240,226,.62)'; c.font = '600 25px ' + SHARE_FONT;
  for (const ln of _cardWrap(c, a.formula, W - P * 2).slice(0, 2)) { c.fillText(ln, P, y); y += 36; }
  c.fillStyle = 'rgba(255,255,255,.16)'; c.fillRect(P, 1000, W - P * 2, 2);
  c.font = '800 24px ' + SHARE_FONT; c.fillStyle = '#fdf4e9';
  c.fillText('출처: GenRank.com · 공공데이터 공식 기록', P, 1036);
  c.textAlign = 'right'; c.fillStyle = '#ffb469'; c.fillText('ctrl-j.xyz/tools/ai-seoul-3d', W - P, 1036);
  c.textAlign = 'left'; c.font = '600 19px ' + SHARE_FONT; c.fillStyle = 'rgba(253,240,226,.55)';
  c.fillText(`측정 주 ${cat.week_start || ''} · AI 추천 순위는 품질·판매 순위가 아닙니다.`, P, 1068);
  return canvas;
}
async function downloadAuditCard(cid) {
  try {
    if (document.fonts && document.fonts.ready) { try { await document.fonts.ready; } catch (_) { /* 폴백 */ } }
    const canvas = drawAuditCardCanvas(cid);
    const blob = await new Promise((res) => canvas.toBlob(res, 'image/png'));
    if (!blob) throw new Error('toBlob failed');
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `ai-seoul-audit-${cid}.png`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    showToast('신뢰도 성적표 카드를 저장했습니다');
  } catch (e) { showToast('성적표 카드를 만들지 못했습니다. 잠시 후 다시 시도해 주세요'); }
}

/* 상단 좌 타이틀 아래 — 첫 화면에서 1초 안에 보이는 교차 발견 콜아웃 (병원 + 공식 데이터가 있는 탭) */
function renderHeroDiscovery() {
  const el = $('#heroDiscovery');
  const tx = $('#heroDiscoveryText');
  if (!el || !tx) return;
  const cid = state.category;
  const cat = state.cats && state.cats[cid];
  const origin = $('#heroOriginLink');
  if (origin && cat) origin.href = genrankCategoryUrl(cat);
  const cta = $('#missingCta');
  if (cta) cta.hidden = cid !== 'healthcare';
  renderAuditStrip();
  const fresh = $('#heroFresh');
  if (fresh && cat) fresh.textContent = `측정 주 ${cat.week_start} · 매주 갱신`;
  if (cid === 'healthcare') {
    const d = state.discoveries && state.discoveries.healthcare;
    if (!d) { el.hidden = true; return; }
    tx.textContent = d.heroLine;
    el.title = `AI 추천 4~6위 ${d.r46Names.join('·')} vs 1위 ${d.topShort} — 심평원 공식 전문의 수로 비교`;
    el.hidden = false;
    return;
  }
  const odisc = state.discoveries && state.discoveries.official && state.discoveries.official[cid];
  const off = state.officialByCat && state.officialByCat[cid];
  if (!off || !odisc || odisc.none || !odisc.heroLine) { el.hidden = true; return; }
  tx.textContent = odisc.heroLine;
  el.title = odisc.title || odisc.heroLine;
  el.hidden = false;
}

/* 병원 상세 카드용 — 이 병원 전문의 수와 1위 서울아산병원(1,135명)을 같은 눈금 막대로 비교 */
function hiraCompareHtml(item, h, disc) {
  if (!disc || typeof h.specialists !== 'number' || !disc.topSpec) return '';
  const top = disc.topSpec, mine = h.specialists;
  const topShort = disc.topShort || shortHospName(disc.topName);
  if (item.rank === 1) {
    const pct46 = Math.max(0.8, disc.sum46 / top * 100);
    const mult = disc.ratioTopSum46 || (disc.sum46 ? (top / disc.sum46).toFixed(1) : '—');
    return `<div class="hira-cmp" role="img" aria-label="${esc(topShort)} 전문의 ${fmtInt(top)}명, 4~6위 3곳 합 ${fmtInt(disc.sum46)}명, ${mult}배 차이">
      <div class="hc-title"><span>전문의 수 · 1위 vs 4~6위 3곳 합</span><span class="hc-x">${mult}×</span></div>
      <div class="hc-row"><span class="hc-lab">${esc(topShort)} <em>#1</em></span><div class="hc-track"><div class="hc-bar" style="width:100%"></div></div><b class="hc-val">${fmtInt(top)}명</b></div>
      <div class="hc-row"><span class="hc-lab">4~6위 3곳 합</span><div class="hc-track"><div class="hc-bar sub" style="width:${pct46.toFixed(1)}%"></div></div><b class="hc-val">${fmtInt(disc.sum46)}명</b></div>
      <div class="hc-foot"><b>${mult}×</b> 차이 — 4~6위 합이 1위의 <b>${disc.pct}%</b>${disc.r46Names && disc.r46Names.length ? ` (${disc.r46Names.map(esc).join('·')})` : ''}</div>
    </div>`;
  }
  const pct = mine > 0 ? Math.min(100, mine / top * 100) : 0;
  const barW = Math.max(1.2, pct);
  const ratio = mine > 0 ? top / mine : null;
  const ratioTxt = ratio == null ? '—' : ratio.toFixed(1);
  const pctTxt = pct < 10 ? pct.toFixed(1) : String(Math.round(pct));
  return `<div class="hira-cmp" role="img" aria-label="전문의 ${fmtInt(mine)}명, 1위 ${esc(topShort)} ${fmtInt(top)}명 대비 ${pct.toFixed(1)}%">
    <div class="hc-title"><span>전문의 수 · 1위 ${esc(topShort)} 대비</span><span class="hc-x">${pctTxt}%</span></div>
    <div class="hc-row"><span class="hc-lab">이 병원 <em>#${item.rank ?? '—'}</em></span><div class="hc-track"><div class="hc-bar${pct < 1 ? ' tiny' : ''}" style="width:${barW.toFixed(1)}%"></div></div><b class="hc-val">${fmtInt(mine)}명</b></div>
    <div class="hc-row ghost"><span class="hc-lab">${esc(topShort)} <em>#1</em></span><div class="hc-track"><div class="hc-bar ref" style="width:100%"></div></div><b class="hc-val">${fmtInt(top)}명</b></div>
    <div class="hc-foot">${ratioTxt === '—' ? '전문의 수가 없습니다' : `<b>${ratioTxt}×</b> 적음 — 1위 ${esc(topShort)} ${fmtInt(top)}명의 ${pctTxt}%`}</div>
  </div>`;
}

/* 병원 외 탭 상세 카드 — 공식 데이터(주민등록 인구 · 주요관광지점 입장객) 대조 블록 */
function officialCardHtml(item, catId) {
  const off = state.officialByCat[catId];
  if (!off) return '';
  const ds = off.ds;
  const o = off.byKey[item.key];
  if (!o) {
    return `<div class="d-section"><div class="official">
      <div class="official-head"><span class="seal">${ICON.check}</span>${esc(ds.source)} · ${esc(ds.periodLabel)}</div>
      <p class="official-missing">이 항목(${esc(item.name)})은 ${esc(ds.scopeLabel)} 공식 통계(${esc(ds.metric)})에 없어 공식 수치가 없습니다. GenRank AI 추천 순위만 표시합니다.</p>
      <div class="official-sub">출처: ${esc(ds.publisher)} — ${esc(ds.source)} · <a href="${esc(ds.url)}" target="_blank" rel="noopener">원문 보기</a></div>
    </div></div>`;
  }
  const top = off.rows[0];
  const pct = off.maxValue ? (o.value / off.maxValue * 100) : 0;
  const gapTxt = o.gap > 0 ? `▲ ${o.gap}` : (o.gap < 0 ? `▼ ${-o.gap}` : '—');
  const cls = o.gap > 0 ? 'up' : (o.gap < 0 ? 'down' : 'flat');
  const extra = (ds.value2Label && typeof o.value2 === 'number') ? ` · ${esc(ds.value2Label)} ${fmtInt(o.value2)}가구` : '';
  const pctTxt = pct < 10 ? pct.toFixed(1) : String(Math.round(pct));
  return `<div class="d-section"><div class="official">
    <div class="official-head"><span class="seal">${ICON.check}</span>${esc(ds.source)} · ${esc(ds.periodLabel)}</div>
    <div class="official-big"><b>${fmtInt(o.value)}<small>${esc(ds.unit || '')}</small></b><span>${esc(ds.metricShort || ds.metric)}${extra}</span></div>
    <div class="hira-specrank"><span>공식 기록 순위 · ${esc(ds.metricShort || ds.metric)}</span><b>${o.officialRank}위</b><span class="sr-of">/ ${esc(ds.scopeLabel)}</span><span class="sr-gap ${cls}">${gapTxt}</span><span class="sr-ai">AI 추천 ${item.rank}위</span></div>
    <div class="hira-cmp">
      <div class="hc-title"><span>${esc(ds.metricShort || ds.metric)} · 공식 1위 ${esc(top.short)} 대비</span><span class="hc-x">${pctTxt}%</span></div>
      <div class="hc-row"><span class="hc-lab">${esc(shortMetricName(item.name))} <em>#${item.rank ?? '—'}</em></span><div class="hc-track"><div class="hc-bar" style="width:${Math.max(1.2, pct).toFixed(1)}%"></div></div><b class="hc-val">${fmtInt(o.value)}${esc(ds.unit || '')}</b></div>
      <div class="hc-row ghost"><span class="hc-lab">${esc(top.short)} <em>#1</em></span><div class="hc-track"><div class="hc-bar ref" style="width:100%"></div></div><b class="hc-val">${fmtInt(top.value)}${esc(ds.unit || '')}</b></div>
      <div class="hc-foot">${o.officialRank === 1 ? `공식 1위 — AI 추천은 ${item.rank}위 (${gapTxt})` : `공식 ${o.officialRank}위 / ${esc(ds.scopeLabel)} · AI 추천 ${item.rank}위 대비 <b>${gapTxt}</b>`}</div>
    </div>
    <div class="official-sub">출처: ${esc(ds.publisher)} — ${esc(ds.source)} (${esc(ds.periodLabel)}) · <a href="${esc(ds.url)}" target="_blank" rel="noopener">원문 보기</a><br>${esc(ds.method || '')}</div>
  </div></div>`;
}

const SAVED_STORAGE_KEY = 'aiSeoul3d.saved.v1';
function loadSaved() {
  try {
    const raw = localStorage.getItem(SAVED_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x) => x && typeof x.cat === 'string' && typeof x.key === 'string') : [];
  } catch (_) { return []; }
}
let SAVED = loadSaved();
const savedId = (catId, key) => `${catId}:${key}`;
function isSaved(catId, key) { return SAVED.some((x) => x.cat === catId && x.key === key); }
function persistSaved() { try { localStorage.setItem(SAVED_STORAGE_KEY, JSON.stringify(SAVED)); } catch (_) { /* 저장소가 막혀 있으면 이번 세션만 유지 */ } }
function refreshSavedIndicator() {
  const btn = $('#searchBtn');
  if (btn) btn.classList.toggle('has-saved', SAVED.length > 0);
}
function toggleSaved(catId, item) {
  const id = savedId(catId, item.key);
  const on = !SAVED.some((x) => savedId(x.cat, x.key) === id);
  if (on) SAVED.push({ cat: catId, key: item.key, name: item.name, district: item.district || '', at: Date.now() });
  else SAVED = SAVED.filter((x) => savedId(x.cat, x.key) !== id);
  persistSaved();
  refreshSavedIndicator();
  showToast(on ? '저장했습니다 — 검색(돋보기)에서 다시 볼 수 있어요' : '저장을 해제했습니다');
  return on;
}

function renderDetail(item) {
  const catId = item._catId || state.category;
  const cat = state.cats[catId];
  const rt = catRuntime[catId];
  const wi = state.weekIndex;
  const s = itemAt(item, wi);
  const prev = wi > 0 ? itemAt(item, wi - 1) : null;
  const delta = s ? (prev ? prev.rank - s.rank : (wi === state.weeks.length - 1 ? item.rank_delta : null)) : null;
  const detail = $('#detail');
  const body = $('#detailBody');
  const kindLabel = { district: '자치구', neighborhood: '동네', landmark: '명소', hospital: '심평원 검증' }[item.kind] || '서울';
  const rankNow = s ? s.rank : null;
  const scoreNow = s ? s.score : null;

  let html = `
    <div class="d-top">
      <span class="d-chip">${esc(cat.label)} · ${esc(cat.title)}</span>
      <span class="d-chip kind">${kindLabel}</span>
      <span class="d-chip kind">전국 ${cat.total ?? '—'}곳 중</span>
      <a class="d-origin" href="${genrankEntityUrl(item)}" target="_blank" rel="noopener" title="GenRank 원문에서 ${esc(item.name)} 순위 보기">GenRank 원문 보기 ↗</a>
    </div>
    <h2 class="d-name">${esc(item.name)}</h2>
    <div class="d-district">서울 ${esc(item.district || '')}${item.district ? ' · ' : ''}GenRank AI 추천 순위 · 측정 주 ${esc(cat.week_start)}</div>
    <div class="d-rank-row">
      <div class="d-rank">${rankNow != null ? `#${rankNow}` : '—'}<small>위</small></div>
      <div>${rankNow != null ? deltaPill(delta) : '<span class="d-delta flat">이 주에는 30위 밖</span>'}</div>
      <div class="d-score"><b>${fmtScore(scoreNow)}</b><span>GenRank 점수</span></div>
    </div>`;

  if (rankNow == null) {
    html += `<p class="d-note">선택한 주차(${esc(state.weeks[wi])})의 GenRank 히스토리 상위 30위 안에 들지 않아 지도에서 잠시 숨김 처리됩니다. 슬라이더를 최신 주차로 옮기면 최신 순위를 볼 수 있습니다.</p>`;
  }

  // 바로가기 — 전화 걸기(심평원 전화번호) · 길찾기(네이버 지도 검색) · 저장(localStorage)
  const savedNow = isSaved(catId, item.key);
  const telHref = item.hira && item.hira.telno ? String(item.hira.telno).replace(/[^0-9+]/g, '') : '';
  const mapQuery = item.hira && item.hira.addr ? `${item.name} ${item.hira.addr}` : `${item.name} 서울`;
  const mapUrl = `https://map.naver.com/p/search/${encodeURIComponent(mapQuery)}`;
  html += `<div class="d-actions">
    ${telHref ? `<a class="d-act" href="tel:${esc(telHref)}" aria-label="${esc(item.name)} 전화 걸기">${ICON.phone}전화 걸기</a>` : ''}
    <a class="d-act" href="${mapUrl}" target="_blank" rel="noopener" aria-label="${esc(item.name)} 길찾기">${ICON.directions}길찾기</a>
    <button type="button" class="d-act${savedNow ? ' saved' : ''}" id="saveBtn" aria-pressed="${savedNow}">${savedNow ? ICON.bookmarkOn : ICON.bookmark}${savedNow ? '저장됨' : '저장'}</button>
  </div>`;

  let hiraHtml = '';
  if (item.hira) {
    const h = item.hira;
    let specRankLine = '';
    const specRank = disc0SpecRank(item.key);
    if (specRank && state.discoveries && state.discoveries.healthcare) {
      const hcDisc = state.discoveries.healthcare;
      const g = (item.rank ?? specRank) - specRank;
      const gapTxt = g > 0 ? `▲ ${g}` : (g < 0 ? `▼ ${-g}` : '—');
      const cls = g > 0 ? 'up' : (g < 0 ? 'down' : 'flat');
      specRankLine = `<div class="hira-specrank"><span>공식 기록 순위 · 심평원 전문의 수</span><b>${specRank}위</b><span class="sr-of">/ ${hcDisc.total}곳</span><span class="sr-gap ${cls}">${gapTxt}</span><span class="sr-ai">AI 추천 ${item.rank}위</span></div>`;
    }
    const etc = [h.mdeptSdrCnt ? `의과 ${fmtInt(h.mdeptSdrCnt)}명` : '', h.detySdrCnt ? `치과 ${fmtInt(h.detySdrCnt)}명` : '', h.cmdcSdrCnt ? `한방 ${fmtInt(h.cmdcSdrCnt)}명` : ''].filter(Boolean).join(' · ');
    let discLine = '';
    const disc = state.discoveries && state.discoveries.healthcare;
    if (disc && typeof h.specialists === 'number' && disc.topSpec) {
      if (item.rank === 1) {
        discLine = `1위 ${esc(item.name)} 전문의 ${fmtInt(h.specialists)}명은 상위 ${disc.total}곳 합(${fmtInt(disc.sumAll)}명)의 ${(h.specialists / disc.sumAll * 100).toFixed(1)}% · 4~6위 3곳 합(${fmtInt(disc.sum46)}명)의 ${(h.specialists / disc.sum46).toFixed(1)}배`;
      } else {
        discLine = `전문의 ${fmtInt(h.specialists)}명 = 1위 ${esc(disc.topName)}(${fmtInt(disc.topSpec)}명)의 ${(h.specialists / disc.topSpec * 100).toFixed(1)}% · 상위 ${disc.total}곳 중 ${disc.below100}곳이 100명 미만`;
      }
    }
    hiraHtml = `<div class="d-section">
      <div class="hira">
        <div class="hira-head"><span class="seal">${ICON.check}</span>건강보험심사평가원 공식 데이터 · 병원정보서비스(15001698)</div>
        <div class="hira-big">
          <div class="hb"><span>전문의 (과목별)</span><b>${fmtInt(h.specialists)}<small>명</small></b></div>
          <div class="hb"><span>총 의사 수</span><b>${fmtInt(h.drTotCnt)}<small>명</small></b></div>
        </div>
        ${specRankLine}
        ${hiraCompareHtml(item, h, disc)}
        <dl class="hira-rows">
          <div><dt>종별</dt><dd>${esc(h.clCdNm || '—')}</dd></div>
          <div><dt>전문의</dt><dd>${fmtInt(h.specialists)}명${etc ? ` (${etc})` : ''}</dd></div>
          <div><dt>주소</dt><dd>${esc(h.addr || '—')}</dd></div>
          <div><dt>전화</dt><dd>${esc(h.telno || '—')}</dd></div>
          <div><dt>개원</dt><dd>${esc(h.estbDd || '—')}</dd></div>
          <div><dt>심평원</dt><dd>${esc(h.name || '')}</dd></div>
        </dl>
        ${discLine ? `<div class="hira-disc"><span class="disc-tag">발견:</span> ${discLine}</div>` : ''}
        <div class="hira-sub">출처: 건강보험심사평가원. GenRank AI 순위와 심평원 공식 의사·전문의 수를 같은 카드에서 나란히 비교합니다. 지도 좌표도 심평원 API의 XPos·YPos(경도·위도)를 그대로 사용했습니다. AI 추천 순위는 품질·판매 순위가 아닙니다.</div>
      </div>
    </div>`;
  }

  /* 정보 순서: 순위·점수 → 바로가기 → 최근 8주 순위 추이(스파크라인) → 심평원/공식 데이터(비교 막대) → 같은 구 항목.
   * 1440×900에서 상세 카드를 열면 8주 스파크라인과 비교 막대가 스크롤 없이 함께 보인다. */
  let officialHtml = '';
  if (catId !== 'healthcare' && state.officialByCat && state.officialByCat[catId]) officialHtml = officialCardHtml(item, catId);
  html += `<div class="d-section d-spark-sec">
    <h3>최근 8주 순위 추이 <span>위로 갈수록 높은 순위 · 주차 클릭 시 이동</span></h3>
    ${sparklineSvg(item, wi)}
    <div class="d-weeks">${state.weeks.map((w, i) => {
      const v = itemAt(item, i);
      return `<button type="button" class="d-week${i === wi ? ' cur' : ''}" data-wi="${i}"><span>${shortDate(w)}</span><b>${v ? `#${v.rank}` : '—'}</b></button>`;
    }).join('')}</div>
  </div>`;
  html += hiraHtml + officialHtml;

  if (rt) {
    const mates = (rt.itemsByDistrict[item.district] || []).filter((x) => x.key !== item.key && itemAt(x, wi));
    if (mates.length) {
      mates.sort((a, b) => (itemAt(a, wi).rank - itemAt(b, wi).rank));
      html += `<div class="d-section"><h3>${esc(item.district)}의 다른 서울 항목 <span>${mates.length}곳</span></h3>
        <div class="d-list">${mates.slice(0, 5).map((x) => {
          const xs = itemAt(x, wi);
          return `<button type="button" class="d-list-item" data-goto="${esc(x.key)}"><b>#${xs.rank}</b>${esc(x.name)}<span class="li-dist">${esc(x.kind === 'hospital' ? '병원' : x.kind === 'neighborhood' ? '동네' : x.kind === 'district' ? '자치구' : '명소')}</span></button>`;
        }).join('')}</div></div>`;
    }
  }

  html += `<div class="d-links">
    <a class="primary" href="https://www.genrank.com/ko-kr/e/${encodeURIComponent(item.slug || item.name)}" target="_blank" rel="noopener">GenRank 원문 보기 ↗</a>
    <button type="button" id="shareCardBtn">${ICON.card}공유 카드 저장</button>
    <button type="button" id="copyLinkBtn">${ICON.link}이 화면 링크 복사</button>
  </div>
  <p class="d-note">출처: GenRank.com (측정 주 ${esc(cat.week_start)} · ${esc(cat.key)})${item.hira ? ' · 출처: 건강보험심사평가원' : ''}. GenRank 순위는 전국 기준이며, 3D 지도에는 서울에 있는 항목만 좌표로 매핑했습니다(서울 매핑 ${cat.mappedCount}/${cat.rankingCount}). AI 추천 순위는 품질·판매 순위가 아닙니다.</p>`;

  body.innerHTML = html;
  detail.hidden = false;
  setDetailOpen(true);
  detail.scrollTop = 0;
  detail.querySelectorAll('[data-wi]').forEach((b) => b.addEventListener('click', () => setWeekIndex(+b.dataset.wi, { stop: true })));
  detail.querySelectorAll('[data-goto]').forEach((b) => b.addEventListener('click', () => {
    const it = rt.itemByKey.get(b.dataset.goto);
    if (it) selectItem(it, { fly: true, source: 'detail' });
  }));
  const copyBtn = detail.querySelector('#copyLinkBtn');
  if (copyBtn) copyBtn.addEventListener('click', copyShareLink);
  const cardBtn = detail.querySelector('#shareCardBtn');
  if (cardBtn) cardBtn.addEventListener('click', () => downloadShareCard(item));
  const saveBtn = detail.querySelector('#saveBtn');
  if (saveBtn) saveBtn.addEventListener('click', () => {
    const now = toggleSaved(catId, item);
    saveBtn.classList.toggle('saved', now);
    saveBtn.setAttribute('aria-pressed', String(now));
    saveBtn.innerHTML = (now ? ICON.bookmarkOn : ICON.bookmark) + (now ? '저장됨' : '저장');
  });
}

function renderDistrictSummary(d) {
  const cat = state.cats[state.category];
  const rt = catRuntime[state.category];
  const wi = state.weekIndex;
  const items = ((rt && rt.itemsByDistrict[d.name]) || [])
    .map((it) => ({ it, s: itemAt(it, wi) })).filter((x) => x.s).sort((a, b) => a.s.rank - b.s.rank);
  const detail = $('#detail');
  let html = `<div class="d-top"><span class="d-chip">서울 25개 자치구</span><span class="d-chip kind">${esc(cat.label)} 탭</span></div>
    <h2 class="d-name">${esc(d.name)}</h2>
    <div class="d-district">GenRank 순위는 전국 기준 · 지도에는 서울 항목만 매핑</div>`;
  if (items.length) {
    html += `<div class="d-rank-row"><div class="d-rank">${items.length}<small>곳</small></div><div class="d-score"><b>#${items[0].s.rank}</b><span>이 구 최고 순위</span></div></div>
      <div class="d-section"><h3>${esc(cat.label)} · ${esc(d.name)}에 매핑된 GenRank 항목</h3><div class="d-list">${items.slice(0, 12).map(({ it, s }) => `<button type="button" class="d-list-item" data-goto="${esc(it.key)}"><b>#${s.rank}</b>${esc(it.name)}<span class="li-dist">${it.kind === 'hospital' ? '병원' : it.kind === 'district' ? '자치구' : it.kind === 'neighborhood' ? '동네' : '명소'}</span></button>`).join('')}</div></div>`;
  } else {
    html += `<div class="d-section"><p class="d-note">이 탭(${esc(cat.label)})의 상위 60위 안에는 ${esc(d.name)}에 매핑되는 GenRank 항목이 없습니다. 다른 탭을 눌러 보거나 빛기둥을 클릭해 보세요.</p></div>`;
  }
  html += `<div class="d-links"><a class="primary" href="https://www.genrank.com/ko-kr/c/${esc(cat.key)}" target="_blank" rel="noopener">이 순위의 GenRank 원문 ↗</a></div>`;
  detail.querySelector('#detailBody').innerHTML = html;
  detail.hidden = false;
  setDetailOpen(true);
  detail.querySelectorAll('[data-goto]').forEach((b) => b.addEventListener('click', () => {
    const it = rt.itemByKey.get(b.dataset.goto);
    if (it) selectItem(it, { fly: true, source: 'district-card' });
  }));
}

/* 공유 링크: ctrl-j 에서는 SEO 공유 페이지(/tools/ai-seoul-3d/{카테고리}/{키}),
 * GitHub Pages 에서는 해시 주소(#카테고리/키)를 복사한다. */
function isCtrlJHost() {
  const h = location.hostname;
  return h === 'ctrl-j.xyz' || h.endsWith('.ctrl-j.xyz') || location.pathname.startsWith('/tools/ai-seoul-3d/');
}
function shareUrl() {
  if (!isCtrlJHost()) return location.href;
  if (state.selectedKey) {
    return `${location.origin}/tools/ai-seoul-3d/${state.category}/${encodeURIComponent(state.selectedKey)}`;
  }
  return `${location.origin}/tools/ai-seoul-3d`;
}
async function copyShareLink() {
  const url = shareUrl();
  const shown = url.replace(/^https?:\/\//, '');
  const label = isCtrlJHost() ? '공유 페이지 링크를 복사했습니다: ' : '링크를 복사했습니다: ';
  try {
    await navigator.clipboard.writeText(url);
    showToast(label + shown);
  } catch (e) {
    const ta = document.createElement('textarea');
    ta.value = url; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); showToast(label + shown); } catch (_) { showToast('주소창의 링크를 복사해 주세요'); }
    ta.remove();
  }
}

/* ================================================================== */
/* 공유 카드 PNG — 1080×1080 캔버스 카드 (상세 카드 '공유 카드 저장')        */
/* ================================================================== */
const SHARE_FONT = '"Pretendard Variable", Pretendard, "Noto Sans KR", "Apple SD Gothic Neo", sans-serif';

function _cardRoundRect(c, x, y, w, h, r) {
  if (c.roundRect) { c.beginPath(); c.roundRect(x, y, w, h, r); return; }
  c.beginPath();
  c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}

function _cardWrap(c, text, maxW) {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  const lines = []; let cur = '';
  for (const w of words) {
    const t = cur ? cur + ' ' + w : w;
    if (c.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t;
  }
  if (cur) lines.push(cur);
  return lines;
}

function _cardSpark(c, item, x, y, w, h) {
  const weeks = state.weeks || [];
  const vals = weeks.map((_, i) => { const s = itemAt(item, i); return s ? s.rank : null; });
  const nums = vals.filter((v) => v != null);
  if (!nums.length) return;
  const maxRank = Math.max(10, ...nums);
  const padL = 10, padR = 10, padT = 28, padB = 36;
  const X = (i) => x + padL + (i / Math.max(1, weeks.length - 1)) * (w - padL - padR);
  const Y = (r) => y + padT + ((r - 1) / Math.max(1, maxRank - 1)) * (h - padT - padB);
  c.save();
  c.strokeStyle = 'rgba(255,255,255,.12)'; c.lineWidth = 1.5;
  c.beginPath(); c.moveTo(x + padL, Y(1)); c.lineTo(x + w - padR, Y(1)); c.stroke();
  c.beginPath(); c.moveTo(x + padL, y + h - padB); c.lineTo(x + w - padR, y + h - padB); c.stroke();
  const segs = []; let cur = [];
  vals.forEach((v, i) => { if (v == null) { if (cur.length) { segs.push(cur); cur = []; } } else cur.push([i, v]); });
  if (cur.length) segs.push(cur);
  for (const seg of segs) {
    c.beginPath();
    seg.forEach(([i, v], k) => { const px = X(i), py = Y(v); if (k === 0) c.moveTo(px, py); else c.lineTo(px, py); });
    c.strokeStyle = '#ffb469'; c.lineWidth = 5; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke();
    if (seg.length > 1) {
      c.lineTo(X(seg[seg.length - 1][0]), y + h - padB);
      c.lineTo(X(seg[0][0]), y + h - padB);
      c.closePath();
      const g = c.createLinearGradient(0, y + padT, 0, y + h - padB);
      g.addColorStop(0, 'rgba(255,180,105,.30)'); g.addColorStop(1, 'rgba(255,180,105,0)');
      c.fillStyle = g; c.fill();
    }
    for (const [i, v] of seg) { c.beginPath(); c.arc(X(i), Y(v), 5, 0, Math.PI * 2); c.fillStyle = '#ffb469'; c.fill(); }
  }
  c.fillStyle = 'rgba(253,240,226,.52)'; c.font = '600 20px ' + SHARE_FONT; c.textBaseline = 'alphabetic';
  c.textAlign = 'left'; c.fillText('1위', x + padL, y + 20);
  c.textAlign = 'right'; c.fillText(maxRank + '위', x + w - padR, y + 20);
  c.textAlign = 'left'; c.fillText(shortDate(weeks[0]), x + padL, y + h - 8);
  c.textAlign = 'right'; c.fillText(shortDate(weeks[weeks.length - 1]), x + w - padR, y + h - 8);
  const lastIdx = vals.reduce((a, v, i) => (v != null ? i : a), -1);
  if (lastIdx >= 0) {
    c.fillStyle = '#fdf4e9'; c.font = '800 24px ' + SHARE_FONT;
    const lx = X(lastIdx), ly = Y(vals[lastIdx]);
    const rightSide = lx > x + w - 120;
    c.textAlign = rightSide ? 'right' : 'left';
    const nearTop = ly < y + padT + 26;
    c.fillText('#' + vals[lastIdx], rightSide ? lx - 16 : lx + 16, nearTop ? ly + 36 : Math.max(y + 26, ly - 10));
  }
  c.restore();
}

function drawShareCardCanvas(item) {
  const W = 1080, H = 1080, P = 72;
  const catId = item._catId || state.category;
  const cat = state.cats[catId] || {};
  const wi = state.weekIndex;
  const sNow = itemAt(item, wi) || { rank: item.rank, score: item.score };
  const disc = state.discoveries && state.discoveries.healthcare;
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const c = canvas.getContext('2d');
  c.fillStyle = '#0c1024'; c.fillRect(0, 0, W, H);
  c.fillStyle = '#ffb469'; c.fillRect(0, 0, W, 10);
  const sun = c.createRadialGradient(890, 150, 8, 890, 150, 280);
  sun.addColorStop(0, 'rgba(255,180,105,.30)'); sun.addColorStop(1, 'rgba(255,180,105,0)');
  c.fillStyle = sun; c.fillRect(540, 0, 540, 460);
  c.fillStyle = 'rgba(255,180,105,.92)'; c.beginPath(); c.arc(890, 150, 46, 0, Math.PI * 2); c.fill();

  c.textBaseline = 'middle'; c.textAlign = 'left';
  c.font = '800 26px ' + SHARE_FONT;
  const eyebrow = 'AI 추천 팩트체크';
  const ew = c.measureText(eyebrow).width + 36;
  c.fillStyle = '#ffb469'; _cardRoundRect(c, P, 58, ew, 46, 23); c.fill();
  c.fillStyle = '#2a1307'; c.fillText(eyebrow, P + 18, 82);
  c.fillStyle = 'rgba(253,244,233,.78)'; c.font = '800 28px ' + SHARE_FONT; c.textAlign = 'right';
  c.fillText('AI가 그린 서울', W - P, 82);

  let y = 176;
  c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  c.fillStyle = '#ffb469'; c.font = '800 30px ' + SHARE_FONT;
  c.fillText(`${cat.label || ''}${item.district ? ' · 서울 ' + item.district : ''}`, P, y);
  y += 44;
  let nameSize = 88;
  c.font = `850 ${nameSize}px ${SHARE_FONT}`;
  while (c.measureText(item.name).width > W - P * 2 && nameSize > 52) {
    nameSize -= 4; c.font = `850 ${nameSize}px ${SHARE_FONT}`;
  }
  let nameLines = _cardWrap(c, item.name, W - P * 2);
  c.fillStyle = '#fdf4e9';
  for (const ln of nameLines.slice(0, 2)) { y += nameSize; c.fillText(ln, P, y); y += 4; }
  y += 24;
  c.font = '600 25px ' + SHARE_FONT; c.fillStyle = 'rgba(253,240,226,.66)';
  c.fillText(`GenRank.com AI 추천 순위 · 전국 ${cat.total ?? '—'}곳 중 · 측정 주 ${cat.week_start} · ${cat.key || ''}`, P, y + 18);
  y += 48;

  _cardRoundRect(c, P, y, W - P * 2, 150, 22);
  c.fillStyle = 'rgba(255,255,255,.06)'; c.fill();
  c.strokeStyle = 'rgba(255,255,255,.14)'; c.lineWidth = 2; c.stroke();
  c.textBaseline = 'alphabetic';
  c.fillStyle = '#ffb469'; c.font = `850 118px ${SHARE_FONT}`; c.textAlign = 'left';
  const rankTxt = `#${sNow.rank ?? '—'}`;
  c.fillText(rankTxt, P + 18, y + 114);
  const rw = c.measureText(rankTxt).width;
  c.fillStyle = 'rgba(253,240,226,.72)'; c.font = `700 34px ${SHARE_FONT}`; c.fillText('위', P + 26 + rw, y + 110);
  c.textAlign = 'right';
  c.fillStyle = '#fdf4e9'; c.font = `850 54px ${SHARE_FONT}`; c.fillText(fmtScore(sNow.score), W - P - 22, y + 76);
  c.fillStyle = 'rgba(253,240,226,.66)'; c.font = `700 23px ${SHARE_FONT}`; c.fillText('GenRank 점수', W - P - 22, y + 114);
  c.textAlign = 'left';
  y += 150 + 32;

  if (item.hira) {
    const h = item.hira;
    c.font = `800 33px ${SHARE_FONT}`; c.fillStyle = '#fdf4e9';
    c.fillText(`전문의 ${fmtInt(h.specialists)}명 · 총 의사 수 ${fmtInt(h.drTotCnt)}명 · ${h.clCdNm || ''}`, P, y + 4);
    y += 50;
    let fact = '';
    if (disc && typeof h.specialists === 'number') {
      if (item.rank === 1) fact = `AI 추천 4~6위 3곳 합 ${fmtInt(disc.sum46)}명 = 1위의 ${disc.pct}% (${disc.ratioTopSum46}× 차이)`;
      else fact = `전문의 ${fmtInt(h.specialists)}명 = 1위 ${disc.topShort}(${fmtInt(disc.topSpec)}명)의 ${(h.specialists / disc.topSpec * 100).toFixed(1)}% · 상위 ${disc.total}곳 중 ${disc.below100}곳이 100명 미만`;
    }
    c.font = `800 35px ${SHARE_FONT}`; c.fillStyle = '#5ce3b6';
    for (const ln of _cardWrap(c, fact, W - P * 2).slice(0, 2)) { c.fillText(ln, P, y + 4); y += 44; }
    y += 4;
    c.font = '600 21px ' + SHARE_FONT; c.fillStyle = 'rgba(253,240,226,.58)';
    c.fillText('출처: 건강보험심사평가원 병원정보서비스(15001698) · 값은 원문 그대로', P, y + 2);
    y += 24;
  } else {
    const line = (state.discoveries && state.discoveries.byCat && state.discoveries.byCat[catId] && state.discoveries.byCat[catId][0]) || '';
    c.font = `800 33px ${SHARE_FONT}`; c.fillStyle = '#ffb469';
    for (const ln of _cardWrap(c, line, W - P * 2).slice(0, 2)) { c.fillText(ln, P, y + 6); y += 44; }
    y += 4;
  }

  const sparkTop = Math.max(y + 32, 770);
  c.font = `800 23px ${SHARE_FONT}`; c.fillStyle = 'rgba(253,240,226,.7)';
  c.fillText('최근 8주 순위 추이', P, sparkTop - 14);
  _cardSpark(c, item, P, sparkTop, W - P * 2, 152);

  c.fillStyle = 'rgba(255,255,255,.16)'; c.fillRect(P, 1000, W - P * 2, 2);
  c.font = `800 24px ${SHARE_FONT}`; c.fillStyle = '#fdf4e9'; c.textAlign = 'left';
  c.fillText('출처: GenRank.com · 건강보험심사평가원', P, 1036);
  c.textAlign = 'right'; c.fillStyle = '#ffb469'; c.fillText('ctrl-j.xyz/tools/ai-seoul-3d', W - P, 1036);
  c.textAlign = 'left'; c.font = '600 19px ' + SHARE_FONT; c.fillStyle = 'rgba(253,240,226,.55)';
  c.fillText('AI 추천 순위는 품질·판매 순위가 아닙니다. GenRank 순위는 전국 기준이며 지도에는 서울 항목만 매핑합니다.', P, 1068);
  return canvas;
}

async function downloadShareCard(item) {
  try {
    if (document.fonts && document.fonts.ready) { try { await document.fonts.ready; } catch (_) { /* 폰트 로딩 실패해도 시스템 폰트로 계속 */ } }
    const canvas = drawShareCardCanvas(item);
    const blob = await new Promise((res) => canvas.toBlob(res, 'image/png'));
    if (!blob) throw new Error('toBlob failed');
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `ai-seoul-3d-${item.key || 'card'}.png`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    showToast('공유 카드 PNG를 저장했습니다 — 인스타그램·X·블로그에 붙여 보세요');
  } catch (e) {
    showToast('공유 카드를 만들지 못했습니다. 잠시 후 다시 시도해 주세요');
  }
}

function setDetailOpen(open) {
  document.body.classList.toggle('detail-open', !!open);
}

function hideDetail() {
  $('#detail').hidden = true;
  setDetailOpen(false);
  state.selectedKey = null;
  state.selectedDistrictKey = null;
  state.selectedExtraKey = null;
  for (const L of extraLabels) L.el.classList.remove('selected');
  if (state.compareKeys) setCompareHighlight(null);
  updateLabelContent();
}

/* 상단 발견 콜아웃 → 1위 서울아산병원 vs 4~6위 3곳을 나란히 비교하는 상세 카드 */
function comparisonItems() {
  const rt = catRuntime.healthcare;
  if (!rt || !(state.discoveries && state.discoveries.healthcare)) return [];
  const sorted = [...rt.cat.items].sort((a, b) => (a.rank ?? 999) - (b.rank ?? 999));
  const top = sorted.find((it) => it.rank === 1) || sorted[0];
  const r46 = sorted.filter((it) => it.rank >= 4 && it.rank <= 6);
  return [top, ...r46].filter(Boolean);
}

/* 공식 기록(심평원 전문의 수)으로 다시 세운 순위 — AI 추천 순위와 나란히 대조 */
function specSectionHtml(disc, topShort) {
  if (!disc || !disc.specOrder || !disc.specOrder.length) return '';
  const specRows = disc.specOrder.map((r) => {
    const w = Math.max(1.6, disc.topSpec ? (r.specialists / disc.topSpec * 100) : 0);
    const gapTxt = r.gap > 0 ? `▲ ${r.gap}` : (r.gap < 0 ? `▼ ${-r.gap}` : '—');
    return `<button type="button" class="cmp-row spec-row${r.specRank === 1 ? ' top' : ''}" data-key="${esc(r.key)}">
      <span class="cmp-rank">${r.specRank}</span>
      <span class="cmp-name">${esc(r.short)}<small>AI 추천 ${r.aiRank ?? '—'}위</small></span>
      <span class="cmp-barwrap"><span class="cmp-bar" style="width:${w.toFixed(1)}%"></span></span>
      <span class="cmp-num"><b>${fmtInt(r.specialists)}</b>명<small>${gapTxt}</small></span>
    </button>`;
  }).join('');
  return `<div class="d-section spec-section">
      <h3>공식 기록으로 다시 세우기 <span>심평원 전문의 수 순위 · 서울 매핑 ${disc.total}곳</span></h3>
      <div class="cmp-list">${specRows}</div>
      <div class="cmp-note">${esc(disc.specFact || '')}</div>
      <div class="cmp-legend">순위 옆 ▲/▼ = GenRank AI 추천 순위 대비 상승/하락 계단 · 막대 길이 = 1위 ${esc(topShort)} ${fmtInt(disc.topSpec)}명(100%) 기준 · 측정 주 ${esc((state.cats.healthcare || {}).week_start || '')} · 출처: GenRank.com · 건강보험심사평가원</div>
    </div>`;
}

function renderComparisonDetail(items, disc) {
  const top = items[0], r46 = items.slice(1);
  const topShort = disc.topShort || shortHospName(disc.topName);
  const mult = disc.ratioTopSum46 || '—';
  const rows = items.map((it) => {
    const sp = (it.hira && it.hira.specialists) || 0;
    const w = Math.max(1.6, disc.topSpec ? (sp / disc.topSpec * 100) : 0);
    const isTop = it.rank === 1;
    const sub = isTop ? '기준' : (sp > 0 ? `${(disc.topSpec / sp).toFixed(1)}× 적음` : '—');
    return `<button type="button" class="cmp-row${isTop ? ' top' : ''}" data-key="${esc(it.key)}">
      <span class="cmp-rank">#${it.rank ?? '—'}</span>
      <span class="cmp-name">${esc(it.name)}<small>${esc(it.district || '')}</small></span>
      <span class="cmp-barwrap"><span class="cmp-bar" style="width:${w.toFixed(1)}%"></span></span>
      <span class="cmp-num"><b>${fmtInt(sp)}</b>명<small>${sub}</small></span>
    </button>`;
  }).join('');
  const body = $('#detailBody');
  body.innerHTML = `
    <div class="d-top"><span class="d-chip">병원 · 심평원 대조</span><span class="d-chip kind">GenRank AI 순위 × 공식 데이터</span></div>
    <h2 class="d-name">4~6위 3곳 합 &lt; 1위 한 곳</h2>
    <div class="d-district">${esc(disc.heroLine)} · 측정 주 ${esc((state.cats.healthcare || {}).week_start || '')}</div>
    <div class="cmp-list">${rows}</div>
    <div class="cmp-note"><b>${mult}×</b> 차이 — 1위 ${esc(topShort)}(${fmtInt(disc.topSpec)}명)은 AI 추천 4~6위 3곳(${r46.map((it) => esc(shortHospName(it.name))).join('·')})을 모두 합친 ${fmtInt(disc.sum46)}명의 ${mult}배입니다. 행을 누르면 해당 병원으로 이동합니다.</div>
    <div class="cmp-legend">막대 길이 = 1위 ${esc(topShort)} 전문의 ${fmtInt(disc.topSpec)}명(100%) 기준 · 출처: GenRank.com · 건강보험심사평가원</div>
    ${specSectionHtml(disc, topShort)}
    <div class="d-links"><a class="primary" href="https://www.genrank.com/ko-kr/c/places-healthcare" target="_blank" rel="noopener">이 순위의 GenRank 원문 ↗</a></div>`;
  $('#detail').hidden = false;
  setDetailOpen(true);
  $('#detail').scrollTop = 0;
  body.querySelectorAll('.cmp-row').forEach((b) => b.addEventListener('click', () => {
    const it = catRuntime.healthcare.itemByKey.get(b.dataset.key);
    if (it) selectItem(it, { fly: true, source: 'compare' });
  }));
}

/* 병원 외 탭 — 공식 기록으로 다시 세우기 비교 카드 (주거·문화·관광) */
function renderOfficialCompareDetail(catId) {
  const off = state.officialByCat && state.officialByCat[catId];
  const cat = state.cats && state.cats[catId];
  if (!off || !cat) return;
  const ds = off.ds;
  const odisc = state.discoveries && state.discoveries.official && state.discoveries.official[catId];
  const rowsHtml = off.rows.map((r) => {
    const w = Math.max(1.6, off.maxValue ? (r.value / off.maxValue * 100) : 0);
    const gapTxt = r.gap > 0 ? `▲ ${r.gap}` : (r.gap < 0 ? `▼ ${-r.gap}` : '—');
    return `<button type="button" class="cmp-row spec-row${r.officialRank === 1 ? ' top' : ''}" data-key="${esc(r.key)}">
      <span class="cmp-rank">${r.officialRank}</span>
      <span class="cmp-name">${esc(r.short)}<small>AI 추천 ${r.aiRank ?? '—'}위</small></span>
      <span class="cmp-barwrap"><span class="cmp-bar" style="width:${w.toFixed(1)}%"></span></span>
      <span class="cmp-num"><b>${fmtInt(r.value)}</b>${esc(ds.unit || '')}<small>${gapTxt}</small></span>
    </button>`;
  }).join('');
  const missingNote = off.missing ? `<div class="official" style="margin-top:8px"><p class="official-missing">공식 통계(${esc(ds.scopeLabel)})에 없는 나머지 ${off.missing}곳은 공식 수치가 없어 이 순위에서 제외했습니다. GenRank AI 추천 순위만 표시합니다.</p></div>` : '';
  const body = $('#detailBody');
  body.innerHTML = `
    <div class="d-top"><span class="d-chip">${esc(cat.label)} · 공식 대조</span><span class="d-chip kind">GenRank AI 순위 × ${esc(ds.publisher)}</span></div>
    <h2 class="d-name">공식 기록으로 다시 세우기</h2>
    <div class="d-district">${esc((odisc && odisc.heroLine) || '')} · ${esc(ds.periodLabel)}</div>
    <div class="cmp-list">${rowsHtml}</div>
    ${missingNote}
    <div class="cmp-legend">순위 = ${esc(ds.metric)} 기준 · ${esc(ds.scopeLabel)} (${esc(ds.periodLabel)}) · ▲/▼ = GenRank AI 추천 순위 대비 상승/하락 계단 · 막대 길이 = 1위 ${esc(off.rows[0].short)} ${fmtInt(off.maxValue)}${esc(ds.unit || '')}(100%) 기준 · 출처: GenRank.com · ${esc(ds.publisher)}</div>
    <div class="d-links"><a class="primary" href="${genrankCategoryUrl(cat)}" target="_blank" rel="noopener">이 순위의 GenRank 원문 ↗</a><a href="${esc(ds.url)}" target="_blank" rel="noopener">${esc(ds.publisher)} 원문 보기${ICON.external}</a></div>`;
  $('#detail').hidden = false;
  setDetailOpen(true);
  $('#detail').scrollTop = 0;
  body.querySelectorAll('.cmp-row').forEach((b) => b.addEventListener('click', () => {
    const it = catRuntime[catId].itemByKey.get(b.dataset.key);
    if (it) selectItem(it, { fly: true, source: 'compare' });
  }));
}

function openHeroComparison() {
  if (!state.loaded) return;
  stopTour(true);
  if (state.rankOpen) closeRankPanel();
  clearHospExtraModes();
  const cid = state.category;
  if (cid === 'healthcare') {
    if (state.category !== 'healthcare') setCategory('healthcare', { silent: true });
    const disc = state.discoveries && state.discoveries.healthcare;
    const items = comparisonItems();
    if (!disc || !items.length) return;
    state.selectedKey = null;
    state.selectedDistrictKey = null;
    history.replaceState(null, '', '#healthcare');
    renderComparisonDetail(items, disc);
    setCompareHighlight(items.map((it) => it.key));
    updateLabelContent();
    flyToItem(items[0]);
    return;
  }
  const off = state.officialByCat && state.officialByCat[cid];
  if (!off) return;
  state.selectedKey = null;
  state.selectedDistrictKey = null;
  history.replaceState(null, '', `#${cid}`);
  renderOfficialCompareDetail(cid);
  setCompareHighlight(off.rows.map((r) => r.key));
  updateLabelContent();
  const first = catRuntime[cid].itemByKey.get(off.rows[0].key);
  if (first) flyToItem(first);
}

/* ================================================================== */
/* 10. 카메라 이동 · 선택                                               */
/* ================================================================== */
let camTween = null;
/* 드래그 관성(OrbitControls 내부 delta)을 한 번에 비운다 — flyTo·전체 보기 전에 남은 회전/이동이 목표 시점을 밀지 않게. */
function killControlInertia() {
  if (!controls.enableDamping) { controls.update(); return; }
  controls.enableDamping = false;
  controls.update();
  controls.enableDamping = true;
}
function flyTo(pos, target, dur = 1.6) {
  killControlInertia();
  const toTarget = target.clone();
  const toPos = pos.clone();
  const moved = clampTargetToSeoul(toTarget);
  if (moved) { toPos.x += moved.dx; toPos.z += moved.dz; }
  camTween = {
    t0: performance.now(), dur: dur * 1000,
    fromPos: camera.position.clone(), toPos,
    fromTarget: controls.target.clone(), toTarget,
  };
}
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/* 세로 화면(모바일)은 가로 시야가 좁아 같은 거리면 구가 잘린다 — 화면 비로 거리를 보정 */
function narrowDistanceScale() {
  const a = camera.aspect || (window.innerWidth / Math.max(1, window.innerHeight));
  if (a >= 1) return 1;
  return Math.min(2.0, Math.pow(1 / Math.max(0.4, a), 0.68));
}
/* 선택 지점을 화면 세로 어느 위치에 둘지 — 모바일은 상단 콜아웃과 하단 시트 사이(43%), 데스크톱은 중앙 */
function framingYFrac() {
  return window.innerWidth <= 760 ? 0.43 : 0.48;
}
const _frameCam = new THREE.PerspectiveCamera(camera.fov, 1, camera.near, camera.far);
/* focus가 화면 세로 yFrac(0=위, 1=아래)에 오도록 target과 카메라 위치를 푼다.
 * target을 카메라 쪽(수평)으로 a만큼 옮기면 focus가 화면 위쪽으로 올라간다. */
function solveFramedView(focus, dist, dir, yFrac) {
  _frameCam.fov = camera.fov; _frameCam.aspect = camera.aspect; _frameCam.near = camera.near; _frameCam.far = camera.far;
  _frameCam.up.set(0, 1, 0);
  _frameCam.updateProjectionMatrix();
  const u = new THREE.Vector3(dir.x, 0, dir.z);
  if (u.lengthSq() < 1e-6) u.set(0, 0, 1); else u.normalize();
  const probe = new THREE.Vector3();
  const yAt = (a) => {
    probe.copy(focus).addScaledVector(u, a).addScaledVector(dir, dist);
    _frameCam.position.copy(probe);
    probe.copy(focus).addScaledVector(u, a);
    _frameCam.lookAt(probe);
    _frameCam.updateMatrixWorld();
    probe.copy(focus).project(_frameCam);
    return 1 - (probe.y * 0.5 + 0.5);
  };
  let a = 0;
  const want = clamp(yFrac, 0.18, 0.82);
  if (Math.abs(want - 0.5) > 0.004) {
    let lo = 0, hi = dist * 1.15;
    for (let i = 0; i < 26; i++) { const mid = (lo + hi) / 2; if (yAt(mid) > want) lo = mid; else hi = mid; }
    a = (lo + hi) / 2;
  }
  const target = focus.clone().addScaledVector(u, a);
  return { target, position: target.clone().addScaledVector(dir, dist) };
}
function flyToFramed(focus, dist, dir, dur = 1.5) {
  const v = solveFramedView(focus, dist, dir, framingYFrac());
  flyTo(v.position, v.target, dur);
}

function flyToItem(item) {
  const [x, z] = project(item.lon, item.lat);
  const d = item.district ? districtByName.get(item.district) : null;
  const baseTop = d ? d.topY : 24;
  let dist;
  if (item.kind === 'district') dist = 3000;
  else if (item.kind === 'hospital') dist = 1750;
  else if (item.kind === 'neighborhood') dist = 2300;
  else dist = 1950;
  dist *= narrowDistanceScale();
  const focusY = Math.max(140, baseTop + 240);
  const focus = new THREE.Vector3(x, focusY, z);
  const offsetDir = new THREE.Vector3(0.50, 0.60, 0.62).normalize();
  flyToFramed(focus, dist, offsetDir, 1.5);
}

function selectItem(item, { fly = true, source = 'ui', updateHash = true } = {}) {
  if (!item) return;
  if (state.rankOpen) closeRankPanel();
  clearHospExtraModes();
  if (state.compareKeys) setCompareHighlight(null);
  if (state.category !== item._catId) {
    const owner = CAT_ORDER.find((cid) => catRuntime[cid].itemByKey.has(item.key));
    if (owner) setCategory(owner, { keepSelection: true, silent: true });
  }
  state.selectedKey = item.key;
  const selDist = item.district ? districtByName.get(item.district) : null;
  state.selectedDistrictKey = selDist ? selDist.key : null;
  hideSearch();
  updateLabelContent();
  renderDetail(item);
  if (fly) flyToItem(item);
  if (updateHash) history.replaceState(null, '', `#${state.category}/${item.key}`);
  if (source !== 'tour') stopTour(true);
}

function selectDistrict(d) {
  const rt = catRuntime[state.category];
  if (state.category === 'realestate' && rt.districtItems[d.name]) {
    selectItem(rt.districtItems[d.name], { fly: true, source: 'district' });
    return;
  }
  state.selectedKey = null;
  state.selectedDistrictKey = d.key;
  if (state.compareKeys) setCompareHighlight(null);
  updateLabelContent();
  renderDistrictSummary(d);
  const focus = new THREE.Vector3(d.x, Math.max(80, d.topY * 0.45 + 90), d.z);
  const dir = new THREE.Vector3(0.5, 0.62, 0.6).normalize();
  flyToFramed(focus, 3150 * narrowDistanceScale(), dir, 1.35);
  history.replaceState(null, '', `#${state.category}`);
}

/* ================================================================== */
/* 11. 카테고리 · 주차 · 테마                                           */
/* ================================================================== */
function setCategory(catId, { keepSelection = false, silent = false } = {}) {
  if (!state.cats || !state.cats[catId]) return;
  state.category = catId;
  document.querySelectorAll('.tab').forEach((b) => {
    const on = b.dataset.cat === catId;
    b.classList.toggle('active', on);
    b.setAttribute('aria-selected', on ? 'true' : 'false');
  });
  for (const cid of CAT_ORDER) if (catRuntime[cid]) catRuntime[cid].group.visible = cid === catId;
  if (!keepSelection) {
    state.selectedKey = null;
    state.selectedDistrictKey = null;
    if (state.compareKeys) setCompareHighlight(null);
    $('#detail').hidden = true;
    if (!state.rankOpen) setDetailOpen(false);
    history.replaceState(null, '', `#${catId}`);
  }
  /* 공식 수치가 없는 탭(쇼핑)으로 오면 AI 추천 높이로 돌아간다 */
  if (state.heightMode === 'official' && !officialAvailable(catId)) {
    state.heightMode = 'ai';
    startMorph(0);
  }
  rebuildLabels();
  updateTabChrome(catId, { animate: !silent });
  updateAttribution();
  renderDiscoveryStrip();
  renderHeroDiscovery();
  updateLabelContent();
  updateMorphUI();
  refreshExtraHospUI();
  if (state.rankOpen) {
    const canOff = officialAvailable(catId);
    state.rankSort = (state.heightMode === 'official' && canOff) ? 'official' : 'ai';
    const rp = $('#rankPanel'); if (rp) rp.hidden = false;
    renderRankPanel();
    setDetailOpen(true);
  }
  if (!silent) hideSearch();
}

function updateAttribution() {
  const cat = state.cats?.[state.category];
  if (!cat) return;
  const wi = state.weekIndex;
  const week = state.weeks[wi] || cat.week_start;
  const isLatest = wi === state.weeks.length - 1;
  /* 좌하단 출처는 한 줄 마이크로 표기 — 전체 상세(원문 링크·매핑 수·면책·폴백 상태)는 title 로.*/
  let short = `<b>출처: GenRank.com</b> · 심평원`;
  let full = `출처: GenRank.com · 측정 주 ${week}${isLatest ? '' : ' (히스토리)'} · 전국 기준 · ${cat.key} · 서울 매핑 ${cat.mappedCount}/${cat.rankingCount}곳 · 출처: 건강보험심사평가원 병원정보서비스(15001698) · AI 추천 순위는 품질·판매 순위가 아닙니다.`;
  if (state.category === 'healthcare') { /* default */ }
  else if (state.officialByCat && state.officialByCat[state.category]) {
    const ods = state.officialByCat[state.category].ds;
    short = state.category === 'realestate'
      ? `<b>출처: GenRank.com</b> · 행안부 인구`
      : `<b>출처: GenRank.com</b> · 문체부 입장객`;
    full = `출처: GenRank.com · 측정 주 ${week}${isLatest ? '' : ' (히스토리)'} · 전국 기준 · ${cat.key} · 서울 매핑 ${cat.mappedCount}/${cat.rankingCount}곳 · 출처: ${ods.publisher}(${ods.source}, ${ods.periodLabel}) · AI 추천 순위는 품질·판매 순위가 아닙니다.`;
  } else if (state.category === 'shopping') {
    short = `<b>출처: GenRank.com</b> · 공식 수치 없음`;
    full = `출처: GenRank.com · 측정 주 ${week}${isLatest ? '' : ' (히스토리)'} · 전국 기준 · ${cat.key} · 서울 매핑 ${cat.mappedCount}/${cat.rankingCount}곳 · 공개 공식 수치 없음 — AI 추천 추세만 · AI 추천 순위는 품질·판매 순위가 아닙니다.`;
  }
  short += ` · ${esc(shortDate(week))}`;
  let html = short;
  if (state.dataSource === 'local-snapshot' && state.showFallbackStatus) {
    const gen = state.data && state.data.generated_at ? String(state.data.generated_at).slice(0, 10) : '';
    html += `<span class="data-status" title="실시간 API에 연결하지 못해 내장 스냅샷${gen ? `(${gen} 수집)` : ''}을 표시 중입니다">내장 스냅샷</span>`;
    full += ` 실시간 API에 연결하지 못해 내장 스냅샷${gen ? `(${gen} 수집)` : ''}을 표시 중입니다.`;
  }
  const el = $('#attribution');
  el.innerHTML = html;
  el.title = full;
}

function updateTimelineUI() {
  const wi = state.weekIndex;
  const weeks = state.weeks;
  const latest = weeks.length - 1;
  $('#weekLabel').textContent = `${shortDate(weeks[wi])}${wi === latest ? ' · 최신' : ''}`;
  $('#weekLabel').title = `${weeks[wi]} GenRank 측정 주`;
  const range = $('#weekRange');
  range.max = String(latest);
  range.value = String(wi);
  $('#playBtn').innerHTML = state.playing ? ICON.pause : ICON.play;
  $('#playBtn').setAttribute('aria-label', state.playing ? '타임랩스 일시정지' : '주간 타임랩스 재생');
}

function setWeekIndex(wi, { stop = false } = {}) {
  const max = Math.max(0, state.weeks.length - 1);
  state.weekIndex = clamp(wi, 0, max);
  if (stop) stopPlay();
  updateTimelineUI();
  updateAttribution();
  updateLabelContent();
  if (state.selectedKey) {
    const rt = catRuntime[state.category];
    const item = rt?.itemByKey.get(state.selectedKey);
    if (item) renderDetail(item);
  }
}

let playTimer = null;
function startPlay() {
  if (state.playing) return;
  state.playing = true;
  if (state.weekIndex >= state.weeks.length - 1) state.weekIndex = 0;
  updateTimelineUI(); updateAttribution(); updateLabelContent();
  if (state.selectedKey) { const it = catRuntime[state.category].itemByKey.get(state.selectedKey); if (it) renderDetail(it); }
  playTimer = setInterval(() => {
    const next = state.weekIndex + 1;
    state.weekIndex = next > state.weeks.length - 1 ? 0 : next;
    updateTimelineUI(); updateAttribution(); updateLabelContent();
    if (state.selectedKey) { const it = catRuntime[state.category].itemByKey.get(state.selectedKey); if (it) renderDetail(it); }
    if (state.weekIndex === state.weeks.length - 1) { clearInterval(playTimer); playTimer = null; state.playing = false; updateTimelineUI(); }
  }, 1150);
}
function stopPlay() {
  if (playTimer) clearInterval(playTimer);
  playTimer = null; state.playing = false; updateTimelineUI();
}

function setTheme(theme, { silent = false } = {}) {
  if (!THEME_DEFS[theme]) return;
  state.theme = theme;
  themeTarget = THEME_DEFS[theme];
  document.body.dataset.theme = theme;
  document.querySelectorAll('#themeSwitch button').forEach((b) => b.classList.toggle('active', b.dataset.theme === theme));
  applyBuildingTheme(theme);
  if (!silent) showToast({ day: '낮 — 건축적 데이라이트', sunset: '노을 — 골든 아워', night: '야경 — 빛기둥 스카이라인' }[theme]);
}

/* ================================================================== */
/* 12. 토글 드로어                                                      */
/* ================================================================== */
function setToggle(id, on) {
  state.toggles[id] = !!on;
  const sw = document.querySelector(`.switch[data-toggle="${id}"]`);
  if (sw) sw.setAttribute('aria-checked', on ? 'true' : 'false');
  if (id === 'shadows') applyShadowsToggle();
}

function applyShadowsToggle() {
  const on = state.toggles.shadows;
  sunLight.castShadow = on;
  renderer.shadowMap.enabled = on;
  renderer.toneMapping = on ? THREE.ACESFilmicToneMapping : THREE.NoToneMapping;
  renderer.toneMappingExposure = on ? themeCur.exposure : 1.0;
  scene.traverse((o) => {
    if (o.isMesh && o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { m.needsUpdate = true; });
  });
}

function buildTogglesUI() {
  const wrap = $('#toggles');
  wrap.innerHTML = TOGGLE_DEFS.map((t, i) => `
    <div class="toggle-row" data-row="${t.id}">
      <span class="t-num">${pad2(i + 1)}</span>
      <div class="t-text"><span class="t-title">${esc(t.title)}</span><span class="t-sub">${esc(t.sub)}</span></div>
      <button type="button" class="switch" role="switch" aria-checked="true" aria-label="${esc(t.title)}" data-toggle="${t.id}"></button>
    </div>`).join('');
  wrap.querySelectorAll('.toggle-row').forEach((row) => {
    const id = row.dataset.row;
    row.addEventListener('click', (e) => { if (e.target.closest('.switch')) return; setToggle(id, !state.toggles[id]); });
  });
  wrap.querySelectorAll('.switch').forEach((sw) => {
    sw.addEventListener('click', (e) => { e.stopPropagation(); setToggle(sw.dataset.toggle, !state.toggles[sw.dataset.toggle]); });
  });
}

function setDrawer(open) {
  const dr = $('#drawer');
  dr.classList.toggle('open', open);
  dr.setAttribute('aria-hidden', open ? 'false' : 'true');
  $('#drawerBtn').classList.toggle('active', open);
  $('#drawerBtn').setAttribute('aria-expanded', open ? 'true' : 'false');
}

/* ================================================================== */
/* 13. 검색                                                            */
/* ================================================================== */
function allItems() {
  const arr = [];
  for (const cid of CAT_ORDER) {
    const cat = state.cats[cid];
    for (const item of cat.items) arr.push({ ...item, _catId: cid, _catLabel: cat.label, _item: item });
  }
  return arr;
}
let ALL_ITEMS = [];

function hideSearch() {
  const pop = $('#searchPop');
  pop.hidden = true;
  $('#searchResults').hidden = true;
  $('#searchBtn').classList.remove('active');
}
function openSearch() {
  const pop = $('#searchPop');
  pop.hidden = false;
  $('#searchBtn').classList.add('active');
  $('#searchInput').focus();
  if ($('#searchInput').value) runSearch($('#searchInput').value);
  else renderSaved();
}

/* 검색 팝오버 — 입력이 비어 있으면 저장한 항목을 먼저 보여 준다 */
function openSavedItem(catId, key) {
  const it = ALL_ITEMS.find((x) => x.key === key && x._catId === catId);
  if (!it) return;
  $('#searchInput').value = '';
  hideSearch();
  if (state.category !== it._catId) setCategory(it._catId, { keepSelection: true, silent: true });
  selectItem(it._item, { fly: true, source: 'search' });
}
function renderSaved() {
  const box = $('#searchResults');
  const rows = [];
  for (const s of SAVED) {
    const it = ALL_ITEMS.find((x) => x.key === s.key && x._catId === s.cat);
    if (!it) continue;
    rows.push(`<button type="button" class="search-item" data-key="${esc(it.key)}" data-cat="${esc(it._catId)}">
      <span class="sr-rank">저장</span><span>${esc(it.name)}</span><span class="sr-cat">${esc(it._catLabel)}${it.district ? ' · ' + esc(it.district) : ''}</span></button>`);
  }
  if (!rows.length) { box.hidden = true; box.innerHTML = ''; return false; }
  box.innerHTML = `<div class="search-head"><span>저장한 항목</span><b>${rows.length}곳</b></div>` + rows.join('')
    + `<div class="search-hint">검색어를 입력하면 서울 ${ALL_ITEMS.length}곳을 찾습니다. 항목을 다시 열어 저장을 누르면 해제됩니다.</div>`;
  box.querySelectorAll('.search-item').forEach((b) => b.addEventListener('click', () => openSavedItem(b.dataset.cat, b.dataset.key)));
  box.hidden = false;
  return true;
}

function runSearch(q) {
  const box = $('#searchResults');
  const query = q.trim().toLowerCase();
  if (!query) { if (renderSaved()) return; box.hidden = true; box.innerHTML = ''; return; }
  const scored = [];
  for (const it of ALL_ITEMS) {
    const hay = `${it.name} ${it.district || ''} ${it.key} ${it._catLabel}`.toLowerCase();
    if (!hay.includes(query)) continue;
    let score = 0;
    if (it.name.toLowerCase().startsWith(query)) score += 100;
    else if (it.name.toLowerCase().includes(query)) score += 60;
    if ((it.district || '').toLowerCase() === query) score += 30;
    score += Math.max(0, 40 - (it.rank || 60));
    scored.push({ it, score });
  }
  scored.sort((a, b) => b.score - a.score);
  const top = scored.slice(0, 8);
  if (!top.length) {
    box.innerHTML = '<div class="search-empty">일치하는 서울 항목이 없습니다. 예: 관악구, 경복궁, 서울아산병원</div>';
  } else {
    box.innerHTML = top.map(({ it }) => `<button type="button" class="search-item" data-key="${esc(it.key)}" data-cat="${esc(it._catId)}">
      <span class="sr-rank">#${it.rank}</span><span>${esc(it.name)}</span><span class="sr-cat">${esc(it._catLabel)}${it.district ? ' · ' + esc(it.district) : ''}</span></button>`).join('');
    box.querySelectorAll('.search-item').forEach((b) => b.addEventListener('click', () => {
      const it = ALL_ITEMS.find((x) => x.key === b.dataset.key && x._catId === b.dataset.cat);
      if (it) {
        $('#searchInput').value = '';
        hideSearch();
        if (state.category !== it._catId) setCategory(it._catId, { keepSelection: true, silent: true });
        selectItem(it._item, { fly: true, source: 'search' });
      }
    }));
  }
  box.hidden = false;
}

/* ================================================================== */
/* 14. 시연 투어                                                        */
/* ================================================================== */
const TOUR_HEROES = [
  { cat: 'realestate', key: 'gwanak-gu', label: '주거 #1 관악구' },
  { cat: 'shopping', key: 'shinsegae-gangnam', label: '쇼핑 #1 신세계백화점 강남점' },
  { cat: 'cultural', key: 'national-museum-of-korea', label: '문화 #1 국립중앙박물관' },
  { cat: 'travel', key: 'n-seoul-tower', label: '관광 #1 N서울타워' },
  { cat: 'healthcare', key: 'HOSP_FIRST', label: '병원 #1' },
];
const TOUR_STEP_MS = 5600;

function startTour() {
  if (state.tour) { stopTour(); return; }
  stopPlay();
  setTheme('sunset', { silent: true });
  state.tour = { idx: -1, timer: null };
  $('#tourBtn').classList.add('running');
  $('#tourBtn').innerHTML = `<span class="lbl-long">${ICON.stop}투어 중지</span><span class="lbl-short">${ICON.stop}</span>`;
  setDrawer(false);
  runTourStep(0);
}
function runTourStep(idx) {
  if (!state.tour) return;
  if (idx >= TOUR_HEROES.length) {
    stopTour(true);
    showToast('시연 투어 완료 — 다시 보기: 시연 투어');
    return;
  }
  state.tour.idx = idx;
  const step = TOUR_HEROES[idx];
  let item;
  if (step.key === 'HOSP_FIRST') item = catRuntime.healthcare.cat.items[0];
  else item = catRuntime[step.cat].itemByKey.get(step.key) || catRuntime[step.cat].cat.items[0];
  if (!item) { runTourStep(idx + 1); return; }
  if (state.weekIndex !== state.weeks.length - 1) setWeekIndex(state.weeks.length - 1);
  setCategory(step.cat, { keepSelection: true, silent: true });
  selectItem(item, { fly: true, source: 'tour', updateHash: false });
  $('#tourBanner').hidden = false;
  $('#tourText').textContent = `시연 투어 ${idx + 1}/${TOUR_HEROES.length} · ${step.label}`;
  state.tour.timer = setTimeout(() => runTourStep(idx + 1), TOUR_STEP_MS);
}
function stopTour(silent = false) {
  if (!state.tour) return;
  clearTimeout(state.tour.timer);
  state.tour = null;
  $('#tourBtn').classList.remove('running');
  $('#tourBtn').innerHTML = `<span class="lbl-long">${ICON.play}시연 투어</span><span class="lbl-short">${ICON.play}</span>`;
  $('#tourBanner').hidden = true;
  if (!silent && state.loaded) showToast('시연 투어를 중지했습니다');
}

/* ================================================================== */
/* 15. URL 해시                                                         */
/* ================================================================== */
function applyHash(hash) {
  const raw = (hash || '').replace(/^#\/?/, '');
  if (!raw) return false;
  const [catPart, keyPart] = raw.split('/');
  const catId = CAT_ORDER.includes(catPart) ? catPart : null;
  if (!catId) return false;
  if (!keyPart) { if (state.category !== catId) setCategory(catId); return true; }
  const key = decodeURIComponent(keyPart);
  const rt = catRuntime[catId];
  let item = rt.itemByKey.get(key);
  if (!item) item = rt.cat.items.find((it) => it.slug === key || it.name === key);
  if (!item) return false;
  if (state.category !== catId) setCategory(catId, { keepSelection: true, silent: true });
  selectItem(item, { fly: true, source: 'hash', updateHash: true });
  return true;
}

/* ================================================================== */
/* 16. 포인터 클릭 (레이캐스터)                                         */
/* ================================================================== */
const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();
let pointerDown = null;

function nearestBeaconAtScreen(clientX, clientY, maxPx, rect) {
  const rt = catRuntime[state.category];
  let best = null, bestD = maxPx;
  const check = (x, topY, curH, z, payload) => {
    _proj.set(x, topY + curH + 20, z).project(camera);
    if (_proj.z <= -1 || _proj.z >= 1) return;
    const sx = rect.left + (_proj.x * 0.5 + 0.5) * rect.width;
    const sy = rect.top + (-_proj.y * 0.5 + 0.5) * rect.height;
    const d = Math.hypot(sx - clientX, sy - clientY);
    if (d < bestD) { bestD = d; best = payload; }
  };
  if (rt) for (const b of rt.beacons) check(b.x, b.district.topY, b.curH, b.z, { type: 'item', item: b.item });
  if (hospExtraRoot && hospExtraRoot.visible) for (const b of extraBeacons) check(b.x, b.district.topY, b.curH, b.z, { type: 'extraHosp', hosp: b.h });
  return best;
}
function pickAt(clientX, clientY) {
  const rect = renderer.domElement.getBoundingClientRect();
  pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
  pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointerNDC, camera);
  const rt = catRuntime[state.category];
  // 1순위: 마커(비콘) — 넉넉한 투명 히트 실린더부터 먼저 레이캐스트
  const beaconTargets = [];
  if (rt) for (const b of rt.beacons) beaconTargets.push(b.hit || b.body);
  if (hospExtraRoot && hospExtraRoot.visible) for (const b of extraBeacons) beaconTargets.push(b.hit || b.body);
  const bhits = raycaster.intersectObjects(beaconTargets, false);
  if (bhits.length) {
    const hit = bhits[0];
    if (hit.object.userData.extraHospYkiho) {
      const b = extraBeacons.find((x) => x.h.ykiho === hit.object.userData.extraHospYkiho);
      if (b) return { type: 'extraHosp', hosp: b.h };
    }
    if (hit.object.userData.beaconKey) {
      const item = rt?.itemByKey.get(hit.object.userData.beaconKey);
      if (item) return { type: 'item', item };
    }
  }
  // 2순위: 화면상 가장 가까운 마커(24px 반경) — 위에서 볼 때 얇은 기둥이 점으로 보여도 잡힌다
  const near = nearestBeaconAtScreen(clientX, clientY, 24, rect);
  if (near) return near;
  // 3순위: 그다음에야 자치구 바닥 플레이트
  const dhits = raycaster.intersectObjects(districtHitMeshes, false);
  if (dhits.length) {
    const d = districtByKey.get(dhits[0].object.userData.districtKey);
    if (d) return { type: 'district', district: d };
  }
  return null;
}

/* 핀·자치구 라벨은 pointer-events:none 이라 드래그를 가로막지 않는다 — 짧은 클릭 좌표로 직접 히트 테스트 */
function pinAt(clientX, clientY) {
  for (const L of labels) {
    if (L.el.style.display === 'none') continue;
    const r = L.el.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) continue;
    if (clientX >= r.left && clientX <= r.right && clientY >= r.top && clientY <= r.bottom) return L.item;
  }
  const eh = extraPinAt(clientX, clientY);
  if (eh) return { __extraHosp: eh };
  return null;
}
function districtLabelAt(clientX, clientY) {
  for (const L of guLabels) {
    if (L.el.classList.contains('dim')) continue;
    const r = L.el.getBoundingClientRect();
    if (clientX >= r.left - 3 && clientX <= r.right + 3 && clientY >= r.top - 3 && clientY <= r.bottom + 3) return L.d;
  }
  return null;
}

renderer.domElement.addEventListener('pointerdown', (e) => {
  pointerDown = { x: e.clientX, y: e.clientY, t: performance.now() };
  stopTour(true);
});
renderer.domElement.addEventListener('pointerup', (e) => {
  if (!state.loaded || !pointerDown) return;
  const dx = e.clientX - pointerDown.x, dy = e.clientY - pointerDown.y;
  const dt = performance.now() - pointerDown.t;
  pointerDown = null;
  if (Math.hypot(dx, dy) > 12 || dt > 600) return;
  if (e.button !== undefined && e.button !== 0) return;
  const pinItem = pinAt(e.clientX, e.clientY);
  if (pinItem) {
    if (pinItem.__extraHosp) selectExtraHospital(pinItem.__extraHosp);
    else selectItem(pinItem, { fly: true, source: 'label' });
    return;
  }
  const labelD = districtLabelAt(e.clientX, e.clientY);
  if (labelD) { selectDistrict(labelD); return; }
  const pick = pickAt(e.clientX, e.clientY);
  if (!pick) return;
  if (pick.type === 'item') selectItem(pick.item, { fly: true, source: 'raycast' });
  else if (pick.type === 'extraHosp') selectExtraHospital(pick.hosp);
  else if (pick.type === 'district') selectDistrict(pick.district);
});
controls.addEventListener('start', () => { camTween = null; stopTour(true); });

let lastHoverCheck = 0;
renderer.domElement.addEventListener('pointermove', (e) => {
  if (!state.loaded || e.pointerType === 'touch' || pointerDown) return;
  const now = performance.now();
  if (now - lastHoverCheck < 110) return;
  lastHoverCheck = now;
  const pinItem = pinAt(e.clientX, e.clientY);
  const labelD = pinItem ? null : districtLabelAt(e.clientX, e.clientY);
  const pick = (pinItem || labelD) ? null : pickAt(e.clientX, e.clientY);
  renderer.domElement.style.cursor = (pinItem || labelD || pick) ? 'pointer' : '';
  let hk = null;
  if (pinItem) {
    if (pinItem.__extraHosp) {
      const d = districtByName.get(pinItem.__extraHosp.sgguCdNm); hk = d ? d.key : null;
    } else {
      const d = pinItem.district ? districtByName.get(pinItem.district) : null; hk = d ? d.key : null;
    }
  }
  else if (labelD) hk = labelD.key;
  else if (pick) {
    const d = pick.type === 'district' ? pick.district
      : (pick.type === 'extraHosp' ? districtByName.get(pick.hosp.sgguCdNm)
      : (pick.type === 'item' && pick.item.district ? districtByName.get(pick.item.district) : null));
    hk = d ? d.key : null;
  }
  state.hoverDistrictKey = hk;
});
renderer.domElement.addEventListener('pointerleave', () => { state.hoverDistrictKey = null; });

/* ================================================================== */
/* 17. UI 이벤트 연결                                                   */
/* ================================================================== */
function buildTabs() {
  const tabs = $('#tabs');
  /* 첫 자리는 이 앱의 본업인 '병원 · 심평원 대조' 탭, 이어서 공식 데이터로 대조하는 탭(주거·문화·관광),
   * 마지막 ‘AI 추세’ 그룹에는 공식 수치가 없는 쇼핑만 둔다. */
  const tabHtml = (cid) => {
    const cat = state.cats[cid];
    const vis = CAT_VISUAL[cid];
    const active = cid === state.category;
    const verify = cid === 'healthcare';
    const off = state.officialByCat && state.officialByCat[cid];
    const official = !verify && !!off;
    const cls = verify ? ' tab-verify' : (official ? ' tab-official' : '');
    const badge = verify
      ? '<span class="tab-sub">심평원 대조</span><span class="tab-sub-short">대조</span>'
      : (official ? '<span class="tab-sub">공식 대조</span>' : '');
    const tip = verify
      ? `병원 · 심평원 공식 데이터 대조 · 서울 매핑 ${cat.mappedCount}/${cat.rankingCount}`
      : (official
        ? `${cat.label} · ${off.ds.sourceShort || off.ds.metric} 대조 (${off.ds.periodLabel}) · 공식 수치 ${off.matched}곳 · 서울 매핑 ${cat.mappedCount}/${cat.rankingCount}`
        : `${cat.label} AI 추세 (공개 공식 수치 없음) · 서울 매핑 ${cat.mappedCount}/${cat.rankingCount}`);
    return `<button type="button" class="tab${cls}${active ? ' active' : ''}" role="tab" aria-selected="${active}" data-cat="${cid}" style="--tab-color:${vis.color}" title="${esc(tip)}">
      <span class="dot"></span>${esc(cat.label)}${badge}<span class="cnt">${cat.mappedCount}</span></button>`;
  };
  const officialIds = ['realestate', 'cultural', 'travel'].filter((cid) => cid in state.cats && state.officialByCat && state.officialByCat[cid]);
  const trendIds = ['realestate', 'cultural', 'travel', 'shopping'].filter((cid) => cid in state.cats && !officialIds.includes(cid));
  tabs.innerHTML = tabHtml('healthcare')
    + (officialIds.length ? `<span class="tab-sep" aria-hidden="true"></span>` + officialIds.map(tabHtml).join('') : '')
    + (trendIds.length ? `<span class="tab-sep" aria-hidden="true"></span><span class="tab-group" aria-hidden="true">AI 추세</span>` + trendIds.map(tabHtml).join('') : '');
  tabs.querySelectorAll('.tab').forEach((b) => b.addEventListener('click', () => {
    stopTour(true);
    if (state.category === b.dataset.cat) return;
    setCategory(b.dataset.cat);
    flyToTabView(b.dataset.cat);
  }));
}

function wireUI() {
  $('#themeSwitch').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => setTheme(b.dataset.theme)));
  applyNavMode('pan');
  $('#navModeSwitch')?.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => {
    if (b.dataset.mode === navMode) return;
    applyNavMode(b.dataset.mode, { toast: true });
  }));
  $('#resetViewBtn')?.addEventListener('click', () => {
    stopTour(true);
    flyToTabView(state.category);
  });
  $('#guSelect')?.addEventListener('change', (e) => selectGuHospitals(e.target.value || null));
  $('#missingBtn')?.addEventListener('click', () => toggleMissingTop20());
  $('#rankBtn')?.addEventListener('click', toggleRankPanel);
  $('#rankClose')?.addEventListener('click', closeRankPanel);
  $('#rankSort')?.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => setRankSort(b.dataset.sort)));
  $('#heroDiscovery')?.addEventListener('click', openHeroComparison);
  $('#missingCta')?.addEventListener('click', () => {
    stopTour(true);
    if (state.category !== 'healthcare') { setCategory('healthcare'); flyToTabView('healthcare'); }
    const sel = $('#guSelect');
    const picker = $('#hospPicker');
    if (picker) { picker.classList.remove('pulse'); void picker.offsetWidth; picker.classList.add('pulse'); }
    if (sel) sel.focus();
    showToast('구를 고르면 우리 동네 실제 큰 병원과 AI가 빠뜨린 병원을 보여줍니다');
  });
  $('#morphSwitch')?.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => setHeightMode(b.dataset.mode)));
  $('#quizBtn')?.addEventListener('click', () => openQuiz());
  $('#quizClose')?.addEventListener('click', closeQuiz);
  $('#quizBackdrop')?.addEventListener('click', (e) => { if (e.target === $('#quizBackdrop')) closeQuiz(); });
  $('#tourBtn').addEventListener('click', startTour);
  $('#tourStop').addEventListener('click', () => stopTour());
  $('#drawerBtn').addEventListener('click', () => setDrawer(!$('#drawer').classList.contains('open')));
  $('#drawerClose').addEventListener('click', () => setDrawer(false));
  $('#detailClose').addEventListener('click', () => { hideDetail(); history.replaceState(null, '', `#${state.category}`); });
  $('#detailExpand')?.addEventListener('click', () => {
    const on = $('#detail').classList.toggle('tall');
    const b = $('#detailExpand');
    b.setAttribute('aria-pressed', String(on));
    b.setAttribute('aria-label', on ? '상세 카드 작게 보기' : '상세 카드 크게 보기');
    b.title = on ? '작게 보기' : '크게 보기';
  });
  $('#presetFlat').addEventListener('click', () => { TOGGLE_DEFS.forEach((t) => setToggle(t.id, false)); showToast('플랫 모드 — 표현 레이어를 모두 껐습니다'); });
  $('#presetFull').addEventListener('click', () => { TOGGLE_DEFS.forEach((t) => setToggle(t.id, true)); showToast('풀 옵션 — 8개 레이어 모두 켜짐'); });
  $('#playBtn').addEventListener('click', () => { if (state.playing) stopPlay(); else startPlay(); });
  $('#weekRange').addEventListener('input', (e) => setWeekIndex(+e.target.value, { stop: true }));
  $('#searchBtn').addEventListener('click', () => { if ($('#searchPop').hidden) openSearch(); else hideSearch(); });
  $('#searchInput').addEventListener('input', (e) => runSearch(e.target.value));
  $('#searchInput').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { const first = $('#searchResults .search-item'); if (first) first.click(); }
    else if (e.key === 'Escape') hideSearch();
  });
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.dock-wrap')) hideSearch();
    if (!e.target.closest('#drawer') && !e.target.closest('#drawerBtn')) setDrawer(false);
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (state.quiz) { closeQuiz(); return; }
      if (state.rankOpen) { closeRankPanel(); return; }
      setDrawer(false); hideSearch(); if (state.tour) stopTour();
    }
    if (state.quiz) return;
    if (e.target.tagName === 'INPUT') return;
    if (e.key === ' ') { e.preventDefault(); if (state.playing) stopPlay(); else startPlay(); }
  });
  window.addEventListener('resize', onResize);
  window.addEventListener('hashchange', () => { if (state.loaded) applyHash(location.hash); });
  setTimeout(() => $('#hint')?.classList.add('dim'), 12000);
  $('#hintClose')?.addEventListener('click', (e) => { e.stopPropagation(); $('#hint')?.classList.add('dim'); });
  const firstPointer = (e) => {
    if (e.target && e.target.closest && e.target.closest('#hint')) return;
    $('#hint')?.classList.add('dim'); window.removeEventListener('pointerdown', firstPointer);
  };
  window.addEventListener('pointerdown', firstPointer);
}

function onResize() {
  const w = window.innerWidth, h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.setSize(w, h);
  for (const d of districts) d.edgeMat.resolution.set(w, h);
}

/* ================================================================== */
/* 20. 블라인드 퀴즈 — 실제 공식 데이터 3문제 (정답 전 수치 비공개)     */
/* ================================================================== */
/* 문제 풀 — 항목은 데이터 키만 적고, 실제 수치와 정답 방향은 실측 JSON에서 계산한다 */
const QUIZ_POOL = [
  { id: 'h-guro-hangang', cat: 'healthcare', a: 'hosp-9a0bad58', b: 'hosp-05f03c14', prompt: '어느 병원의 전문의가 더 많을까?', metric: '전문의 수' },
  { id: 'h-severance-daehang', cat: 'healthcare', a: 'hosp-7b7847f7', b: 'hosp-1b4dfe3e', prompt: '어느 병원의 전문의가 더 많을까?', metric: '전문의 수' },
  { id: 'h-cmc-rehab', cat: 'healthcare', a: 'hosp-d7ddef39', b: 'hosp-309cc2bd', prompt: '어느 병원의 전문의가 더 많을까?', metric: '전문의 수' },
  { id: 'h-asan-samsung', cat: 'healthcare', a: 'hosp-97b295eb', b: 'hosp-838258fd', prompt: '어느 병원의 전문의가 더 많을까?', metric: '전문의 수' },
  { id: 'h-bestian-snuh', cat: 'healthcare', a: 'hosp-c7740917', b: 'hosp-ac85ca45', prompt: '어느 병원의 전문의가 더 많을까?', metric: '전문의 수' },
  { id: 'c-nmk-gyeongbok', cat: 'cultural', a: 'national-museum-of-korea', b: 'gyeongbokgung', prompt: '2025년 한 해 입장객이 더 많은 곳은?', metric: '연간 입장객' },
  { id: 'c-sema-changdeok', cat: 'cultural', a: 'sema-main', b: 'changdeokgung', prompt: '2025년 한 해 입장객이 더 많은 곳은?', metric: '연간 입장객' },
  { id: 't-lotte-seoulsky', cat: 'travel', a: 'lotte-world-adventure', b: 'seoul-sky', prompt: '2025년 한 해 입장객이 더 많은 곳은?', metric: '연간 입장객' },
  { id: 'r-gwanak-gangnam', cat: 'realestate', a: 'gwanak-gu', b: 'gangnam-gu', prompt: '주민등록 인구가 더 많은 자치구는?', metric: '주민등록 인구' },
  { id: 'r-nowon-songpa', cat: 'realestate', a: 'nowon-gu', b: 'songpa-gu', prompt: '주민등록 인구가 더 많은 자치구는?', metric: '주민등록 인구' },
];

function shuffleArr(arr, rng) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

function quizLookup(catId, key) {
  const cat = state.cats && state.cats[catId];
  const rt = catRuntime[catId];
  const item = rt && rt.itemByKey.get(key);
  if (!cat || !item) return null;
  if (catId === 'healthcare') {
    const h = item.hira;
    if (!h || typeof h.specialists !== 'number') return null;
    return { key, name: item.name, short: shortHospName(item.name), aiRank: item.rank, value: h.specialists, unit: '명', catLabel: cat.label, catId, source: '건강보험심사평가원 병원정보서비스(15001698)' };
  }
  const off = state.officialByCat && state.officialByCat[catId];
  const o = off && off.byKey[key];
  if (!o) return null;
  return { key, name: item.name, short: shortMetricName(item.name), aiRank: item.rank, value: o.value, unit: off.ds.unit || '', catLabel: cat.label, catId, source: `${off.ds.source} (${off.ds.periodLabel})` };
}

function buildQuizQuestions(seed) {
  const rng = (typeof seed === 'number') ? mulberry32(seed) : Math.random;
  const pool = [];
  for (const spec of QUIZ_POOL) {
    const A = quizLookup(spec.cat, spec.a), B = quizLookup(spec.cat, spec.b);
    if (!A || !B || A.value === B.value) continue;
    const options = rng() < 0.5 ? [A, B] : [B, A];
    const answerIdx = options[0].value > options[1].value ? 0 : 1;
    pool.push({ id: spec.id, cat: spec.cat, catLabel: A.catLabel, prompt: spec.prompt, metric: spec.metric, unit: A.unit, source: A.source, options, answerIdx });
  }
  /* 병원 1문제 + 병원 외 1문제 이상 + 나머지 1문제 — 세트가 항상 섞이도록 */
  const shuffled = shuffleArr(pool, rng);
  const nonHos = shuffled.filter((q) => q.cat !== 'healthcare');
  const hos = shuffled.filter((q) => q.cat === 'healthcare');
  const picked = [];
  if (hos.length) picked.push(hos.pop());
  if (nonHos.length) picked.push(nonHos.pop());
  const rest = shuffleArr([...hos, ...nonHos], rng);
  while (picked.length < 3 && rest.length) picked.push(rest.pop());
  return shuffleArr(picked, rng);
}

function openQuiz(opts = {}) {
  if (!state.loaded) return;
  stopTour(true);
  const seed = typeof opts === 'number' ? opts : (typeof opts.seed === 'number' ? opts.seed : undefined);
  const questions = buildQuizQuestions(seed);
  if (questions.length < 3) { showToast('퀴즈에 쓸 공식 데이터가 부족합니다'); return; }
  state.quiz = { questions, index: 0, answers: [], finished: false, selected: null };
  const bd = $('#quizBackdrop');
  if (bd) bd.hidden = false;
  document.body.classList.add('quiz-open');
  renderQuiz();
  const m = $('#quizModal');
  if (m) setTimeout(() => { try { m.focus({ preventScroll: true }); } catch (_) { /* noop */ } }, 30);
}

function closeQuiz() {
  const bd = $('#quizBackdrop');
  if (bd) bd.hidden = true;
  document.body.classList.remove('quiz-open');
  state.quiz = null;
}

function answerQuiz(idx) {
  const q = state.quiz;
  if (!q || q.finished || q.selected != null) return;
  q.selected = idx;
  q.answers.push({ qid: q.questions[q.index].id, correct: idx === q.questions[q.index].answerIdx, chosen: idx });
  renderQuiz();
}

function advanceQuiz() {
  const q = state.quiz;
  if (!q) return;
  if (q.index >= q.questions.length - 1) { q.finished = true; q.selected = null; renderQuiz(); return; }
  q.index += 1;
  q.selected = null;
  renderQuiz();
}

function quizRevealHow(cur) {
  const a = cur.options[cur.answerIdx], b = cur.options[1 - cur.answerIdx];
  const ratio = b.value ? a.value / b.value : 0;
  return ratio >= 2 ? `${ratio.toFixed(1)}배 차이` : `${fmtInt(a.value - b.value)}${cur.unit} 차이`;
}

function renderQuiz() {
  const q = state.quiz;
  const body = $('#quizBody');
  if (!q || !body) return;
  if (q.finished) { body.innerHTML = quizResultHtml(); bindQuizResult(); return; }
  const cur = q.questions[q.index];
  const chosen = q.selected;
  const progress = q.questions.map((qq, i) => {
    const ans = q.answers[i];
    const cls = ans ? (ans.correct ? 'ok' : 'no') : (i === q.index ? 'on' : '');
    return `<span class="${cls}"></span>`;
  }).join('');
  const options = cur.options.map((opt, i) => {
    const letter = i === 0 ? 'A' : 'B';
    let cls = 'quiz-opt';
    if (chosen != null) {
      if (i === cur.answerIdx) cls += ' correct';
      else if (i === chosen) cls += ' wrong';
    }
    return `<button type="button" class="${cls}" data-idx="${i}"${chosen != null ? ' disabled' : ''}>
      <span class="q-letter">${letter}</span>
      <span><span class="q-name">${esc(opt.name)}</span><span class="q-meta">AI 추천 ${opt.aiRank}위 · ${esc(opt.catLabel)}</span></span>
    </button>`;
  }).join('');
  let reveal = '';
  if (chosen != null) {
    const ok = chosen === cur.answerIdx;
    const a = cur.options[cur.answerIdx], b = cur.options[1 - cur.answerIdx];
    const letterA = cur.answerIdx === 0 ? 'A' : 'B';
    reveal = `<div class="quiz-reveal${ok ? '' : ' bad'}" role="status">
      <div class="quiz-verdict">${ok ? '정답' : `아쉬움 — 정답은 ${letterA}`}</div>
      <p class="quiz-fact"><b>${esc(a.short)} ${fmtInt(a.value)}${cur.unit}</b> vs ${esc(b.short)} ${fmtInt(b.value)}${cur.unit} — ${quizRevealHow(cur)}</p>
      <p class="quiz-note">GenRank AI 추천: ${esc(cur.options[0].short)} ${cur.options[0].aiRank}위 · ${esc(cur.options[1].short)} ${cur.options[1].aiRank}위 · 출처: ${esc(cur.source)}</p>
      <button type="button" class="quiz-next" id="quizNextBtn">${q.index >= q.questions.length - 1 ? '결과 보기' : '다음 문제'}</button>
    </div>`;
  }
  body.innerHTML = `
    <div class="quiz-kicker">블라인드 퀴즈 · Q${q.index + 1} / ${q.questions.length}</div>
    <div class="quiz-progress" aria-hidden="true">${progress}</div>
    <h2 class="quiz-title" id="quizTitle">${esc(cur.prompt)}</h2>
    <p class="quiz-sub">AI 추천 순위만 보고 고르세요. 실제 공식 수치는 답한 뒤에 공개됩니다.</p>
    <div class="quiz-options">${options}</div>
    ${reveal}`;
  body.querySelectorAll('.quiz-opt').forEach((b) => b.addEventListener('click', () => answerQuiz(+b.dataset.idx)));
  const next = body.querySelector('#quizNextBtn');
  if (next) next.addEventListener('click', advanceQuiz);
}

function quizResultHtml() {
  const q = state.quiz;
  const n = q.answers.filter((a) => a.correct).length;
  const rows = q.questions.map((qq, i) => {
    const ans = q.answers[i];
    const a = qq.options[qq.answerIdx], b = qq.options[1 - qq.answerIdx];
    return `<div class="quiz-result-row ${ans && ans.correct ? 'ok' : 'no'}">
      <span class="qr-mark">${ans && ans.correct ? '적중' : '빗나감'}</span>
      <span class="qr-text">${esc(a.short)} ${fmtInt(a.value)}${qq.unit} <span style="color:var(--ink-soft)">vs</span> ${esc(b.short)} ${fmtInt(b.value)}${qq.unit}</span>
    </div>`;
  }).join('');
  const total = q.questions.length;
  const take = n === total ? '세 문제 모두 적중 — AI 추천 순위와 실제 공식 수치의 간극을 정확히 짚었습니다.'
    : (n === total - 1 ? '두 문제 적중 — AI 추천 순위가 실제 공식 수치와 어긋나는 지점이 있었습니다.'
      : 'AI 추천 상위권이 공식 수치와 크게 다른 경우가 많았습니다 — 지도에서 직접 확인해 보세요.');
  return `<div class="quiz-kicker">블라인드 퀴즈 결과</div>
    <div class="quiz-progress" aria-hidden="true">${q.answers.map((a) => `<span class="${a.correct ? 'ok' : 'no'}"></span>`).join('')}</div>
    <h2 class="quiz-title" id="quizTitle">${n} / ${total} 적중</h2>
    <div class="quiz-result-score">${n}<small>/ ${total}</small></div>
    <p class="quiz-sub">${take}</p>
    <div class="quiz-result-list">${rows}</div>
    <div class="quiz-actions">
      <button type="button" class="primary" data-quiz="fly">지도에서 확인</button>
      <button type="button" data-quiz="again">다시 도전</button>
      <button type="button" class="wide" data-quiz="card">퀴즈 결과 공유 카드 저장</button>
    </div>`;
}

function bindQuizResult() {
  const body = $('#quizBody');
  if (!body) return;
  body.querySelectorAll('[data-quiz]').forEach((b) => b.addEventListener('click', () => {
    const act = b.dataset.quiz;
    if (act === 'again') { openQuiz(); return; }
    if (act === 'card') { downloadQuizCard(); return; }
    if (act === 'fly') {
      const q = state.quiz;
      if (!q) return;
      const first = q.questions[0];
      const win = first.options[first.answerIdx];
      closeQuiz();
      const item = catRuntime[win.catId].itemByKey.get(win.key);
      if (item) selectItem(item, { fly: true, source: 'quiz' });
    }
  }));
}

/* 퀴즈 결과 공유 카드 — 1080×1080 PNG (서버 비용 없이 클라이언트 생성) */
function drawQuizCardCanvas() {
  const q = state.quiz;
  const W = 1080, H = 1080, P = 72;
  const total = q ? q.questions.length : 3;
  const n = q ? q.answers.filter((a) => a.correct).length : 0;
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const c = canvas.getContext('2d');
  c.fillStyle = '#0c1024'; c.fillRect(0, 0, W, H);
  c.fillStyle = '#5ce3b6'; c.fillRect(0, 0, W, 10);

  c.textBaseline = 'middle'; c.textAlign = 'left';
  c.font = '800 26px ' + SHARE_FONT;
  const eyebrow = 'AI 추천 팩트체크 × 블라인드 퀴즈';
  const ew = c.measureText(eyebrow).width + 36;
  c.fillStyle = '#ffb469'; _cardRoundRect(c, P, 58, ew, 46, 23); c.fill();
  c.fillStyle = '#2a1307'; c.fillText(eyebrow, P + 18, 82);
  c.fillStyle = 'rgba(253,244,233,.78)'; c.font = '800 28px ' + SHARE_FONT; c.textAlign = 'right';
  c.fillText('AI가 그린 서울', W - P, 82);
  c.textAlign = 'left'; c.textBaseline = 'alphabetic';

  let y = 196;
  c.fillStyle = '#5ce3b6'; c.font = '800 30px ' + SHARE_FONT;
  c.fillText('블라인드 퀴즈 결과', P, y);
  y += 24;
  c.fillStyle = '#fdf4e9'; c.font = `850 150px ${SHARE_FONT}`;
  const scoreTxt = `${n} / ${total}`;
  c.fillText(scoreTxt, P - 4, y + 140);
  const sw = c.measureText(scoreTxt).width;
  c.fillStyle = '#ffb469'; c.font = `800 54px ${SHARE_FONT}`;
  c.fillText('적중', P + sw + 8, y + 138);
  y += 190;

  const list = q ? q.questions.map((qq, i) => ({ qq, ans: q.answers[i] })) : [];
  for (let i = 0; i < list.length; i++) {
    const { qq, ans } = list[i];
    const a = qq.options[qq.answerIdx], b = qq.options[1 - qq.answerIdx];
    const ok = !!(ans && ans.correct);
    _cardRoundRect(c, P, y, W - P * 2, 148, 20);
    c.fillStyle = 'rgba(255,255,255,.06)'; c.fill();
    c.strokeStyle = ok ? 'rgba(92,227,182,.55)' : 'rgba(255,141,158,.5)'; c.lineWidth = 2; c.stroke();
    c.font = '700 22px ' + SHARE_FONT; c.fillStyle = 'rgba(253,240,226,.62)';
    c.fillText(`Q${i + 1}. ${qq.prompt}`, P + 22, y + 40);
    c.textAlign = 'right'; c.font = '850 22px ' + SHARE_FONT;
    c.fillStyle = ok ? '#5ce3b6' : '#ff8d9e';
    c.fillText(ok ? '적중' : '빗나감', W - P - 22, y + 40);
    c.textAlign = 'left';
    c.font = `800 34px ${SHARE_FONT}`; c.fillStyle = '#fdf4e9';
    const fact = `${a.short} ${fmtInt(a.value)}${qq.unit} vs ${b.short} ${fmtInt(b.value)}${qq.unit}`;
    let lines = _cardWrap(c, fact, W - P * 2 - 44);
    if (lines.length > 2) lines = [lines[0], lines.slice(1).join(' ')];
    let ty = y + 88;
    for (const ln of lines.slice(0, 2)) { c.fillText(ln, P + 22, ty); ty += 40; }
    c.font = '650 19px ' + SHARE_FONT; c.fillStyle = 'rgba(253,240,226,.55)';
    c.fillText(`AI 추천 ${qq.options[0].short} ${qq.options[0].aiRank}위 · ${qq.options[1].short} ${qq.options[1].aiRank}위 · ${qq.source}`, P + 22, y + 132);
    y += 160;
  }

  c.fillStyle = 'rgba(255,255,255,.16)'; c.fillRect(P, 986, W - P * 2, 2);
  c.font = '800 19px ' + SHARE_FONT; c.fillStyle = '#fdf4e9'; c.textAlign = 'left';
  c.fillText('출처: GenRank.com · 건강보험심사평가원 · 행정안전부 · 문화체육관광부', P, 1030);
  c.textAlign = 'right'; c.font = '800 22px ' + SHARE_FONT; c.fillStyle = '#ffb469'; c.fillText('ctrl-j.xyz/tools/ai-seoul-3d', W - P, 1030);
  c.textAlign = 'left'; c.font = '600 19px ' + SHARE_FONT; c.fillStyle = 'rgba(253,240,226,.55)';
  c.fillText('실제 공식 수치로 만든 블라인드 퀴즈 — AI 추천 순위는 품질·판매 순위가 아닙니다.', P, 1066);
  return canvas;
}

async function downloadQuizCard() {
  try {
    if (document.fonts && document.fonts.ready) { try { await document.fonts.ready; } catch (_) { /* 폰트 로딩 실패해도 시스템 폰트로 계속 */ } }
    const canvas = drawQuizCardCanvas();
    const blob = await new Promise((res) => canvas.toBlob(res, 'image/png'));
    if (!blob) throw new Error('toBlob failed');
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const n = state.quiz ? state.quiz.answers.filter((x) => x.correct).length : 0;
    a.href = url; a.download = `ai-seoul-3d-quiz-${n}of3.png`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    showToast('퀴즈 결과 카드 PNG를 저장했습니다 — X·인스타그램·블로그에 붙여 보세요');
  } catch (e) {
    showToast('퀴즈 카드를 만들지 못했습니다. 잠시 후 다시 시도해 주세요');
  }
}

/* ================================================================== */
/* 18. 메인 루프                                                        */
/* ================================================================== */
let lastTime = performance.now();

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.1, Math.max(0.001, (now - lastTime) / 1000));
  lastTime = now;
  shared.time.value += dt;
  skyMesh.position.copy(camera.position);

  if (state.loaded) {
    lerpTheme(dt);
    applyThemeAndFx(dt);
    if (camTween) {
      const t = clamp((now - camTween.t0) / camTween.dur, 0, 1);
      const e = easeInOut(t);
      camera.position.lerpVectors(camTween.fromPos, camTween.toPos, e);
      controls.target.lerpVectors(camTween.fromTarget, camTween.toTarget, e);
      if (t >= 1) camTween = null;
    }
    controls.update();
    clampControlsTarget();
    updateDistricts(dt);
    updateBeacons(dt);
    updateHospExtras(dt);
    updateLabels();
    updateExtraLabels();
    updateDistrictLabels();
  }
  renderer.render(scene, camera);
}

/* ================================================================== */
/* 19. 부트                                                             */
/* ================================================================== */
/* ctrl-j 공개 캐시 API (읽기 전용) — 같은 도구 경로(/tools/ai-seoul-3d/)면 상대 경로,
 * GitHub Pages 등 외부 호스팅이면 ctrl-j.xyz 절대 주소로 부른다. 5초 안에 응답이 없으면
 * 로컬 ./data/*.json 스냅샷으로 조용히 폴백해 첫 화면이 늦어지지 않게 한다.
 * 폴백 안내 배지('내장 스냅샷')는 느린 첫 로드·탭 전환 중 깜빡이지 않도록,
 * 백그라운드 재확인(6초 뒤, 최대 5초 대기)까지 실패했을 때만 조용히 표시한다. */
const CTRLJ_API_BASE = location.pathname.startsWith('/tools/ai-seoul-3d/')
  ? './api'
  : 'https://ctrl-j.xyz/tools/ai-seoul-3d/api';
const API_TIMEOUT_MS = 5000;

async function fetchJsonTimeout(url, ms) {
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), ms);
  try {
    const res = await fetch(url, { cache: 'no-cache', signal: ac.signal, headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

async function loadStaticData() {
  let apiError = null;
  // 1) ctrl-j 캐시 API 먼저 시도 (최대 5초)
  try {
    const snap = await fetchJsonTimeout(`${CTRLJ_API_BASE}/snapshot`, API_TIMEOUT_MS);
    const g = snap && snap.genrank;
    if (g && g.categories && CAT_ORDER.every((cid) => g.categories[cid])) {
      const source = (snap.meta && snap.meta.source) || 'api';
      console.info('[AI가 그린 서울] ctrl-j API 응답:', source, snap.meta || {});
      return { genrank: g, hira: snap.hira || null, source: 'ctrl-j:' + source };
    }
    throw new Error('snapshot payload missing categories');
  } catch (err) {
    apiError = (err && err.message) || String(err);
    console.info('[AI가 그린 서울] ctrl-j API 사용 불가 → 로컬 스냅샷 폴백:', apiError);
  }
  // 2) 로컬 정적 스냅샷 폴백 — 조용한 폴백 대신 화면에 상태를 알린다
  const genrankRes = await fetch('./data/seoul_genrank.json', { cache: 'no-cache' });
  if (!genrankRes.ok) throw new Error('GenRank 데이터를 불러오지 못했습니다 (' + genrankRes.status + ')');
  const genrank = await genrankRes.json();
  let hira = null;
  try {
    const hiraRes = await fetch('./data/seoul_hira.json', { cache: 'no-cache' });
    if (hiraRes.ok) hira = await hiraRes.json();
  } catch (_) { /* 심평원 스냅샷은 없어도 3D 는 동작한다 */ }
  return { genrank, hira, source: 'local-snapshot', fallbackReason: apiError || 'api-unavailable' };
}

/* 로컬 스냅샷으로 폴백한 뒤 — 느린 첫 로드에 배너가 번쩍이지 않도록 잠시 뒤 백그라운드로
 * API 가용성을 한 번 더 확인한다. 그때도 닿지 않으면 그제서야 출처 줄에 '내장 스냅샷'을 표시. */
function scheduleFallbackStatusProbe(delayMs = 6000) {
  setTimeout(async () => {
    try {
      const snap = await fetchJsonTimeout(`${CTRLJ_API_BASE}/snapshot`, API_TIMEOUT_MS);
      const g = snap && snap.genrank;
      if (g && g.categories && CAT_ORDER.every((cid) => g.categories[cid])) {
        console.info('[AI가 그린 서울] ctrl-j API 지연 응답 확인 — 내장 스냅샷 유지, 폴백 안내는 표시하지 않음');
        return;
      }
    } catch (_) { /* 아래에서 상태 표시 */ }
    if (state.dataSource === 'local-snapshot') {
      state.showFallbackStatus = true;
      updateAttribution();
    }
  }, delayMs);
}

async function boot() {
  buildTogglesUI();
  wireUI();
  try {
    const [districtsRes, riverRes, loaded, officialExtra, hospTop] = await Promise.all([
      fetch('./data/seoul_districts.geojson', { cache: 'no-cache' }),
      fetch('./data/hanriver.json', { cache: 'no-cache' }),
      loadStaticData(),
      fetch('./data/seoul_official_extra.json', { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
      fetch('./data/seoul_hira_top_by_gu.json', { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
    ]);
    const genrank = loaded.genrank;
    const hira = loaded.hira;
    const districtsGeo = await districtsRes.json();
    const river = await riverRes.json();

    const bootHash = location.hash;
    state.data = genrank;
    state.official = officialExtra || null;
    state.cats = genrank.categories;
    state.weeks = genrank.categories[state.category].weeks;
    state.weekIndex = state.weeks.length - 1;
    state.dataSource = loaded.source;
    state.fallbackReason = loaded.fallbackReason || null;
    state.showFallbackStatus = false;
    state.officialByCat = buildOfficialRuntime();
    state.discoveries = computeDiscoveries(genrank);
    for (const cid of CAT_ORDER) for (const it of state.cats[cid].items) it._catId = cid;

    buildDistricts(districtsGeo);
    buildRiver(river);
    buildCityBuildings();
    buildLandmarks();
    initCategoryRuntime(genrank);
    initHospExtras(hospTop);
    ALL_ITEMS = allItems();

    buildTabs();
    refreshSavedIndicator();
    setCategory(state.category, { silent: true });
    for (const cid of CAT_ORDER) catRuntime[cid].group.visible = cid === state.category;
    updateTimelineUI();
    updateAttribution();
    renderDiscoveryStrip();
    setTheme('sunset', { silent: true });

    // 초기 상태를 목표 테마·높이로 즉시 수렴시켜(저프레임 환경에서도) 첫 화면부터 완성된 모습 보장
    for (let i = 0; i < 160; i++) {
      lerpTheme(0.1); applyThemeAndFx(0.1); updateDistricts(0.1); updateBeacons(0.1);
    }
    state.loaded = true;
    if (loaded.source === 'local-snapshot') scheduleFallbackStatusProbe();
    $('#loading').classList.add('done');
    setTimeout(() => { const l = $('#loading'); if (l) l.remove(); }, 800);
    if (bootHash && bootHash !== '#' + state.category) applyHash(bootHash);

    const snap = (n = 160) => { for (let i = 0; i < n; i++) { lerpTheme(0.1); applyThemeAndFx(0.1); updateDistricts(0.1); updateBeacons(0.1); updateHospExtras(0.1); updateLabels(); updateExtraLabels(); updateDistrictLabels(); } };
    window.__seoul = { state, camera, controls, catRuntime, districts, districtByName, guLabels, themeCur, themeTarget, fx, CAT_VISUAL, TAB_COPY, snap, flyTo, flyToItem, flyToFramed, solveFramedView, tabView, flyToTabView, selectItem, selectDistrict, setCategory, setWeekIndex, setTheme, setToggle, setDrawer, applyHash, openSearch, shareUrl, toggleSaved, renderDiscoveryStrip, renderHeroDiscovery, renderDetail, openHeroComparison, setCompareHighlight, drawShareCardCanvas, downloadShareCard, auditGrade, renderAuditStrip, drawAuditCardCanvas, toggleMissingTop20, applyMissingDim, updateDistrictLabels, updateLabels, isFlying: () => !!camTween, getNavMode: () => navMode, applyNavMode, SEOUL_BOUNDS, SAVED: () => SAVED, LANDING, skyUniforms, waterUniforms, renderer, scene, THREE,
      buildOfficialRuntime, officialAvailable, officialBannerHtml, updateMorphUI, setHeightMode, morphBlend, morphRunning, renderOfficialCompareDetail, officialCardHtml,
      selectGuHospitals, toggleMissingTop20, selectExtraHospital, renderGuHospCard, renderExtraHospDetail, rebuildHospExtras, updateTabChrome, refreshExtraHospUI,
      rankPanelRows, renderRankPanel, openRankPanel, closeRankPanel, toggleRankPanel, setRankSort,
      getExtraBeacons: () => extraBeacons, getExtraLabels: () => extraLabels, getHospTop: () => state.hospTop,
      openQuiz, closeQuiz, answerQuiz, advanceQuiz, buildQuizQuestions, drawQuizCardCanvas, downloadQuizCard, getQuiz: () => state.quiz };
    console.info('[AI가 그린 서울] ready', {
      dataSource: loaded.source,
      weeks: state.weeks.length,
      mapped: Object.fromEntries(CAT_ORDER.map((c) => [c, state.cats[c].mappedCount])),
      hiraHospitals: hira?.hospitals?.length ?? 0,
      officialExtra: Object.fromEntries(CAT_ORDER.filter((c) => state.officialByCat[c]).map((c) => [c, state.officialByCat[c].matched])),
      buildings: districts.reduce((s, d) => s + (d.buildingCount || 0), 0),
    });
  } catch (err) {
    console.error(err);
    $('#loadingMsg').textContent = '데이터를 불러오지 못했습니다. 로컬에서는 python3 -m http.server 로 열어 주세요. (' + (err?.message || err) + ')';
  }
}

requestAnimationFrame(animate);
boot();
