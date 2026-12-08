"""Read the Muse Instagram events sheet and write pipeline/ig.txt for clean.py.

The sheet must be shared as "Anyone with the link can view" (no sign-in on the VPS).
If the sheet can't be read, ig.txt is left as it was and the run carries on.

usage: python ig_sheet.py pipeline/ig.txt 2026-12-08 2026-12-14
"""
import csv, io, sys
import requests

SHEET = '1blGR_HPLxn-8uGFEj81MxE_5OFRegt9GDruZqhH1GzA'
OUT, D0, D1 = sys.argv[1], sys.argv[2], sys.argv[3]
URL = f'https://docs.google.com/spreadsheets/d/{SHEET}/gviz/tq?tqx=out:csv&headers=1'

r = requests.get(URL, timeout=60)
if r.status_code != 200 or r.text.lstrip().startswith('<'):
    print(f'ig_sheet: could not read the sheet (HTTP {r.status_code}); is it shared as anyone-with-link viewer? keeping old ig.txt')
    sys.exit(0)
rows = list(csv.DictReader(io.StringIO(r.text)))


def col(row, start):
    for k, v in row.items():
        if (k or '').strip().lower().startswith(start):
            return (v or '').strip()
    return ''


ORDER = ['account', 'post link', 'event name', 'event date', 'start', 'end', 'repeats', 'venue', 'address', 'cost', 'type',
         'registration', 'parking', 'how sure']
lines = []
for row in rows:
    d = col(row, 'event date')
    if not (D0 <= d <= D1) or col(row, 'type').lower() == 'other' or col(row, 'event name').upper().startswith('CANCELLED'):
        continue
    vals = [' '.join(col(row, c).replace('¦', '|').split()) or 'not shown' for c in ORDER]
    vals[4] = col(row, 'start')  # an empty start time stays empty
    lines.append(' ¦ '.join(vals))
open(OUT, 'w', encoding='utf-8').write('\n'.join(lines) + ('\n' if lines else ''))
print(f'ig_sheet: {len(lines)} Instagram rooms between {D0} and {D1} (sheet has {len(rows)} rows)')
