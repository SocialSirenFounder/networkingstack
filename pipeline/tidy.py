"""Listing cleanup shared by clean.py (every hourly build) and by a one-off run on a built events file.

- pick_kind: decide the kind of room from the title first; the description only fills in when the title says nothing,
  and then only with strict words, so "tech" or "AI" in a bar's blurb no longer files a market under Startups.
- drop_reason: listings that are not rooms to meet people in metro Atlanta (another city in the title, Santa visits,
  venue holiday markets, get-rich pitches).
- dedupe: the same event posted twice (for example once on Eventbrite and once on Instagram) becomes one row.

Run on a built file:  python pipeline/tidy.py data/atlanta-events.json
"""
import json, re, sys
from datetime import datetime
from difflib import SequenceMatcher

TITLE_KINDS = [
    ('singles', r"speed dating|singles|\bdating\b|date night|matchmak|one-on-one date"),
    ('games', r"trivia|game night|game show|game day|bingo|poker|chess|karaoke|board ?gam|gaming|quiz|ttrpg|dungeons|d&d|puzzle"),
    ('startup', r"startup|start-up|founder|investor|pitch|venture|\bvc\b|angel|fundrais|demo day|\bai\b|tech\b|techies|hackathon|neurips|saas"),
    ('realestate', r"real estate|realtor|\brei\b|multifamily|landlord|mortgage|commercial real|property (management|investors?)|\bgar\b|wholesal|short sales|capital stack"),
    ('business', r"network|business|chamber|bni|professional|mixer|ceo|leaders|leadership|marketing|sales|women in|entrepreneur|"
                 r"accountants|attorneys|lawyers|engineers|executives|career|industry|association|alumni|private market|go-to-market"),
    ('social', r"social|party|brunch|run club|\brun\b|walk|hike|salsa|bachata|dance|watch party|happy hour|yappy|reggae|"
               r"cabaret|holiday|supper club|dinner club|after dark|vibes|celebration|potluck|book (club|discussion)|book club|"
               r"volunteer|pottery|craft|market|meetup|coffee|friends|community|gathering|hang|picnic|tasting|crawl|"
               r"christmas|friendsgiving|gift exchange|newcomers"),
]
# words in a description strong enough to set the kind when the title is silent
SINGLES_DESC = r"speed dating|singles night|for singles|singles (mixer|event|party|social)|single professionals|get .{0,12}single|single,? (&|and) ready"
DESC_KINDS = [
    ('singles', SINGLES_DESC),
    ('startup', r"startup|founders|investors|pitch (night|competition)|venture capital|demo day"),
    ('realestate', r"real estate investors|realtors|multifamily"),
    ('business', r"networking|business owners|professionals|chamber of commerce"),
]

OUT_OF_AREA = re.compile(r"^\s*(jersey city|new york|nyc|brooklyn|manhattan|chicago|austin|dallas|houston|miami|orlando|tampa|"
                         r"charlotte|nashville|boston|san francisco|sf|los angeles|la|seattle|denver|washington,? dc|dc|"
                         r"philadelphia|birmingham|chattanooga|savannah|raleigh|new orleans|london|toronto)\b\s*[·|:-]", re.I)
OUT_OF_AREA_ANY = re.compile(r"\b(jersey city|new york city|san francisco|los angeles)\b", re.I)
KIDS = re.compile(r"\bsanta (visit|photos?|pictures?|claus visit)|visit(s)? with santa|with santa|meet santa|santa ?&|alpine elf|"
                  r"breakfast with|kids'? (craft|class|camp)|toddler|story ?time|family (fun|day)|letters to santa", re.I)
MARKET = re.compile(r"holiday market|christmas market|makers'? market|handmade market|craft (fair|market)|artisan market|"
                    r"vendor market|pop-?up market|jolly market|social market", re.I)
CLASS = re.compile(r"\b\d+[- ]?hour ce\b|\bce (credit|hours?|class)|grec ?#|satisfies grec|continuing education", re.I)
PREFIX = re.compile(r"^\s*([A-Za-z][A-Za-z .]{1,24}?)\s*·\s")
GA_PLACES = {c.strip() for c in """atlanta, atl, decatur, sandy springs, dunwoody, roswell, alpharetta, marietta, kennesaw, woodstock, duluth,
lawrenceville, smyrna, brookhaven, chamblee, doraville, tucker, norcross, peachtree corners, johns creek, milton, cumming, suwanee, buford,
snellville, lilburn, stone mountain, east point, college park, fairburn, mableton, austell, acworth, canton, cartersville, vinings,
stockbridge, mcdonough, jonesboro, conyers, covington, peachtree city, newnan, douglasville, midtown, buckhead, downtown, west midtown,
old fourth ward, inman park, east atlanta, kirkwood, grant park, westside, beltline, gwinnett, cobb, dekalb, fulton, north atlanta,
alpharetta roswell, georgia, ga""".replace(chr(10), ' ').split(',')}
PITCH = re.compile(r"rat race|cash ?flow (club|game)|passive income|financial freedom|quit your (job|9)|six[- ]figure|"
                   r"6[- ]figure|make money (online|from home)|side hustle secrets", re.I)


def pick_kind(title, desc='', fallback='business'):
    if re.search(TITLE_KINDS[0][1], title or '', re.I) or re.search(SINGLES_DESC, (desc or '')[:400], re.I):
        return 'singles'
    for k, pat in TITLE_KINDS:
        if re.search(pat, title or '', re.I):
            return k
    for k, pat in DESC_KINDS:
        if re.search(pat, (desc or '')[:300], re.I):
            return k
    return fallback


def drop_reason(e):
    t = e.get('title') or ''
    plats = {s.get('platform') for s in e.get('sources', [])}
    group_run = bool(plats & {'Meetup', 'Luma'})  # a group going together is still a room, even to a market
    if OUT_OF_AREA.search(t) or (OUT_OF_AREA_ANY.search(t) and not re.search(r'atlanta|\batl\b', t, re.I)):
        return 'out of area'
    m = PREFIX.match(t)
    if m and not e.get('lat') and m.group(1).strip().lower() not in GA_PLACES and not re.search(r'atlanta|\batl\b', t, re.I):
        return 'out of area'
    if CLASS.search(t) or CLASS.search((e.get('desc') or '')[:200]):
        return 'class for credit'
    if KIDS.search(t):
        return 'kids or Santa'
    if MARKET.search(t) and not group_run:
        return 'venue market'
    if PITCH.search(t) or PITCH.search((e.get('desc') or '')[:200]):
        return 'sales pitch'
    return None


def _norm(s):
    return re.sub(r'[^a-z0-9 ]', ' ', (s or '').lower())


_STOP = {'the', 'and', 'in', 'at', 'of', 'a', 'for', 'atlanta', 'atl', 'with', 'to', 'by', 'on', 'night', 'event', 'ga', 'edition', '2026', '2027',
         'trivia', 'christmas', 'holiday', 'holidays', 'social', 'meetup', 'mixer', 'party', 'happy', 'hour', 'networking', 'mingle',
         'coffee', 'game', 'games', 'team', 'last', 'annual', 'december', 'monthly', 'weekly', 'club', 'new', 'year', 'end'}
_VSTOP = {'the', 'and', 'bar', 'grill', 'restaurant', 'brewing', 'brewery', 'cafe', 'lounge', 'pub', 'atlanta', 'atl', 'tavern', 'kitchen', 'house', 'co', 'usa'}


def _vwords(e):
    return {w.rstrip('s') for w in _norm((e.get('venue') or '') + ' ' + (e.get('address') or '')).split() if len(w) > 2 and w not in _VSTOP}


def _words(t):
    return {w for w in _norm(t).split() if len(w) > 2 and w not in _STOP}


def _near(a, b):
    if a.get('lat') and b.get('lat'):
        return abs(a['lat'] - b['lat']) < 0.01 and abs(a['lng'] - b['lng']) < 0.01  # about 1 km
    return True  # one side has no place: let the title decide


def same_event(a, b):
    if a['start'][:10] != b['start'][:10]:
        return False
    da = abs((datetime.fromisoformat(a['start']) - datetime.fromisoformat(b['start'])).total_seconds())
    if da > 1800 or not _near(a, b):
        return False
    va, vb = _vwords(a), _vwords(b)
    if va and vb and not (va & vb) and not (a.get('lat') and b.get('lat')):
        return False  # two named places that share nothing, and no map points to settle it
    wa, wb = _words(a['title']), _words(b['title'])
    if not wa or not wb:
        return False
    overlap = len(wa & wb) / min(len(wa), len(wb))
    return overlap >= 0.75 or SequenceMatcher(None, _norm(a['title']), _norm(b['title'])).ratio() > 0.85


def _rank(e):
    # keep the row people can actually sign up through, with the most detail
    pref = {'Luma': 0, 'Meetup': 1, 'Eventbrite': 2, 'their site': 3, 'Instagram': 4}
    return (pref.get(e['signup']['platform'], 5), -len(e.get('desc') or ''))


def dedupe(events):
    out = []
    for e in sorted(events, key=_rank):
        twin = next((k for k in out if same_event(k, e)), None)
        if not twin:
            out.append(e)
            continue
        have = {s['url'] for s in twin['sources']}
        twin['sources'] += [s for s in e['sources'] if s['url'] not in have]
        twin['listings'] = len(twin['sources'])
        for f in ('lat', 'lng', 'parking', 'food', 'drinks', 'cost', 'going'):
            if twin.get(f) in (None, '') and e.get(f) not in (None, ''):
                twin[f] = e[f]
    out.sort(key=lambda e: e['start'])
    return out


def tidy(events, rekind=True):
    kept, dropped = [], {}
    for e in events:
        r = drop_reason(e)
        if r:
            dropped[r] = dropped.get(r, 0) + 1
            continue
        if rekind and e.get('kind') not in ('happyhour',) and not e.get('_override'):
            ig_only = all(s.get('platform') == 'Instagram' for s in e.get('sources', []))
            # Instagram rows keep the type Muse gave them unless the title clearly says singles or games
            if ig_only:
                k = pick_kind(e['title'], '', fallback=e['kind'])
                if k in ('singles', 'games'):
                    e['kind'] = k
            else:
                e['kind'] = pick_kind(e['title'], e.get('desc') or '', fallback='social' if e.get('kind') == 'social' else 'business')
        kept.append(e)
    before = len(kept)
    kept = dedupe(kept)
    dropped['duplicate'] = before - len(kept)
    return kept, dropped


if __name__ == '__main__':
    p = sys.argv[1]
    d = json.load(open(p, encoding='utf-8'))
    d['events'], dropped = tidy(d['events'])
    json.dump(d, open(p, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print('kept', len(d['events']), 'dropped', dropped)
