# CVMA 50-2 Website - build notes
Updated: 2026-12-02 3:10 PM ET
Goal: Chapter website for CVMA Delaware Chapter 50-2 at https://www.cvma50-2.org

## Setup (all done, working)
- Repo: github.com/brockjwilley-dev/cvma50-2.org (public, branch `main`). Plain HTML/CSS, no build step.
- Hosting: GitHub Pages from `main` / root, custom domain www.cvma50-2.org, HTTPS enforced, domain verified on the account.
- DNS (Squarespace): 4 A records @ -> 185.199.108-111.153, CNAME www -> brockjwilley-dev.github.io, GitHub verify TXT. Google Workspace MX/SPF/DKIM untouched.
- Claude GitHub access: Claude app installed on brockjwilley-dev; Brock-RCG is a collaborator. In a new chat: add_repo brockjwilley-dev/cvma50-2.org (push), then clone.
- Workflow rule: show files + change + commit/PR text first; after Brock says go, commit, open PR, merge, pull main. Commit as Brock Willey <brockjwilley-dev@users.noreply.github.com>.
- Contact form: Web3Forms (key in contact.html), delivers to the chapter Google Group. Public email shown: cvma50-2@cvma50-2.org.
- Events calendar: chapter Google Calendar embedded in events.html (Month/Week/List buttons; phones default to List).
- Zeffy: Poker Chips donation form + chapter shop embedded on support.html. Member-only campaigns (back patches, LRRP, memberships) deliberately NOT on the site.
- Logo: Chapter 50-2 ODL (50-2 in spade + yellow ®) in assets/img/logo-odl-50-2.png, logo.png, favicon. Licensed under National Bylaws 2.04(a). Footer has "Vets Helping Vets" banner.
- Stylesheet link is versioned (style.css?v=9). Bump the number on every CSS change.
- Preview artifact (private): "CVMA Chapter 50-2 - Site Preview" on claude.ai.

## Phase plan
- [x] 1. Site live on GitHub Pages + domain + HTTPS
- [x] 2. Pages: Home, About, Events, Support & Store (incl. Sponsors), Veteran Resources, Contact/Apply, Join, Gallery
- [x] 3. Phase 1 polish: 1440px layout, Oswald + Source Sans, home redesign, 7-item menu, placeholders removed (PR #10)
- [x] 4. Phase 2 photos: 4 photos from Brock's Google Photos (PR #11)
- [ ] 5. Content still coming from Nano / officers  <- next
- [ ] 6. Officer update after Dec 12 election

## Content decisions (keep these)
- Area wording: "supporting veterans in Kent and Sussex County, Delaware" only. No "serving/territory" language. Maryland appears only on Resources under "Surrounding Areas: Maryland".
- No member counts or chapter finances on the site (501(c)(19) 75% concern, per Secretary Nano).
- Meeting day/time/location stay internal (members use GroupMe). Site says members get details directly.
- Officers on About (with @cvma50-2.org emails): Commander Nick "Gov" Acord; Secretary Ed "Nano" Nanola; Staff: PRO Mark "Negotiator" Belfiore, Chaplain Harry "Rawhide" Smith, Quartermaster John "Papa Smurf" Mears, Webmaster Brock "Kill Switch" Willey, Auxiliary Liaison MJ "Moxie" Belfiore. XO, Treasurer, Sergeant at Arms: posted after the Dec 12, 2026 election.
- Sponsors: Viking Bags (name shown above logo, rel="sponsored"). No sponsor tiers. Veterans Golfer Association: on hold until chapter decides.
- 2027 events: Poker Run Sat Apr 24, 2027 at Revelation Brewery (flyer pending State Rep approval; no prize amounts yet), June Aux food drive, Aug Veteran Suicide Memorial Ride, Oct food drive, Nov Friendsgiving, Dec Christmas party.
- Photos: resize to 1600px, strip EXIF/GPS, blur house numbers/plates/private details. Captions by event; no names of veterans helped.
- External links (VA, National, sponsors) open new tab; Zeffy fallback links open same tab.

## Open items
- Facebook page link: Brock doesn't have FB; ask Mark (PRO) or Nano for Share -> Copy link.
- Zeffy: LRRP patch page shows in public Google results; check Zeffy for an unlisted/private setting on member-only campaigns.
- Nano email (sent): asked for photos, logo/sponsor details, contact routing, social links, calendar editors, chapter history.
- Optional: "Website Photos" folder in the chapter shared Drive so officers can drop photos.
- Optional: AAAA records for apex IPv6; DMARC TXT record for chapter email.
- Brock's Downloads still has the 4 original photo files (can be deleted).

## Next step
- Wait for Nano's reply / new photos or the Facebook link. Then make a PR (preview first, then commit on approval).
- After Dec 12: add XO, Treasurer, SAA cards in about.html (Command group) and remove the "posted after the election" note.

Resume prompt: "Resume the CVMA 50-2 website from BUILD-NOTES.md. Attach brockjwilley-dev/cvma50-2.org and start with the next step."
