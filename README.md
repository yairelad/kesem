# קסם האומנות

Hebrew (RTL) public site for the craft store at מעלה חוני המעגל 14, חצור הגלילית.

Visit booking and the admin panel are not on this branch; they are kept, with their documentation, on `feature/booking-admin`.

## Run locally

Needs Node 22.13 or newer.

```powershell
npm install
```

```powershell
npm run dev
```

## Run with Docker

```powershell
docker compose up -d --build
```

The site is on port 8080, served by nginx.

## Where things live

- `src/data/businessConfig.json`: business data, departments, closed dates, photo list.
- `src/components/{site,a11y,loader,ui}`: public site, accessibility menu, loading screen, primitives.
- `קסם_האומנות_חצור_הגלילית/`: raw scraper output (source material, not part of the build).

## Design

The look follows the Meadowlark design system (`meadowlark/DESIGN.md`).

- The site is light only, whatever the device setting.
- Marcellus and Urbanist have no Hebrew letters, so Frank Ruhl Libre and Assistant carry the Hebrew text. All fonts are self-hosted.
- White text on the coral buttons, as the pack specifies, is about 3:1 contrast, below the WCAG AA level for normal-size text. Darken `--primary` if that matters.
- The store name in the hero is styled after the shop sign, in Guttman Keren Bold (`src/assets/fonts/`). The font is copyrighted by Shmuel Guttman; confirm its license allows web use before publishing.
- The roses and butterflies around that name (`public/assets/art/sign/`) are cut from a photo of the sign; replace them with the sign's original artwork if the owner has it.
- Public-site headings and copy fade in word by word (`src/components/motion-primitives/`, from motion-primitives `text-effect`, lightly adapted). Controls are not animated, and reduced-motion settings turn it off.
- Page loading, shows the shop sign, a pencil animation and scattered flowers and butterflies on a soft cream background (`src/components/loader/splash.*`).
- The public site keeps a fainter copy of that background fixed behind its content (`src/components/site/Backdrop.tsx`, drawn from the loader's own markup). It is inline SVG and CSS in `index.html`, so it paints without waiting for images, fonts or the app. It stays until the fonts and hero art arrive (1.1 to 8 seconds), then slides aside. The store name in it is outlined from the sign font, so redo it if the name changes. The pencil also shows on each image, the map while they load.
- Interactions are animated on the site: presses, menus, tabs, panels, lists, dialogs (`src/interactions.css`, `src/components/ui/motion.tsx`). Reduced-motion settings switch it off. Native select and date pickers keep the browser's own behaviour.
- Below 1024px the navigation bar shows only the name and a menu button.
- The `meadowlark/` folder is licensed material that must not be redistributed, so it is excluded from git and the Docker build. Only the derived artwork in `public/assets/art/` ships with the site.

## WSL with mirrored networking

Windows cannot reach Docker's published ports in this mode, so run `docker compose -f docker-compose.wsl.yml up -d --build --remove-orphans`, then open `http://127.0.0.1:8080`.

## Deploy on Render

Create a Web Service from the repo with the Docker runtime; nginx listens on Render's `PORT`. `/api/health` answers the health check. No environment variables or disk are needed.

## Before going live

- **Data not obtained:** review texts (only the 4.8 rating and count of 417), website, videos, email, WhatsApp number, prices. Ratings and hours are a snapshot from 2026-12-03. Add holiday closures to `closedDates` (`YYYY-MM-DD`).
- **Photos** were taken from the Google Maps listing and may belong to the people who uploaded them. Get permission or replace them before publishing. One unrelated photo (a person outdoors) was left out.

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
