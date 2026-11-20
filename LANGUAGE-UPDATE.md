# BST Navigator — three-language, accessible update

Updated the existing Vue/Express/Prisma project with **Uzbek (modern Latin Ö/Ğ/Ş/Ç), English and Russian**. Both desktop and mobile have a UZ / EN / RU switch; language preference persists after refresh. Phone sign-in remains unchanged.

## The new 15-question assessment

- 15 supportive, concrete questions in 5 sections, 4 options each; no sensitive questions, no IQ tests, no shame-based judgments, and no inherently “bad” responses.
- Source: `apps/api/prisma/seed-data.json`; English translations: `apps/web/src/lib/question-en.json`; Russian and Uzbek text and scoring are stored in Prisma.
- A new, published `TestVersion` **2** is seeded with codes `s01`–`s15`. The original 30-question `TestVersion` 1 and historical sessions are preserved in SQLite. In-progress version-1 sessions are not mixed with version-2 questions; users can start a new test. Results of completed sessions remain available.
- Matching is a **non-clinical interest guide**, not a psychological assessment or guarantee of admission.

## Updating your existing Windows project

Back up `apps/api/prisma/dev.db` and `apps/api/.env` first. Stop both servers, then copy the project files from this ZIP, **without replacing your database or .env**. Run:

```powershell
npm install
npm run db:seed -w @bst/api
npm run dev
```

`db:seed` publishes the new 15-question version without deleting the old test or student records. There are no schema changes in this update. To check translations without external services: `npm run test:locales`.

## Accessibility and caveats

`apps/web/src/readability.css` is loaded last and improves foreground/background contrast for dark and light pages, form controls, selected answers, cards, mobile menu and long translated headings. Colors are chosen for normal text contrast; full browser visual testing is still required.

Some institution/program data is demonstrative. SMS confirmation remains local-only until an SMS provider is configured. Editing Uzbek questions in the admin panel does not automatically translate them; update the English translation JSON and Russian database text as needed.
