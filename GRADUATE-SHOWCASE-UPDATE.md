# BST Navigator — Graduate Showcase + sticky header

This update changes only the visual presentation on the home page. Backend, accounts, scoring, Prisma, and the 15-question test are left intact.

## What's new

- The running text ticker is replaced by a responsive, horizontally scrolling showcase inspired by the user's SAT Makon screenshots.
- Two synchronized vertical layers within each card: class year/name above and a large portrait poster below.
- Strict BST navy/gold/cream styling, 6 demo profiles, visible names and specialties, 3 languages (Uzbek, Russian, English).
- Mouse/touch scrolling, scroll snapping, arrow navigation, pagination, autoplay, pause on hover/focus and reduced-motion support.
- Header remains visible when scrolling (`position: sticky; top: 0; z-index: 200`).
- Portrait URLs are temporary `images.unsplash.com` photo assets and require internet; if unavailable, local SVG portraits are used. Names and biographies are **fictional demonstration content**, not confirmed BST alumni.

## How to install on Windows

1. Stop the running dev server (`Ctrl+C`).
2. Back up your project, `apps/api/prisma/dev.db`, and `.env` files.
3. Extract the ZIP **into the directory where `package.json` lives**. If using the patch archive, ensure files end up at `apps/web/src/components/AlumniCarousel.vue`, `apps/web/src/alumni-carousel.css`, `apps/web/src/views/Home.vue` and `apps/web/src/main.ts` without an extra nested `bst-navigator` folder.
4. Run `npm run dev` in that directory.
5. Open `http://localhost:5173` and press `Ctrl+F5`.

The patch does **not** need `db:setup`, `db:upgrade`, or `db:seed` — those commands are unrelated to this visual update.

### Verification

```powershell
Select-String -Path .\apps\web\src\views\Home.vue -Pattern 'AlumniCarousel'
Select-String -Path .\apps\web\src\alumni-carousel.css -Pattern 'position: sticky'
npm run test:showcase
```

The demo data is kept in the `alumni` array of `AlumniCarousel.vue`. Replace it with **verified graduates** and photographs used with their permission before public release. The temporary stock-photo URLs are not bundled for offline use; local fallback illustrations are bundled.

## Checks completed in the editing environment

- `npm run test:showcase` passed.
- `npm run test:locales` passed (15 questions and three interface languages).
- TypeScript script syntax and CSS parser checks passed.
- Browser rendering / Vite build could not be fully checked: npm dependencies could not be fetched in this environment.

## Brand palette correction

The showcase now uses exclusively the BST visual palette: navy (`#0b0b49`), deep navy (`#070a36`), gold (`#d4af37`), warm cream (`#f3f2eb`), and white. Purple cards, lavender borders, pagination, highlights and SVG fallbacks were recolored. Existing carousel interactions, sticky header, multilingual labels, and backend are unchanged.
