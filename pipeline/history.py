"""Look back at rooms after they happen: how many people went.

Meetup: each group's past events page lists every past event with its final going count.
Luma: ended events are looked up again for their final guest count.
Writes data/history.json, which clean.py reads to show "Last time: 7 went".

usage: python history.py data/atlanta-events.json data/history.json
"""
import json, re, sys, time
from datetime import datetime, timezone
from pathlib import Path
import requests

SRC, OUT = Path(sys.argv[1]), Path(sys.argv[2])
S = requests.Session()
S.headers['User-Agent'] = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131 Safari/537.36'
hist = json.loads(OUT.read_text(encoding='utf-8')) if OUT.exists() else {'meetup_groups': {}, 'ended': {}}
ev = json.loads(SRC.read_text(encoding='utf-8'))['events']
now = datetime.now(timezone.utc)

# Meetup: past events per group
groups = sorted({e['signup']['url'].split('meetup.com/')[1].split('/')[0] for e in ev
                 if e['signup']['platform'] == 'Meetup' and 'meetup.com/' in e['signup']['url']})
for g in groups:
    try:
        r = S.get(f'https://www.meetup.com/{g}/events/?type=past', timeout=30)
        m = re.search(r'<script id="__NEXT_DATA__"[^>]*>(.*?)</script>', r.text, re.S)
        ap = json.loads(m.group(1))['props']['pageProps'].get('__APOLLO_STATE__', {}) if m else {}
    except Exception as ex:
        print('meetup', g, ex); continue
    ref = lambda x: ap.get(x['__ref']) if isinstance(x, dict) and '__ref' in x else (x or {})
    past = []
    for k, e in ap.items():
        if not k.startswith('Event:') or not e.get('dateTime'):
            continue
        gc = e.get('going') if isinstance(e.get('going'), dict) else ref(e.get('rsvps')) if e.get('rsvps') else {}
        n = (gc or {}).get('totalCount')
        if n is None or e['dateTime'][:10] >= now.date().isoformat():
            continue
        past.append({'date': e['dateTime'][:10], 'title': e.get('title') or '', 'n': n})
    if past:
        hist['meetup_groups'][g] = sorted(past, key=lambda x: x['date'], reverse=True)[:20]
    time.sleep(1.0)

# Luma: final counts for rooms that already ended
for e in ev:
    end = datetime.fromisoformat(e['end'] or e['start'])
    if end > now or e['id'] in hist['ended'] or e['signup']['platform'] != 'Luma':
        continue
    slug = e['signup']['url'].rstrip('/').split('/')[-1]
    try:
        j = S.get('https://api.lu.ma/url', params={'url': slug}, timeout=30).json()
        n = (j.get('data') or {}).get('guest_count')
    except Exception:
        continue
    if n is not None:
        hist['ended'][e['id']] = {'date': e['start'][:10], 'title': e['title'], 'host': e.get('host') or '', 'n': n}
    time.sleep(1.5)

OUT.write_text(json.dumps(hist, ensure_ascii=False, indent=0), encoding='utf-8')
print('meetup groups', len(hist['meetup_groups']), 'luma ended', len(hist['ended']))
