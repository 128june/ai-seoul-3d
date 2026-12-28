#!/usr/bin/env python3
"""서울 25개 자치구 GeoJSON 정리 + 한강 물길 절개(선택: shapely).

- 입력: scripts/sources/seoul_municipalities_geo.json (southkorea/seoul-maps, KOSTAT 2013)
        scripts/sources/hanriver_centerline.json      (OpenStreetMap 한강 relation 5488151)
- 출력: data/seoul_districts.geojson — 단순화(약 30m) + 한강 강폭만큼 파낸 자치구 폴리곤 + 중심점
        data/hanriver.json          — 서울 구간 한강 중심선 (표시용)

shapely 가 없으면 data/seoul_districts.geojson 의 한강 절개 없이 원본 폴리곤만 단순화합니다.
설치:  pip install shapely
"""
from __future__ import annotations

import json
import math
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "scripts" / "sources"
OUT = ROOT / "data"

RIVER_HALF_WIDTH_M = 560.0   # 한강 표시 반폭(약 1.1km)
SIMPLIFY_DEG = 0.00028       # 약 28m
LAT_REF = 37.5663
M_PER_DEG_LAT = 110540.0
M_PER_DEG_LON = 111320.0 * math.cos(math.radians(LAT_REF))


def load_json(p: Path):
    with p.open(encoding="utf-8") as f:
        return json.load(f)


def polygon_centroid(ring):
    """shoelace 면적 중심(경도, 위도)."""
    area = cx = cy = 0.0
    n = len(ring)
    for i in range(n):
        x1, y1 = ring[i][0], ring[i][1]
        x2, y2 = ring[(i + 1) % n][0], ring[(i + 1) % n][1]
        f = x1 * y2 - x2 * y1
        area += f
        cx += (x1 + x2) * f
        cy += (y1 + y2) * f
    if abs(area) < 1e-12:
        xs = [p[0] for p in ring]
        ys = [p[1] for p in ring]
        return sum(xs) / len(xs), sum(ys) / len(ys)
    return cx / (3 * area), cy / (3 * area)


def round_ring(ring, nd=5):
    return [[round(float(p[0]), nd), round(float(p[1]), nd)] for p in ring]


def main():
    raw = load_json(SRC / "seoul_municipalities_geo.json")
    river_src = load_json(SRC / "hanriver_centerline.json")
    centerline = river_src["coordinates"]

    # 서울 주변 표시 구간(동→서). 화면 밖까지 이어지도록 여유 있게 자른다.
    river_clip = [p for p in centerline if 126.66 <= p[0] <= 127.26 and 37.44 <= p[1] <= 37.71]

    try:
        from shapely.geometry import shape, mapping, LineString
        from shapely.ops import unary_union
        HAS_SHAPELY = True
    except Exception:  # pragma: no cover
        HAS_SHAPELY = False

    river_poly = None
    if HAS_SHAPELY:
        line = LineString(river_clip)
        # 위경도 → 미터 근사 버퍼: 경도 1도 ≈ 88km, 위도 1도 ≈ 110.5km
        # shapely buffer 는 도 단위이므로 평균 반경(deg) = 560m / 99000m/deg ≈ 0.00565
        deg = RIVER_HALF_WIDTH_M / ((M_PER_DEG_LON + M_PER_DEG_LAT) / 2)
        river_poly = line.buffer(deg, cap_style=2, join_style=1, resolution=6)

    features = []
    for f in raw["features"]:
        props = f["properties"]
        geom = f["geometry"]
        name = props["name"]
        key = props["name_eng"].lower().replace(" ", "-")
        if HAS_SHAPELY:
            g = shape(geom).simplify(SIMPLIFY_DEG, preserve_topology=True)
            if river_poly is not None:
                g = g.difference(river_poly)
            # 아주 작은 조각 제거
            if g.geom_type == "MultiPolygon":
                parts = [p for p in g.geoms if p.area > 2e-5]
                if parts:
                    g = unary_union(parts)
            g = g.simplify(SIMPLIFY_DEG * 0.6, preserve_topology=True)
            gj = mapping(g)
            geom_out = json.loads(json.dumps(gj))
        else:
            geom_out = geom

        # 가장 큰 폴리곤의 중심점 계산
        polys = [geom_out["coordinates"]] if geom_out["type"] == "Polygon" else geom_out["coordinates"]
        best = max(polys, key=lambda poly: abs(sum(
            poly[0][i][0] * poly[0][(i + 1) % len(poly[0])][1] - poly[0][(i + 1) % len(poly[0])][0] * poly[0][i][1]
            for i in range(len(poly[0]))
        )))
        cx, cy = polygon_centroid(best[0])

        def clean_coords(c):
            if isinstance(c[0][0], (int, float)):
                return round_ring(c)
            return [clean_coords(cc) for cc in c]

        geom_out["coordinates"] = clean_coords(geom_out["coordinates"])
        features.append({
            "type": "Feature",
            "properties": {
                "code": props.get("code"),
                "name": name,
                "name_eng": props.get("name_eng"),
                "key": key,
                "centroid": [round(cx, 5), round(cy, 5)],
            },
            "geometry": geom_out,
        })

    OUT.mkdir(parents=True, exist_ok=True)
    out_fc = {
        "type": "FeatureCollection",
        "name": "seoul_districts_25",
        "source": "southkorea/seoul-maps KOSTAT 2013 자치구 경계 (simplified) · 한강 절개: OpenStreetMap 한강 relation 5488151 (ODbL)",
        "properties": {"river_half_width_m": RIVER_HALF_WIDTH_M, "river_carved": HAS_SHAPELY},
        "features": features,
    }
    with (OUT / "seoul_districts.geojson").open("w", encoding="utf-8") as fo:
        json.dump(out_fc, fo, ensure_ascii=False, separators=(",", ":"))

    river_out = {
        "source": "OpenStreetMap relation 5488151 (한강), way 378066781, © OpenStreetMap contributors, ODbL",
        "half_width_m": RIVER_HALF_WIDTH_M,
        "coordinates": [[round(p[0], 5), round(p[1], 5)] for p in river_clip],
    }
    with (OUT / "hanriver.json").open("w", encoding="utf-8") as fo:
        json.dump(river_out, fo, ensure_ascii=False, separators=(",", ":"))

    nverts = sum(len(poly[0]) for f in features for poly in (
        [f["geometry"]["coordinates"]] if f["geometry"]["type"] == "Polygon" else f["geometry"]["coordinates"]
    ))
    print(f"districts={len(features)} vertices={nverts} river_carved={HAS_SHAPELY} "
          f"districts_bytes={(OUT / 'seoul_districts.geojson').stat().st_size} "
          f"river_points={len(river_clip)}")


if __name__ == "__main__":
    main()
