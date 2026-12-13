# Portfolio

Aditya Bhargava's personal portfolio, built with Astro and published as a
static site on GitHub Pages.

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

`npm run build` runs the repository checks before creating the production site.
The existing GitHub Actions workflow builds from this repository root.

Astro renders static HTML. Small browser modules handle content-only navigation,
paper selection, light/night mode, pencil feedback, and the persistent
constellation field. No animation framework, remote font request, service worker,
backend, weather service, or location access is required.

## Content And Assets

Profile content lives in `src/data/`; project, blog, and photography entries use
Astro content collections in `src/content/`. Draft entries are not published.

Paper backgrounds retain their source licence in
`src/assets/paper-materials/SOURCE-LICENSE.txt` and `public/licenses/`.
Libre Caslon Text retains its SIL Open Font License in `src/assets/fonts/OFL.txt`.
Constellation data retains its d3-celestial attribution in `public/licenses/`.

## GitHub Pages

The site is configured for the capital-`P` repository path:

- Live site: `https://aditya-200118.github.io/Portfolio/`
- GitHub profile: `https://github.com/Aditya-200118`

Make sure the repository Pages source is set to `GitHub Actions` so `.github/workflows/deploy.yml` is used.

Pushes to `main` trigger the existing build-and-deploy workflow. The workflow
builds the repository root and publishes `dist/`; do not commit `dist/` or
`node_modules/`. Local ideas, backups, caches, and browser artifacts stay excluded.
