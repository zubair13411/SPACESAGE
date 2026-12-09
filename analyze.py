"""SPACESAGE - image -> data/<name>.json + audio/<name>.wav

Mirrors the website engine in app.js: the same colour analysis (three horizontal
bands per time slice: top / middle / bottom) and the same voice per topic.

Run from the project root:
    python python/analyze.py --all              # every image in images/
    python python/analyze.py wildfire-1         # images/wildfire-1.jpg (or .png)
    python python/analyze.py mine images/my.png # your own image (auto voice)

Requires: pip install pillow numpy
"""
import json
import sys
import wave
from pathlib import Path

import numpy as np
from PIL import Image

N, W, H = 48, 320, 160
SR = 11025
ROOT = Path(__file__).resolve().parent.parent
CROPS = {"ghg-1": (0.0, 0.69)}          # bar chart only, not the donut beside it
RESAMPLE = getattr(Image, "Resampling", Image).BILINEAR
RNG = np.random.default_rng(7)

VOICES = {
    "wildfire": dict(r=110, sc=[0, 3, 5, 7, 10], st=.18,
                     ld=dict(ty="sawtooth", lp=1800, at=.005, dc=1.4, g=.2),
                     pty="sawtooth", plp=420, pdc=4, pg=.1, pev=4, tk="crackle"),
    "air": dict(r=98, sc=[0, 2, 4, 6, 8, 10], st=.32,
                ld=dict(ty="triangle", det=9, at=.08, dc=2.6, g=.2),
                pty="sine", pdc=5, pg=.2, pev=4, tk="click"),
    "temp": dict(r=130.81, sc=[0, 2, 4, 5, 7, 9, 11], st=.26,
                 ld=dict(ty="triangle", vib=8, at=.04, dc=1.9, g=.25),
                 pty="sine", pdc=4.5, pg=.2, pev=4, tk="tick"),
    "ice": dict(r=261.63, sc=[0, 2, 4, 6, 7, 9, 11], st=.42,
                ld=dict(ty="sine", bell=True, at=.002, dc=3.4, g=.22),
                pty="sine", pdc=6, pg=.06, pev=4, poct=0, tk="ping"),
    "cyclone": dict(r=82.41, sc=[0, 1, 3, 5, 7, 8, 10], st=.22,
                    ld=dict(ty="sawtooth", lp=900, at=.02, dc=2, trem=6, g=.22),
                    pnoise=True, plp=180, pdc=4.5, pg=.35, pev=4, tk="rain"),
    "ghg": dict(r=87.31, sc=[0, 2, 4, 7, 9], st=.2,
                ld=dict(ty="square", lp=1200, at=.01, dc=1.2, g=.14),
                pty="sine", pdc=1.1, pg=.3, pev=1, poct=0, tk="clock"),
    "up": dict(r=130.81, sc=[0, 2, 4, 7, 9], st=.25,
               ld=dict(ty="triangle", at=.03, dc=1.8, g=.25),
               pty="sine", pdc=4.5, pg=.22, pev=4, tk="tick"),
}


# ---------- analysis (identical rules to app.js analyze()) ----------
def analyze(path, crop=(0.0, 1.0), custom=False):
    a = np.asarray(Image.open(path).convert("RGB").resize((W, H), RESAMPLE), dtype=float)
    warm = (a[..., 0] - a[..., 2]) / 255
    lum = (a[..., 0] * .3 + a[..., 1] * .59 + a[..., 2] * .11) / 255
    rows = np.arange(H)
    band = np.where(rows < H / 3, 0, np.where(rows < 2 * H / 3, 1, 2))[:, None]
    cols = []
    for i in range(N):
        x0 = int((crop[0] + (crop[1] - crop[0]) * i / N) * W)
        x1 = max(x0 + 1, int((crop[0] + (crop[1] - crop[0]) * (i + 1) / N) * W))
        wl, ll = warm[:, x0:x1], lum[:, x0:x1]
        bd = np.broadcast_to(band, wl.shape)
        cols.append(dict(
            bw=[float(wl[bd == k].mean()) for k in range(3)],
            bl=[float(ll[bd == k].mean()) for k in range(3)],
            b=float(ll.mean()), c=float(ll.std())))
    allw = [v for c in cols for v in c["bw"]]
    lo, hi = min(allw), max(allw)
    sp = (hi - lo) or 1.0

    def nz(v):
        if custom:
            return float(np.clip(.6 * np.clip(.5 + v * 1.5, 0, 1) + .4 * (v - lo) / sp, 0, 1))
        return float(np.clip(.35 * (.5 + .5 * v) + .65 * (v - lo) / sp, 0, 1))

    for c in cols:
        c["t"], c["w"], c["o"] = nz(c["bw"][0]), nz(c["bw"][1]), nz(c["bw"][2])
        c["tl"], c["ol"] = c["bl"][0], c["bl"][2]
    cs = [c["c"] for c in cols]
    cmn, cmx = min(cs), max(cs)
    for c in cols:
        c["c"] = (c["c"] - cmn) / ((cmx - cmn) or 1.0)
    xa, xb = int(crop[0] * W), int(crop[1] * W)
    sub = lum[:, xa:xb]
    stats = dict(mw=float(np.mean(allw)), mb=float(sub.mean()), mc=float(min(1.0, sub.std() / .3)))
    return cols, stats


def auto_voice(s):
    if s["mw"] > .12 and s["mb"] < .5:
        return "wildfire"
    if s["mw"] < -.05 and s["mb"] > .55:
        return "ice"
    if s["mw"] < -.05:
        return "cyclone"
    if s["mw"] > .06:
        return "temp"
    return "ghg" if s["mc"] > .2 else "air"


# ---------- synthesis ----------
def osc(ty, f, t, vib=0.0):
    ph = f * t
    if vib:
        ph = ph - f * (vib * np.log(2) / 1200) / (2 * np.pi * 5.5) * np.cos(2 * np.pi * 5.5 * t)
    if ty == "sine":
        return np.sin(2 * np.pi * ph)
    if ty == "triangle":
        return 2 / np.pi * np.arcsin(np.sin(2 * np.pi * ph))
    if ty == "sawtooth":
        return 2 * (ph % 1) - 1
    return np.sign(np.sin(2 * np.pi * ph))


def lowpass(x, fc):
    a = 1 - np.exp(-2 * np.pi * fc / SR)
    y = np.empty_like(x)
    s = 0.0
    for i, v in enumerate(x):
        s += a * (v - s)
        y[i] = s
    return y


def voice(f, dur, ty, at, g, vib=0.0, det=0.0, bell=False, lp=None, trem=0.0):
    t = np.arange(max(1, int(SR * dur))) / SR
    if bell:
        sig = osc("sine", f, t) + .4 * osc("sine", f * 2.76, t) + .18 * osc("sine", f * 5.4, t)
    else:
        sig = osc(ty, f, t, vib)
        if det:
            sig = sig + .8 * osc(ty, f * 2 ** (det / 1200), t, vib)
    env = np.minimum(t / max(at, 1e-3), 1.0) * np.exp(-t * (6.9 / max(dur, at + .01)))
    sig = sig * env * g
    if lp:
        sig = lowpass(sig, lp)
    if trem:
        sig = sig * (.7 + .3 * np.sin(2 * np.pi * trem * t))
    return sig


def noise_pad(d, plp, g):
    n = int(SR * d)
    x = lowpass(RNG.uniform(-1, 1, n), plp)
    return x * np.exp(-np.arange(n) / SR * (6.9 / d)) * g * 1.6


def hit(kind, c):
    if kind == "crackle":
        n = int(SR * .05)
        return RNG.uniform(-1, 1, n) * np.exp(-np.arange(n) / SR * 60) * .14
    if kind == "rain":
        n = int(SR * .08)
        x = np.diff(RNG.uniform(-1, 1, n), prepend=0.0)
        return x * np.exp(-np.arange(n) / SR * 40) * .12
    if kind == "click":
        return voice(3200, .02, "square", .001, .05)
    if kind == "ping":
        return voice(3200, .25, "sine", .001, .08)
    if kind == "clock":
        return voice(900, .03, "square", .001, .06)
    return voice(1800 + c * 1200, .06, "square", .001, .04)


def put(buf, start, sig):
    end = min(len(buf), start + len(sig))
    if start < end:
        buf[start:end] += sig[:end - start]


def make_wav(cols, out, topic):
    p = VOICES[topic]
    L = len(p["sc"])
    step, ld = p["st"], p["ld"]
    size = int(SR * step * (N + 10))
    lead, pad, shim, ticks = (np.zeros(size) for _ in range(4))
    nf = lambda q, o=0: p["r"] * 2 ** ((q // L * 12 + p["sc"][q % L]) / 12 + o)
    for k, c in enumerate(cols):
        s = int(k * SR * step)
        put(lead, s, voice(nf(int(round(c["w"] * (L * 3 - 1)))), step * ld["dc"], ld["ty"], ld["at"],
                           ld["g"] * (.25 + .75 * c["b"]), ld.get("vib", 0), ld.get("det", 0),
                           ld.get("bell", False), ld.get("lp"), ld.get("trem", 0)))
        if k % p["pev"] == 0:
            gg = p["pg"] * (.3 + .7 * c["ol"])
            d = step * p["pdc"]
            if p.get("pnoise"):
                put(pad, s, noise_pad(d, p["plp"], gg))
            else:
                put(pad, s, voice(nf(int(round(c["o"] * (L - 1))), p.get("poct", -1)), d, p["pty"],
                                  .03, gg, lp=p.get("plp")))
        if k % 2 == 0:
            put(shim, s, voice(nf(int(round(c["t"] * (L * 3 - 1))), 1), step * .9, "sine", .02,
                               .05 * (.2 + .8 * c["tl"])))
        if c["c"] > .6 and k % 2 == 0:
            put(ticks, s, hit(p["tk"], c["c"]))
    buf = lead + pad + shim + ticks
    rms = float(np.sqrt((buf ** 2).mean())) or 1.0
    buf = buf * (.1 / rms)                                   # same loudness for every topic
    buf = buf / max(1.0, float(np.abs(buf).max()) / .95)     # keep peaks below clipping
    with wave.open(str(out), "wb") as f:
        f.setnchannels(1)
        f.setsampwidth(2)
        f.setframerate(SR)
        f.writeframes((buf * 32767).astype("<i2").tobytes())


def process(name, path):
    topic = name.split("-")[0]
    custom = topic not in VOICES
    cols, stats = analyze(path, CROPS.get(name, (0.0, 1.0)), custom)
    if custom:
        topic = auto_voice(stats)
        print(f"   (own image: auto voice = {topic})")
    (ROOT / "data").mkdir(exist_ok=True)
    (ROOT / "audio").mkdir(exist_ok=True)
    out = [{k: round(c[k], 4) for k in ("w", "t", "o", "b", "c", "tl", "ol")} for c in cols]
    (ROOT / "data" / f"{name}.json").write_text(json.dumps(out, indent=1))
    make_wav(cols, ROOT / "audio" / f"{name}.wav", topic)
    print(f"ok: {name} -> data/{name}.json, audio/{name}.wav")


def find_image(name):
    for ext in (".jpg", ".jpeg", ".png"):
        p = ROOT / "images" / (name + ext)
        if p.exists():
            return p
    sys.exit(f"No image found for '{name}' in images/")


if __name__ == "__main__":
    args = sys.argv[1:]
    if not args:
        sys.exit(__doc__)
    if args[0] == "--all":
        files = sorted(p for p in (ROOT / "images").iterdir() if p.suffix.lower() in (".jpg", ".jpeg", ".png"))
        if not files:
            sys.exit("images/ is empty")
        for p in files:
            process(p.stem, p)
    else:
        process(args[0], Path(args[1]) if len(args) > 1 else find_image(args[0]))
