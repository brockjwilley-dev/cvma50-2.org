# CVMA 50-2 Website - build notes
Updated: 2026-12-04 11:40 AM ET
Goal: Chapter website for CVMA Delaware Chapter 50-2 at https://www.cvma50-2.org, with a members-only area.

## Setup (all done, working)
- Repo: github.com/brockjwilley-dev/cvma50-2.org (public, branch `main`). Plain HTML/CSS + Cloudflare Pages Functions in /functions. No build step.
- Hosting: Cloudflare Pages project `cvma50-2` (account killswitch@cvma50-2.org), auto-deploys on every merge to `main`. Test address cvma50-2.pages.dev.
- Domain: registered at Squarespace, nameservers moved to Cloudflare (venus/archer.ns.cloudflare.com). www.cvma50-2.org and cvma50-2.org are Pages custom domains (CNAME -> cvma50-2.pages.dev, proxied). Google Workspace MX/SPF/DKIM records kept, DNS only.
- GitHub Pages is no longer serving the site (DNS moved). CNAME file in repo is leftover.
- Claude GitHub access: Claude app installed on brockjwilley-dev; Brock-RCG is a collaborator with Write (re-added Dec 4 after it dropped to read). In a new chat: add_repo brockjwilley-dev/cvma50-2.org (push), then clone.
- Workflow rule: show files + change + commit/PR text first; after Brock says go, commit, open PR, merge, pull main. Commit as Brock Willey <brockjwilley-dev@users.noreply.github.com>.
- Contact form + member access requests: Web3Forms (key in contact.html / member-access.html), delivers to the chapter Google Group. Public email: cvma50-2@cvma50-2.org.
- Public events calendar: chapter Google Calendar embedded in events.html.
- Zeffy: Poker Chips form + shop embedded on support.html. Member-only campaigns (back patches, LRRP, memberships) are linked only on /members.
- Logo: Chapter 50-2 ODL, licensed under National Bylaws 2.04(a). Footer "Vets Helping Vets" banner.
- Stylesheet link is versioned (style.css?v=10). Bump on every CSS change.
- functions/_middleware.js returns 404 for /.github, /functions, README.md.

## Members area (Phase 3, done Dec 4)
- /members/ (noindex): live upcoming meetings, member-only Zeffy links, GroupMe/email/National cards, sign out.
- functions/members/api/calendar.js: reads the PRIVATE member Google Calendar via the secret iCal address stored as Pages secret `MEMBER_CAL_ICS` (Brock pasted it; never put it in chat or the repo). Verifies the Cloudflare Access JWT (Cf-Access-Jwt-Assertion header or CF_Authorization cookie) against https://throbbing-grass-1dc6.cloudflareaccess.com/cdn-cgi/access/certs. Supports RRULE (daily/weekly/monthly incl. 3SA/yearly), EXDATE, moved instances, all-day. 5-min cache.
- Cloudflare Zero Trust (free, team throbbing-grass-1dc6): Access app "CVMA 50-2 Members" protects cvma50-2.org/members*, www.cvma50-2.org/members*, cvma50-2.pages.dev/members*, *.cvma50-2.pages.dev/members*. Login = One-time PIN only (emailed code), instant auth on, session 1 month.
- Reusable policy "Chapter 50-2 Members": Allow emails ending @cvma50-2.org + 3 personal member emails taken from the Nov 13 Zeffy export (see the policy in Cloudflare; never list member emails in this public repo). Add new member emails in the policy.
- /member-access.html: public request form (name, road name, email, phone, membership type). Officer checks against the phone roster, then adds the email to the policy.
- Member calendar content: imported from cvma50-2-member-meetings.ics on Dec 4 - general meeting 3rd Saturday monthly 12:00-2:00 PM at Seaford VFW, 9767 Middleford Rd, Seaford DE (from Jan 16, 2027; Decembers 2027-31 excluded and added as 2nd-Saturday events), Slower Lower Poker Run Apr 24, 2027.
- PRs this phase: #13 members area, #14 message fix, #15 request page, #16 Access JWT check.

## Phase plan
- [x] 1. Site live + domain + HTTPS
- [x] 2. Public pages, polish, photos (PRs up to #11)
- [x] 3. Move to Cloudflare + member login + private meeting calendar (PRs #13-16)
- [ ] 4. Calendar/content fixes + Cloudflare cleanup  <- next
- [ ] 5. Collaboration behind the login (member docs/links, announcements)
- [ ] 6. Google Workspace cost cut (CEB decision)
- [ ] 7. Officer update after the December election

## Content decisions (keep these)
- Area wording: "supporting veterans in Kent and Sussex County, Delaware" only. Maryland only on Resources under "Surrounding Areas: Maryland".
- No member counts or chapter finances on the site (501(c)(19) 75% concern, per Secretary Nano).
- Meeting day/time/location only on /members (behind login), never on public pages.
- Never publish the chapter mailing address from the minutes (a home address).
- Officers on About: Commander Nick "Gov" Acord; Secretary Ed "Nano" Nanola; Staff: PRO Mark "Negotiator" Belfiore, Chaplain Harry "Rawhide" Smith, Quartermaster John "Papa Smurf" Mears, Webmaster Brock "Kill Switch" Willey, Auxiliary Liaison MJ "Moxie" Belfiore. XO, Treasurer, SAA posted after the December election.
- Sponsors: Viking Bags. No tiers. Veterans Golfer Association on hold.
- 2027 events: Poker Run Sat Apr 24, 2027 at Revelation Brewery, June Aux food drive, Aug Veteran Suicide Memorial Ride, Oct food drive, Nov Friendsgiving, Dec Christmas party.
- Photos: 1600px, strip EXIF/GPS, blur house numbers/plates. No names of veterans helped.

## Open items
- Dec 2026 calendar: Dec 12 is the Christmas party, not a meeting. Dec meeting is Dec 19 (per Dec agenda closing slide). Brock to rename the Dec 12 event and add Dec 19 meeting in the member calendar. Confirm whether future Decembers follow the same pattern (party 2nd Sat, meeting 3rd Sat) - if so, delete the 2027-31 December events and the EXDATEs.
- Confirm cvma50-2.org (bare domain) shows Active in Pages > Custom domains.
- Cleanup: remove CNAME file; turn off GitHub Pages in repo settings; delete _github-pages-challenge TXT; add DMARC TXT.
- Collect member emails via GroupMe + /member-access; add to the Access policy.
- Facebook page link: ask Mark (PRO) or Nano.
- Zeffy: LRRP page shows in public Google results; check for an unlisted setting.
- Waiting on Nano: photos, chapter history, calendar editors.
- Workspace: currently $140/mo for 10 users. Recommendation for CEB: Business Starter ($7/user/mo annual) for officers only; members use personal email + this site.

## Next step
- Phase 4: fix the December events, verify bare domain, cleanup PR (CNAME removal) after Brock approves.

Resume prompt: "Resume the CVMA 50-2 website from BUILD-NOTES.md. Attach brockjwilley-dev/cvma50-2.org and start with the next step."
