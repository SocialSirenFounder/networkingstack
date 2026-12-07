# NetworkingStack

Every open room in Atlanta to meet people this week: networking, startup and investor, real estate, singles and social nights, pulled from Eventbrite, Luma, Meetup and Instagram, merged, cleaned and checked.

The site is static. `atlanta/index.html` is a single page with the week's events built in.

## How it's built

1. `pipeline/pull.py START END week.jsonl` pulls the week from Eventbrite, Luma and Meetup.
2. `pipeline/ig.txt` holds the Instagram rows (from the Muse sheet).
3. `pipeline/clean.py week.jsonl pipeline/ig.txt data/atlanta-events.json START END` merges duplicates, drops what doesn't belong, tags each room and flags mismatches.
4. `python pipeline/build.py` writes `atlanta/index.html`.

The VPS collector (`SimplifyOS\Engines\NetworkingStack`) can replace step 1 by feeding `events_current.jsonl` to `clean.py`.

## Preview build notes

- Saved rooms, follows, Notify me and "Did you go?" answers stay on the phone (no accounts yet).
- Sign-up countdowns assume sign-up closes at start time unless the listing says otherwise.
