# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm start        # dev server at localhost:3000
npm run build    # production build
npm test         # run tests (watch mode)
npm run deploy   # build + deploy to GitHub Pages (gh-pages branch)
```

## TypeScript

All source files use `.ts` / `.tsx`. The compiler is TypeScript 6 with `strict: true` and `noEmit: true` (CRA/Babel handles the actual transpilation). Run `npx tsc --noEmit` to type-check without building. Custom prop types for styled components are declared inline with the generic form `styled.div<Props>`. Transient props (`$prefix`) are used where a prop name would conflict with a built-in HTML attribute (e.g. `$translate` in `InnerCarusel`, `$theme` in `FooterWrapper`).

## Architecture

Single-page React portfolio with no routing — one `Home` page composed of sequential full-viewport sections: `Header → AboutMe → Projects → Contacts → Footer`. A fixed `Navbar` sits outside the page flow.

**Theming** — `ThemeContext` (context + provider) holds the `theme` string (`"dark"` | `"light"`) and persists it to `localStorage`. The active theme is applied by toggling a `.bright` CSS class on `<body>` via `useEffect`. Components consume `theme` directly from context rather than via styled-components' theme object. All colors use CSS custom properties (`--font-clr`, `--bg-clr`) defined in `GlobalStyles.js` with `.bright` overrides.

**Styled Components** — `GlobalStyles.js` is the single source of truth for design tokens (CSS vars, font sizes with `clamp()`, breakpoints). It also exports reusable styled primitives: `Heading1–3`, `Paragraph`, `LinkStyled`, `Section`, `Column`, `Wrapper`. Import these instead of redefining equivalent styles in components.

**Canvas animations** (no external animation libraries):
- `AnimatedBackground` — flow-field effect rendered on a `<canvas>`. Reacts to mouse position via a `mouseRef`. Uses `ResizeObserver` to re-initialise on parent resize. Only mounted when the `Header` section is in view (`useInView` hook). Gradient colors are theme-aware.
- `AnimatedText` — particle text effect. Renders text off-screen, reads pixel data via `getImageData`, spawns particles at non-transparent pixels, connects nearby particles with lines. Hidden on `< 700px` viewports via CSS `display: none`. Uses `debounce` from `helpers/utils.js` on the `ResizeObserver` callback. Canvas coordinates are recalculated after resize to keep mouse interactions accurate.

**Custom hook** — `useInView` wraps `IntersectionObserver` to return `{ inView, ref }`. `Column` in `GlobalStyles.js` uses `inView` prop to drive slide-in + fade-in CSS transitions.

**Data** — `helpers/cardsData.js` exports `projectCards` array. Add new projects there; the `Projects` component maps over it.

**Deployment** — hosted on GitHub Pages at `https://szalashaska.github.io/my-homepage`. The `homepage` field in `package.json` ensures correct asset paths in the production build. Deploy with `npm run deploy`.
