# cvma50-2.org

Website for CVMA Chapter 50-2, supporting veterans in Kent and Sussex County, Delaware.
Plain HTML/CSS hosted on Cloudflare Pages (project `cvma50-2`), with Cloudflare Pages Functions in `functions/`. No build step. Every merge to `main` deploys automatically. Build history and decisions are in `.github/BUILD-NOTES.md`.

## Structure
- `index.html`, `about.html`, `events.html`, `gallery.html`, `join.html`, `contact.html`, `404.html`
- `assets/css/style.css`: all styling
- `assets/js/site.js`: mobile menu
- `assets/img/logo.png`: chapter logo (shown in the header; hidden if missing)
- `assets/img/hero.jpg`: home page banner photo
- `assets/img/gallery/photo1.jpg` … `photo12.jpg`: gallery photos
- `members/`: members-only area, behind Cloudflare Access
- `functions/`: Pages Functions (member calendar API, path blocking middleware)

Anything highlighted in yellow on the site is placeholder text. Search for `class="placeholder"` to find it.

## Hosting
Domain is registered at Squarespace with nameservers on Cloudflare. `www.cvma50-2.org` and `cvma50-2.org` are custom domains on the Pages project. Leave the Google Workspace MX/SPF/DKIM records as DNS only.

## Events calendar (Google Calendar)
`events.html` embeds a Google Calendar, so events added to that calendar show up on the site automatically.
1. In Google Calendar (chapter Workspace account), create a calendar such as "CVMA 50-2 Events".
2. In its **Settings → Access permissions**, turn on **Make available to public** (See all event details).
3. Under **Integrate calendar**, copy the **Calendar ID**.
4. In `events.html`, replace every `CALENDAR_ID` with that ID. In the two `embed?src=` and `cid=` URLs, write `@` as `%40`.
5. To let other officers add events, share the calendar with them under **Share with specific people** and give them "Make changes to events".

## Sponsors
Sponsors live on `support.html` (section `#sponsors`), with a featured strip on `index.html`. Put the logo in `assets/img/sponsors/` and copy one `<a class="sponsor">` block per sponsor, setting the `sponsor-name` text, the logo path and the link. Keep `rel="sponsored noopener"` on the link.

## Zeffy (campaigns, store, donations)
`support.html` embeds Zeffy campaigns and the chapter store. For each one:
1. In Zeffy, open the campaign or store and click **Embed on your website**.
2. In the code Zeffy gives you, find `data-form-url="/embed/.../your-slug"`.
3. In `support.html`, replace the matching `/embed/.../SLUG` and the `zeffy.com/en-US/.../SLUG` button link with that path.
To add another campaign, copy an `<article class="card campaign">` block.
