"""「AI가 그린 서울」 우리 동네 진짜 큰 병원 — 심평원 서울 19,968건 실측 JSON 생성.

입력
  .cache/hira_pages/*.json     건강보험심사평가원 병원정보서비스(15001698) getHospBasisList 서울 전체 20페이지
  data/seoul_genrank.json      GenRank AI 추천 병원 순위(전국 60위 중 서울 매핑 15곳의 ykiho)
  data/seoul_districts.geojson 서울 25개 자치구 이름 순서

출력
  data/seoul_hira_top_by_gu.json
    - districts: 25개 구별 전문의 수 상위 5곳(상급종합·종합병원·병원)
    - missingTop20: 서울 전문의 수 상위 20곳 중 GenRank AI 추천 60위(전국 214곳 중)에 없는 병원
    - 기준: GenRank.com AI 추천 병원 60위 (2026-12-27 측정 주) · 출처: 건강보험심사평가원

실행
  python3 scripts/build_hira_top.py
"""
from __future__ import annotations

import glob
import json
import re
from collections import defaultdict
from datetime import datetime, timezone, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RAW_DIR = ROOT / ".cache" / "hira_pages"
DATA = ROOT / "data"
OUT = DATA / "seoul_hira_top_by_gu.json"

# HIRA 원문 병원명 중 화면에 짧게 보여 줄 공식 명칭(원문 name은 그대로 보존한다)
SHORT_NAMES = {
    "재단법인아산사회복지재단 서울아산병원": "서울아산병원",
    "연세대학교의과대학세브란스병원": "신촌세브란스병원",
    "삼성서울병원": "삼성서울병원",
    "서울대학교병원": "서울대학교병원",
    "학교법인가톨릭학원가톨릭대학교서울성모병원": "서울성모병원",
    "학교법인 고려중앙학원 고려대학교의과대학부속병원(안암병원)": "고려대안암병원",
    "연세대학교의과대학 강남세브란스병원": "강남세브란스병원",
    "고려대학교의과대학부속구로병원": "고려대구로병원",
    "이화여자대학교의과대학부속서울병원": "이대서울병원",
    "강북삼성병원": "강북삼성병원",
    "서울특별시보라매병원": "서울특별시보라매병원",
    "건국대학교병원": "건국대학교병원",
    "이화여자대학교의과대학부속목동병원": "이대목동병원",
    "한양대학교병원": "한양대학교병원",
    "경희대학교병원": "경희대학교병원",
    "순천향대학교 부속 서울병원": "순천향대 서울병원",
    "중앙대학교병원": "중앙대학교병원",
    "가톨릭대학교 은평성모병원": "은평성모병원",
    "강동경희대학교병원": "강동경희대병원",
    "한국보훈복지의료공단 중앙보훈병원": "중앙보훈병원",
}

ELIGIBLE_CL = ("상급종합", "종합병원", "병원")


def to_int(v) -> int:
    try:
        return int(float(str(v).strip())) if str(v).strip() != "" else 0
    except (TypeError, ValueError):
        return 0


def specialists(r: dict) -> int:
    return to_int(r.get("mdeptSdrCnt")) + to_int(r.get("detySdrCnt")) + to_int(r.get("cmdcSdrCnt"))


def short_name(yadm: str) -> str:
    s = (yadm or "").strip()
    if s in SHORT_NAMES:
        return SHORT_NAMES[s]
    if re.match(r"^(의료법인|재단법인|학교법인|사회복지법인|한국보훈복지의료공단)\S*\s+", s):
        parts = s.split()
        if len(parts) >= 2:
            s = " ".join(parts[1:])
    return s


def load_rows() -> list[dict]:
    rows: list[dict] = []
    files = sorted(glob.glob(str(RAW_DIR / "*.json")))
    if not files:
        raise SystemExit("no cached HIRA pages in .cache/hira_pages")
    for f in files:
        d = json.loads(Path(f).read_text(encoding="utf-8"))
        rows.extend(d["items"] if isinstance(d, dict) else d)
    # ykiho 중복 제거(원문 유지)
    uniq = {}
    for r in rows:
        uniq.setdefault(r.get("ykiho") or f"{r.get('yadmNm')}|{r.get('addr')}", r)
    return list(uniq.values())


def pub_record(r: dict, *, seoul_rank: int, gu_rank: int, genrank_by_ykiho: dict) -> dict:
    yk = r.get("ykiho", "")
    gr = genrank_by_ykiho.get(yk)
    rec = {
        "name": r.get("yadmNm", ""),
        "shortName": short_name(r.get("yadmNm", "")),
        "ykiho": yk,
        "clCdNm": r.get("clCdNm", ""),
        "sgguCdNm": r.get("sgguCdNm", ""),
        "addr": r.get("addr", ""),
        "telno": r.get("telno", ""),
        "specialists": specialists(r),
        "mdeptSdrCnt": to_int(r.get("mdeptSdrCnt")),
        "detySdrCnt": to_int(r.get("detySdrCnt")),
        "cmdcSdrCnt": to_int(r.get("cmdcSdrCnt")),
        "drTotCnt": to_int(r.get("drTotCnt")),
        "lat": float(r["YPos"]) if r.get("YPos") else None,
        "lon": float(r["XPos"]) if r.get("XPos") else None,
        "inGenRankTop60": gr is not None,
        "genrankRank": gr,
        "seoulRank": seoul_rank,
        "guRank": gu_rank,
    }
    if gr is None:
        rec["badge"] = "AI 추천엔 없음"
        rec["plainLine"] = f"AI 60위 안에 없지만 실제 전문의 {rec['specialists']:,}명 — {rec['clCdNm']}"
    else:
        rec["badge"] = f"AI 추천 {gr}위"
        rec["plainLine"] = f"AI 추천 {gr}위 · 실제 전문의 {rec['specialists']:,}명 — {rec['clCdNm']}"
    return rec


def main():
    rows = load_rows()
    genrank = json.loads((DATA / "seoul_genrank.json").read_text(encoding="utf-8"))
    geo = json.loads((DATA / "seoul_districts.geojson").read_text(encoding="utf-8"))
    gu_order = [f["properties"]["name"] for f in geo["features"]]

    hc = genrank["categories"]["healthcare"]
    genrank_by_ykiho = {}
    for it in hc.get("items", []):
        yk = (it.get("hira") or {}).get("ykiho")
        if yk and it.get("rank") is not None:
            genrank_by_ykiho[yk] = int(it["rank"])

    # 서울 전체 전문의 수 순위 (동률이면 총 의사 수 → 이름)
    ranked = sorted(rows, key=lambda r: (-specialists(r), -to_int(r.get("drTotCnt")), r.get("yadmNm", "")))
    seoul_rank_by_ykiho = {r.get("ykiho", ""): i + 1 for i, r in enumerate(ranked)}

    # 1) 서울 전문의 수 상위 20곳 중 GenRank AI 추천 60위에 없는 병원
    missing = []
    for i, r in enumerate(ranked[:20], 1):
        if r.get("ykiho") in genrank_by_ykiho:
            continue
        rec = pub_record(r, seoul_rank=i, gu_rank=0, genrank_by_ykiho=genrank_by_ykiho)
        missing.append(rec)

    # 2) 25개 자치구별 전문의 수 상위 5곳 (상급종합·종합병원·병원)
    by_gu = defaultdict(list)
    for r in rows:
        if r.get("clCdNm") in ELIGIBLE_CL and r.get("sgguCdNm") in gu_order:
            by_gu[r["sgguCdNm"]].append(r)
    districts = []
    for gu in gu_order:
        s = sorted(by_gu.get(gu, []), key=lambda r: (-specialists(r), -to_int(r.get("drTotCnt")), r.get("yadmNm", "")))
        top = [pub_record(r, seoul_rank=seoul_rank_by_ykiho.get(r.get("ykiho", ""), 0), gu_rank=i + 1, genrank_by_ykiho=genrank_by_ykiho)
               for i, r in enumerate(s[:5])]
        districts.append({"gu": gu, "count": len(top), "hospitals": top})

    out = {
        "generated_at": datetime.now(timezone(timedelta(hours=9))).replace(microsecond=0).isoformat(),
        "source": "건강보험심사평가원 병원정보서비스 (공공데이터포털 15001698, getHospBasisList, sidoCd=110000)",
        "attribution": "출처: 건강보험심사평가원",
        "periodLabel": "2026-12-29 수집 · 심평원 병원정보서비스",
        "genrankBasis": "GenRank.com AI 추천 병원 60위(전국 214곳 중) · 측정 주 2026-12-27",
        "note": "specialists = mdeptSdrCnt(의과 전문의)+detySdrCnt(치과)+cmdcSdrCnt(한방). 값은 심평원 API 원문 그대로이며 병원명(name)도 원문 유지, shortName은 화면 표시용이다.",
        "coverage": {
            "seoulTotalCount": len(rows),
            "districtCount": len(districts),
            "missingTop20Count": len(missing),
            "genrankTop60MappedInSeoul": len(genrank_by_ykiho),
        },
        "specialistMax": specialists(ranked[0]),
        "missingTop20": missing,
        "districts": districts,
        "byGu": {d["gu"]: d["hospitals"] for d in districts},
    }
    OUT.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"saved {OUT} ({OUT.stat().st_size:,} bytes)")
    print("missingTop20:", len(missing))
    for m in missing:
        print(" ", m["seoulRank"], m["shortName"], m["specialists"], m["clCdNm"], m["sgguCdNm"])
    print("districts:", len(districts), "total listed", sum(d["count"] for d in districts))


if __name__ == "__main__":
    main()
