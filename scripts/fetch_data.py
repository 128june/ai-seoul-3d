#!/usr/bin/env python3
"""「AI가 그린 서울」 정적 데이터 파이프라인.

환경변수 (절대 출력·기록하지 않음):
  GENRANK_API_KEY   GenRank.com API v2 키 (Authorization: Bearer)
  NTS_SERVICE_KEY   공공데이터포털 서비스 키 — 건강보험심사평가원 15001698 병원정보서비스

산출물 (모두 공개 가능한 정적 JSON):
  data/seoul_genrank.json   5개 카테고리 GenRank 최신 순위 + 최근 8주 히스토리 + 서울 좌표 매핑
  data/seoul_hira.json      서울 소재 병원의 심평원 공식 정보(전문의·의사 수·종별·주소·전화·좌표)
  data/seoul_districts.geojson / data/hanriver.json  (scripts/build_geo.py 산출물, 없으면 안내)

사용:
  GENRANK_API_KEY=... NTS_SERVICE_KEY=... python3 scripts/fetch_data.py
  python3 scripts/fetch_data.py --refresh      # API 캐시 무시하고 새로 받기
  python3 scripts/fetch_data.py --no-hira      # 심평원 단계 건너뛰기 (GenRank만 갱신)
"""
from __future__ import annotations

import argparse
import datetime as dt
import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"
CACHE = ROOT / ".cache"
SRC = ROOT / "scripts" / "sources"

GENRANK_BASE = "https://www.genrank.com/api/v2"
HIRA_URL = "https://apis.data.go.kr/B551182/hospInfoServicev2/getHospBasisList"
KST = dt.timezone(dt.timedelta(hours=9))

CATEGORIES = [
    {"id": "realestate", "key": "places-realestate", "label": "주거", "title": "주거 지역"},
    {"id": "shopping", "key": "places-shopping", "label": "쇼핑", "title": "쇼핑·명소"},
    {"id": "cultural", "key": "places-cultural", "label": "문화", "title": "문화·박물관"},
    {"id": "travel", "key": "places-travel-attractions", "label": "관광", "title": "관광 명소"},
    {"id": "healthcare", "key": "places-healthcare", "label": "병원", "title": "병원"},
]

NON_SEOUL_HINTS = [
    # 지역
    "세종", "경기", "수원", "판교", "가평", "동탄", "하남", "미사강변", "강원", "홍천", "유성", "용인",
    "남양주", "코펜하겐", "광명", "여주", "원주", "성남", "화성", "분당", "런던", "파리", "도쿄",
    "상하이", "뉴욕", "밀라노", "두바이", "긴자", "방콕", "로마", "에펠", "타지마할", "만리장성",
    "자유의 여신상", "마추픽추", "앙코르", "해운대", "광안", "강릉", "경주", "제주", "전주", "부산",
    "대구", "인천", "속초", "남이섬", "덕유산", "순천", "사그라다", "시드니", "페트라", "피라미드",
    "바티칸", "대영", "메트로폴리탄", "에르미타주", "프라도", "오르세", "우피치", "루브르", "대만",
    "미국", "불국사", "첨성대", "대릉원", "동궁과 월지", "감천", "안동", "수원화성", "국립경주",
    "국립과천", "국립부여", "국립제주", "국립전주", "국립공주", "국립중앙과학관", "국립해양",
    "국립인류학", "과천관", "뮤지엄 산", "아쿠아플래닛", "협재", "고수동굴", "안목해변", "황리단길",
    "김포", "시흥", "파주", "동부산", "센텀시티", "송도", "의왕", "부평깡통", "신포국제", "본드 스트리트",
    "칠성시장", "죽도시장", "단양", "이천", "아울렛", "Avenue Montaigne", "스타필드 하남",
    # 병원 (서울 외로 알려진 상위권 — HIRA 서울 매칭에서도 걸러지지만 표기용)
    "아주대", "분당서울대", "울산대", "베스티안부산", "부산대", "국립암센터", "명지춘혜", "가천대",
    "단국대", "원주세브란스", "대구굿모닝", "에스포항", "청주", "전남대", "부천세종", "오송",
    "경북대", "SRC", "인천세종", "동아대", "양산부산대", "부산백", "원광대", "계명대", "분당베스트",
    "분당러스크", "순천향대", "국립교통재활", "양병원", "구병원",
]

HOSPITAL_ALIASES = {
    "서울아산병원": ["서울아산병원"],
    "삼성서울병원": ["삼성서울병원"],
    "서울대학교병원": ["서울대학교병원"],
    "한림대학교 한강성심병원": ["한강성심병원"],
    "대항병원": ["대항병원"],
    "국립재활원": ["국립재활원"],
    "신촌세브란스병원": ["세브란스병원"],
    "베스티안서울병원": ["베스티안서울병원"],
    "서울성모병원 (가톨릭대학교)": ["서울성모병원"],
    "한솔병원": ["한솔병원"],
    "서울송도병원": ["서울송도병원"],
    "푸른병원": ["푸른병원"],
    "서울재활병원": ["서울재활병원"],
    "서울대학교암병원": ["서울대학교암병원", "서울대학교병원"],
    "이화여자대학교 뇌혈관병원": ["뇌혈관병원"],
    "세브란스": ["세브란스병원"],
    "세브란스병원 (연세의료원)": ["세브란스병원"],
    "세브란스 재활병원": ["세브란스재활병원", "세브란스 재활병원"],
    "서울아산병원 암병원": ["서울아산병원"],
    "삼성서울병원 암병원": ["삼성서울병원"],
    "연세암병원": ["연세암병원"],
    "고려대구로병원": ["고려대학교의과대학부속구로병원", "고려대학교구로병원", "고려대구로병원"],
    "연세대학교 세브란스병원 (신촌)": ["세브란스병원"],
    "명지성모병원": ["명지성모병원"],
    "SRC재활병원": ["SRC재활병원"],
    "로이병원": ["로이병원"],
}


# ---------------------------------------------------------------------------
# 공통
# ---------------------------------------------------------------------------

def now_kst() -> str:
    return dt.datetime.now(KST).strftime("%Y-%m-%dT%H:%M:%S+09:00")


def read_json(path: Path, default=None):
    if path.exists():
        with path.open(encoding="utf-8") as f:
            return json.load(f)
    return default


def write_json(path: Path, obj):
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", encoding="utf-8") as f:
        json.dump(obj, f, ensure_ascii=False, separators=(",", ":"))


def http_get(url: str, headers: dict | None = None, timeout: float = 30.0, retries: int = 3):
    last = None
    for attempt in range(retries):
        try:
            req = urllib.request.Request(url, headers=headers or {})
            with urllib.request.urlopen(req, timeout=timeout) as r:
                return r.status, r.read()
        except urllib.error.HTTPError as e:
            if e.code == 429:
                wait = float(e.headers.get("Retry-After") or 20)
                last = f"HTTP 429"
                time.sleep(min(max(wait, 5), 60))
                continue
            if e.code in (500, 502, 503, 504):
                last = f"HTTP {e.code}"
                time.sleep(2 * (attempt + 1))
                continue
            raise
        except Exception as e:  # timeout, reset
            last = f"{type(e).__name__}"
            time.sleep(2 * (attempt + 1))
    raise RuntimeError(f"request failed ({last})")


# ---------------------------------------------------------------------------
# GenRank
# ---------------------------------------------------------------------------

def genrank_get(path: str, params: dict, cache_name: str, refresh: bool) -> dict:
    cache_file = CACHE / cache_name
    if not refresh:
        cached = read_json(cache_file)
        if cached and cached.get("_fetched_date") == dt.datetime.now(KST).strftime("%Y-%m-%d"):
            return cached["data"]
    api_key = os.environ.get("GENRANK_API_KEY")
    if not api_key:
        raise SystemExit("GENRANK_API_KEY 환경변수가 비어 있습니다.")
    q = dict(params)
    q["language"] = "ko"
    url = f"{GENRANK_BASE}{path}?{urllib.parse.urlencode(q)}"
    status, body = http_get(url, headers={
        "Authorization": f"Bearer {api_key}",
        "Accept": "application/json",
        "User-Agent": "ai-seoul-3d-data/1.0 (https://github.com/128june/ai-seoul-3d)",
    }, timeout=30)
    data = json.loads(body.decode("utf-8"))
    write_json(cache_file, {"_fetched_date": dt.datetime.now(KST).strftime("%Y-%m-%d"), "data": data})
    return data


# ---------------------------------------------------------------------------
# HIRA (병원정보서비스 15001698)
# ---------------------------------------------------------------------------

def fetch_hira_seoul(refresh: bool) -> list[dict]:
    cache_file = CACHE / "hira_seoul.json"
    if not refresh:
        cached = read_json(cache_file)
        if isinstance(cached, list) and cached:
            return cached
    key = os.environ.get("NTS_SERVICE_KEY")
    if not key:
        raise SystemExit("NTS_SERVICE_KEY 환경변수가 비어 있습니다.")
    rows: list[dict] = []
    total = None
    page = 1
    while True:
        q = {"serviceKey": key, "numOfRows": "1000", "pageNo": str(page), "sidoCd": "110000"}
        url = f"{HIRA_URL}?{urllib.parse.urlencode(q)}"
        status, body = http_get(url, timeout=45, retries=4)
        root = ET.fromstring(body.decode("utf-8", "replace"))
        code = (root.findtext(".//resultCode") or "").strip()
        if code not in ("", "00", "0"):
            raise RuntimeError(f"HIRA error code={code} msg={(root.findtext('.//resultMsg') or '').strip()[:80]}")
        total = int(float(root.findtext(".//totalCount") or 0))
        items = [{c.tag: (c.text or "").strip() for c in it} for it in root.iter("item")]
        rows.extend(items)
        print(f"  HIRA page {page}: +{len(items)} (total {len(rows)}/{total})", flush=True)
        if not items or len(rows) >= total:
            break
        page += 1
        if page > 30:
            break
        time.sleep(0.25)
    keep = ["ykiho", "yadmNm", "clCd", "clCdNm", "sgguCd", "sgguCdNm", "addr", "telno", "estbDd",
            "drTotCnt", "mdeptSdrCnt", "detySdrCnt", "cmdcSdrCnt", "XPos", "YPos", "postNo", "emdongNm"]
    rows = [{k: r.get(k, "") for k in keep} for r in rows]
    write_json(cache_file, rows)
    return rows


def norm_name(s: str) -> str:
    return re.sub(r"[\s()\[\]·.,\-/]", "", s or "").lower()


def to_int(v) -> int | None:
    try:
        t = str(v).strip()
        return int(float(t)) if t else None
    except ValueError:
        return None


def match_hospital(rank_name: str, hospitals: list[dict]) -> dict | None:
    aliases = HOSPITAL_ALIASES.get(rank_name)
    if not aliases:
        return None
    # 1) 정규화 이름이 정확히 같은 후보
    for alias in aliases:
        na = norm_name(alias)
        exact = [h for h in hospitals if norm_name(h["yadmNm"]) == na]
        if exact:
            return max(exact, key=lambda h: to_int(h.get("drTotCnt")) or 0)
    # 2) 포함 관계 후보 — 종별 우선순위, 의사 수 순
    cl_rank = {"상급종합": 0, "종합병원": 1, "병원": 2, "요양병원": 3, "의원": 4}
    for alias in aliases:
        na = norm_name(alias)
        cands = [h for h in hospitals if na in norm_name(h["yadmNm"])]
        if cands:
            cands.sort(key=lambda h: (cl_rank.get(h.get("clCdNm"), 9), -(to_int(h.get("drTotCnt")) or 0)))
            return cands[0]
    return None


def hospital_public(h: dict) -> dict:
    mdept = to_int(h.get("mdeptSdrCnt")) or 0
    dety = to_int(h.get("detySdrCnt")) or 0
    cmdc = to_int(h.get("cmdcSdrCnt")) or 0
    estb = h.get("estbDd") or ""
    estb_fmt = f"{estb[:4]}-{estb[4:6]}-{estb[6:8]}" if len(estb) == 8 and estb.isdigit() else estb
    return {
        "ykiho": h.get("ykiho", ""),
        "name": h.get("yadmNm", ""),
        "clCdNm": h.get("clCdNm", ""),
        "sgguCdNm": h.get("sgguCdNm", ""),
        "addr": h.get("addr", ""),
        "telno": h.get("telno", ""),
        "estbDd": estb_fmt,
        "drTotCnt": to_int(h.get("drTotCnt")),
        "mdeptSdrCnt": mdept,
        "detySdrCnt": dety,
        "cmdcSdrCnt": cmdc,
        "specialists": mdept + dety + cmdc,
        "lon": float(h["XPos"]) if h.get("XPos") else None,
        "lat": float(h["YPos"]) if h.get("YPos") else None,
    }


# ---------------------------------------------------------------------------
# 지리 유틸: 자치구 판별
# ---------------------------------------------------------------------------

def point_in_ring(lon, lat, ring) -> bool:
    inside = False
    n = len(ring)
    j = n - 1
    for i in range(n):
        xi, yi = ring[i][0], ring[i][1]
        xj, yj = ring[j][0], ring[j][1]
        if ((yi > lat) != (yj > lat)) and lon < (xj - xi) * (lat - yi) / (yj - yi) + xi:
            inside = not inside
        j = i
    return inside


def district_of(lon, lat, raw_features) -> str | None:
    for f in raw_features:
        g = f["geometry"]
        polys = [g["coordinates"]] if g["type"] == "Polygon" else g["coordinates"]
        for poly in polys:
            if point_in_ring(lon, lat, poly[0]):
                return f["properties"]["name"]
    return None


def reason_for(name: str, category_id: str) -> str:
    if category_id == "realestate" and name == "양평":
        return "이름 모호(경기 양평 ↔ 서울 영등포 양평동)"
    if name == "서울":
        return "도시 전체 단위 항목"
    if any(h in name for h in NON_SEOUL_HINTS):
        return "서울 외"
    if category_id == "healthcare":
        return "서울 소재 심평원 매칭 없음(서울 외 추정)"
    return "지역 불명확 / 좌표 미매핑"


# ---------------------------------------------------------------------------
# 메인
# ---------------------------------------------------------------------------

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--refresh", action="store_true", help="GenRank/HIRA 캐시 무시하고 새로 받기")
    ap.add_argument("--refresh-genrank", action="store_true", help="GenRank 캐시만 무시")
    ap.add_argument("--no-hira", action="store_true", help="심평원 단계 건너뛰기")
    args = ap.parse_args()

    CACHE.mkdir(parents=True, exist_ok=True)
    gaz = read_json(ROOT / "scripts" / "gazetteer.json")
    raw_geo = read_json(SRC / "seoul_municipalities_geo.json")
    districts_geo = read_json(DATA / "seoul_districts.geojson")
    if not districts_geo:
        raise SystemExit("data/seoul_districts.geojson 이 없습니다. 먼저 scripts/build_geo.py 를 실행하세요.")
    raw_features = raw_geo["features"]
    district_meta = {f["properties"]["name"]: f["properties"] for f in districts_geo["features"]}

    hira_rows = []
    if not args.no_hira:
        try:
            hira_rows = fetch_hira_seoul(args.refresh)
        except Exception as e:
            print(f"HIRA 수집 실패({type(e).__name__}: {str(e)[:80]}) — 기존 data/seoul_hira.json 이 있으면 유지합니다.", flush=True)
            hira_rows = read_json(CACHE / "hira_seoul.json") or []
    if not hira_rows:
        hira_rows = read_json(CACHE / "hira_seoul.json") or []

    out_categories = {}
    all_hira = {}

    for cat in CATEGORIES:
        cid, ckey = cat["id"], cat["key"]
        refresh = args.refresh or args.refresh_genrank
        print(f"[GenRank] {cid} ({ckey}) ...", flush=True)
        rankings = genrank_get(f"/categories/{ckey}/rankings", {"limit": 60}, f"genrank_{cid}_rankings.json", refresh)
        time.sleep(1.2)
        history = genrank_get(f"/categories/{ckey}/history", {"weeks": 8, "top": 30}, f"genrank_{cid}_history.json", refresh)
        time.sleep(1.2)

        week = rankings.get("week_start")
        prev_week = rankings.get("previous_week")
        weeks = [w["week_start"] for w in (history.get("weeks") or [])]
        if week and week not in weeks:
            weeks.append(week)
        weeks = weeks[-8:] if len(weeks) > 8 else weeks
        if week and weeks and weeks[-1] != week:
            weeks = weeks[1:] + [week] if len(weeks) >= 8 else weeks + [week]

        # (entity_id, week) → {rank, score}
        hist_points: dict[tuple[str, str], dict] = {}
        for p in history.get("points") or []:
            hist_points[(p.get("entity_id"), p.get("week_start"))] = {
                "rank": p.get("rank"), "score": p.get("score")
            }

        items = []
        others = []
        used_keys = set()
        used_ykiho = {}

        for r in rankings.get("rankings") or []:
            name = (r.get("name") or "").strip()
            rank = r.get("rank")
            score = r.get("score")
            prev_rank = r.get("previous_rank")
            item = None
            kind = None
            lat = lon = None
            district = None
            hira_pub = None

            if cid == "realestate" and name in district_meta:
                meta = district_meta[name]
                kind = "district"
                lon, lat = meta["centroid"]
                district = name
                key = meta["key"]
            elif cid == "healthcare":
                h = match_hospital(name, hira_rows) if hira_rows else None
                if h:
                    hira_pub = hospital_public(h)
                    if hira_pub["ykiho"] in used_ykiho:
                        others.append({
                            "id": r.get("id"), "slug": r.get("slug"), "name": name, "rank": rank,
                            "score": score, "previous_rank": prev_rank,
                            "rank_delta": (prev_rank - rank) if isinstance(prev_rank, int) and isinstance(rank, int) else None,
                            "reason": f"{used_ykiho[hira_pub['ykiho']]}와 같은 심평원 병원(중복 매핑 제외)",
                        })
                        continue
                    if hira_pub["lon"] and hira_pub["lat"]:
                        used_ykiho[hira_pub["ykiho"]] = name
                        lon, lat = hira_pub["lon"], hira_pub["lat"]
                        district = district_of(lon, lat, raw_features)
                        kind = "hospital"
                        key = "hosp-" + re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-") or r.get("slug", "")
                        # 한글 이름만 있는 경우 ascii 키 생성
                        key = "hosp-" + (r.get("id", "")[:8])
                        all_hira[hira_pub["ykiho"]] = {**hira_pub, "genrankName": name, "genrankRank": rank}
            else:
                table = gaz.get(cid) or {}
                ref = name
                if cid == "realestate" and name in (gaz.get("realestate_aliases") or {}):
                    ref = gaz["realestate_aliases"][name]
                g = table.get(ref)
                if g:
                    kind = "neighborhood" if cid == "realestate" else "landmark"
                    lon, lat = g["lon"], g["lat"]
                    district = district_of(lon, lat, raw_features)
                    key = g["key"]
                    alias_extra = gaz.get("_key_suffix", {}).get(cid, {}).get(name)
                    if alias_extra:
                        key = alias_extra

            if lat is None or lon is None:
                others.append({
                    "id": r.get("id"), "slug": r.get("slug"), "name": name, "rank": rank,
                    "score": score, "previous_rank": prev_rank,
                    "rank_delta": (prev_rank - rank) if isinstance(prev_rank, int) and isinstance(rank, int) else None,
                    "reason": reason_for(name, cid),
                })
                continue

            # 해시 키 충돌 방지
            base_key = key
            n = 2
            while key in used_keys:
                key = f"{base_key}-{n}"
                n += 1
            used_keys.add(key)

            # 주간 시계열
            series = []
            for w in weeks:
                pt = hist_points.get((r.get("id"), w))
                if pt is None and w == week:
                    pt = {"rank": rank, "score": score}
                series.append({"week": w, "rank": pt["rank"], "score": pt["score"]} if pt else None)

            item = {
                "id": r.get("id"), "slug": r.get("slug"), "name": name, "key": key,
                "kind": kind, "rank": rank, "score": score, "previous_rank": prev_rank,
                "rank_delta": (prev_rank - rank) if isinstance(prev_rank, int) and isinstance(rank, int) else None,
                "lat": round(float(lat), 6), "lon": round(float(lon), 6), "district": district,
                "series": series,
            }
            if hira_pub:
                item["hira"] = {k: hira_pub[k] for k in (
                    "ykiho", "name", "clCdNm", "sgguCdNm", "addr", "telno", "estbDd",
                    "drTotCnt", "mdeptSdrCnt", "detySdrCnt", "cmdcSdrCnt", "specialists")}
            items.append(item)

        items.sort(key=lambda x: (x["rank"] if isinstance(x["rank"], int) else 9999))
        out_categories[cid] = {
            "id": cid, "key": ckey, "label": cat["label"], "title": cat["title"],
            "categoryName": (rankings.get("category") or {}).get("name_ko") or cat["title"],
            "url": f"https://www.genrank.com/ko-kr/c/{ckey}",
            "total": rankings.get("total"),
            "week_start": week, "previous_week": prev_week,
            "methodology_version": rankings.get("methodology_version"),
            "weeks": weeks,
            "items": items,
            "others": others,
            "mappedCount": len(items),
            "rankingCount": len(rankings.get("rankings") or []),
        }
        print(f"  → mapped {len(items)} / top {len(rankings.get('rankings') or [])} · others {len(others)} · weeks {weeks}", flush=True)

    out = {
        "generated_at": now_kst(),
        "source": "GenRank.com API v2 (language=ko)",
        "attribution": "출처: GenRank.com",
        "latest_week": max((c["week_start"] for c in out_categories.values() if c.get("week_start")), default=None),
        "categories": out_categories,
    }
    write_json(DATA / "seoul_genrank.json", out)

    hira_out = {
        "generated_at": now_kst(),
        "source": "건강보험심사평가원 병원정보서비스 (공공데이터포털 15001698, getHospBasisList, sidoCd=110000)",
        "attribution": "출처: 건강보험심사평가원",
        "note": "drTotCnt=의사 총수, specialists=mdeptSdrCnt(의과 전문의)+detySdrCnt(치과)+cmdcSdrCnt(한방). 값은 심평원 API 원문 그대로입니다.",
        "coverage": {
            "seoulTotalCount": 19968, "fetchedRows": len(hira_rows),
            "note": ("서울 목록 전체(19,968건, 20페이지)를 수집해 상위 순위 병원 "
                     f"{len(all_hira)}곳을 매칭했습니다." if len(hira_rows) >= 19968
                     else f"수집 시점에는 서울 목록 {len(hira_rows):,}건에서 상위 순위 병원 {len(all_hira)}곳을 매칭했습니다. 재실행 시 전체 페이지 수집을 시도합니다."),
        },
        "hospitals": sorted(all_hira.values(), key=lambda h: (h.get("genrankRank") or 9999)),
    }
    if all_hira or not (DATA / "seoul_hira.json").exists():
        write_json(DATA / "seoul_hira.json", hira_out)

    print("\n완료:")
    for cid, c in out_categories.items():
        print(f"  {cid:10s} mapped {c['mappedCount']:2d} / top {c['rankingCount']:2d} (others {len(c['others'])})")
    print(f"  HIRA matched hospitals: {len(all_hira)}")


if __name__ == "__main__":
    main()
