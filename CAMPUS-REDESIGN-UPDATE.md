# BST Navigator — campus homepage redesign (2026-11-16)

This delivery is based on the most recent **BST-Navigator-NAVY-GOLD-SMOOTH-FULL.zip**. The existing backend, SQLite/Prisma schema, 15-question assessment, 3 languages, student dashboard, recommendations and alumni carousel remain unchanged.

## User-facing changes

- **Header:** Bosh sahifa / Yo‘nalishlar / Bitiruvchilar / Imkoniyatlar (localized for UZ/EN/RU). The first three items lead to the homepage or its sections. Imkoniyatlar opens `/opportunities`.
- **Homepage hero:** an animated, accessible photo slideshow with four locally included campus photos; manual previous/next, pause and preview controls; a translucent **BST logo** derived from the original logo. It respects reduced-motion settings.
- **Homepage programs:** all active educational programs returned by `GET /api/programs` are displayed in a searchable section (`/#directions`), with inline descriptions and a visible DEMO label. The separate catalog component and route were removed. Existing `/catalog` links **redirect** to `/#directions` for backward compatibility.
- **Alumni:** the previous continuous BST navy-and-gold alumni carousel remains on the homepage (`/#graduates`). The header can scroll directly to it.
- **Opportunities page:** `/opportunities` is a full responsive page with supplied college imagery, an overview of the learning environment, learning and skill areas, photo gallery, and carefully qualified future paths. It does **not** invent acceptance rates, staff counts, success statistics or job-placement guarantees.
- **Removed:** the decorative school-to-career route simulator with its 9th/11th-grade tabs and cards. The real assessment still lets students choose grade 9 or 11 as required.
- **Brand:** navy, gold, cream and white only on newly designed elements. The sticky header stays on screen while scrolling.

## Image files

The user's five supplied school photos were optimized as WebP in `apps/web/public/campus/` (each served locally). `bst-watermark.png` was made by separating the golden foreground from the **existing** BST logo image. The original `bst-logo.jpg` has not been changed. The attached historical illustration and screenshots of other sites were not reused as college photographs.

These photographs may show students, some possibly under 18. **Before public publication**, check permission to publish each image and any other required privacy/consent documentation. Images do not verify official admissions, accreditation or graduate success claims.

## Installation / Windows

**For an existing project:** stop both servers, back up `apps/api/prisma/dev.db` and any `.env` files, then extract the PATCH ZIP into the existing `bst-navigator` directory (containing `package.json`). It updates frontend files and adds static photos; no DB migration or seeding is required.

```powershell
cd C:\Users\user\Desktop\bst-navigator
# Extract the ZIP's contents into this folder, replacing listed files
npm run dev
```

Open http://localhost:5173 and use `Ctrl + F5` if you see the previous design.

**Full archive:** contains complete frontend/backend source and package files, but deliberately excludes `dev.db`, `.env` and installed `node_modules`. For a new machine run `npm install`, prepare DB as needed, then `npm run dev`. For an existing install, never delete or overwrite your database just to update the UI.

## Validation performed

- `node scripts/check-campus-redesign.mjs` — passed.
- `node scripts/check-locales.mjs` — passed (3-language UI entries and 15 assessment questions).
- TypeScript/Vue scripts parsed with the TypeScript compiler — passed (25 files).
- Vue template tag balancing of all changed components — passed.
- CSS syntax of the new stylesheet — passed.
- Actual Vite build and browser behavior **not verified** in the provided creation environment: npm dependencies could not be downloaded and headless Chromium screenshot did not complete.
