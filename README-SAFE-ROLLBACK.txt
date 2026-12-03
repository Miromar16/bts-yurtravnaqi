Безопасный временный откат правки школ от 03.12.2026.
Распаковать в корень bst-navigator с заменой 8 файлов.
Удалить только добавленный scripts/check-admission-catalog.mjs (если есть).
Другие правки frontend, базу, frozen-production и секреты не затрагивать.
В Cloudflare оставить build: node cloudflare/scripts/check-frozen-backend.mjs && npm run cf:build
Deploy: npx wrangler deploy --config cloudflare/wrangler.frontend.jsonc
Перед push выполнить node cloudflare/scripts/check-frozen-backend.mjs и npm run cf:build.
Это откат формы и каталога школ, а не исправление ошибок старого исходного API.
Не выполнять cf:deploy и не использовать wrangler.jsonc для production.
