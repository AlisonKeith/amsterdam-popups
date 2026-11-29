# Weekly edition checklist (Sundays)

Use this every Sunday when building and publishing the weekly edition of [amsterdampopups.com](https://www.amsterdampopups.com/). Times are Europe/Amsterdam. Publish to `main` only after Alison's yes. After the edition is live, send Leo a one-line summary without waiting for her (only the publish ask still goes to Alison).

The site work lives on a dated branch (for example `update-2026-11-30`); the bank and this checklist live on `scan-bank`. Never push `scan-bank` to `main`.

---

## 1. Bank and intake

- [ ] Check the "Know a pop-up?" tip inbox (Formspree). Verify spotter tips independently on the organiser's own page; organiser submissions still need a real venue, temporary listing, and accurate details.
- [ ] Roll the bank in `BANK.md` forward: drop events whose last day has passed, promote next week's verified events into the edition, and recheck anything marked `needs recheck` or whose source has changed.
- [ ] Recheck any staged card that was flagged before publish (line-up, tickets, address, hours, sold-out). Sold-out events stay out.

## 2. This week's data (`index.html`)

- [ ] New week at the top of `WEEKS` (Monday date as `id`, EN and NL labels).
- [ ] This week's events at the top of `EVENTS`, tagged with that week. Regular series show only this week's date in `days[]`; later dates stay in the bank.
- [ ] Each card is bilingual (EN/NL), has a real address, pin, organiser `url`, and `org` when the organiser is named. Never name The Excellence Office or Amsterdam Pop-ups as organiser.
- [ ] Images: Commons (or official press-kit with clear terms) only. Instagram/TikTok only when linked from the organiser's own site. No organiser scrapes.
- [ ] Christmas-page events have `season:"christmas"` and the event's own week (so they are date-gated off this-week until that week). NYE events have `season:"nye"`.
- [ ] Date gate: on Sunday, once the new edition is published, the homepage and the Unmissable pages switch to next Monday's week; Mon–Sat stay on the calendar week. `?date=` still previews a specific day. Do not rely on `?date=` for live checks.

## 3. Unmissable top 5 (EN `/unmissable/`, NL `/nl/onmisbaar/`)

- [ ] `TOP5_BY_WEEK` has five picks for the new week (unusual places or special one-offs). Review the picks with Alison before they go live.
- [ ] Each pick has a licensed image in `TOP5_MEDIA` (Commons or official press-kit), a visible credit, and alt text. Organiser Instagram/TikTok only from their own site.
- [ ] `og-unmissable.jpg` (and any updated unmissable images) is current for this week's set.
- [ ] After the build, both language pages show the same week as the homepage, including on Sunday.

## 4. Build

Run from the site worktree (never edit `nl/` by hand; the build copies `index.html`):

    node tools/build-static.js

- [ ] `this-week.html` and `nl/deze-week.html` list this week's events (and the count in the footer line).
- [ ] Category pages rebuilt (EN slugs and `/nl/<slug>/`). A category with 0 events this week keeps a "nothing this week" page, marked noindex, and is left out of the sitemap, `llms.txt` and footer. A new category needs EN/NL slugs and intros in `CAT_PAGES`.
- [ ] Season and landing pages: `/christmas/` and `/nl/kerst/`; `/new-years-eve/` and `/nl/oud-en-nieuw/`; `/oliebollen/` and `/nl/oliebollen/`; Sinterklaas pages until 5 December (`/sinterklaas/`, `/nl/sinterklaas/`). After 5 Dec, add `sinterklaas` to `NO_PAGE` and rebuild so the folders, sitemap, `llms.txt` and footer drop it.
- [ ] Holiday nav and house-promo banners still match the season (`HOLIDAY_CURRENT` / promo rules in `index.html`).
- [ ] `sitemap.xml` and `llms.txt` rewritten; lastmod and event counts look right. About and privacy pages only if something actually changed (GA/consent still come from `index.html`).
- [ ] Site-wide OG image (`og-image.png`) and per-page social/hreflang tags still consistent.

## 5. Category coverage

Run (week id is the Monday; point at the site `index.html`):

    node tools/category-counts.js 2026-11-30 /path/to/index.html

- [ ] Read the counts for all 20 categories. Flag any with **0** or **fewer than 3** events this week. Empty is sometimes fine (e.g. Business & Networking this week); treat it as a scan gap to close in later editions, not a reason to invent listings.
- [ ] After publish, spot-check the live category pages for those weak categories.

## 6. Local checks (before asking to publish)

Preview at `http://127.0.0.1:<port>` with `?date=<Monday>&notrack=1` and, on Sunday, also with no `?date=` (real Amsterdam date). Count visible cards, not raw HTML. Pin totals are Leaflet markers plus `.pin-badge` sums.

- [ ] Homepage EN and NL: this week's count, cards = pins, week label correct (Sunday switch if the new edition is published).
- [ ] `this-week.html` and `nl/deze-week.html` match that count (ended events may hide only when `data-end` is before today).
- [ ] Unmissable EN and NL: 5 cards for this week (or the honest empty state if that week's picks are not published).
- [ ] Christmas/kerst and NYE pages: expected counts; maps lazy-load — scroll `#map` into view before counting pins.
- [ ] Archive EN and NL: an event appears only after its last day has passed, at midnight Amsterdam time. Upcoming and current events (including this week and later weeks) never appear there. On Sunday, events that end today are not yet archived; they are on Monday.

## 7. Publish and live checks

- [ ] Alison has said yes to publish. Commit as Alison Keith `<alisonkeith@theexcellenceoffice.com>`. Do not push earlier.
- [ ] Push the site with the ancestor-check command from the edition worktree. If the check fails, stop, rebase onto `origin/main`, retest, then push. Do not force-push `main`.
- [ ] Wait for the GitHub Pages build (`gh run list -R AlisonKeith/amsterdam-popups -L 1`) to succeed on the pushed commit.
- [ ] Live checks with a cache-busting query string and **no `?date=` param**:
  - [ ] EN and NL homepage: expected this-week count and week label (on Sunday, the new week).
  - [ ] EN and NL Unmissable: 5 cards, same week as the homepage.
  - [ ] EN `/this-week.html` and NL `/nl/deze-week.html`.
  - [ ] Christmas/kerst (and NYE, oliebollen, Sinterklaas if still in season).
  - [ ] Archive: no current or upcoming events.
  - [ ] Spot-check sitemap and one or two OG/social previews.
- [ ] If a live page is blank or on the wrong week, fix, retest, and push (same ancestor-check). The Unmissable page must use the same Sunday week switch as the homepage.

## 8. After it is live

- [ ] Send Leo a one-line note on the new edition (week dates, live counts, anything odd). Do not wait for Alison.
- [ ] Push `scan-bank` to `origin/scan-bank` (not `main`) if the bank, scan list or this checklist changed.

---

## Standing rules (don't skip)

- Verify every listing on the organiser's own page. Ticket-shop prices only from the shop; don't invent times from JSON-LD when the visible page disagrees.
- New scan sources join `SCAN-LIST.md` only after Alison's yes. Don't auto-add a new weekly/recurring series without a yes.
- Visitor-facing blurbs only; no "when we checked."
- Accessibility: keep week labels, live regions, skip links, unmissable credits and image alt text intact.
- The value of the site is the verification: real venue, genuinely temporary, right dates and address.

