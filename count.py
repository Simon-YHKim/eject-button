# Pairs the touches of one app in the log. In a cancelled touch iOS looks at the event only twice.
import re, sys
path, app = sys.argv[1:]
lines = open(path, encoding='utf-8', errors='replace').read().split('\n')
def clock(l):
    m = re.match(r'\S+ (\d+):(\d+):([\d.]+)', l)
    return m and int(m[1]) * 3600 + int(m[2]) * 60 + float(m[3])
ev = []
for l in lines:
    t = clock(l)
    if t is None or f' {app}[' not in l: continue
    if 'type: 0; subtype: 0; to window:' in l: ev.append((t, 'T'))
    elif 'shouldSend: 0' in l and 'type: 0' in l: ev.append((t, 's'))
at = [i for i, e in enumerate(ev) if e[1] == 'T']
k = 0; taps = []
while k < len(at) - 1:
    a, b = at[k], at[k + 1]
    if ev[b][0] - ev[a][0] < 1.5: taps.append((ev[a][0], ev[b][0], b - a - 1)); k += 2
    else: k += 1
lost = [t for t in taps if t[2] == 0]
said = {w: sum(f'TOUCH {w}' in l for l in lines) for w in ('down', 'pressed', 'cancelled')}
print(f'RESULT {app}: touches {len(taps)}, without updates {len(lost)}', said if app == 'Touch' else '', flush=True)
for a, b, _ in lost[:3]:
    print(f'  LOST {a:.3f} to {b:.3f}, {round((b - a) * 1000)} ms')
    near = [l for l in lines if (t := clock(l)) and a - 0.25 <= t <= b + 0.1 and 'WebKit' not in l
            and re.search(r'cancel|touch|gesture|digitizer|synthe|event', l, re.I)]
    for l in near[:45]: print('   ', l[11:330])
