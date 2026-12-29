"""Fasst das Ladesäulenregister (Bundesnetzagentur, CC BY 4.0) zu Rasterpunkten je Startjahr zusammen."""
import collections, csv, glob, json, os
HIER = os.path.dirname(os.path.abspath(__file__))
AFIR = os.path.join(HIER, "..", "..", "afir-ladesessions")
f = open(sorted(glob.glob(AFIR + "/data/Ladesaeulenregister_BNetzA_*.csv"))[-1], encoding="latin1", newline="")
for _ in range(10):
    next(f)
G = 0.075
jahr, zelle = collections.Counter(), {}
for d in csv.DictReader(f, delimiter=";"):
    j = max(2010, int(d["Inbetriebnahmedatum"][-4:]))
    n = int(d["Anzahl Ladepunkte"])
    la = float(d["Breitengrad"].replace(",", ".")); lo = float(d[next(k for k in d if k.endswith("ngengrad"))].replace(",", "."))
    jahr[j] += n
    z = zelle.setdefault((round(la / G), round(lo / (G * 1.55))), [9999, 0])
    z[0] = min(z[0], j); z[1] += n
b = json.load(open(AFIR + "/afir_sessions/ui/basemap.json"))
def kette(r):
    x = y = 0; out = []
    for i in range(0, len(r), 2):
        x += r[i]; y += r[i + 1]; out.append([x / b["q"], y / b["q"]])
    return out
land = [kette(r) for r in b["landDE"]]
# Einträge mit falschen Koordinaten (im Meer, im Ausland) nicht zeichnen
def nah(la, lo):
    if any(abs(x - lo) < .14 and abs(y - la) < .09 for r in land for x, y in r):
        return True
    innen = False
    for r in land:
        for (x1, y1), (x2, y2) in zip(r, r[1:] + r[:1]):
            if (y1 > la) != (y2 > la) and lo < (x2 - x1) * (la - y1) / (y2 - y1) + x1:
                innen = not innen
    return innen
alle = len(zelle)
zelle = {k: v for k, v in zelle.items() if nah(k[0] * G, k[1] * G * 1.55)}
print("ausgelassen:", alle - len(zelle), "Zellen")
json.dump({"jahre": sorted(jahr.items()),
           "zellen": [[round(a * G, 3), round(o * G * 1.55, 3), *v] for (a, o), v in zelle.items()],
           "land": land}, open(HIER + "/lade.json", "w"))
print(sum(jahr.values()), "Ladepunkte,", len(zelle), "Rasterzellen, Umriss ab", kette(b["landDE"][0])[0])
