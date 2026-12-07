"""Enrich Luma and Partiful candidate URLs into collector-style jsonl.
usage: python enrich.py urls.tsv out.jsonl 2026-12-07 2026-12-13
"""
import csv, json, re, sys, time
from datetime import datetime, timezone, timedelta
import requests

SRC, OUT, D0, D1 = sys.argv[1:5]
S = requests.Session()
S.headers['User-Agent'] = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131 Safari/537.36'
ET = timezone(timedelta(hours=-5))
BOX = (33.35, 34.35, -84.95, -83.85)  # metro Atlanta box (lat min, lat max, lng min, lng max)
out, log, seen = [], [], set()


def loc(x):
    if not x:
        return None
    return datetime.fromisoformat(x.replace('Z', '+00:00')).astimezone(ET).isoformat()


def in_window(iso):
    return bool(iso) and D0 <= iso[:10] <= D1


def in_metro(lat, lng, addr):
    if lat is not None and lng is not None:
        return BOX[0] <= lat <= BOX[1] and BOX[2] <= lng <= BOX[3]
    return bool(re.search(r'\b(GA|Georgia)\b', addr or ''))


def luma(slug, tag):
    for attempt in range(4):
        r = S.get('https://api.lu.ma/url', params={'url': slug}, timeout=30)
        if r.status_code == 429 or 'rate limit' in r.text[:300].lower():
            time.sleep(8 * (attempt + 1)); continue
        break
    try:
        j = r.json()
    except Exception:
        log.append(f'luma {slug}: bad json {r.status_code}'); return []
    if j.get('kind') == 'calendar':
        # a calendar page: pull its future items too
        cal = (j.get('data') or {}).get('calendar') or {}
        cid = cal.get('api_id')
        recs = []
        if cid:
            time.sleep(1.5)
            cj = S.get('https://api.lu.ma/calendar/get-items', params={'calendar_api_id': cid, 'period': 'future', 'pagination_limit': 50}, timeout=30).json()
            for en in cj.get('entries') or []:
                recs += luma_rec(en, tag + ':cal')
        return recs
    if j.get('kind') != 'event':
        log.append(f'luma {slug}: kind {j.get("kind")}'); return []
    return luma_rec(j['data'], tag)


def luma_rec(en, tag):
    e = en.get('event') or en
    if not e.get('api_id') or not in_window(loc(e.get('start_at'))):
        return []
    ti = en.get('ticket_info') or {}
    g = e.get('geo_address_info') or {}
    coord = e.get('coordinate') or g.get('place_coordinate') or {}
    cal = en.get('calendar') or {}
    hosts = en.get('hosts') or []
    org = cal.get('name') if cal.get('name') and cal.get('name') != 'Personal' else (hosts[0].get('name') if hosts else '')
    lat, lng = coord.get('latitude'), coord.get('longitude')
    addr = g.get('full_address') or g.get('city_state') or ''
    if e.get('location_type') == 'online' or not in_metro(lat, lng, addr):
        return []
    price, mx = ti.get('price'), ti.get('max_price')
    pmin = (price['cents'] / 100) if price else (0.0 if ti.get('is_free') else None)
    return [{'platform': 'luma', 'platform_id': e.get('url'), 'url': 'https://luma.com/' + e.get('url'), 'title': e.get('name'),
             'start': loc(e.get('start_at')), 'end': loc(e.get('end_at')), 'is_online': False,
             'venue_name': g.get('address') or '', 'address': addr, 'city': g.get('city') or '',
             'lat': lat, 'lng': lng, 'organizer': org,
             'price_min': pmin, 'price_max': (mx['cents'] / 100) if mx else pmin,
             'is_free': bool(ti.get('is_free')), 'on_sale': not ti.get('is_sold_out'), 'sold_out': bool(ti.get('is_sold_out')), 'sales_ended': False,
             'cancelled': False, 'gone': False, 'registration_open': not ti.get('is_sold_out'), 'require_approval': bool(ti.get('require_approval')),
             'spots_remaining': ti.get('spots_remaining'), 'going_count': en.get('guest_count'), 'description_snippet': g.get('description') or '',
             'found_by': [tag]}]


def partiful(url, tag):
    r = S.get(url, timeout=30)
    m = re.search(r'<script id="__NEXT_DATA__"[^>]*>(.*?)</script>', r.text, re.S)
    if not m:
        log.append(f'partiful {url}: no data {r.status_code}'); return []
    pp = json.loads(m.group(1))['props']['pageProps']
    recs = []
    for ev in [pp.get('event') or {}] + list(pp.get('similarEventsRegion') or []) + list(pp.get('similarEvents') or []):
        ev = ev.get('event') if isinstance(ev, dict) and 'event' in ev and isinstance(ev['event'], dict) else ev
        recs += partiful_rec(ev, tag, pp.get('hosts') if ev is pp.get('event') else None)
    return recs


def partiful_rec(ev, tag, hosts):
    if not isinstance(ev, dict) or not ev.get('id'):
        return []
    st = loc(ev.get('startDate'))
    if not in_window(st) or ev.get('visibility') not in (None, 'public') or ev.get('status') not in (None, 'PUBLISHED'):
        return []
    li = ev.get('locationInfo') or {}
    mi = li.get('mapsInfo') or {}
    lines = mi.get('addressLines') or li.get('displayAddressLines') or []
    addr = ', '.join(lines) or ev.get('location') or ''
    if not re.search(r'\b(GA|Georgia)\b', addr):
        return []
    m = re.search(r'sll=([-\d.]+),([-\d.]+)', mi.get('appleMapsUrl') or '')
    lat, lng = (float(m.group(1)), float(m.group(2))) if m else (None, None)
    if lat is not None and not in_metro(lat, lng, addr):
        return []
    hn = ''
    if hosts:
        h = hosts[0] if isinstance(hosts, list) else {}
        hn = h.get('name') or h.get('displayName') or ''
    cap, left = ev.get('maxCapacity'), ev.get('remainingCapacity')
    desc = (ev.get('description') or '')[:400]
    cost = re.search(r'\$\s?(\d+)', desc)
    return [{'platform': 'partiful', 'platform_id': ev['id'], 'url': 'https://partiful.com/e/' + ev['id'], 'title': ev.get('title'),
             'start': st, 'end': loc(ev.get('endDate')), 'is_online': False,
             'venue_name': li.get('displayName') or '', 'address': addr, 'city': mi.get('approximateLocation') or '',
             'lat': lat, 'lng': lng, 'organizer': hn,
             'price_min': float(cost.group(1)) if cost else None, 'price_max': float(cost.group(1)) if cost else None,
             'is_free': False, 'on_sale': True, 'sold_out': bool(ev.get('atCapacity')), 'sales_ended': False,
             'cancelled': False, 'gone': False, 'registration_open': not ev.get('atCapacity'), 'require_approval': None,
             'spots_remaining': left, 'going_count': ev.get('goingGuestCount'), 'description_snippet': desc,
             'found_by': [tag]}]


rows = list(csv.DictReader(open(SRC, encoding='utf-8'), delimiter='\t'))
for i, row in enumerate(rows):
    u = row['url'].strip()
    try:
        if row['platform'] == 'luma':
            slug = re.sub(r'^https?://(www\.)?(lu\.ma|luma\.com)/', '', u).split('?')[0].strip('/')
            if not slug:
                continue
            recs = luma(slug, 'luma:web')
            time.sleep(1.2)
        else:
            recs = partiful(u, 'partiful:web')
            time.sleep(0.6)
    except Exception as ex:
        log.append(f'{u}: {ex}'); continue
    for rc in recs:
        k = (rc['platform'], rc['platform_id'])
        if k in seen:
            continue
        seen.add(k); out.append(rc)
    if i % 25 == 0:
        print(i, len(out), flush=True)

with open(OUT, 'w', encoding='utf-8') as f:
    for rc in out:
        f.write(json.dumps(rc) + '\n')
print('kept', len(out))
print('\n'.join(log[-40:]))
