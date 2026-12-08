"""Hourly refresh of networkingstack.com/atlanta.

Takes the collector's current events, a wider search pull (pull.py, twice a day) and the Muse Instagram sheet, cleans them, rebuilds the page,
and pushes to GitHub (GitHub Pages serves it). Only pushes when something changed.

usage: python pipeline/run_site.py <collector events_current.jsonl> [days ahead, default 7]
Run from the repo root. Writes a log line per step to logs/run_site.log.
"""
import json, os, subprocess, sys, time
from datetime import datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = sys.argv[1]
DAYS = int(sys.argv[2]) if len(sys.argv) > 2 else 7
PY = sys.executable
ET = timezone(timedelta(hours=-5))
LOG = ROOT / 'logs' / 'run_site.log'
LOG.parent.mkdir(exist_ok=True)


def log(msg):
    line = f'{datetime.now(ET):%Y-%m-%d %H:%M} {msg}'
    print(line, flush=True)
    with open(LOG, 'a', encoding='utf-8') as f:
        f.write(line + '\n')


def run(*args, check=True, timeout=1200):
    env = dict(os.environ, PYTHONUTF8='1', PYTHONIOENCODING='utf-8')
    p = subprocess.run(list(args), cwd=ROOT, capture_output=True, text=True, encoding='utf-8', errors='replace', timeout=timeout, env=env)
    out = (p.stdout + p.stderr).strip().splitlines()
    if out:
        log('  ' + out[-1][:300])
    if check and p.returncode != 0:
        raise RuntimeError(f'{args[1] if len(args) > 1 else args[0]} failed: {(p.stderr or p.stdout)[-500:]}')
    return p


today = datetime.now(ET).date()
D0, D1 = today.isoformat(), (today + timedelta(days=DAYS - 1)).isoformat()
log(f'start {D0} to {D1}')
try:
    # the VPS is a build box: start every run from exactly what is on GitHub (picks up code changes too)
    run('git', 'fetch', '--quiet')
    run('git', 'reset', '--hard', '--quiet', 'origin/main')
    ig = run(PY, 'pipeline/ig_sheet.py', 'pipeline/ig.txt', D0, D1)
    ig_ok = 'could not read' not in (ig.stdout or '')
    # wider search than the collector (more keywords, towns and Luma host calendars): twice a day is enough
    wide = ROOT / 'logs' / 'pull_latest.jsonl'
    if not wide.exists() or time.time() - wide.stat().st_mtime > 7 * 3600:
        pr = run(PY, 'pipeline/pull.py', D0, D1, str(wide), check=False, timeout=2400)
        (ROOT / 'logs' / 'pull.log').write_text((pr.stdout or '') + (pr.stderr or ''), encoding='utf-8')
        wide_summary = ((pr.stdout or '').strip().splitlines() or [''])[-1]
    else:
        wide_summary = 'not run this hour'
    merged = ROOT / 'logs' / 'merged.jsonl'
    seen, n = set(), {'collector': 0, 'wide pull': 0}
    with open(merged, 'w', encoding='utf-8') as out:
        for label, f in (('collector', Path(SRC)), ('wide pull', wide)):
            if not f.exists():
                continue
            for line in open(f, encoding='utf-8'):
                try:
                    r = json.loads(line)
                except ValueError:
                    continue
                k = (r.get('platform'), r.get('platform_id'))
                if k in seen:
                    continue
                seen.add(k); n[label] += 1
                out.write(line if line.endswith('\n') else line + '\n')
    log(f'  sources: {n}')
    SRC_ALL = str(merged)
    run(PY, 'pipeline/clean.py', SRC_ALL, 'pipeline/ig.txt', 'data/atlanta-events.json', D0, D1)
    # new venues without coordinates: look them up (cached), then clean again so drive times show
    g = run(PY, 'pipeline/geocode.py', 'data/atlanta-events.json', 'data/geocache.json', check=False, timeout=900)
    if 'ok ' in (g.stdout or ''):
        run(PY, 'pipeline/clean.py', SRC_ALL, 'pipeline/ig.txt', 'data/atlanta-events.json', D0, D1)
    # how many went last time: once a day is plenty
    h = ROOT / 'data' / 'history.json'
    if not h.exists() or time.time() - h.stat().st_mtime > 20 * 3600:
        run(PY, 'pipeline/history.py', 'data/atlanta-events.json', 'data/history.json', check=False, timeout=1500)
        run(PY, 'pipeline/clean.py', SRC_ALL, 'pipeline/ig.txt', 'data/atlanta-events.json', D0, D1)
    # a small public status file, so the main chat can see how the builder is doing from the repo
    ev = json.loads((ROOT / 'data' / 'atlanta-events.json').read_text(encoding='utf-8'))['events']
    per_day, per_src = {}, {}
    for e in ev:
        per_day[e['start'][:10]] = per_day.get(e['start'][:10], 0) + 1
        for pl in {x['platform'] for x in e['sources']}:
            per_src[pl] = per_src.get(pl, 0) + 1
    igl = (ROOT / 'pipeline' / 'ig.txt').read_text(encoding='utf-8').strip().splitlines()
    (ROOT / 'data' / 'builder_status.json').write_text(json.dumps({
        'at': datetime.now(ET).isoformat(timespec='minutes'), 'window': [D0, D1], 'inputs': n,
        'wide_pull': wide_summary, 'instagram_rows': len(igl), 'instagram_sheet_read': ig_ok,
        'rooms': len(ev), 'rooms_per_day': dict(sorted(per_day.items())), 'rooms_listed_on': per_src}, indent=1), encoding='utf-8')
    run(PY, 'pipeline/build.py')
    if not run('git', 'status', '--porcelain', check=False).stdout.strip():
        log('no changes')
        sys.exit(0)
    run('git', 'add', '-A')
    run('git', 'commit', '-q', '-m', f'Hourly refresh {datetime.now(ET):%b %d %I:%M %p}')
    run('git', 'push', '-q')
    log('pushed')
except Exception as ex:
    log(f'FAILED: {ex}')
    sys.exit(1)
