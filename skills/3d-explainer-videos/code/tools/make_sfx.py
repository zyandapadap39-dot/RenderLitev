"""Make simple sound effects locally (no account, no download): UI pops/clicks/whoosh and mechanical sounds.
usage: python tools/make_sfx.py <project>/audio/sfx [name ...]      (no names = make all)
Makes: pop-a pop-b click-soft-a click-soft-b whoosh-short-a impact-bass hammer bolt chain driver powerdown bubbles meter (.wav)
Real-world sounds (wind, rain, water, engines, animals, ambience) sound better recorded or generated (ElevenLabs sound
effects, or your own library). Use these synthesized ones for clicks, clanks and UI moments, or as stand-ins."""
import os, sys, wave
import numpy as np

SR = 44100
out = sys.argv[1]
want = set(sys.argv[2:])
os.makedirs(out, exist_ok=True)
rng = np.random.default_rng(7)


def save(name, x):
    if want and name.rsplit('.', 1)[0] not in want: return
    x = x / (np.max(np.abs(x)) + 1e-9) * 0.9
    with wave.open(os.path.join(out, name), 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((x * 32767).astype(np.int16).tobytes())
    print('made', name)


def band(x, lo, hi):
    """FFT band-pass (lo..hi Hz), fast and good enough for noise shaping"""
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    X[(f < lo) | (f > hi)] = 0
    return np.fft.irfft(X, len(x))


def t_(dur): return np.arange(int(SR * dur)) / SR
def noise(dur): return rng.normal(0, 1, int(SR * dur))


def clank(f0, dur=0.3, n_modes=4, bright=1.0, decay=14):
    """metal hit: a few inharmonic modes + a click"""
    t = t_(dur); x = np.zeros(len(t))
    for k in range(n_modes):
        f = f0 * (1 + k * 1.37 + 0.13 * k * k)
        x += np.sin(2 * np.pi * f * t + rng.uniform(0, 6)) * np.exp(-t * (decay + 9 * k)) / (1 + k * 0.6)
    return x + rng.normal(0, 1, len(t)) * np.exp(-t * 400) * 0.8 * bright


def place(buf, clip, at):
    i = int(SR * at); n = min(len(clip), len(buf) - i)
    buf[i:i + n] += clip[:n]


# ---- UI ----
for name, f0, f1, d in (('pop-a.wav', 420, 900, 0.09), ('pop-b.wav', 300, 620, 0.11)):
    t = t_(d); fr = f0 + (f1 - f0) * (t / d) ** 0.5
    save(name, np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.sin(np.pi * t / d) ** 1.5)
for name, f0, d in (('click-soft-a.wav', 2400, 0.05), ('click-soft-b.wav', 1500, 0.07)):
    t = t_(d)
    save(name, (np.sin(2 * np.pi * f0 * t) * 0.6 + band(noise(d), 800, 6000) * 0.5) * np.exp(-t * 90))
t = t_(0.55)
wh = band(noise(0.55), 300, 5000) * np.sin(np.pi * t / 0.55) ** 2
save('whoosh-short-a.wav', band(wh, 400, 2500) * 0.7 + wh * 0.3)
t = t_(1.2)
save('impact-bass.wav', np.sin(2 * np.pi * (55 + 40 * np.exp(-t * 12)) * t) * np.exp(-t * 3.5) + band(noise(1.2), 60, 400) * np.exp(-t * 18) * 0.6)

# ---- mechanical ----
x = np.zeros(int(SR * 1.2))                                   # hammer: three taps on steel over wood
for k, at in enumerate((0.0, 0.32, 0.62)):
    place(x, clank(2300 + 120 * k, 0.3, 5) + band(noise(0.3), 150, 500) * np.exp(-t_(0.3) * 30) * 2, at)
save('hammer.wav', x)
x = np.zeros(int(SR * 0.7))                                   # bolt: wrench ratchet, six clicks
for k in range(6): place(x, clank(3600, 0.05, 2, 1.5) * 0.8, 0.05 + k * 0.09)
save('bolt.wav', x)
x = np.zeros(int(SR * 1.6))                                   # chain: snap + clinks falling
place(x, clank(3100, 0.25, 6, 2.0) * 1.5, 0)
for k, at in enumerate((0.35, 0.47, 0.6, 0.78, 0.95)): place(x, clank(4200 + rng.uniform(-500, 500), 0.15, 4) * (0.7 - 0.08 * k), at)
save('chain.wav', x)
t = t_(1.3)                                                   # driver: impact-driver whirr ending in a seat click at 1.08 s
ph = 2 * np.pi * np.cumsum(180 + 60 * np.minimum(1, t / 0.9)) / SR
motor = 0.15 * np.sign(np.sin(ph)) + 0.4 * np.sin(2 * ph) + 0.2 * np.sin(3 * ph)
gear = band(noise(1.3), 1800, 3200) * (0.6 + 0.4 * np.sin(2 * np.pi * 28 * t))
x = (motor * 0.5 + gear * 0.7) * np.minimum(1, t / 0.05) * np.clip((1.12 - t) / 0.06, 0, 1)
place(x, clank(1900, 0.2, 3) * 1.4, 1.08)
save('driver.wav', x)
t = t_(2.0)                                                   # powerdown: motor hum sliding to a stop + relay click
f = 100 * np.maximum(0, 1 - t / 1.6) ** 1.5
ph = 2 * np.pi * np.cumsum(f) / SR
x = (np.sin(ph) + 0.5 * np.sin(2 * ph) + 0.25 * np.sin(3 * ph)) * np.maximum(0, 1 - t / 1.7) * 0.6
place(x, clank(2600, 0.12, 2, 1.4) * 0.9, 0)
save('powerdown.wav', x)
x = np.zeros(int(SR * 2.2))                                   # bubbles: soft blips rising in pitch
for k in range(14):
    d = rng.uniform(0.04, 0.08); tt = t_(d); f0 = rng.uniform(500, 1100)
    place(x, np.sin(2 * np.pi * np.cumsum(f0 * (1 + 2.5 * tt / d)) / SR) * np.sin(np.pi * tt / d) ** 2 * rng.uniform(0.5, 1.0), rng.uniform(0, 1.9))
save('bubbles.wav', x)
t = t_(2.0)                                                   # meter: kWh disc whirr with light ticking
x = band(noise(2.0), 600, 2200) * (0.5 + 0.5 * np.sin(2 * np.pi * 9 * t) ** 2) * 0.4
for k in range(18): place(x, clank(4200, 0.03, 1, 0.6) * 0.35, k / 9)
save('meter.wav', x * np.minimum(1, t / 0.1) * np.clip((2.0 - t) / 0.2, 0, 1))
