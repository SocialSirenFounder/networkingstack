import os
"""Pull this week's metro Atlanta events from Eventbrite, Luma and Meetup into the
collector's jsonl shape (one event per line), for clean.py.

Usage: python pull.py 2026-12-07 2026-12-13 out.jsonl
"""
import json, re, sys, time, urllib.parse
import requests

D0, D1, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
S = requests.Session()
S.headers.update({'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36',
                  'Accept-Language': 'en-US,en;q=0.9'})
out = {}
log = []


def put(rec):
    k = rec['platform'] + ':' + str(rec['platform_id'])
    if k in out:
        out[k]['found_by'] = sorted(set(out[k]['found_by']) | set(rec['found_by']))
    else:
        out[k] = rec


def balanced_json(text, start):
    s = text.index('{', start)
    depth, instr, esc = 0, False, False
    for i in range(s, len(text)):
        c = text[i]
        if instr:
            if esc: esc = False
            elif c == '\\': esc = True
            elif c == '"': instr = False
            continue
        if c == '"': instr = True
        elif c == '{': depth += 1
        elif c == '}':
            depth -= 1
            if depth == 0:
                return json.loads(text[s:i + 1])
    return None


# ---------------- Eventbrite
EB_KW = ['networking', 'business-networking', 'mixer', 'singles', 'speed-dating', 'startup', 'entrepreneurs',
         'real-estate-investing', 'happy-hour', 'young-professionals', 'trivia', 'social', 'founders',
         'women-in-business', 'chamber', 'professionals', 'game-night', 'run-club']
EB_TOWNS = ['ga--atlanta', 'ga--alpharetta', 'ga--marietta', 'ga--decatur', 'ga--sandy-springs', 'ga--lawrenceville', 'ga--kennesaw']
eb_ids = {}
eb_series = {}
for town in EB_TOWNS:
    kws = EB_KW if town == 'ga--atlanta' else ['networking', 'mixer', 'singles', 'business-networking']
    for kw in kws:
        for p in range(1, 5):
            url = f'https://www.eventbrite.com/d/{town}/{kw}/?start_date={D0}&end_date={D1}&page={p}'
            try:
                r = S.get(url, timeout=30)
                i = r.text.find('window.__SERVER_DATA__')
                if i < 0:
                    log.append(f'eb {town} {kw} p{p}: no data ({r.status_code})'); break
                data = balanced_json(r.text, i)['search_data']['events']
            except Exception as e:
                log.append(f'eb {town} {kw} p{p}: {e}'); break
            for e in data.get('results', []):
                eb_ids.setdefault(e['id'], set()).add(f'eventbrite:{town}:{kw}')
                if e.get('series_id') or e.get('num_children'):
                    eb_series[e['id']] = {'series_id': e.get('series_id'), 'dates': e.get('num_children') or 0}
            pg = data.get('pagination') or {}
            if p >= (pg.get('page_count') or 1):
                break
            time.sleep(0.4)
log.append(f'eb ids {len(eb_ids)}')
ids = list(eb_ids)
for i in range(0, len(ids), 20):
    chunk = ids[i:i + 20]
    try:
        j = S.get('https://www.eventbrite.com/api/v3/destination/events/', params={
            'event_ids': ','.join(chunk), 'expand': 'ticket_availability,event_sales_status,primary_venue,primary_organizer',
            'page_size': 50}, timeout=30).json()
    except Exception as e:
        log.append(f'eb detail {i}: {e}'); continue
    for e in j.get('events', []):
        v = e.get('primary_venue') or {}
        a = v.get('address') or {}
        ta = e.get('ticket_availability') or {}
        ss = (e.get('event_sales_status') or {}).get('sales_status') or ''
        def mv(x): return float(x['major_value']) if x and x.get('major_value') is not None else None
        tz = '-05:00'
        put({'platform': 'eventbrite', 'platform_id': e['id'], 'url': e.get('url'), 'title': e.get('name'),
             'start': f"{e['start_date']}T{e['start_time']}:00{tz}", 'end': f"{e.get('end_date')}T{e.get('end_time')}:00{tz}" if e.get('end_date') else None,
             'is_online': bool(e.get('is_online_event')), 'venue_name': v.get('name'), 'address': a.get('localized_address_display') or '',
             'city': a.get('city') or '', 'lat': float(a['latitude']) if a.get('latitude') else None, 'lng': float(a['longitude']) if a.get('longitude') else None,
             'organizer': (e.get('primary_organizer') or {}).get('name') or '', 'price_min': mv(ta.get('minimum_ticket_price')), 'price_max': mv(ta.get('maximum_ticket_price')),
             'is_free': bool(ta.get('is_free')), 'on_sale': ss == 'on_sale', 'sold_out': bool(ta.get('is_sold_out')) and ss != 'sales_ended',
             'sales_ended': ss == 'sales_ended', 'cancelled': bool(e.get('is_cancelled')), 'gone': False,
             'registration_open': ss == 'on_sale', 'require_approval': None, 'spots_remaining': None, 'going_count': None,
             'description_snippet': e.get('summary') or '', 'found_by': sorted(eb_ids.get(e['id'], [])),
             'series_dates': (eb_series.get(e['id']) or {}).get('dates') or 0, 'series_id': (eb_series.get(e['id']) or {}).get('series_id')})
    time.sleep(0.3)

# ---------------- Luma
def luma_add(en, tag):
    e = en.get('event') or en
    if not e.get('api_id'):
        return
    s = e.get('start_at') or ''
    if not (s >= f'{D0}T05:00' and s < f'{D1}T23:59' or s[:10] == D1):
        return
    ti = en.get('ticket_info') or {}
    g = e.get('geo_address_info') or {}
    coord = e.get('coordinate') or g.get('place_coordinate') or {}
    cal = en.get('calendar') or {}
    hosts = en.get('hosts') or []
    org = cal.get('name') if cal.get('name') and cal.get('name') != 'Personal' else (hosts[0].get('name') if hosts else '')
    from datetime import datetime, timezone, timedelta
    def loc(x):
        if not x: return None
        return datetime.fromisoformat(x.replace('Z', '+00:00')).astimezone(timezone(timedelta(hours=-5))).isoformat()
    price = ti.get('price')
    mx = ti.get('max_price')
    put({'platform': 'luma', 'platform_id': e.get('url'), 'url': 'https://luma.com/' + e.get('url'), 'title': e.get('name'),
         'start': loc(e.get('start_at')), 'end': loc(e.get('end_at')), 'is_online': e.get('location_type') == 'online',
         'venue_name': g.get('address') or '', 'address': g.get('full_address') or g.get('city_state') or '', 'city': g.get('city') or '',
         'lat': coord.get('latitude'), 'lng': coord.get('longitude'), 'organizer': org,
         'price_min': (price['cents'] / 100) if price else (0.0 if ti.get('is_free') else None), 'price_max': (mx['cents'] / 100) if mx else ((price['cents'] / 100) if price else (0.0 if ti.get('is_free') else None)),
         'is_free': bool(ti.get('is_free')), 'on_sale': not ti.get('is_sold_out'), 'sold_out': bool(ti.get('is_sold_out')), 'sales_ended': False,
         'cancelled': False, 'gone': False, 'registration_open': not ti.get('is_sold_out'), 'require_approval': bool(ti.get('require_approval')),
         'spots_remaining': ti.get('spots_remaining'), 'going_count': en.get('guest_count'), 'description_snippet': g.get('description') or '',
         'found_by': [tag]})

LU_PTS = [('place', 'discover_place_api_id=discplace-C6hWuH5suHJIUqC'), ('midtown', 'latitude=33.78&longitude=-84.38'),
          ('perimeter', 'latitude=33.93&longitude=-84.34'), ('north', 'latitude=34.05&longitude=-84.30'),
          ('cobb', 'latitude=33.95&longitude=-84.55'), ('east', 'latitude=33.80&longitude=-84.20'), ('south', 'latitude=33.65&longitude=-84.42')]
for name, q in LU_PTS:
    cursor, n = None, 0
    for p in range(12):
        url = f'https://api.lu.ma/discover/get-paginated-events?{q}&pagination_limit=50' + (f'&pagination_cursor={urllib.parse.quote(cursor)}' if cursor else '')
        try:
            j = S.get(url, timeout=30).json()
        except Exception as e:
            log.append(f'luma {name}: {e}'); break
        ents = j.get('entries') or []
        for en in ents:
            luma_add(en, 'luma:' + name); n += 1
        if not j.get('has_more') or not j.get('next_cursor'):
            break
        cursor = j['next_cursor']
        last = (ents[-1].get('event') or ents[-1]).get('start_at', '') if ents else ''
        if last > f'{D1}T23:59':
            break
        time.sleep(0.3)
    log.append(f'luma {name}: {n}')
for kw in ['networking', 'mixer', 'founders', 'startup', 'social', 'singles', 'happy hour', 'real estate', 'trivia', 'women', 'run club']:
    try:
        j = S.get('https://api.lu.ma/search/get-results', params={'query': kw, 'latitude': 33.78, 'longitude': -84.39}, timeout=30).json()
        for en in (j.get('events') or j.get('entries') or []):
            luma_add(en, 'luma:q:' + kw)
    except Exception as e:
        log.append(f'luma q {kw}: {e}')

# Luma calendars we follow by name (small clubs rarely show in Luma's popular feed)
LUMA_CALENDARS = {
    'cal-rizZFeN2iWF4RwB': 'Thursday Social Club (Beltline Social Club, @beltlinesocialclub)',
}
_cf = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'luma_calendars.json')
if os.path.exists(_cf):
    LUMA_CALENDARS.update(json.load(open(_cf, encoding='utf-8')))
for cal_id, label in LUMA_CALENDARS.items():
    time.sleep(1.5)
    try:
        j = S.get('https://api.lu.ma/calendar/get-items', params={'calendar_api_id': cal_id, 'period': 'future', 'pagination_limit': 50}, timeout=30).json()
        ents = j.get('entries') or []
        for en in ents:
            luma_add(en, 'luma:cal:' + cal_id)
        log.append(f'luma calendar {label}: {len(ents)} ({j.get("message", "ok")})')
    except Exception as e:
        log.append(f'luma calendar {label}: {e}')
    time.sleep(1)

# ---------------- Meetup
MU_KW = ['networking', 'business', 'mixer', 'singles', 'speed dating', 'startup', 'entrepreneurs', 'real estate', 'happy hour',
         'young professionals', 'trivia', 'social', 'women in business', 'game night', 'dance social', 'run club', 'professionals', 'founders']
for kw in MU_KW:
    url = ('https://www.meetup.com/find/?location=us--ga--Atlanta&source=EVENTS&eventType=inPerson&distance=fiftyMiles&keywords=' + urllib.parse.quote(kw) +
           f'&customStartDate={D0}T00%3A00%3A00-05%3A00&customEndDate={D1}T23%3A59%3A00-05%3A00')
    try:
        t = S.get(url, timeout=30).text
        m = re.search(r'<script id="__NEXT_DATA__" type="application/json">(.*?)</script>', t, re.S)
        ap = json.loads(m.group(1))['props']['pageProps']['__APOLLO_STATE__']
    except Exception as e:
        log.append(f'meetup {kw}: {e}'); continue
    ref = lambda x: ap.get(x['__ref']) if isinstance(x, dict) and '__ref' in x else (x or {})
    n = 0
    for k, e in ap.items():
        if not k.startswith('Event:'):
            continue
        v, g = ref(e.get('venue')), ref(e.get('group'))
        fee = ref(e.get('feeSettings')) if e.get('feeSettings') else {}
        rs = ref(e.get('rsvps')) if e.get('rsvps') else {}
        st = e.get('dateTime')
        if not st or not (D0 <= st[:10] <= D1):
            continue
        amt = fee.get('amount') if fee else None
        mx = e.get('maxTickets') or None
        going = rs.get('totalCount') if rs else None
        state = (e.get('rsvpState') or '').upper()
        n += 1
        put({'platform': 'meetup', 'platform_id': e.get('id'), 'url': e.get('eventUrl'), 'title': e.get('title'), 'start': st, 'end': None,
             'is_online': (e.get('eventType') or '').upper() == 'ONLINE', 'venue_name': v.get('name') or '',
             'address': ', '.join(x for x in [v.get('address'), v.get('city'), v.get('state')] if x), 'city': v.get('city') or '',
             'lat': v.get('lat'), 'lng': v.get('lon') or v.get('lng'), 'organizer': g.get('name') or '',
             'price_min': float(amt) if amt else 0.0, 'price_max': float(amt) if amt else 0.0, 'is_free': not amt, 'on_sale': None,
             'sold_out': state in ('CLOSED', 'WAITLIST') or bool(mx and going and going >= mx), 'sales_ended': False, 'cancelled': False, 'gone': False,
             'registration_open': state not in ('CLOSED',), 'require_approval': None,
             'spots_remaining': (mx - going) if (mx and going is not None and mx > going) else None, 'going_count': going, 'rsvp_limit': mx,
             'description_snippet': re.sub(r'\s+', ' ', e.get('description') or '')[:700], 'found_by': ['meetup:' + kw]})
    log.append(f'meetup {kw}: {n}')
    time.sleep(0.5)

with open(OUT, 'w', encoding='utf-8') as f:
    for r in out.values():
        f.write(json.dumps(r, ensure_ascii=False) + '\n')
print('\n'.join(log[-40:]))
c = {}
for r in out.values():
    c[r['platform']] = c.get(r['platform'], 0) + 1
print('total', len(out), c)
