"""Fill in lat/lng for rooms that came without them (Meetup and Instagram), via OpenStreetMap.
Caches every lookup in data/geocache.json so each address is only looked up once.
usage: python geocode.py data/atlanta-events.json data/geocache.json
"""
import json, re, sys, time
from pathlib import Path
import requests
SRC, OUT = Path(sys.argv[1]), Path(sys.argv[2])
cache = json.loads(OUT.read_text(encoding='utf-8')) if OUT.exists() else {}
S = requests.Session(); S.headers['User-Agent'] = 'NetworkingStack/0.1 (networkingstack.com)'
BOX = 'viewbox=-85.0,34.45,-83.7,33.3&bounded=1'
def key(e): return re.sub(r'\s+', ' ', (e['address'] or e['venue'] or '').lower().strip())
def look(q):
    r = S.get('https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=us&' + BOX, params={'q': q}, timeout=30)
    time.sleep(1.2)
    try:
        j = r.json()
    except ValueError:
        time.sleep(20); return 'retry'
    return [float(j[0]['lat']), float(j[0]['lon'])] if j else None
for e in json.loads(SRC.read_text(encoding='utf-8'))['events']:
    if e.get('lat') is not None or not (e['address'] or e['venue']):
        continue
    k = key(e)
    if k in cache:
        continue
    tries = [e['address'], f"{e['venue']}, {e['address']}", f"{e['venue']}, {e.get('area') or 'Atlanta'}, GA",
             re.sub(r'\s*(#|Suite|Ste|Unit)\s*[\w-]+', '', e['address'] or '', flags=re.I)]
    hit, throttled = None, False
    for q in [t for t in tries if t and len(t) > 4]:
        hit = look(q)
        if hit == 'retry':
            hit, throttled = None, True; break
        if hit: break
    if throttled:
        continue  # not cached, try again next run
    cache[k] = hit
    OUT.write_text(json.dumps(cache, indent=0), encoding='utf-8')
    print('ok ' if hit else 'miss', e['venue'][:30], '|', (e['address'] or '')[:40], flush=True)
print('cached', len(cache), 'found', sum(1 for v in cache.values() if v))
