# Portfolio UI/UX Audit Roadmap

Date: August 18, 2026
Audit basis: local Astro build at `http://127.0.0.1:4321/Portfolio/` reviewed through Playwright-backed Chrome at desktop and narrow mobile widths.

## Executive Summary

The portfolio is on a solid technical foundation already. The site feels cleaner, calmer, and more coherent than the earlier iterations, and the current monochrome plus soft pastel-glass direction has real potential.

The main gap is no longer "broken UI." The gap is now refinement:

- the navigation system is functional but not yet intentional on mobile
- the visual language is consistent, but too many sections use nearly the same card treatment
- the information architecture is good in outline, but not all sections feel equally mature
- motion and interaction still need one shared system instead of per-component behavior

Recommendation: keep Astro and the current custom CSS approach. Do not move to Bootstrap. A framework swap would add weight but would not solve the current design problems. The next gains come from better layout discipline, component variants, navigation behavior, content hierarchy, and QA.

## What Is Working

- Astro is the right base for this site: static, fast, modular, and deploy-friendly.
- The monospace-led typography direction is distinctive and fits the portfolio well.
- The current light theme has a clearer identity than the older blue-heavy or darker experiments.
- The home page hero and the about page hero both create a recognizable first impression.
- The about page has the right structural sections: education, experience, skills, certifications.
- The timeline carousel is now materially healthier than the earlier broken overlap state.
- Projects, blog, and photography are separated into dedicated destinations instead of being crammed into one page.

## Current UI/UX Findings

### 1. Navigation is the highest-priority polish area

Desktop navigation is readable, but the mobile layout still behaves like wrapped desktop navigation rather than a mobile-first system.

Observed issues:

- the link row wraps into its own line under the brand
- the theme toggle becomes an extra loose control instead of part of a compact header pattern
- the header becomes tall quickly on narrow screens
- the role line under the name adds vertical weight before the page even begins

Recommendation:

- move to a deliberate mobile navigation pattern
- use either a compact drawer, a segmented menu button, or a two-state expandable nav
- keep the theme toggle inside the same control cluster as navigation
- reduce top-of-page header height on mobile

### 2. The design language is promising but too uniform

The soft translucent cards and cool-tinted glow treatment work, but the same surface style appears across many unrelated sections. That flattens hierarchy.

Observed issues:

- focus cards, project cards, and snapshot panels all feel closely related
- cards rely on the same rounded glass panel treatment too often
- the background haze sometimes competes with the typography instead of supporting it

Recommendation:

- define 3 card families instead of 1
- example split:
  - hero/support panels
  - information cards
  - project/story cards
- vary border strength, blur, padding, and shadow depth by purpose

### 3. Content hierarchy is stronger on desktop than on mobile

Desktop composition is fairly balanced, but mobile stacks become long quickly, especially on the home page and about page.

Observed issues:

- the home hero occupies a lot of vertical space before the user reaches the next decision point
- the about hero is visually strong, but on mobile it dominates the first screen for a long stretch
- mobile project cards become tall and repetitive

Recommendation:

- reduce vertical spacing between hero copy and first CTA cluster on mobile
- tighten hero line-height and max width for narrow screens
- consider shorter summary text in list views with deeper detail on detail pages

### 4. The carousel is now usable, but still needs product-level refinement

The earlier overlap artifact appears resolved in the current live view, which is a big improvement. The remaining work is interaction polish.

Observed issues:

- mobile carousel controls are functional but not especially tactile
- the count, controls, and card feel slightly disconnected
- the active card is readable, but the component still feels more "UI widget" than "storytelling timeline"

Recommendation:

- keep the carousel only if it earns its place
- otherwise replace it with:
  - stacked cards on mobile
  - stepped timeline or pager on desktop
- if retained:
  - tighten the toolbar spacing
  - improve disabled control styling
  - reduce ornamental motion in favor of cleaner card transitions

### 5. Wording maturity is inconsistent

Some copy is strong and direct, while some labels still read like placeholder architecture or broad technical branding.

Examples to revisit:

- `ML systems, optimization research, and deployment work.`
- `Deployment Thinking`
- generic intro text in blog and photography sections

Recommendation:

- prefer plain, canonical technical phrasing
- remove umbrella labels that feel like category slogans
- make section copy either concrete or intentionally brief

### 6. Section rhythm needs a more explicit system

The site is generally spaced well, but it is not yet governed by a strong repeatable rhythm.

Recommendation:

- standardize spacing tokens for:
  - hero gap
  - section gap
  - heading-to-copy gap
  - card padding
  - card-to-card gap
- use one responsive container width strategy across pages

## Framework Recommendation

### Keep

- Astro
- custom CSS tokens and component styling
- MD/MDX-backed content collections
- Pagefind later, when blog and photography content volume justifies search

### Do Not Add Right Now

- Bootstrap

Why not Bootstrap:

- the current problem is not missing components
- Bootstrap would push the site toward a more generic look
- the design direction is already custom and should stay custom

### Optional Modular Enhancements Later

If the site needs more structure, the best next modular step is not Bootstrap. It is one of these:

1. design tokens plus utility classes in the existing CSS
2. Tailwind only if iteration speed becomes more important than handcrafted CSS
3. a small component primitive layer for menus, dialogs, and disclosures if interactivity grows

For now, plain Astro plus disciplined CSS is enough.

## Recommended Feature Roadmap

### Phase 1: Stabilize structure and polish

Goal: make every page feel intentional and stable on desktop and mobile.

Tasks:

- implement a proper mobile navigation pattern
- tighten header hierarchy and reduce mobile header height
- revise the role line and broad section labels to simpler wording
- define card variants instead of using one card style everywhere
- adjust hero spacing and line breaks for narrow screens

### Phase 2: Refine content architecture

Goal: make the site feel like a portfolio with depth rather than a scaffold with pages.

Tasks:

- define the home page as a high-level router, not a dense summary dump
- make the about page biographical and research-focused
- make projects the primary proof page with stronger case-study previews
- define blog and photography landing pages with clearer editorial tone
- decide which content belongs on listing pages versus detail pages

### Phase 3: Motion and interaction system

Goal: one consistent interaction language across the site.

Tasks:

- standardize hover behavior across cards and buttons
- use one transition curve family for buttons, cards, and page-level interactions
- keep page transitions subtle
- refine or replace the timeline carousel based on whether it helps comprehension
- honor reduced-motion preference consistently

### Phase 4: Portfolio depth features

Goal: add substance without clutter.

Tasks:

- project taxonomy by area, tooling, and type
- featured case studies with problem, method, result, and artifact sections
- blog collection with tags and RSS
- photography collection with caption, location, gear, and optional EXIF-aware publishing flow
- optional search once content volume grows

### Phase 5: Quality gates

Goal: stop regressions before deploy.

Tasks:

- Playwright snapshot checks for desktop and mobile
- link validation with `lychee`
- HTML checks
- CSS linting
- accessibility pass for keyboard order, focus states, and contrast
- Lighthouse-style performance and best-practices review before major visual releases

## Tooling Baseline

Installed tools now support a normal audit workflow:

- `playwright-cli`
- `chrome-devtools-mcp`
- `google-chrome`
- `exiftool`
- `pngpaste`
- direct `ffmpeg` and `ffprobe` binaries from the local optimized build

Recommended usage going forward:

- use Playwright snapshots for visual review
- use Chrome DevTools MCP when deeper layout/performance inspection is needed
- use `ffmpeg` for media normalization and compression
- use `exiftool` before publishing photography assets

## Next Implementation Priorities

If continuing immediately, this is the order with the best payoff:

1. mobile navigation redesign
2. wording cleanup for role line, section names, and placeholder-adjacent copy
3. card system split into distinct variants
4. timeline component decision: refine versus replace
5. project listing refinement and stronger project detail structure

## Notes From This Audit

- The current site is no longer in a broken state.
- The biggest opportunity is refinement, not reinvention.
- The mobile experience should drive the next round of design decisions.
- The current app screenshots include the Codex floating overlay in places; that overlay is external to the site and not treated as a site bug.
