# The touches of one run of the test tool, and what the touch service of the simulator said about lost ones.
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
    elif 'TOUCH ' in l: ev.append((t, l.split('TOUCH ')[1]))
at = [k for k, e in enumerate(ev) if e[1] == 'T']
for n, (a, b) in enumerate(zip(at[::2], at[1::2]), 1):
    said = [e[1] for e in ev[a:b + 4] if e[1][:3] in ('pre', 'can')][:1]
    lost = said[0].startswith('can') if said else not any(e[1] == 's' for e in ev[a + 1:b])
    print(f'RESULT {app} tap {n}: {"LOST" if lost else "ok"} {round((ev[b][0] - ev[a][0]) * 1000)} ms {said}', flush=True)
near = [l for l in lines if re.search(r'unknown sender|canceling paths|did disappear|previous touch down|previous range|unsupported service', l)]
print(f'  touch service: {len(near)} complaints')
if near:
    for l in near[:12]: print('   ', l[11:330])
