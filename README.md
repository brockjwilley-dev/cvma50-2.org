# cvma50-2.org

Website for CVMA Chapter 50-2 (Kent & Sussex County, DE and the Maryland Eastern Shore).
This is a plain HTML/CSS static site hosted free on GitHub Pages. It has no build step and no dependencies.

## Structure
- `index.html`, `about.html`, `events.html`, `gallery.html`, `join.html`, `contact.html`, `404.html`
- `assets/css/style.css`: all styling
- `assets/js/site.js`: mobile menu
- `assets/img/logo.png`: chapter logo (shown in the header; hidden if missing)
- `assets/img/hero.jpg`: home page banner photo
- `assets/img/gallery/photo1.jpg` … `photo12.jpg`: gallery photos
- `CNAME`: custom domain for GitHub Pages

Anything highlighted in yellow on the site is placeholder text. Search for `class="placeholder"` to find it.

## Go-live checklist
1. Push this repo to GitHub, then go to **Settings → Pages**, set Source to **Deploy from branch**, and pick `main` / root.
2. Under **Custom domain**, enter `www.cvma50-2.org`.
3. In Squarespace → Domains → cvma50-2.org → DNS, **add** these records. Change only the website records; leave the Google Workspace MX/TXT records alone:
   | Type  | Host | Value |
   |-------|------|-------|
   | A     | @    | 185.199.108.153 |
   | A     | @    | 185.199.109.153 |
   | A     | @    | 185.199.110.153 |
   | A     | @    | 185.199.111.153 |
   | CNAME | www  | `<github-username>.github.io` |

   Remove any existing Squarespace default A/CNAME records for `@` and `www` first.
4. Once DNS resolves, tick **Enforce HTTPS** in Settings → Pages.
5. Contact form: create a free access key at web3forms.com with the chapter email and paste it into `contact.html` (`YOUR_WEB3FORMS_ACCESS_KEY`).
6. Donate button: replace the `href="#"` in `contact.html` with the chapter's PayPal, Square or Zeffy link.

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
