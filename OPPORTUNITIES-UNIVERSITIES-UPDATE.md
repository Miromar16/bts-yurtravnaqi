# BST Navigator — Imkoniyatlar / Universities (November 2026)

This update replaces the **Opportunities** page with a more useful university explorer.

## Features

- Exactly the same photographic hero carousel as the homepage, now with four slide texts tailored to study after BST, using the existing campus photos and watermark.
- Three-step guide for prospective university applicants: choose a field, check current admissions requirements, apply.
- A block for university and employer connections:
  - **Tashkent State University of Economics (TSUE / TDIU)** — a historical documented education-sector linkage to BST is listed in the official legal annex to Presidential Resolution PQ-5241: https://lex.uz/en/acts/-5610994 . This does not mean admission is automatic or that every listed arrangement is still current.
  - **Uzum** and **National Bank of Uzbekistan (NBU)** — supplied by the project owner as existing collaborations; **independent public verification not found**. Cards therefore display verification-pending status and do not imply the website has confirmed the partnerships. For publication as _verified_ partners, add the relevant written agreement or announcement.
- Directory of **16 notable universities** across Tashkent, Bukhara and Samarkand, with RU/UZ/EN descriptions, field/city filters and links to official websites. This is a curated selection, not an exhaustive state register.
- University cards show available logo images, or abbreviated fallback branding when a third-party logo image is unavailable. Images from external providers require network access and should be replaced with approved local brand assets before public launch.
- Footer CTA back to the 15-question career interest assessment.
- All new UI uses BST's navy / gold / cream / white palette, with responsive grid, contrast and reduced-motion considerations.

## Install safely

1. Stop `npm run dev` and back up the `bst-navigator` folder, especially `apps/api/prisma/dev.db` and `.env`.
2. Extract the _PATCH_ archive into the `bst-navigator` directory, preserving directory structure and replacing only matching source files.
3. Start: `npm run dev`. Then hard refresh the site (`Ctrl+F5`) and open `http://localhost:5173/opportunities`.
4. Source-only checks: `npm run test:opportunities`, `node scripts/check-campus-redesign.mjs`, `npm run test:locales`.

No schema migrations, backend changes, or database resets are needed for this page.

## Validation notes

- JavaScript/TypeScript parse and CSS syntax checks passed.
- Existing locale, carousel and campus source checks passed.
- Full Vite build **not verified** in the creation environment because npm dependencies are unavailable due to registry DNS restrictions. Run `npm run build` on your Windows machine.
- The public admission conditions for universities may change; official links are provided on each card instead of guarantees.
