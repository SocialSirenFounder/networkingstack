"""Turn the collector feed (events_current.jsonl) and the Instagram rows (ig.txt)
into the clean list the site shows: atlanta/events.json.

Usage: python clean.py events_current.jsonl ig.txt out.json [start_date] [end_date]
"""
from pathlib import Path
import json, re, sys, math, hashlib
from datetime import datetime, timedelta, timezone
from difflib import SequenceMatcher
sys.path.insert(0, str(Path(__file__).resolve().parent))
from tidy import tidy

ET = timezone(timedelta(hours=-5))
SRC, IG, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
D0 = sys.argv[4] if len(sys.argv) > 4 else '2026-12-07'
D1 = sys.argv[5] if len(sys.argv) > 5 else '2026-12-13'

METRO_BOX = (33.35, 34.45, -85.0, -83.65)  # lat min, lat max, lng min, lng max
GA_CITIES = {c.strip().lower() for c in """Atlanta, Decatur, Sandy Springs, Dunwoody, Roswell, Alpharetta, Marietta, Kennesaw,
Woodstock, Duluth, Lawrenceville, Smyrna, Brookhaven, Chamblee, Doraville, Tucker, Norcross, Peachtree Corners, Johns Creek, Milton,
Cumming, Suwanee, Buford, Snellville, Lilburn, Stone Mountain, East Point, College Park, Hapeville, Union City, Fairburn, South Fulton,
Mableton, Austell, Powder Springs, Acworth, Canton, Cartersville, Vinings, Stockbridge, McDonough, Morrow, Jonesboro, Riverdale,
Conyers, Covington, Dacula, Grayson, Loganville, Peachtree City, Newnan, Douglasville, Holly Springs, Sugar Hill, Hampton, Lithonia,
Clarkston, Avondale Estates""".split(',')}

DROP = re.compile(r"anonymous|support group|recovery|\bcpr\b|\bacls\b|\bbls\b|first aid|certification|webinar|virtual|"
                  r"zoom|livestream|online|bible study|worship|church service|sunday service|mass\b|overeaters|"
                  r"narcissis|grief|therapy session|tax prep|notary|driving school|photo day|tutoring|"
                  r"wealth (secrets|thru|through)|investment secrets|jumpstart to generational|career days|"
                  r"open mic comedy|comedy show|ce class|continuing education|connectmls|gamls|class for realtors|book signing|author talk|job fair|career fair|"
                  r"naturalist|credit (guidance|repair|score)|business opportunity|how to earn|wealth|mindset|tour the|blow dr|"
                  r"in branch|orientation|info session|mamas on the mat|pilates|yoga|sound bowl|compost|wrestling|"
                  r"birthday (brunch|celebration)|bootcamp|masterclass|seminar|kickboxing|crossfit|gentlemen.?s club|strip club|"
                  r"cancell?ed|postponed|pole (lessons|dance|fitness)|urbanpole|chamber music|showcase|hookah|all you can eat|after ?party|day ?party|saturday night party|saturdays @|sold out saturdays|lux saturdays|napkin wars|"
                  r"nightclub|club night|r&b party|rnb party|90s/00s|trap sip|trap vs|opium|\bvs\.? |outpatient|hotworx|with santa|perfume party|"
                  r"sip (&|and) paint|pop 20\d\d|hot mess|vibez|dancehall|detty december", re.I)
PROMO = re.compile(r"^\W*\$|\$\d+[^a-z]{0,6}(margs?|margaritas|shots|beverages|drinks|wings|beers?|wine|cocktails|mimosas?)|bottomless|botttomless|all day happy hour", re.I)
KEEP_HINT = re.compile(r"network|mixer|mingle|social|meetup|connect|founder|startup|investor|pitch|chamber|"
                       r"business|professional|breakfast|happy hour|speed dating|singles|dating|trivia|game|bingo|"
                       r"poker|chess|karaoke|run club|party|brunch|salsa|bachata|dance|real estate|realtor|"
                       r"entrepreneur|women in|young pro|meet|coffee|lunch|happy|club|summit|panel|fireside", re.I)

KINDS = [
    ('singles', r"speed dating|singles|\bdating\b|date night|dates\b|matchmak|one-on-one date"),
    ('games', r"trivia|game night|game show|bingo|poker|chess|karaoke|board game|quiz"),
    ('startup', r"startup|start-up|founder|investor|pitch|venture|\bvc\b|angel|fundrais|demo day|\bai\b|tech"),
    ('realestate', r"real estate|realtor|\brei\b|multifamily|landlord|property|mortgage|commercial real"),
    ('social', r"social|party|brunch|run club|\brun\b|salsa|bachata|dance|watch party|happy hour|yappy|reggae|"
               r"cabaret|holiday night|supper club|dinner club|after dark|vibes|celebration|potluck"),
    ('business', r"network|business|chamber|bni|professional|mixer|breakfast|lunch|ceo|leaders|marketing|sales|"
                 r"women in|entrepreneur|connect"),
]
IG_KIND = {'business': 'business', 'startup/investor': 'startup', 'real estate': 'realestate', 'singles': 'singles',
           'social': 'social', 'trivia/games': 'games'}
LINK_PREF = {'luma': 0, 'meetup': 1, 'eventbrite': 2, 'instagram': 3}
PLATFORM_NAME = {'luma': 'Luma', 'meetup': 'Meetup', 'eventbrite': 'Eventbrite', 'instagram': 'Instagram'}


def kind_of(text):
    for k, pat in KINDS:
        if re.search(pat, text, re.I):
            return k
    return 'business'


def norm(s):
    return re.sub(r'[^a-z0-9 ]', ' ', (s or '').lower())


def street_key(addr, venue):
    a = norm(addr)
    m = re.search(r'\b(\d{2,6})\s+([a-z]+)', a)
    if m:
        return m.group(1) + ' ' + m.group(2)
    v = norm(venue).split()
    return ' '.join(v[:2])


def words(t):
    stop = {'the', 'and', 'in', 'at', 'of', 'a', 'for', 'atlanta', 'atl', 'with', 'to', 'ages', 'night', 'event', 'ga'}
    return {w for w in norm(t).split() if len(w) > 2 and w not in stop}


GENERIC = {'the','bar','grill','restaurant','brewing','brewery','cafe','lounge','pub','atlanta','roswell','alpharetta','halcyon','street','co','and','at','of','inside','studio','studios','kitchen','tavern','taproom','house','peachtree','city','station','atlantic','road','rd','ave','st','nw','ne','sw','se','crabapple','buckhead','midtown','decatur','marietta','sandy','springs','duluth','dunwoody','canton','milton','ga','georgia'}


def similar(a, b):
    wa, wb = words(a), words(b)
    if wa and wb and len(wa & wb) / min(len(wa), len(wb)) >= 0.5:
        return True
    return SequenceMatcher(None, norm(a), norm(b)).ratio() > 0.6


def find_parking(t):
    t = (t or '').lower()
    if re.search(r'free (lot|parking|deck|garage)|parking (is )?free|lots? (of|for) free parking|ample free parking|plenty of free parking', t):
        return 'Free'
    if re.search(r'paid parking|parking (is|costs|fee|\$)|valet|parking deck .*\$|\$\d+ parking|metered', t):
        return 'Paid'
    if re.search(r'street parking', t):
        return 'Street'
    if re.search(r'parking validat|validated parking', t):
        return 'Validated'
    return None


def find_food(t):
    t = (t or '').lower()
    if re.search(r'food (will be )?provided|complimentary (food|bites|appetizers|breakfast|lunch|dinner)|light bites|'
                 r"hors d|appetizers (will be )?(served|provided)|breakfast (is )?(included|provided)|lunch (is )?(included|provided)|free food|catered", t):
        return 'Provided'
    if re.search(r'food (and drinks? )?(available )?for purchase|menu|order food|food sold|food trucks?|kitchen open', t):
        return 'Paid'
    return None


def find_drinks(t):
    t = (t or '').lower()
    if re.search(r'open bar|complimentary (drinks|cocktails|wine|beer|beverages)|free (drinks|beer|wine)|drink tickets?|first drink (is )?(free|on us)', t):
        return 'Free'
    if re.search(r'cash bar|drinks? (available )?for purchase|drink specials|happy hour prices|\$\d+ (drafts?|beers?|cocktails)|full bar', t):
        return 'Paid'
    return None


def parking_note(t):
    t = re.sub('[\u2600-\u27BF\u2B00-\u2BFF\uFE0F\U0001F000-\U0001FAFF]', ' ', t or '')
    t = re.sub(r'\s+', ' ', t)
    m = re.search(r'parking|garage|valet|\bpark (in|at|on|behind|across|for free)', t, re.I)
    if not m:
        return None
    start = max(0, t.rfind('.', 0, m.start()) + 1, m.start() - 90)
    end = t.find('.', m.end())
    end = min(len(t), end + 1 if end != -1 else len(t), m.end() + 110)
    if start > 0 and start == m.start() - 90:
        sp = t.find(' ', start)
        start = sp + 1 if sp != -1 and sp < m.start() else start
    note = t[start:end].strip(' ,;-')
    letters = [c for c in note if c.isalpha()]
    if not note or (letters and sum(c.isupper() for c in letters) / len(letters) > 0.5):
        return None
    return note[0].upper() + note[1:]


def money(v):
    if v is None:
        return None
    return ('$%d' % v) if abs(v - round(v)) < 0.01 else ('$%.2f' % v)


def load_collector():
    out, raw_by_day = [], {}
    for line in open(SRC, encoding='utf-8'):
        line = line.strip()
        if not line:
            continue
        e = json.loads(line)
        st = e.get('start') or ''
        day = st[:10]
        if not (D0 <= day <= D1):
            continue
        raw_by_day[day] = raw_by_day.get(day, 0) + 1
        if e.get('is_online') or e.get('gone') or e.get('cancelled'):
            continue
        lat, lng = e.get('lat'), e.get('lng')
        city = (e.get('city') or '').strip()
        addr = e.get('address') or ''
        if re.search(r'zoom|online|virtual', (e.get('venue_name') or '') + ' ' + addr, re.I):
            continue
        if lat and lng:
            if not (METRO_BOX[0] <= lat <= METRO_BOX[1] and METRO_BOX[2] <= lng <= METRO_BOX[3]):
                continue
        elif city and city.lower() not in GA_CITIES and ', GA' not in addr:
            continue
        if re.search(r',\s*(TN|AL|SC|NC|FL)\b', addr):
            continue
        title = (e.get('title') or '').strip()
        desc = e.get('description_snippet') or ''
        if PROMO.search(title):
            continue
        if DROP.search(title) or (DROP.search(desc[:400]) and not KEEP_HINT.search(title)):
            continue
        if not KEEP_HINT.search(title + ' ' + desc[:300]) and not re.search(r'dinner|neurips|summit|forum|roundtable|happy|social', title, re.I):
            continue
        out.append(e)
    return out, raw_by_day


def load_ig():
    rows = []
    for line in open(IG, encoding='utf-8'):
        p = [x.strip() for x in line.split('¦')]
        if len(p) < 14:
            continue
        acct, post, name, date, stime, etime, rep, venue, addr, cost, typ, reg, pfd, sure = p[:14]
        if not (D0 <= date <= D1):
            continue
        rows.append(dict(account=acct, post=post, title=name, date=date, stime=stime if stime and stime != 'not shown' else '',
                         etime=etime if etime and etime != 'not shown' else '', repeats=rep, venue=venue if venue != 'not shown' else '',
                         address=addr if addr != 'not shown' else '', cost=cost if cost != 'not shown' else '', type=typ,
                         reg=reg if reg.startswith('http') else '', pfd=pfd if pfd != 'not shown' else '', sure=sure))
    return rows


def to_dt(date, t):
    if not t:
        return None
    m = re.match(r'(\d{1,2}):(\d{2})\s*(AM|PM)', t, re.I)
    if not m:
        return None
    h, mi, ap = int(m.group(1)), int(m.group(2)), m.group(3).upper()
    h = h % 12 + (12 if ap == 'PM' else 0)
    return datetime.fromisoformat(date).replace(hour=h, minute=mi, tzinfo=ET)


# ---------- venue happy hours and specials
# A venue's own happy hour or brunch is not a room people go to meet each other. Keep it only when the
# post names real specials (prices, half off, free apps), and file it under its own kind; drop the rest.
HH_TITLE = re.compile(r"happy hour|yappy hour|social hour|taco tuesday|wing (?:night|wednesday)|ladies night|brunch|bottomless|\bspecials?\b|daily deals", re.I)
HH_GROUP = re.compile(r"network|meetup|mixer|single|dating|founder|startup|investor|recruit|\bdata\b|\bai\b|tech|club|communit|women|professional|alumni|chamber|neurips|member|group|friends|introvert|gals|guys|bingo|trivia|karaoke|karoake|game|drag|show|class|making|paint|r&b|rnb|hris|leaders", re.I)
HH_GROUP_DESC = re.compile(r"network|panel|speaker|singles|dating|founders|vendors|meetup|members|rsvp", re.I)
SPECIAL = re.compile(r"(?:\$\s?\d+(?:\.\d\d)?|\d+\s?¢)\s*(?:off\b|[a-z&' ]{0,18}?\b(?:margaritas?|margs?|drinks?|beers?|wells?|wings?|tacos?|appetizers?|apps?|shots?|cocktails?|wines?|drafts?|mimosas?|bites|lemon drops|mugs|tallboys|plates?|sliders?|food|menu)\b(?: plates?\b)?)|half[- ]off(?: [a-z]+)?|\d+\s?% off(?: [a-z]+)?|\bbogo\b|2[- ]for[- ]1|two for one|free (?:appetizers|apps|wings|food|shots?)", re.I)


VENUE_PROMO = re.compile(r"cocktail club|martini|bottomless|taco tuesday|wing (?:night|wednesday)|ladies.? night|watch party|football night|game day|happy hour|drink specials", re.I)
_VSTOP = {'the','and','atl','atlanta','restaurant','bar','lounge','kitchen','group','llc','inc','events','event','grill','cafe'}


def venue_is_host(e):
    """The place posting the event is the place it happens at: a venue promoting itself."""
    tok = lambda x: {w for w in re.findall(r'[a-z0-9]+', (x or '').lower()) if len(w) > 2 and w not in _VSTOP}
    return bool(tok((e.get('host') or '').replace('@', '')) & tok(e.get('venue')))


def find_specials(text):
    out = []
    for m in SPECIAL.finditer(text or ''):
        t = re.sub(r'\s+', ' ', m.group(0)).strip(' ,.;')
        t = re.sub(r'\s+(at|for|the|with|on|of|and)$', '', t, flags=re.I)
        if re.search(r'\boff\b', t, re.I) and not re.search(r'app|food|drink|wing|taco|beer|wine|cocktail|marg|menu', t, re.I):
            continue  # a discount code or store discount, not a food or drink special
        n = re.search(r'\$\s?(\d+)', t)
        if n and int(n.group(1)) > 25:
            continue  # bottle and table packages are not happy hour specials
        if t.lower() not in [x.lower() for x in out]:
            out.append(t)
    return out[:3]


def sort_happy_hours(events):
    kept = []
    for e in events:
        if e.get('_override'):
            kept.append(e); continue
        text = ' '.join([e['title'], e.get('desc') or '', e.get('pfd') or ''])
        sp = find_specials(text)
        if sp:
            e['specials'] = sp
        promo = VENUE_PROMO.search(e['title'] + ' ' + (e.get('desc') or '')[:160]) and venue_is_host(e)
        if HH_TITLE.search(e['title']) or promo:
            plats = {s['platform'] for s in e['sources']}
            venue_run = not (plats & {'Luma', 'Meetup', 'Partiful'}) and not e.get('going') \
                and not HH_GROUP.search(e['title']) and not HH_GROUP_DESC.search((e.get('desc') or '')[:240])
            if venue_run:
                if not sp:
                    continue
                e['kind'] = 'happyhour'
        kept.append(e)
    return kept


# ---------- how many went last time (data/history.json, written by history.py)
def add_history(events):
    hp = Path(OUT).parent / 'history.json'
    if not hp.exists():
        return
    h = json.loads(hp.read_text(encoding='utf-8'))
    ended = list(h.get('ended', {}).values())
    for e in events:
        d0 = e['start'][:10]
        cands = []
        url = e['signup']['url']
        if e['signup']['platform'] == 'Meetup' and 'meetup.com/' in url:
            past = h.get('meetup_groups', {}).get(url.split('meetup.com/')[1].split('/')[0], [])
            past = [x for x in past if x['date'] < d0]
            if past:
                ns = sorted(x['n'] for x in past[:6])
                e['groupTypical'] = ns[len(ns) // 2]
            cands += past
        cands += [x for x in ended if x['date'] < d0 and x.get('host') == e.get('host')]
        same = [x for x in cands if similar(x['title'], e['title']) and SequenceMatcher(None, norm(x['title']), norm(e['title'])).ratio() > 0.6]
        if same:
            last = max(same, key=lambda x: x['date'])
            e['lastTime'] = {'date': last['date'], 'n': last['n']}


# ---------- researched parking per venue (data/parking.json)
def add_parking(events):
    pp = Path(OUT).parent / 'parking.json'
    if not pp.exists():
        return
    rows = {r['key']: r for r in json.loads(pp.read_text(encoding='utf-8'))}
    for e in events:
        k = re.sub(r'\s+', ' ', (e['address'] or e['venue'] or '').lower().strip())
        r = rows.get(k)
        if not r or not r.get('parking'):
            continue
        note = r['parking'].strip().rstrip('.')
        cost = (r.get('cost') or '').strip()
        if cost and cost.lower() not in note.lower() and '$' not in note and 'free' not in note.lower() and 'not posted' not in cost.lower():
            note += ' (' + cost + ')'
        e['parking'] = note
        e['parkingSrc'] = r.get('source')
        e['parkingSure'] = r.get('confidence')


# ---------- hand calls (data/overrides.json)
def apply_overrides(events):
    op = Path(OUT).parent / 'overrides.json'
    if not op.exists():
        return events
    rules = json.loads(op.read_text(encoding='utf-8'))['rules']
    out = []
    for e in events:
        r = next((r for r in rules if re.search(r['title'], e['title'], re.I) and (not r.get('host') or re.search(r['host'], e.get('host') or '', re.I))), None)
        if r and r.get('drop'):
            continue
        if r and r.get('kind'):
            e['kind'] = r['kind']
            e['_override'] = True
            if r.get('specials'):
                e['specials'] = r['specials']
        out.append(e)
    return out


# ---------- where is it? rooms with no real place go to the bottom, unless the address comes after sign-up
CITY_ONLY = re.compile(r'^\s*(atlanta|atl|decatur|marietta|alpharetta|roswell|sandy springs|dunwoody|kennesaw|smyrna|duluth|lawrenceville|east cobb|gwinnett county|buckhead|midtown|metro atlanta|online)?\s*(,?\s*(ga|georgia))?\s*(,?\s*\d{5})?\s*(,?\s*(usa|us|united states))?\s*$', re.I)
AFTER_SIGNUP = re.compile(r'(location|address|venue)[^.]{0,40}(after|upon|once you)[^.]{0,20}(regist|rsvp|approv|sign|book|purchas)|shared with (registered|approved) guests|provided after booking', re.I)
ONLINE = re.compile(r'zoom meeting|join zoom|zoom\.us/|going live on the fb|facebook live|google meet', re.I)


def place_check(events):
    out = []
    for e in events:
        desc = e.get('desc') or ''
        if ONLINE.search(desc[:400]) or re.search(r'\b(remote|virtual|online)\b', e['title'], re.I) or re.search(r'vendors wanted|call for vendors', e['title'], re.I):
            continue
        v, a = (e['venue'] or '').strip(), (e['address'] or '').strip()
        known = (v and not CITY_ONLY.match(v)) or (a and re.search(r'\d+\s+\w', a) and not CITY_ONLY.match(a))
        if not known:
            m = re.search(r'(?:@|\bat)\s*((?:\$\d|[A-Z])[^|·()!]{2,40}?)(?:\s+\d{1,2}\s*(?:am|pm))?!*$', e['title'])
            if m:
                e['venue'] = m.group(1).strip(' !'); known = True
        if not known:
            plats = {s['platform'] for s in e['sources']}
            if 'Luma' in plats or AFTER_SIGNUP.search(desc) or AFTER_SIGNUP.search(a):
                e['addrAfter'] = True
            else:
                e['noPlace'] = True
        out.append(e)
    return out


def main():
    coll, raw_by_day = load_collector()
    ig = load_ig()
    for r in ig:
        raw_by_day[r['date']] = raw_by_day.get(r['date'], 0) + 1

    # group collector rows: same day, start within 30 min, same street/venue, similar titles
    groups = []
    coll.sort(key=lambda e: e['start'])
    for e in coll:
        st = datetime.fromisoformat(e['start'])
        key = street_key(e.get('address'), e.get('venue_name'))
        placed = False
        for g in groups:
            g0 = g[0]
            st0 = datetime.fromisoformat(g0['start'])
            if abs((st - st0).total_seconds()) <= 1800 and st.date() == st0.date():
                same_place = key and key == street_key(g0.get('address'), g0.get('venue_name'))
                if (same_place and similar(e['title'], g0['title'])) or (same_place and words(e['title']) & words(g0['title'])) \
                        or (not same_place and SequenceMatcher(None, norm(e['title']), norm(g0['title'])).ratio() > 0.85):
                    g.append(e)
                    placed = True
                    break
        if not placed:
            groups.append([e])

    events = []
    for g in groups:
        live = [x for x in g if not x.get('gone')]
        open_ = [x for x in live if x.get('registration_open') or x.get('on_sale')]
        pool = open_ or live
        pool.sort(key=lambda x: LINK_PREF.get(x['platform'], 9))
        main = pool[0]
        text = ' '.join([main['title'], main.get('description_snippet') or ''])
        prices = [x for x in live if x.get('price_min') is not None]
        pmin = min((x['price_min'] for x in prices), default=None)
        pmax = max((x.get('price_max') or x['price_min'] for x in prices), default=None)
        flags = []
        desc_all = ' '.join((x.get('description_snippet') or '') for x in live)
        if pmax == 0 or (pmin == 0 and pmax == 0):
            m = re.search(r'(?:cost|fee|admission|tickets?|entry|price|registration|cover)[^.$\n]{0,25}\$\s?(\d{1,3})(?![\d,])|\$\s?(\d{1,3})(?![\d,])[^.\n]{0,30}(?:per person|ticket|admission|entry|to attend|registration|cover|fee|in advance|at the door)', desc_all, re.I)
            if m:
                m = type('M', (), {'group': lambda self, i, v=(m.group(1) or m.group(2)): v})()
            if m and int(m.group(1)) >= 5 and main['platform'] == 'meetup':
                flags.append({'kind': 'price', 'short': 'Listed free, costs $%s' % m.group(1),
                              'long': 'The listing says free, but the description mentions $%s.' % m.group(1)})
                pmin = pmax = float(m.group(1))
        if (main.get('venue_name') or '').upper() == 'TBD' or 'TBD' in (main.get('address') or ''):
            flags.append({'kind': 'venue', 'short': 'Venue shared after sign-up',
                          'long': 'The organizer has not posted the venue yet. It usually comes after you sign up.'})
        m = re.search(r'hosted at ([A-Z][\w&\' ]{3,40}?)(?:[.,!]| in )', desc_all)
        if m and main.get('venue_name') and not words(m.group(1)) & words(main['venue_name'] + ' ' + (main.get('address') or '')):
            flags.append({'kind': 'venue', 'short': 'Venue doesn’t match',
                          'long': 'The listing says %s. Its description says %s.' % (main['venue_name'], m.group(1).strip())})
        sd = max((x.get('series_dates') or 0) for x in g)
        cadence = 'every day' if sd >= 5 else None
        if pmin is None:
            cost = None
        elif pmax == 0:
            cost = 'Free'
        elif pmin == 0:
            cost = 'Free, or up to %s' % money(pmax)
        elif pmax and pmax != pmin:
            cost = '%s to %s' % (money(pmin), money(pmax))
        else:
            cost = money(pmin)
        any_open = bool(open_)
        sold = all(x.get('sold_out') for x in live)
        closed = not any_open and all(x.get('sales_ended') or x.get('registration_open') is False for x in live)
        status = 'full' if sold else ('closed' if closed else 'open')
        spots = None
        for x in live:
            if x.get('spots_remaining') is not None and x.get('spots_remaining') > 0:
                spots = x['spots_remaining'] if spots is None else min(spots, x['spots_remaining'])
        if status == 'open' and spots is not None and spots <= 10:
            status = 'few'
        lat = next((x['lat'] for x in g if x.get('lat')), None)
        lng = next((x['lng'] for x in g if x.get('lng')), None)
        hosts = []
        for x in g:
            h = (x.get('organizer') or '').strip()
            if h and h not in hosts:
                hosts.append(h)
        venue = main.get('venue_name') or ''
        if venue.upper() == 'TBD':
            venue = ''
        eid = hashlib.md5((main['platform'] + main['platform_id']).encode()).hexdigest()[:8]
        events.append({
            'id': eid, 'title': clean_title(main['title']), 'kind': kind_of(' '.join(x['title'] for x in g) + ' ' + (main.get('description_snippet') or '')[:200]),
            'start': main['start'], 'end': main.get('end'), 'timeShown': True,
            'venue': venue, 'address': '' if 'TBD' in (main.get('address') or '') else (main.get('address') or ''),
            'area': main.get('city') or '', 'lat': lat, 'lng': lng,
            'cost': cost, 'free': pmax == 0 if pmax is not None else None, 'priceMin': pmin,
            'status': status, 'spots': spots,
            'signup': {'url': main['url'], 'platform': PLATFORM_NAME[main['platform']]},
            'sources': [{'platform': PLATFORM_NAME[x['platform']], 'url': x['url'], 'host': x.get('organizer') or ''} for x in sorted(g, key=lambda x: LINK_PREF.get(x['platform'], 9))],
            'host': ' and '.join(hosts[:2]) if len(hosts) <= 2 else hosts[0] + ' and %d others' % (len(hosts) - 1),
            'listings': len(g), 'flags': flags,
            'parking': find_parking(desc_all), 'food': find_food(desc_all), 'drinks': find_drinks(desc_all),
            'desc': short(main.get('description_snippet') or ''), 'repeats': cadence, 'parkingNote': parking_note(desc_all), 'approval': bool(main.get('require_approval')),
            'going': max((x.get('going_count') or 0) for x in g) or None,
        })

    # Instagram rows: merge into a matching event, or add as their own
    for r in ig:
        st = to_dt(r['date'], r['stime'])
        match = None
        for ev in events:
            if ev['start'][:10] != r['date']:
                continue
            same_time = st is None or abs((datetime.fromisoformat(ev['start']) - st).total_seconds()) <= 1800
            vw = words(r['venue']) - GENERIC
            same_place = bool(vw and vw & (words(ev['venue'] + ' ' + ev['address']) - GENERIC))
            strong = SequenceMatcher(None, norm(r['title']), norm(ev['title'])).ratio() > 0.85
            # with a venue on both sides, the place must agree; with no venue, only a near-identical title counts
            if same_time and ((same_place and (similar(r['title'], ev['title']) or st is not None)) or (not vw and strong and st is not None)):
                match = ev
                break
        src = {'platform': 'Instagram', 'url': r['post'], 'host': r['account']}
        if match:
            match['sources'].append(src)
            match['listings'] += 1
            continue
        cost = r['cost'] or None
        if cost and cost.lower() == 'free':
            cost = 'Free'
        free = bool(cost and cost.lower().startswith('free'))
        pfd = r['pfd']
        events.append({
            'id': hashlib.md5((r['post'] + r['title'] + r['date']).encode()).hexdigest()[:8],
            'title': r['title'], 'kind': IG_KIND.get(r['type'], 'social'),
            'start': (st or datetime.fromisoformat(r['date']).replace(hour=12, tzinfo=ET)).isoformat(),
            'end': to_dt(r['date'], r['etime']).isoformat() if r['etime'] and to_dt(r['date'], r['etime']) else None,
            'timeShown': st is not None,
            'venue': r['venue'], 'address': r['address'], 'area': '', 'lat': None, 'lng': None,
            'cost': cost, 'free': free, 'priceMin': 0 if free else None, 'status': 'open', 'spots': None,
            'signup': {'url': r['reg'] or r['post'], 'platform': 'their site' if r['reg'] else 'Instagram'},
            'sources': [src], 'host': r['account'], 'listings': 1, 'flags': [],
            'parking': find_parking(pfd), 'food': find_food(pfd) or ('Mentioned' if re.search(r'food|bites|brunch|appetizer|burger|snack', pfd, re.I) else None),
            'drinks': find_drinks(pfd) or ('Mentioned' if re.search(r'drink|cocktail|beer|booze|wine', pfd, re.I) else None),
            'desc': pfd if pfd else '', 'repeats': None if r['repeats'] in ('one time', '') else r['repeats'],
            'approval': False, 'going': None,
        })

    # same title at the same place on many days: mark as repeating, flag when it looks like a standing listing
    seen = {}
    for ev in events:
        k = (norm(ev['title'])[:40], norm(ev['venue'])[:20])
        seen.setdefault(k, set()).add(ev['start'][:10])
    for ev in events:
        k = (norm(ev['title'])[:40], norm(ev['venue'])[:20])
        n = len(seen[k])
        if n >= 5 and not ev['repeats']:
            ev['repeats'] = 'every day'
        elif n >= 2 and not ev['repeats']:
            ev['repeats'] = 'also on other days'
    events = apply_overrides(events)
    events = sort_happy_hours(events)
    # listing cleanup: kind from the title first, drop what isn't a room in metro Atlanta, merge the same event posted twice
    events, tidy_dropped = tidy(events)
    print('tidy dropped', tidy_dropped)
    for e in events:
        e.pop('_override', None)
    add_history(events)
    add_parking(events)
    events = place_check(events)
    gp = Path(OUT).parent / 'geocache.json'
    if gp.exists():
        gc = json.loads(gp.read_text(encoding='utf-8'))
        for e in events:
            if e.get('lat') is None:
                ll = gc.get(re.sub(r'\s+', ' ', (e['address'] or e['venue'] or '').lower().strip()))
                if ll:
                    e['lat'], e['lng'] = ll
    events.sort(key=lambda e: e['start'])
    stats = {}
    for d, n in raw_by_day.items():
        stats[d] = {'raw': n}
    out = {'built': datetime.now(timezone.utc).isoformat(), 'city': 'Atlanta', 'from': D0, 'to': D1,
           'stats': stats, 'events': events}
    # first time each room was seen, for the "New" tag (data/first_seen.json; a brand-new file marks everything as old)
    fp = Path(OUT).parent / 'first_seen.json'
    fresh = not fp.exists()
    seen = {} if fresh else json.loads(fp.read_text(encoding='utf-8'))
    stamp = datetime.now(timezone.utc).isoformat(timespec='seconds')
    for e in out['events'] if isinstance(out, dict) else out:
        seen.setdefault(e['id'], '2000-01-01T00:00:00+00:00' if fresh else stamp)
        e['firstSeen'] = seen[e['id']]
    fp.write_text(json.dumps(seen), encoding='utf-8')
    json.dump(out, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print('raw', sum(raw_by_day.values()), 'kept', len(events), {d: v['raw'] for d, v in sorted(stats.items())})
    per = {}
    for e in events:
        per[e['start'][:10]] = per.get(e['start'][:10], 0) + 1
    print('rooms per day', dict(sorted(per.items())))


def clean_title(t):
    t = re.sub('[\u2600-\u27BF\u2B00-\u2BFF\uFE0F\U0001F000-\U0001FAFF]', '', t)
    t = re.sub(r'\s*\|\s*', ' · ', t)
    t = re.sub(r'\s{2,}', ' ', t).strip(' ·-')
    if t.isupper() and len(t) > 8:
        t = t.title()
    return t


def short(d):
    d = re.sub(r'\*\*|\\-|\\', '', d)
    d = re.sub(r'\[([^\]]+)\]\([^)]+\)', r'\1', d)
    d = re.sub(r'\s+', ' ', d).strip()
    return d[:420] + ('…' if len(d) > 420 else '')


if __name__ == '__main__':
    main()
