# Portfolio

Aditya Bhargava's personal portfolio, built with Astro and deployed as static
pages on GitHub Pages. The main source contains the approved newspaper design:
photographic paper, persistent constellations, optional local weather, graphite
controls, and corner page turns.

## Stack

- Astro
- MDX-ready content collections
- Custom CSS design system
- GitHub Pages via GitHub Actions

## Routes

- `/` home
- `/about/`
- `/work/`
- `/projects/`
- `/blog/`
- `/photography/`
- `/contact/`

## Local Development

```bash
cd ~/Developer/portfolio
npm run dev
```

Use Node.js 24 LTS or a newer supported version. The GitHub workflow uses Node 24.
The main development address is `http://localhost:4321/Portfolio/` when that port
is available. This builds from `src/`, not the excluded local idea folders.

## Production Build

```bash
npm test
npm run build
npm run preview
```

`npm run build` also runs the model tests before building and checks the published
links, font licences, and absence of local test controls afterwards. The existing
GitHub Actions workflow builds from this repository root.

Astro renders static HTML. Small browser modules handle content-only navigation,
paper selection, light/night mode, pencil feedback, constellations, and wet-paper
effects. Navigation waits for the pencil stroke, then turns a snapshot of the
visible sheet with its matching reverse texture and crease. The paper, weather,
and sky keep their state between pages. No animation
framework, remote font request, service worker, or backend is required.

## Appearance And Weather

- Soft Folds is the default, with Newsprint and Textured Paper as alternatives.
- Paper/night mode and material choice are independent and saved locally.
- Appearance contains eight additional vintage-inspired, locally served fonts.
  They apply to headings and body text; Readable paragraphs restores the original
  body type. The original Caslon type remains the default.
- Appearance also offers 2H/HB/2B/4B pencils, pressure, optional control underlines,
  page turns, skippable first-visit printing, and an ambient-motion switch.
- Weather display is under Appearance: Paper, Amber, or Phosphor (green). These
  style the forecast, not the whole page. Home shows the seven-day forecast;
  other pages show today's weather at the top-right.
- Weather is opt-in. Visitors can choose a city or allow approximate device location.
- Device coordinates are rounded before sending them to Open-Meteo. The location
  and forecast stay in tab-session storage; forecasts are reused for ten minutes.
- Fresh current rainfall drives the wet-paper effect, not the daily precipitation
  probability. Droplets rest for at least two seconds. Size, surface resistance,
  gravity and absorption affect their movement. Contacting drops merge while
  conserving volume and momentum; delayed marks follow their actual paths.
  This is a bounded visual physics model, not a calibrated fluid simulation.
- Effects pause in hidden tabs. Reduced motion uses a still wash; print omits effects.
- Artificial drizzle/rain/thunderstorm and Two-drop merge controls are development-only and
  are not included in the production page.

The free Open-Meteo endpoint is restricted to non-commercial use. Review its
[terms](https://open-meteo.com/en/terms) if adding advertising, paid services, or
commercial promotion. Do not embed a paid API key in this static site's code.

## Content And Assets

Profile content lives in `src/data/`; project, blog, and photography entries use
Astro content collections in `src/content/`. Draft entries are not published.

Paper backgrounds are integrated, cropped and toned TextureLabs derivatives,
not a reusable texture pack. They retain TextureLabs' ownership and restrictions;
the repository's MIT licence does not apply to those materials. Original source
downloads and preparation experiments are not included in the published source.
See `src/assets/paper-materials/SOURCE-LICENSE.txt` and `public/licenses/`.
Libre Caslon Text retains its SIL Open Font License in `src/assets/fonts/OFL.txt`.
The eight additional typefaces include licences and source records in
`public/licenses/typefaces/`. They are contemporary alternatives, not copies of
historical type specimens. Font and reverse-paper assets are already included;
the scripts that prepare them are not part of the normal build.
Constellation data retains its d3-celestial attribution in `public/licenses/`.

## GitHub Pages

The site is configured for the capital-`P` repository path:

- Live site: `https://aditya-200118.github.io/Portfolio/`
- GitHub profile: `https://github.com/Aditya-200118`

Make sure the repository Pages source is set to `GitHub Actions` so `.github/workflows/deploy.yml` is used.

Pushes to `main` trigger the existing build-and-deploy workflow. The workflow
builds the repository root and publishes `dist/`; do not commit `dist/` or
`node_modules/`. Local ideas, backups, caches, and browser artifacts stay excluded.
