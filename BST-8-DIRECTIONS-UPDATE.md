# BST Navigator: 8 yo‘nalish / 8 направлений

Update for the existing BST Navigator project. No Prisma schema changes or database deletions.

## Programs on the homepage and in recommendations

| Grade after completion | Program (Uzbek) | Delivery |
|---|---|---|
| 9 | Bank nazoratchisi | Kunduzgi |
| 9 | Raqamli axborotlarni qayta ishlash ustasi | Kunduzgi |
| 9 | Kompyuter tarmoqlari va IT-servis | Kunduzgi |
| 9 | Grafik va dizayn texnologiyasi | Kunduzgi |
| 11 | Soliq va soliqqa tortish | Kunduzgi |
| 11 | Logistika | Kunduzgi |
| 11 | Axborot xavfsizligi | Kunduzgi · Dual ta'lim |
| 11 | Telekommunikatsiya texnologiyalari | Kunduzgi · Dual ta'lim |

The user's list is the source for exactly which 8 offerings to show. The graphic-design wording follows published program nomenclature; other grades and format labels are provided by the user. Admission details, language of instruction, seats and current openings must be checked by the administration before being presented as official. We did not invent admission quotas or duration. The default language field is `uz` until the institution confirms it.

Background reading (not a substitute for direct confirmation):
- https://talimtelekanali.uz/ru/texnikumlar/buxoro-soliq-texnikumi/
- https://telemetr.io/ru/channels/1439417348-bux_soliqtexnikum/posts?cursor=IBQ%3D

## What changed

- Exactly 8 active sample **BST** program entries and study groups will appear after seeding.
- Previous `DEMO` programs not in the new list are made inactive, **not deleted**. Manually verified (`VERIFIED`) programs are never automatically deactivated. Old reports and saved references remain in the database.
- The current questionnaire is **version 3**: 15 neutral questions / 60 answers, localized to Uzbek, Russian and English. Existing test versions 1/2 are kept; unfinished sessions can still load their older version.
- Recommendation matching adds **track affinity** to the existing six-axis Career DNA score. Previous 6-axis scores and test history remain compatible; this is an interest suggestion, not a diagnosis or a guarantee of admission.
- The homepage has grade filters, separate photos for each program, and visible daytime/dual labels. Institution group cards, results and comparison use the same program metadata.
- Eight WebP program photos are **AI-generated illustrations** for visual purposes, **not portraits of actual BST students or proof of enrollment**. You may replace them with approved real photographs in `apps/web/public/directions/` without changing the code.

## Installation on existing Windows project

1. Make a backup of the project, especially `apps/api/prisma/dev.db` and your `.env` file(s).
2. Stop `npm run dev` (Ctrl+C).
3. Extract **PATCH** into the existing `C:\Users\user\Desktop\bst-navigator` folder, using overwrite. The PATCH paths start with `apps/` and `scripts/`.
4. In the project root:

   ```powershell
   npm run db:seed -w @bst/api
   npm run test:bst-programs
   npm run dev
   ```

5. Open `http://localhost:5173/#directions` and `http://localhost:5173/test`. Use `Ctrl+F5` if the browser displays an old cached page.

No `db:setup`, `prisma migrate reset`, or data deletion is required.

If you imported the archive into a *different* folder, run the commands in that folder, not in a duplicate on the desktop.

## Verification

- `npm run test:bst-programs`: eight fields / 15 questions / 60 answers / 8 photos / grade and scoring scenarios.
- `npm run test:locales`: English translations plus valid scoring options.
- `npm run test:grade-recommendations` and `npm run test:typography`: existing behavior and design rules.
- Checked syntax for 33 TypeScript and Vue scripts, 436 Vue interpolation expressions, and 9 CSS files.
- Full Vite build and live Prisma/SQLite integration were not verified in the authoring environment because npm dependencies were unavailable offline.
