# קסם האומנות

Hebrew (RTL) public site, visit-booking pickers, a small API and a password-protected admin/CRM dashboard (`/admin`, including supplies and suppliers) for the craft store at מעלה חוני המעגל 14, חצור הגלילית.

## Run locally

Needs Node 22.13 or newer. Copy `.env.example` to `.env` and set `ADMIN_PASSWORD` (12+ characters).

```powershell
npm install
```

Then, in two terminals:

```powershell
npm run api
```

```powershell
npm run dev
```

Tests: `npm test`.

## Run with Docker

With `.env` filled in:

```powershell
docker compose up -d --build
```

The site is on port 8080. nginx serves the pages and forwards `/api` to the API container. Data lives in the `kesem-data` volume.

## Where things live

- `src/data/businessConfig.json`: business data, feature flags, booking rules, photo list.
- `src/components/{site,booking,admin,ui}`: public site, pickers, CRM modules, primitives.
- `src/lib/slots.ts`, `src/lib/time.ts`: booking rules, used by both the browser and the server.
- `server/`: API, SQLite storage (`node:sqlite`), admin sessions, tests.
- `קסם_האומנות_חצור_הגלילית/`: raw scraper output (source material, not part of the build).

## Design

The look follows the Meadowlark design system (`meadowlark/DESIGN.md`).

- The site is light only, whatever the device setting.
- Marcellus and Urbanist have no Hebrew letters, so Frank Ruhl Libre and Assistant carry the Hebrew text. All fonts are self-hosted.
- White text on the coral buttons, as the pack specifies, is about 3:1 contrast, below the WCAG AA level for normal-size text. Darken `--primary` if that matters.
- The store name in the hero is styled after the shop sign, in Guttman Keren Bold (`src/assets/fonts/`). The font is copyrighted by Shmuel Guttman; confirm its license allows web use before publishing.
- The roses and butterflies around that name (`public/assets/art/sign/`) are cut from a photo of the sign; replace them with the sign's original artwork if the owner has it.
- Public-site headings and copy fade in word by word (`src/components/motion-primitives/`, from motion-primitives `text-effect`, lightly adapted). Controls and the admin panel are not animated, and reduced-motion settings turn it off.
- Page loading, on the public site and in the dashboard, shows the shop sign, a pencil animation and scattered flowers and butterflies on a soft cream background (`src/components/loader/splash.*`).
- The public site keeps a fainter copy of that background fixed behind its content (`src/components/site/Backdrop.tsx`, drawn from the loader's own markup). It is inline SVG and CSS in `index.html`, so it paints without waiting for images, fonts or the app. It stays until the fonts and hero art arrive (1.1 to 8 seconds), then slides aside. The store name in it is outlined from the sign font, so redo it if the name changes. The pencil also shows on each image, the map and the booking times while they load.
- Dashboard input is checked by the same rules in the forms and in the API (`src/lib/validation.ts`), and every change reports its outcome in a new `react-toastify` message of its own.
- A half-filled admin form is guarded: pressing anything outside it asks whether to keep editing or discard, and closing or reloading the tab shows the browser warning. The browser back button is not intercepted.
- Interactions are animated on the site and in the dashboard: presses, menus, tabs, panels, lists, dialogs (`src/interactions.css`, `src/components/ui/motion.tsx`). Reduced-motion settings switch it off. Native select and date pickers keep the browser's own behaviour.
- Below 1024px the navigation bar shows only the name and a menu button.
- The `meadowlark/` folder is licensed material that must not be redistributed, so it is excluded from git and the Docker build. Only the derived artwork in `public/assets/art/` ships with the site.

## How booking works

A visitor sends a request, the server re-checks it and stores it as pending. It appears in `/admin` within 15 seconds while the dashboard is open, and the owner confirms or cancels it there. **Nobody is notified by email, SMS or WhatsApp**, in either direction.

## WSL with mirrored networking

Windows cannot reach Docker's published ports in this mode, so run the single container on the host network with `docker compose -f docker-compose.wsl.yml up -d --build --remove-orphans`, then open `http://127.0.0.1:8080`.

## Deploy on Render

Create a Web Service from the repo with the Docker runtime. Render builds the last stage of the `Dockerfile`, where the API also serves the site. Set `ADMIN_PASSWORD` in the service's environment and use `/api/health` as the health check path. The database is at `/data/kesem.db`: without a persistent disk mounted on `/data` (paid plans only), bookings and dashboard data are lost on every restart and redeploy.

## Before going live

- **HTTPS is required** on a public address, otherwise the admin password travels unencrypted. Put a TLS proxy or hosting platform in front and set `COOKIE_SECURE=true`. A proxy in front of nginx also makes all visitors share one IP for rate limiting unless nginx is told to trust it (`real_ip` module).
- **Backups:** back up the `kesem-data` volume. The dashboard's export button downloads a JSON copy, but there is no import.
- **One shared admin password.** To change it, edit `.env` and restart the API; this also signs everyone out.
- **Spam:** requests are limited per IP (10 accepted per hour), but there is no CAPTCHA or phone verification.
- **Assumptions to confirm with the owner:** the store accepts visit coordination at all, 30-minute visits, one visitor per slot, one hour minimum notice (`booking` in the config). Add holiday closures to `booking.closedDates` (`YYYY-MM-DD`).
- **Data not obtained:** review texts (only the 4.8 rating and count of 417), website, videos, email, WhatsApp number, prices. Ratings and hours are a snapshot from 2026-12-03.
- **Photos** were taken from the Google Maps listing and may belong to the people who uploaded them. Get permission or replace them before publishing. One unrelated photo (a person outdoors) was left out.
- **Legal:** the site now stores customers' names and phone numbers. It has no privacy policy, accessibility statement or automatic data retention limit; check these obligations before publishing.

## Accessibility (IS 5568)

The site is built toward Israeli Standard 5568 level AA (WCAG). It has **not** been audited by a licensed service accessibility professional.

- Accessibility menu on every page (`src/components/a11y/`, `src/lib/a11y.ts`, `src/a11y.css`): text up to 200%, high contrast, underlined links, plain font, stop animations.
- Statement at `/accessibility`, linked from the footer and the menu.
- The coral of the design pack was deepened (`--primary`), and input edges use `--control`, to meet contrast.

To be filled in by the owner in `src/data/accessibility.json`, then rebuild:

- `coordinator`: name, phone, email of the accessibility contact, if one is appointed.
- `venue`: confirmed physical arrangements in the shop (entrance, aisles, toilets and so on). Only accessible parking is known, from the Google profile.
- `updated`: the date the statement was last checked.

Still to do outside the code: check whether the business qualifies for an exemption (it depends on turnover), have a licensed professional review the site, and test with a screen reader.
