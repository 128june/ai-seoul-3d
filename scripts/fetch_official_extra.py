#!/usr/bin/env python3
"""「AI가 그린 서울」 — 병원 외 4개 탭(주거·문화·관광·쇼핑) 공식 데이터 파이프라인.

모든 수치는 인증키 없이 공개된 공식 원문에서 그대로 가져온다. 값을 만들거나 추정하지 않는다.

1) 주거(realestate) — 행정안전부 주민등록 인구통계 (jumin.mois.go.kr)
   · 화면: 행정동별 주민등록 인구 및 세대현황(월간) → 전체시군구현황 CSV
   · 기준: 2026년 11월 말
   · 항목: 서울특별시 25개 자치구의 총인구수 · 세대수
2) 문화(cultural) · 관광(travel) — 문화체육관광부 관광지식정보시스템 주요관광지점 입장객통계 (know.tour.go.kr)
   · 화면: 주요관광지점입장객통계 > 통계표 (서울특별시, 연도별)
   · 기준: 2025년 연간 (내국인 + 외국인 = 합계)
   · 항목: 서울 주요관광지점 18곳의 연간 입장객 수
3) 쇼핑(shopping) — 공개·무인증 공식 수치 데이터셋 없음(available=false)으로 정직하게 표시한다.

산출물: data/seoul_official_extra.json

사용:
  python3 scripts/fetch_official_extra.py            # scripts/sources 캐시 없이 새로 수집
  python3 scripts/fetch_official_extra.py --offline  # .cache/official_sources 에 저장한 원문으로 재생성
"""
from __future__ import annotations

import argparse
import csv
import datetime as dt
import io
import json
import re
import xml.etree.ElementTree as ET
from pathlib import Path

import httpx

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"
CACHE = ROOT / ".cache" / "official_sources"
KST = dt.timezone(dt.timedelta(hours=9))

UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36"

# ---------------------------------------------------------------------------
# 1) 행정안전부 주민등록 인구통계
# ---------------------------------------------------------------------------
MOIS_PAGE = "https://jumin.mois.go.kr/statMonth.do"
MOIS_CSV = "https://jumin.mois.go.kr/downloadCsv.do?searchYearMonth=month&xlsStats=2"
MOIS_URL = "https://jumin.mois.go.kr/"
MOIS_YEAR = 2026
MOIS_MONTH = 11
MOIS_FORM = {
    "sltOrgType": "1", "sltOrgLvl1": "A", "sltOrgLvl2": "",
    "gender": "gender", "genderPer": "genderPer", "generation": "generation",
    "sltUndefType": "",
    "searchYearStart": str(MOIS_YEAR), "searchMonthStart": str(MOIS_MONTH),
    "searchYearEnd": str(MOIS_YEAR), "searchMonthEnd": str(MOIS_MONTH),
    "sltOrderType": "1", "sltOrderValue": "ASC",
    "category": "month", "state": "2",  # 2 = 전체시군구현황
}


def fetch_mois_csv() -> bytes:
    with httpx.Client(headers={"User-Agent": UA}, timeout=90, follow_redirects=True) as c:
        c.get(MOIS_PAGE)
        r = c.post(MOIS_CSV, data=MOIS_FORM)
        r.raise_for_status()
        if "주민등록" not in r.headers.get("content-disposition", "") and b"1100000000" not in r.content:
            raise RuntimeError("MOIS CSV 응답이 예상과 다릅니다: " + r.text[:200])
        return r.content


def parse_mois(raw: bytes) -> dict:
    text = raw.decode("euc-kr")
    rows = list(csv.reader(io.StringIO(text)))
    header = rows[0]
    out: dict[str, dict] = {}
    for row in rows[1:]:
        if len(row) < 6:
            continue
        m = re.match(r"서울특별시\s+(\S+구)\s+\((\d+)\)", row[0].strip())
        if not m:
            continue
        gu, code = m.group(1), m.group(2)
        num = lambda s: int(re.sub(r"[^0-9]", "", s) or 0)
        out[gu] = {
            "gu": gu, "code": code,
            "population": num(row[1]), "households": num(row[2]),
            "male": num(row[4]), "female": num(row[5]),
        }
    if len(out) != 25:
        raise RuntimeError(f"서울 자치구 25곳을 기대했지만 {len(out)}곳만 파싱됐습니다")
    return {"columns": header, "districts": out}


# ---------------------------------------------------------------------------
# 2) 문화체육관광부 관광지식정보시스템 주요관광지점 입장객통계
# ---------------------------------------------------------------------------
KTO_URL = "https://know.tour.go.kr/stat/visitStatDis/main.do"
KTO_TABLE_URL = "https://know.tour.go.kr/stat/visitStatDis/table.do?sidoCode=1100000000&areaId=seoul"
KTO_DATA = "https://know.tour.go.kr/stat/visitStatDis/statTableData.do"
KTO_YEAR = 2025
KTO_PARAMS = {
    "mergyYN": "Y", "searchDateDivision": "C", "searchClass": "A",
    "searchStartYear": str(KTO_YEAR), "searchEndYear": str(KTO_YEAR),
    "searchStartMonth": "01", "searchEndMonth": "12",
    "searchStartQuarter": "1", "searchEndQuarter": "4",
    "searchBCType": "", "searchMCType": "", "searchSCType": "",
    "searchSido": "1100000000", "searchGungu": "", "searchSightsNm": "",
}


def fetch_kto_xml() -> bytes:
    headers = {"User-Agent": UA, "X-Requested-With": "XMLHttpRequest", "Referer": KTO_TABLE_URL}
    with httpx.Client(headers=headers, timeout=90, follow_redirects=True) as c:
        r = c.get(KTO_DATA, params=KTO_PARAMS)
        r.raise_for_status()
        if b"<rows" not in r.content[:4000]:
            raise RuntimeError("KTO 응답이 예상과 다릅니다: " + r.text[:200])
        return r.content


def parse_kto(raw: bytes) -> dict:
    root = ET.fromstring(raw)
    out: dict[str, dict] = {}
    for row in root.findall("row"):
        if (row.findtext("NF_GB") or "").strip() != "합계":
            continue
        res_html = row.findtext("RES_NM") or ""
        name = re.sub(r"<[^>]+>", "", res_html).strip()
        name = re.sub(r"\s+", " ", name)
        code_m = re.search(r"detail\('([^']+)'\)", res_html)
        out[name] = {
            "name": name,
            "resCd": code_m.group(1) if code_m else "",
            "district": (row.findtext("GUNGU_NM") or "").strip(),
            "total": int(row.findtext("TOTAL") or 0),
        }
    if len(out) < 10:
        raise RuntimeError(f"서울 주요관광지점이 너무 적습니다: {len(out)}곳")
    return out


# ---------------------------------------------------------------------------
# GenRank 항목 매칭 — 실명이 같은 항목만 1:1로 연결한다 (추정 매칭 금지)
# ---------------------------------------------------------------------------
# 문화 탭: GenRank 이름 → KTO 통계표의 관광지 이름 (문자열이 다른 것만 별칭으로 적는다)
CULTURAL_ALIASES = {
    "국립중앙박물관": "국립중앙박물관",
    "경복궁": "경복궁",
    "서울시립미술관 본관": "서울시립미술관 본관",
    "창덕궁": "창덕궁",
    "종묘": "종묘",
    "서대문자연사박물관": "서대문자연사박물관",
}
TRAVEL_ALIASES = {
    "경복궁": "경복궁",
    "국립중앙박물관": "국립중앙박물관",
    "롯데월드 어드벤처": "롯데월드",
    "서울스카이 전망대": "서울스카이",
}


def build(genrank: dict, mois: dict, kto: dict) -> dict:
    cats = genrank["categories"]
    datasets: dict[str, dict] = {}

    # --- 주거: 자치구 항목만 매칭 (동네 항목은 자치구 통계를 빌려 쓰지 않는다) ---
    re_items = cats["realestate"]["items"]
    gu_rows = mois["districts"]
    ranked = sorted(gu_rows.values(), key=lambda x: (-x["population"], x["gu"]))
    rank_by_gu = {g["gu"]: i + 1 for i, g in enumerate(ranked)}
    re_out: dict[str, dict] = {}
    for it in re_items:
        if it.get("kind") != "district":
            continue
        g = gu_rows.get(it["name"])
        if not g:
            continue
        re_out[it["key"]] = {
            "name": it["name"],
            "value": g["population"],
            "value2": g["households"],
            "officialRank": rank_by_gu[g["name"]] if "name" in g else rank_by_gu[g["gu"]],
            "guCode": g["code"],
            "male": g["male"], "female": g["female"],
        }
    datasets["realestate"] = {
        "id": "realestate",
        "available": True,
        "metric": "총인구수",
        "metricShort": "주민등록 인구",
        "unit": "명",
        "value2Label": "세대수",
        "period": f"{MOIS_YEAR}-{MOIS_MONTH:02d}",
        "periodLabel": f"{MOIS_YEAR}년 {MOIS_MONTH}월 말 기준",
        "source": "행정안전부 주민등록 인구통계",
        "sourceShort": "행정안전부 주민등록 인구",
        "publisher": "행정안전부",
        "url": MOIS_URL,
        "datasetUrl": MOIS_PAGE,
        "scopeLabel": "서울 25개 자치구",
        "scopeCount": len(gu_rows),
        "method": "행정동별 주민등록 인구 및 세대현황(월간) 전체시군구현황 CSV — 서울특별시 25개 자치구 행. 자치구 항목에만 매칭(동네 항목 제외).",
        "items": re_out,
        "unmatched": [{"key": it["key"], "name": it["name"], "kind": it.get("kind")} for it in re_items if it["key"] not in re_out],
    }

    # --- 문화 · 관광: 주요관광지점 입장객 (2025년 연간) ---
    kto_ranked = sorted(kto.values(), key=lambda x: (-x["total"], x["name"]))
    kto_rank = {x["name"]: i + 1 for i, x in enumerate(kto_ranked)}

    def kto_dataset(cat_id: str, aliases: dict[str, str]) -> dict:
        items = cats[cat_id]["items"]
        out: dict[str, dict] = {}
        unmatched: list[dict] = []
        for it in items:
            res_name = aliases.get(it["name"])
            k = kto.get(res_name) if res_name else None
            if k:
                out[it["key"]] = {
                    "name": k["name"],
                    "value": k["total"],
                    "officialRank": kto_rank[k["name"]],
                    "resCd": k["resCd"],
                    "district": k["district"],
                }
            else:
                unmatched.append({"key": it["key"], "name": it["name"], "kind": it.get("kind")})
        return {
            "id": cat_id,
            "available": True,
            "metric": "연간 입장객 수",
            "metricShort": "입장객",
            "unit": "명",
            "period": str(KTO_YEAR),
            "periodLabel": f"{KTO_YEAR}년 연간",
            "source": "문화체육관광부 관광지식정보시스템 주요관광지점 입장객 통계",
            "sourceShort": "주요관광지점 입장객",
            "publisher": "한국관광공사 관광지식정보시스템",
            "url": KTO_URL,
            "datasetUrl": KTO_TABLE_URL,
            "scopeLabel": f"서울 주요관광지점 {len(kto)}곳",
            "scopeCount": len(kto),
            "method": f"주요관광지점입장객통계 통계표(서울특별시 · {KTO_YEAR}년 · 합계=내국인+외국인). GenRank 항목과 이름이 같은 관광지에만 매칭.",
            "items": out,
            "unmatched": unmatched,
        }

    datasets["cultural"] = kto_dataset("cultural", CULTURAL_ALIASES)
    datasets["travel"] = kto_dataset("travel", TRAVEL_ALIASES)
    datasets["shopping"] = {
        "id": "shopping",
        "available": False,
        "reason": "공개된 무인증 공식 수치 데이터셋이 없습니다 — GenRank AI 추천 순위와 주간 추세만 표시합니다.",
    }

    return {
        "generated_at": dt.datetime.now(KST).strftime("%Y-%m-%dT%H:%M:%S+09:00"),
        "note": "병원(심평원) 외 탭의 공식 수치 — 모든 값은 공개 공식 원문에서 그대로 옮겼으며 추정·보간하지 않았습니다.",
        "datasets": datasets,
        "coverage": {
            "realestate": {"matched": len(re_out), "of": len(re_items)},
            "cultural": {"matched": len(datasets["cultural"]["items"]), "of": len(cats["cultural"]["items"])},
            "travel": {"matched": len(datasets["travel"]["items"]), "of": len(cats["travel"]["items"])},
            "shopping": {"matched": 0, "of": len(cats["shopping"]["items"]), "available": False},
        },
    }


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--offline", action="store_true", help=".cache/official_sources 원문으로 재생성")
    args = ap.parse_args()
    genrank = json.loads((DATA / "seoul_genrank.json").read_text(encoding="utf-8"))
    CACHE.mkdir(parents=True, exist_ok=True)
    mois_raw_path = CACHE / f"mois_jumin_{MOIS_YEAR}{MOIS_MONTH:02d}.csv"
    kto_raw_path = CACHE / f"kto_seoul_{KTO_YEAR}.xml"
    if args.offline and mois_raw_path.exists() and kto_raw_path.exists():
        mois_raw = mois_raw_path.read_bytes()
        kto_raw = kto_raw_path.read_bytes()
    else:
        mois_raw = fetch_mois_csv()
        mois_raw_path.write_bytes(mois_raw)
        kto_raw = fetch_kto_xml()
        kto_raw_path.write_bytes(kto_raw)
    mois = parse_mois(mois_raw)
    kto = parse_kto(kto_raw)
    out = build(genrank, mois, kto)
    (DATA / "seoul_official_extra.json").write_text(
        json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf-8"
    )
    print("wrote data/seoul_official_extra.json", json.dumps(out["coverage"], ensure_ascii=False))


if __name__ == "__main__":
    main()
