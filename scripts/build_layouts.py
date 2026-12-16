"""Convert rapidingress layout dumps into a compact layouts.json for the pairing tool.

Input : layouts.jsonl  (one get11eLayouts() entry per line, from the browser dump)
Output: src/data/layouts.json

Polygons are Douglas-Peucker simplified and quantised to 1/20 inch (0.05" ~ 1.3 mm),
stored as flat integer arrays [x0,y0,x1,y1,...] scaled by QUANT.
"""
import json, math, sys
from pathlib import Path

SRC = Path(sys.argv[1] if len(sys.argv) > 1 else "layouts.jsonl")
OUT = Path(sys.argv[2] if len(sys.argv) > 2 else "src/data/layouts.json")
TOL = 0.08      # inches
QUANT = 20      # units per inch (0.05")


def rdp(pts, eps):
    if len(pts) < 3:
        return pts
    x1, y1 = pts[0]; x2, y2 = pts[-1]
    dx, dy = x2 - x1, y2 - y1
    norm = math.hypot(dx, dy)
    best, idx = -1.0, 0
    for i in range(1, len(pts) - 1):
        px, py = pts[i]
        d = math.hypot(px - x1, py - y1) if norm == 0 else abs(dy * px - dx * py + x2 * y1 - y2 * x1) / norm
        if d > best:
            best, idx = d, i
    if best <= eps:
        return [pts[0], pts[-1]]
    return rdp(pts[:idx + 1], eps)[:-1] + rdp(pts[idx:], eps)


def flat(points):
    pts = [(p["x"], p["y"]) for p in points]
    ded = [pts[0]]
    for p in pts[1:]:
        if abs(p[0] - ded[-1][0]) > 1e-9 or abs(p[1] - ded[-1][1]) > 1e-9:
            ded.append(p)
    if len(ded) > 3 and abs(ded[0][0] - ded[-1][0]) < 1e-9 and abs(ded[0][1] - ded[-1][1]) < 1e-9:
        ded = ded[:-1]
    if len(ded) > 3:
        out = rdp(ded + [ded[0]], TOL)
        if out and out[0] == out[-1]:
            out = out[:-1]
    else:
        out = ded
    coords = []
    for x, y in out:
        coords.append(round(x * QUANT))
        coords.append(round(y * QUANT))
    return coords


def main():
    layouts = []
    for line in SRC.read_text().splitlines():
        L = json.loads(line)
        areas = {}
        for t in L["terrain"]:
            aid = t.get("areaId") or t["id"]
            a = areas.setdefault(aid, {"obj": False, "p": []})
            if t.get("objective"):
                a["obj"] = True
            a["p"].append({"d": 1 if t.get("obscuring") else 0, "q": flat(t["points"])})
        zones = [{"t": z.get("type"), "q": flat(z["points"])} for z in L.get("deploymentZones", [])]
        layouts.append({
            "id": L["id"],
            "m": L["matchup"],
            "v": L["variant"],
            "name": L["name"],
            "label": L["dispositionLabel"],
            "mission": L["missions"],
            "atk": L["attackerEdge"],
            "def": L["defenderEdge"],
            "w": L["boardWidth"],
            "h": L["boardHeight"],
            "zones": zones,
            "areas": list(areas.values()),
        })
    layouts.sort(key=lambda x: x["id"])
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps({"quant": QUANT, "layouts": layouts}, separators=(",", ":")))
    pts = sum(len(p["q"]) // 2 for l in layouts for a in l["areas"] for p in a["p"])
    print(f"layouts={len(layouts)} points={pts} out={OUT.stat().st_size/1e3:.0f}KB")


if __name__ == "__main__":
    main()
