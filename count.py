# The first touch of each start of an app, and what iOS said around the ones that it cancelled.
import re, sys
lines = open(sys.argv[1], encoding='utf-8', errors='replace').read().split('\n')
def clock(l):
    m = re.match(r'\S+ (\d+):(\d+):([\d.]+)', l)
    return m and int(m[1]) * 3600 + int(m[2]) * 60 + float(m[3])
for app, kinds in (('Touch', ('bottom', 'top')), ('EjectButton', ('gear', 'intro'))):
    starts = {}
    for l in lines:
        m = re.search(rf' {app}\[(\d+)', l); t = clock(l)
        if not m or t is None: continue
        ev = starts.setdefault(m[1], [])
        if 'type: 0; subtype: 0; to window:' in l: ev.append((t, 'T'))
        elif 'systemGestureStateChange: 1' in l: ev.append((t, 'G'))
        elif 'shouldSend: 0' in l and 'type: 0' in l: ev.append((t, 's'))
        elif 'TOUCH ' in l: ev.append((t, l.split('TOUCH ')[1]))
    for i, (pid, ev) in enumerate(starts.items()):
        at = [k for k, e in enumerate(ev) if e[1] == 'T']
        if len(at) < 2: print(f'RESULT {app} {kinds[i % 2]}: no touch'); continue
        a, b = at[:2]
        between = ''.join(e[1] for e in ev[a + 1:b] if e[1] in 'sG')
        said = [e[1] for e in ev if e[1][:3] in ('pre', 'can')][:1]
        lost = said[0].startswith('can') if said else 's' not in between
        print(f'RESULT {app} {kinds[i % 2]}: {"LOST" if lost else "ok"} {round((ev[b][0] - ev[a][0]) * 1000)} ms [{between}] {said}', flush=True)
        if lost:
            near = [l for l in lines if (t := clock(l)) and ev[a][0] - 0.4 <= t <= ev[b][0] + 0.15 and 'WebKit' not in l]
            for l in near[:70]: print('   ', l[11:300])
