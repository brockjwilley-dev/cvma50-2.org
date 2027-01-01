# CVMA 50-2 Website - build notes
Updated: 2027-01-01 11:00 AM ET
Goal: Chapter website for CVMA Delaware Chapter 50-2 at https://www.cvma50-2.org, with a members-only area.

## Setup (all done, working)
- Repo: github.com/brockjwilley-dev/cvma50-2.org (public, branch `main`). Plain HTML/CSS + Cloudflare Pages Functions in /functions. No build step.
- Hosting: Cloudflare Pages project `cvma50-2` (account killswitch@cvma50-2.org), auto-deploys on every merge to `main`. Test address cvma50-2.pages.dev.
- Domain: registered at Squarespace, nameservers moved to Cloudflare (venus/archer.ns.cloudflare.com). www.cvma50-2.org and cvma50-2.org are Pages custom domains (CNAME -> cvma50-2.pages.dev, proxied). Google Workspace MX/SPF/DKIM records kept, DNS only.
- GitHub Pages is no longer serving the site (DNS moved). CNAME file removed and README rewritten for Cloudflare in PR #18.
- Claude GitHub access: Claude app installed on brockjwilley-dev; Brock-RCG is a collaborator with Write (re-added Dec 4 after it dropped to read). In a new chat: add_repo brockjwilley-dev/cvma50-2.org (push), then clone.
- Workflow rule: show files + change + commit/PR text first; after Brock says go, commit, open PR, merge, pull main. Commit as Brock Willey <brockjwilley-dev@users.noreply.github.com>.
- Contact form + member access requests: Web3Forms (key in contact.html / member-access.html), delivers to the chapter Google Group. Public email: cvma50-2@cvma50-2.org.
- Public events calendar: chapter Google Calendar embedded in events.html.
- Zeffy: Poker Chips form + shop embedded on support.html. Member-only campaigns (back patches, LRRP, memberships) are linked only on /members.
- Logo: Chapter 50-2 ODL, licensed under National Bylaws 2.04(a). Footer "Vets Helping Vets" banner.
- CVMA National registered marks (from National's "Appendix A - Intellectual Property," 16 Jan 2026, which Brock has a copy of -- it's a registry list, not a usage/style guide): CVMA(R) Reg. 6080146; COMBAT VETERANS MOTORCYCLE ASSOCIATION(R) Reg. 5797011; COMBAT VETS ASSOCIATION(R) Reg. 6085367; AUXILIARY COMBAT VETS(R) Reg. 6436851; SUPPORTER COMBAT VETS(R) Reg. 6481462; plus registered logos FM Logo, Auxiliary Logo, Supporter Logo and "Skully" (the skull emblem). "CVMA" standing alone is itself a registered mark, so marking it with (R) every time it appears (not just the full name) is correct. If "Skully" is ever used as a name in site copy, it needs the mark too. combatvet.us has no public brand/style guide; bylaws and brand rules are members-only (forum/login).
- Stylesheet link is versioned (style.css?v=15). Bump on every CSS change.
- functions/_middleware.js returns 404 for /.github, /functions, README.md.

## Members area (Phase 3, done Dec 4)
- /members/ (noindex): live upcoming meetings, member-only Zeffy links, GroupMe/email/National cards, sign out.
- functions/members/api/calendar.js: reads the PRIVATE member Google Calendar via the secret iCal address stored as Pages secret `MEMBER_CAL_ICS` (Brock pasted it; never put it in chat or the repo). Verifies the Cloudflare Access JWT (Cf-Access-Jwt-Assertion header or CF_Authorization cookie) against https://throbbing-grass-1dc6.cloudflareaccess.com/cdn-cgi/access/certs. Supports RRULE (daily/weekly/monthly incl. 3SA/yearly), EXDATE, moved instances, all-day. 5-min cache.
- Cloudflare Zero Trust (free, team throbbing-grass-1dc6): Access app "CVMA 50-2 Members" protects cvma50-2.org/members*, www.cvma50-2.org/members*, cvma50-2.pages.dev/members*, *.cvma50-2.pages.dev/members*. Login = One-time PIN only (emailed code), instant auth on, session 1 month.
- Reusable policy "Chapter 50-2 Members": Allow emails ending @cvma50-2.org + 3 personal member emails taken from the Nov 13 Zeffy export (see the policy in Cloudflare; never list member emails in this public repo). Add new member emails in the policy.
- (Replaced in 5b) /member-access.html used to be a Web3Forms request; officers added emails to the Access policy.
- Member calendar content: imported from cvma50-2-member-meetings.ics on Dec 4 - general meeting 3rd Saturday monthly 12:00-2:00 PM at Seaford VFW, 9767 Middleford Rd, Seaford DE (from Jan 16, 2027; Decembers 2027-31 excluded and added as 2nd-Saturday events), Slower Lower Poker Run Apr 24, 2027.
- PRs this phase: #13 members area, #14 message fix, #15 request page, #16 Access JWT check.

## Phase 5: announcements + documents (code Dec 6)
- /members shows Announcements (pinned first, newest first, optional "hide after" date) and Documents & Links grouped as Minutes / Bylaws & SOPs / Forms / Links.
- Officers edit both at /members/admin/ (one page, Save button). Editors: Webmaster, Commander, Secretary.
- Storage: Cloudflare KV namespace bound to the Pages project as `MEMBERS_KV` (one JSON record, key `members-content`). Saves record who saved; a stale save gets a "reload" message instead of overwriting.
- Documents stay in Google Drive (share "Anyone with the link", Viewer); only the links live on the site. Never link rosters, phone lists or finances.
- Dec 6 decision (Brock): chapter meeting minutes may be linked as is on /members (members already see the Treasurer report at meetings). Link the whole folder "CVMA 50-2 CHAPTER MEETING MINUTES". Bylaws: use "50-2 approved bylaws.pdf" (May 27, Incorporation folder) until the chapter reviews Load's Dec 4 "CVMA 50-2 Bylaws.pdf". Also post "CVMA DONATION REQUEST LETTER PDF.pdf" under Forms. Keep off: Treasurer ledger/compliance files, bank minutes, Zeffy exports, patch agreements/applications, CEB minutes. Brock sets the Drive sharing and adds the links on /members/admin/.
- Functions: functions/_lib/access.js (shared Access JWT check, used by calendar too), functions/_lib/content.js, functions/members/api/content.js (GET, any member), functions/members/admin/api/content.js (GET/PUT, editors only).
- Editor check (since Phase 5d): site sign-in + email in Pages variable `EDITOR_EMAILS` (comma separated; emails never in this repo) + authenticator-app 2FA. Cloudflare Access is no longer used; `ACCESS_AUD_ADMIN` was unused and has been deleted (confirmed Dec 7: Pages variables are now only `EDITOR_EMAILS`, `MEMBER_CAL_ICS`, `PASSWORD_PEPPER`).
- Done Dec 6: KV `cvma50-2-members` bound as MEMBERS_KV, EDITOR_EMAILS set (3 editors). The Access app/policy used at first were removed in the 5d cutover.
- Setup reference (if it ever needs redoing):
  1. Workers & Pages > KV > create namespace `cvma50-2-members`. Pages project cvma50-2 > Settings > Bindings > add KV binding `MEMBERS_KV` -> that namespace (Production and Preview).
  2. Pages > Settings > Variables and Secrets: add `EDITOR_EMAILS` (the 3 editor emails). Retry the latest deployment so the binding and variable take effect.
  3. (No Access app since 5d; editors use site sign-in + 2FA.)
  4. Test: sign in as an editor, open /members/admin/, post a test announcement, check /members, delete it.

## Member sign-in: site-run passwords (Phase 5b, code Dec 6)
- Replaced the Cloudflare Access email-code login on /members with the site's own accounts. Access now stays ONLY on /members/admin (officers).
- Flow: /member-access.html (name, road name, email, password) -> pending account + Web3Forms email to the Google Group (never the password) -> officer Approves on /members/admin/ -> member signs in at /members/login.
- Sessions: random token in an HttpOnly cookie `cvma_s`, about 180 days, renewed monthly with use. Native form posts with autocomplete so browsers save the password.
- Forgot password: officer clicks Reset password -> one-time temporary password shown once -> member must pick a new one at /members/password. Officers can also Add a member directly (same temp-password flow). Reset/turn off signs the member out everywhere.
- Slowing guessing: 5 wrong passwords per email or 20 per IP -> 15-minute pause; 0.8 s delay on each miss; 5 access requests per IP per hour.
- Storage (MEMBERS_KV): `user:<email>` (PBKDF2-SHA256 hash + salt, never plain passwords), `sess:<sha256 of token>`, `rl:*` counters (auto-expire).
- Pages secret `PASSWORD_PEPPER` (long random string, set once, never change it or every password stops working). Optional `PASSWORD_ITERATIONS` (default 20000; free-plan CPU limit; up to 100000 on a paid Workers plan, re-hashed automatically at next sign-in).
- Code: functions/_lib/auth.js, functions/members/_middleware.js (gate), functions/members/api/auth/{login,logout,register,password}.js, functions/members/api/me.js, functions/members/admin/api/users.js; pages members/login.html, members/password.html.
- Cutover done Dec 6 (PR #21): PASSWORD_PEPPER set + deployment retried; Access app "CVMA 50-2 Members" deleted (only "CVMA 50-2 Editors" remains). Brock created and approved his own account and signed in OK (4 PM). Checked live: /members redirects to /members/login, request endpoint answers (pepper OK), /members/admin still goes to Access.
- No email check on requests (site can't send mail), so officers must confirm the person really asked before approving.
- Cutover (after merge + deploy): 1) add PASSWORD_PEPPER, retry deployment; 2) test request -> approve -> sign in on cvma50-2.pages.dev; 3) delete Access app "CVMA 50-2 Members" (keep "CVMA 50-2 Editors"); 4) Add existing members (the 3 personal emails + @cvma50-2.org users from the old policy) and send each their temp password, or have them request access; 5) delete the old "Chapter 50-2 Members" policy once nobody needs it. ACCESS_AUD is no longer used.

## Calendar subscribe + home-screen app (Phase 5c, Dec 6)
- /members "Add every meeting to your calendar": buttons for iPhone/Mac (webcal://), Google Calendar/Android (calendar.google.com/calendar/render?cid=webcal://...), Outlook.com (addfromweb), Copy link, and "Get a new link".
- Each member gets a private link /cal/<48-hex key>.ics. KV `feed:<key>` -> email; the user record keeps `feed`. functions/_lib/feed.js, functions/members/api/feed.js (GET makes/returns, POST renews), functions/cal/[key].js (passes the Google feed through, strips ATTENDEE/ORGANIZER, names it "CVMA 50-2 Meetings", 404 for unknown or turned-off links).
- Officer Reset password, Turn off and Remove also turn the member's calendar link off (users.js). A member's own password change does not.
- Google Calendar refreshes subscribed calendars slowly (up to about a day); Apple and Outlook are faster.
- Home-screen app: /manifest.webmanifest (start /members/, standalone, skull icons assets/img/icon-192.png, icon-512.png, icon-maskable-512.png on #111214). Member pages link it. /members has "Put 50-2 on your phone": Android/Chrome/Edge get the install prompt; iPhone gets Share -> Add to Home Screen steps (Apple allows no button). Card hides when already opened from the icon.
- iPhone home-screen app keeps its own sign-in, so members sign in once inside it.

## Editor 2FA (Phase 5d, code Dec 6)
- /members/admin no longer uses Cloudflare Access. Editors sign in with their normal site account (same email as in EDITOR_EMAILS), then need a 6-digit authenticator-app code (TOTP: SHA-1, 6 digits, 30 s, one step of clock drift allowed, a code can't be reused).
- First visit to the editor -> /members/2fa: QR code (plus typed setup key and an "open in app" link on phones) -> confirm with a code -> 8 one-time backup codes shown once (Copy / Print). "Remember this device for 30 days" (ticked by default; cookie `cvma_d`, Path=/members). Without it, a code lasts 12 hours on that sign-in.
- /members/2fa when already on: backup codes left, Get new backup codes, Forget this device.
- Lost phone: another editor clicks "Reset 2FA" on that editor's row in Member Accounts (can't reset your own). That ends their backup codes, remembered devices and 2FA'd sessions; they set it up again on their next visit. Confirm it's really them first (anyone with their password could enrol after a reset).
- 5 wrong codes per account -> 15-minute pause. Members' own sign-in stays password only.
- Storage (MEMBERS_KV): on the user record `totp` (secret AES-GCM encrypted with a key from PASSWORD_PEPPER), `totpPending` (20 min), `backup` (hashed), `tv` (bumped on reset); `dev:<sha256>` remembered devices; session gets `mfa`.
- Code: functions/_lib/totp.js, functions/members/admin/_middleware.js (editor + 2FA gate), functions/members/api/2fa.js, members/2fa.html, assets/js/qrcode.js (qrcode-generator 1.4.4, MIT, vendored). access.js now only has isEditor + json.
- Tested locally with Wrangler (34 checks: gate, setup, replay, backup codes, remember device, reset, rate limit) before the PR.
- Cutover done Dec 6 (PR #25): Access app "CVMA 50-2 Editors" and policy "Chapter 50-2 Editors" deleted, EDITOR_EMAILS back to the 3 editors, Brock's killswitch@cvma50-2.org account has 2FA on (a one-off typo .com account was used once to approve it). A signed-in non-editor sent to /members/?e=editor now sees an "editors only" notice (PR #26).
- Still open: Gov and Nano need site accounts (email must match EDITOR_EMAILS) and set up 2FA on first visit to /members/admin/.
- Cutover (after merge + deploy): 1) each editor needs an active site account whose email matches EDITOR_EMAILS (Brock: check his account email is the one listed; Gov and Nano request access and Brock approves); 2) Brock signs in at cvma50-2.pages.dev/members/login, opens /members/admin/ (Access may still ask first until step 4), sets up 2FA, saves the backup codes; 3) test on www: sign-out/in with the remembered device, and a fresh browser needing a code; 4) delete Access app "CVMA 50-2 Editors" and policy "Chapter 50-2 Editors" in Zero Trust; delete `ACCESS_AUD_ADMIN` if set; 5) Gov and Nano set up 2FA on first visit.

## Phase plan
- [x] 1. Site live + domain + HTTPS
- [x] 2. Public pages, polish, photos (PRs up to #11)
- [x] 3. Move to Cloudflare + member login + private meeting calendar (PRs #13-16)
- [x] 4. Calendar/content fixes + Cloudflare cleanup (PR #18, Dec 4)
- [x] 5. Collaboration behind the login (PR #19, Cloudflare setup done Dec 6)
- [x] 5b. Site-run member passwords (PR #21, cutover Dec 6; no migration needed, members request access)
- [x] 5c. Calendar subscribe + home-screen app (PR #23, tested OK on Brock's phone Dec 6). Facebook link PR #24.
- [x] 5d. Editor 2FA in place of Access on /members/admin (PR #25, cutover Dec 6; editor-only notice PR #26). Nano has 2FA set up (Dec 15). Gov still needs an account + 2FA.
- [ ] 6. Google Workspace cost cut (CEB decision): CEB doc final, waiting on CEB vote
- [x] 7. Officer update after the December election (XO + SAA, PR #37, Dec 14)
- [x] 8. Editable officer roster (Phase 8, Dec 15) — first editable-content item, so the site isn't single-point-of-failure on the webmaster
- [x] 9. Editable gallery photo list (Phase 9, Dec 15)
- [ ] 11. SOP/POLICY page for members (code Jan 1, 2027; SOP text still to be loaded)
- [x] 10. Direct photo upload to R2 + in-browser blur tool (Phase 10, code + cutover Dec 15)

## Editable officer roster (Phase 8, code Dec 15)
- Extends the existing members-content KV record (used for announcements/links) with an `officers` array: { id, group ("Command"|"Staff"), role, name, email }. functions/_lib/content.js: `OFFICER_GROUPS`, clean()/load() updated.
- Editors manage it at /members/admin/ under a new "Chapter Officers" section (same save button/flow as announcements). "Load current About page roster" button seeds the editor with the roster that's hardcoded in about.html today, for a one-time migration (no KV write access from here, so Brock/an editor has to click Save once to actually move it into KV).
- New public read-only endpoint functions/api/officers.js (GET, no auth — same info already shown publicly on About) returns `{ officers: [...] }` from KV.
- about.html: the officer cards are still hardcoded as a static fallback (`#officers-root`), but a small inline script fetches /api/officers on load and replaces that markup if KV has data. If the fetch fails or KV is empty, the static roster stays as-is — no broken page either way.
- Dec 18 (Nick's request): Command always shows Commander, XO, SAA, Secretary, Treasurer. about.html script sorts the Command group by role name, so save order in /members/admin/ doesn't matter; static fallback and admin seed reordered to match. Treasurer drops into place automatically.
- Dec 28 (Nick's request): added Treasurer John "Load" Menhart (load@cvma50-2.org) and Staff Road Captain Richie Condon (no chapter email) to the static fallback and admin seed; removed the "Treasurer will be posted" note in both places. The live page reads KV, so an editor must also add both under Chapter Officers at /members/admin/ and Save.
- [x] Migration done Dec 15: roster loaded + saved via /members/admin/, confirmed working — About page now serves officers from KV. Derek still hasn't registered a site account (see Phase 7 item).
- Next: once editors start using this, consider the same KV-backed pattern for Events and Sponsors (flagged by Brock as the next candidates); FAQ is lower priority. Compliance-sensitive wording (area wording, no-counts rule, trademark footer legend) and anything security-related stays code-only on purpose.

## Editable gallery photo list (Phase 9, code Dec 15)
- Same KV-backed pattern as officers (Phase 8), applied to the gallery. Adds a `photos` array to the members-content record: { id, file, title, caption }. `file` is validated as a plain file name only (no folders/URLs, jpg/jpeg/png/webp) to block path traversal.
- This makes the photo *list, order, and captions* editable at /members/admin/ without a PR. It does NOT make raw image upload live-editable — the actual image file still has to land in `assets/img/photos/` via a PR first (HEIC converted to web JPG, resized ~1600px, EXIF/GPS stripped, plates/house numbers blurred, per the usual photo rules). Once the file is in the repo, adding/removing/reordering/captioning it is just an admin save.
- New public read-only endpoint functions/api/gallery.js (GET, no auth) returns `{ photos: [...] }` from KV.
- gallery.html: the 4 existing photo `<figure>` blocks are kept as a static fallback (`#gallery-root`); an inline script fetches /api/gallery and replaces that markup if KV has data, same fail-safe pattern as about.html/officers.
- "Load current Gallery page photos" button in the admin UI seeds the editor with today's 4 static photos for migration (same one-time-click pattern as officers).
- Prompted by: Brock found ~69 unprocessed event photos (Region 3 Rally, DC Veterans Day Ride) in the chapter Google Drive "Photo Dumps" folder, uploaded by the Treasurer Dec 8 — this is still pending: photos need picking/converting/blurring before they can be added as entries.

## Direct photo upload to R2 + blur tool (Phase 10, code Dec 15)
- Removes the last PR-only step: editors can now upload a photo straight from /members/admin/ and it goes live without any PR, same as captions/order already did in Phase 9.
- **Needs a one-time Cloudflare setup Brock has to do** (not possible from here): create an R2 bucket named `cvma-photos`, then bind it to the Pages project as `PHOTOS_R2` (Pages project → Settings → Bindings → Add → R2 bucket → variable name `PHOTOS_R2`). R2 is effectively free at this scale (10GB/1M ops free tier, no egress fee). Until that binding exists, the upload button returns a clear "storage isn't connected yet" error — nothing breaks.
- Upload flow (functions/members/admin/index.html, new "Upload a new photo" section): pick a JPEG/PNG/WEBP file &rarr; canvas auto-resizes to max 1600px (also strips EXIF/GPS, since canvas re-encoding never carries metadata) &rarr; editor clicks "Blur a spot" and drags boxes over plates/house numbers/etc. (pixelated, not reversible) &rarr; "Use this photo" uploads the processed JPEG.
- functions/members/admin/api/photo-upload.js: editor-only (same 2FA-gated middleware as the rest of /members/admin/), validates type/size, stores to R2 with a random flat key, returns `{file: "/photos/<key>"}` which auto-fills a new row in the Gallery Photos editor (title/caption still typed in by hand).
- functions/photos/[file].js: new public GET route that streams the image back out of R2 (long-lived Cache-Control, since keys are random/immutable).
- functions/_lib/content.js: `photos[].file` now accepts either the old convention (bare filename under assets/img/photos/) or `/photos/<file>` (R2-hosted) — both still blocked from path traversal/arbitrary URLs by regex.
- **HEIC is not supported directly** — browsers can't reliably decode it without a large extra library, so the tool only takes JPEG/PNG/WEBP. iPhone photos need converting first (export as JPEG from Photos, or switch Settings &rarr; Camera &rarr; Formats to "Most Compatible" so new photos save as JPEG). This still leaves manually converting the ~69 Region 3 Rally / DC Veterans Day Ride HEIC photos as a separate step before they can go through this tool.
- R2 bucket created + PHOTOS_R2 bound Dec 15 (binding name had to exactly match `PHOTOS_R2` — Cloudflare doesn't allow renaming an existing binding, only delete + re-add). Confirmed working live Dec 15 (test upload succeeded).
- [x] Multi-file select added Dec 15: the file picker takes several photos at once (`multiple`); the tool steps through them one at a time ("Photo 2 of 13: IMG_1234.jpg"), each still gets its own blur review, "Use this photo" auto-advances to the next. "Skip this one" button to pass on a photo without uploading it (e.g. a pure license-plate close-up).
- 13 of the ~69 Drive photos picked, uploaded and saved Dec 15 (6 Region 3 Rally, 7 DC Veterans Day Ride) — live on /gallery.html, 17 photos total now. The other ~56 Drive photos were skipped on purpose (near-duplicates, test shots, a plate close-up), not pending.

## Admin page layout (Dec 15)
- Added a quick-nav line under the page intro on /members/admin/ (Member Accounts &middot; Announcements &middot; Chapter Officers &middot; Gallery Photos &middot; Documents &amp; Links) linking to id'd `<h2>`s, instead of scrolling to find a section.
- Restructured each section into its own tile: reused the site's existing `.card` class (white bg, red top border) rather than inventing new styling, added `.admin-tile` / `.admin-tile h2` for spacing only. style.css bumped to v=16 on every page.
- Previewed via the private "CVMA Chapter 50-2 - Site Preview" artifact before the PR (per the preview-first rule) — had to fix two preview-tool quirks along the way: (1) the artifact only ever renders its root index.html, not a nested members/admin/index.html, so the preview copy has to be published at the artifact's root; (2) the real site uses root-absolute asset paths (`/assets/...`), which don't resolve inside the artifact's sandbox — the preview copy needs those rewritten to relative paths. Neither applies to the real site, just to previewing it here.

## SOP/POLICY page (Phase 11, code Jan 1, 2027)
- Nick's request (Dec 28 emails "SOP/POLICY" and "MORE SOP"): an "SOP/POLICY" spot in the members section, open to every member. Page: members/sop.html (/members/sop), linked from a card above Documents & Links on /members. Each SOP opens in place; /members/sop#chapter-elections style links work.
- SOP text is members-only and this repo is public, so **never commit SOP text here**. It lives in the members-content KV record as `sops`: { id, title, body, updated }. Read by functions/members/api/sops.js (signed-in members only).
- Editors manage it at /members/admin/ > SOP/POLICY: paste from Word, or "Add from text files" (file name becomes the title). "- " = bullet, "1)" = numbered, ALL CAPS line ending in ":" = heading. "Last updated" changes only when that SOP changes.
- [ ] After deploy: an editor adds the 7 cleaned-up SOP text files and saves.
- [ ] Waiting on Nick: the right Chat Behavior SOP (his file held the Disciplinary Action text), and whether election bios are due 90 days out (SOP) or 30 (his Nov email).

## Content decisions (keep these)
- Facebook group link https://www.facebook.com/share/g/1Fb81msGbL/ in every footer and on Contact (Dec 6).
- Area wording: "supporting veterans in Kent and Sussex County, Delaware" only. Maryland only on Resources under "Surrounding Areas: Maryland".
- No member counts or chapter finances on the site (501(c)(19) 75% concern, per Secretary Nano).
- Meeting day/time/location only on /members (behind login), never on public pages.
- Never publish the chapter mailing address from the minutes (a home address).
- Officers on About: Commander Nick "Gov" Acord; Secretary Ed "Nano" Nanola; XO Derek "Catfish" Minisci (catfish@cvma50-2.org); Sergeant at Arms TJ Soriano (tj@cvma50-2.org, no road name); Staff: PRO Mark "Negotiator" Belfiore, Chaplain Harry "Rawhide" Smith, Quartermaster John "Papa Smurf" Mears, Webmaster Brock "Kill Switch" Willey, Auxiliary Liaison MJ "Moxie" Belfiore, Road Captain Richie Condon. Treasurer John "Load" Menhart (load@cvma50-2.org).
- Sponsors: Viking Bags. No tiers. Veterans Golfer Association on hold.
- 2027 events: Poker Run Sat Apr 24, 2027 at Revelation Brewery, June Aux food drive, Aug Veteran Suicide Memorial Ride, Oct food drive, Nov Friendsgiving, Dec Christmas party.
- Photos: 1600px, strip EXIF/GPS, blur house numbers/plates. No names of veterans helped.

## Done Dec 6 (evening)
- [x] PR #23 (calendar subscribe + home-screen app) and PR #24 (Facebook link) merged.
- [x] Minutes folder, May 27 bylaws and donation letter shared (Anyone with the link, Viewer) and added on /members/admin/.
- [x] Dec 12, 2026 meeting (Seaford VFW) is on the member calendar.
- [x] Members guide doc made (Claude Doc "CVMA 50-2 Members Site: Getting Started", https://claude.ai/artifact/Hoqcuwvvb3ty42Z9CuEqdF). "Editors: 2FA" section added after the 5d cutover.
- [x] Phase 5d cutover (see Editor 2FA above).
- [x] "Chapter 50-2 Members" Zero Trust policy deleted; Zero Trust is now empty. Nano has a site account and is setting up editor 2FA.

## Site polish (ease-of-use review, Dec 7)
- [x] Open Graph + Twitter card meta tags added to all public pages (title/description mirror each page's own meta description, image is footer-banner.jpg). Fixes bare-link previews when the site is shared in GroupMe/Facebook/texts.
- [x] Added robots.txt (disallows /members/, points to sitemap) and sitemap.xml for the public pages.
- [x] New `/faq.html` page (CVMA vs. club, who can join, dues, motorcycle requirement, application steps, meetings, events, member access, supporting without joining, crisis line). Linked in nav + footer on every page.
- [x] Gallery lightbox: click any `.photo` image (Gallery page and homepage "From the Road" strip) to view it larger with next/prev and Escape to close. Lives in assets/js/site.js, styles in style.css (`.lightbox`, `.faq-item`). style.css bumped to v=15 on every page.
- [x] Checked: Cloudflare Web Analytics is already running for cvma50-2.org (automatic setup, picking up traffic already). Nothing to add.
- [x] Canonical `<link rel="canonical">` tags added to all public pages (points to the www.cvma50-2.org version of each page) — avoids split SEO ranking between the apex and www domains.
- [x] Added `_headers` (Cloudflare Pages) with basic security headers: X-Frame-Options, X-Content-Type-Options, Referrer-Policy, Permissions-Policy. No CSP yet — the site pulls in Google Fonts, a Google Calendar iframe and Zeffy embeds, and a wrong CSP could silently break one of those; would need to test live before adding one.
- [x] A CEB member logged in and flagged the header logo text ("CVMA 50-2" at the top of every page) was missing the registered trademark mark. Fixed to "CVMA&reg; 50-2" across all public pages and the members area (15 files).
- [x] Follow-up: the &reg; looked oversized in bold headings. Added a `.tm` CSS class (50% size, superscript) and applied it to the header brand text and the footer "CVMA Chapter 50-2" heading (which was also missing the mark). Also added the mark to the footer copyright line's first "CVMA Chapter 50-2" mention (the sentence right after it, "CVMA&reg; is a registered mark...", already had one).
- Backlog (not done, no urgency):
  - Gallery is hand-edited HTML (copy a `<figure>` block per photo) — fine now, but once Nano's photos land in bulk this gets tedious/error-prone for a non-technical editor. Consider a small JSON/JS-driven gallery so adding a photo is drop-file + one line.
  - Homepage "2027 Poker Run" callout: actual date/venue (Apr 24, 2027, Revelation Brewery) are already correct; only the flyer/registration details are pending, so this is accurate as-is, not stale. No action unless Brock wants it rephrased.

## Veteran Resources expansion (Dec 17)
- [x] Merged Nano's "Veteran Resources.xlsx" (emailed Dec 15) into resources.html: 6 new sections (VA Claims & Benefits, Health & Wellness, Jobs & Transition, Housing/Financial & Legal, Survivors & Burial, Recreation & Discounts), 5 more Delaware programs, and a "Jump to" row. 79 cards total. Duplicates skipped, ad-tracking codes stripped, old 800-273-8255 crisis number not used (988 only). Links not checked by Claude; Reddit card labeled "Not official advice"; Hero Program noted as Louisiana-based.
- [x] Life Membership Zeffy campaign (https://www.zeffy.com/en-US/ticketing/combat-veterans-motorcycle-association-life-membership) added as a card in the members-only Member Store (members/index.html). Member-only, never on public pages. Public Chapter Shop link on support.html confirmed correct.
- Site Preview artifact: index.html had been overwritten by the admin-page mock; restored to the public home page Dec 17. Keep the preview's index.html = public home page.

## Open items
- [x] `ACCESS_AUD_ADMIN` / `ACCESS_AUD` Pages variables checked Dec 7 — not present, nothing to delete.
- [x] Typo .com account Brock used once — removed/turned off in Member Accounts.
- Gov and Derek (Catfish): request site access with the exact email on EDITOR_EMAILS, Brock approves, each sets up 2FA on first visit to /members/admin/ and saves the backup codes. Plan: Brock will handle both in person at the staff meeting, unless it's done sooner.
- Show Gov and Derek how to use /members/admin/ (Drive links: share "Anyone with the link", Viewer). Nano already knows (2FA done Dec 15).
- Member accounts: only Brock and Nano had ever signed in, so there is no migration. Everyone else requests access at https://www.cvma50-2.org/member-access.html (not "Add a member"); officers approve on /members/admin/. Moxie should use a personal email, not moxie@.
- Show Gov and Derek the Member Accounts section on /members/admin/ (approve, reset password).
- [x] Zeffy: no unlisted/no-index setting exists for a campaign (Zeffy's own policy — campaigns are always public/indexable, no password or hidden-link option). Unpublished the org's Landing Page (Campaigns > Landing page) to stop the public profile from listing it alongside other campaigns. The LRRP page's own direct URL stays indexable regardless — that's architectural, not a setting. If it still needs to come down from search, the options are: unpublish/draft the campaign when not actively running, or stop linking it from the chapter site and share the link directly.
- Waiting on Nano: no reply yet to Brock's Dec 1 email (photos, NBOD logo approval, sponsorship levels, contact routing, public meeting info/social links, calendar editors, chapter history).
- Boorash store request (Dec 12 minutes): sell his items through the site store, $5 per item sold donated to the chapter. Needs: Zeffy shop vs separate listing, item list/prices/photos, LUA record handling. Not built yet.
- DMARC is p=none (added Dec 4). Around late Dec / early Jan, review the reports and move to p=quarantine.
- Workspace: $140/mo for 10 users ($14/user = Business Standard annual, to confirm). CEB proposal drafted Dec 6 (Claude Doc "CVMA 50-2 - Google Workspace Cost Cut (CEB)", https://claude.ai/artifact/NdnH7sKdYBWAa27kV1anfu): Option B = Business Starter ($7/user/mo annual) for 4 roles (Commander, Secretary, Treasurer, Webmaster) + free Google Groups for the other officer addresses, about $28/mo, saves about $1,344/yr. Workspace for Nonprofits not available (needs 501(c)(3); chapter is 501(c)(19)). Admin console (Dec 6): Business Standard, Annual plan (monthly payment), 10/10 assigned; accounts gov, nano, killswitch, negotiator, moxie, papasmurf, rawhide (never signed in), catfish, yukon, load; each ~0.001 GB. Renewal: annual contract ends Oct 26, 2027 and auto-renews at 10 seats, so savings start then; change renewal settings (Business Starter, 4 seats) before that date. Roles: catfish = Sergeant at Arms, yukon = XO, load = Treasurer (keeps a paid seat under Option B). CEB doc updated Dec 6. Moxie has moxie@cvma50-2.org; she should register on the site with an email that survives the Workspace change.

## Next step
- Load the SOPs on /members/admin/ (see Phase 11).
- Approve member access requests as they come in. Gov needs a site account + 2FA before he can edit.
- [x] EDITOR_EMAILS updated (Dec 14): catfish@cvma50-2.org added alongside killswitch@/gov@/nano@. Derek hasn't registered a site account yet; Brock plans to handle Derek's and Gov's access/2FA in person at the staff meeting. TJ (SAA) was not asked for admin access.
- TJ (tj@cvma50-2.org) is being set up in Workspace; no site/admin account needed unless asked.
- Phase 6: CEB proposal sent via GroupMe, waiting on the CEB to act on it. Once approved, set a reminder to change renewal settings before Oct 26, 2027.
- Next: Phase 6, Google Workspace cost cut for the CEB. Also review DMARC reports late Dec / early Jan and move to p=quarantine.

Resume prompt: "Resume the CVMA 50-2 website from BUILD-NOTES.md. Attach brockjwilley-dev/cvma50-2.org and start with the next step."
