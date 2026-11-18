# BST Navigator — text, spelling and contrast corrections

## Changes

- Test intro heading: **Kel, senga mos yölni topamiz.** (informal *Kel*, not *Keling*).
- Grade prompt: **Hozir qaysi sinfda öqiysan?**
- Corrected all 15 Uzbek assessment questions and 60 options, without changing their order or scoring.
- Removed a small number of non-Uzbek characters from headings and menu text.
- Normalized Uzbek copy in the campus photo slider, alumni stories, and program photograph captions, while keeping Russian and English intact.
- Added `typography-contrast.css` as the final stylesheet to restore visible spaces in tightly tracked headlines and improve navy/gold text contrast on cream and white surfaces.
- Added `npm run test:typography`, a dependency-free test for text, glyphs, copies and representative color pairs.

## Installation in an existing Windows project

1. Back up the project folder. Keep `apps/api/.env` and `apps/api/prisma/dev.db` untouched.
2. From the root of your existing project (`C:\Users\user\Desktop\bst-navigator`), extract the **PATCH** ZIP **into the same directory** with overwriting enabled.
3. Run `npm run test:typography` and `npm run dev`.
4. Reload the page with `Ctrl+F5` and check `/test` on desktop and mobile.

**No migration or `db:setup` is needed.** For existing test versions, the revised Uzbek wording is displayed by the frontend only when the API still returns the old seed wording. Administrator-edited question wording is preserved. New databases use the revised question wording from seed data.

## Verification and limitations

- Static TS/Vue script and template syntax checks passed.
- CSS parser accepted all stylesheets without syntax errors.
- Existing project scripts checking localization, 5–11 grade support, recommendation ranking, showcase and opportunities passed.
- Scoring keys, question order, option order, question IDs, RU wording and English wording did not change.
- Eight representative text color/background combinations are at least 4.5:1 contrast.
- A **full Vite build and real browser verification were not available** in the author's working environment because npm dependencies could not be installed and local Chromium navigation was blocked. Verify on your computer after extraction.
