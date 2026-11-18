# BST Navigator — grades 5–11, photo recommendations, high-to-low rank

Changes are applied to the existing Vue 3 + Express + Prisma project, with no database reset or schema change.

- Assessment and profile accept integer grades **5–11**.
- Grades **5–8**: exploratory view of all education tracks, not immediate admissions eligibility.
- Grade **9**: offers labeled for entry after grade 9; grades **10–11**: after grade 11.
- Reports explicitly explain the difference for younger pupils.
- Each recommended program shows a **local student/campus photograph**, program name, explanation, and score in BST navy/gold design. Images are illustrative and are not evidence of enrollment in a specific specialty.
- Recommendations sorted by score descending in the API and frontend. Existing report scores are preserved and simply shown in correct order (no recalculation or deletion).
- Career DNA and original 15 neutral questions remain unchanged. Same multilingual UZ/EN/RU interface, auth, catalog, partner pages, carousel and intro.

## Install on an existing Windows project

1. Stop `npm run dev` (Ctrl+C) and back up your project. In particular, keep `apps/api/prisma/dev.db` and `apps/api/.env` unchanged.
2. Extract PATCH **directly into the existing** `bst-navigator` folder with overwrite enabled. The patch has top-level `apps/`, `scripts/`, `package.json` and docs, without an extra nested project folder.
3. Start using `npm run dev`. Open `http://localhost:5173/test` and select 5–11. To see recommendations, complete 15 questions.
4. Optional: `npm run test:grade-recommendations` (Node.js 22+; no npm install needed for this check).

**Do not run db:setup or re-seed old sessions for this update.** The stored grade already uses a Prisma `Int` field. Existing results are preserved.

## Verification

- Grade/discovery logic and score ranking tested in Node.
- Both source images and 10 processed local portrait crops verified on disk.
- TS/Vue syntax and Vue interpolation expressions checked statically.
- Full Vite build and actual HTTP integration test were not possible in the assistant runtime because npm dependencies were unavailable offline. Verify on your local machine before production deployment.
