BST Navigator — Prisma 7.10.1 hybrid branch fix v2
Распаковать в корень bst-navigator с заменой upgrade-prisma7.mjs.
node .\upgrade-prisma7.mjs
node .\upgrade-prisma7.mjs --apply
npm install
npm ls prisma @prisma/client @prisma/adapter-d1 @prisma/adapter-better-sqlite3
npm run cf:build
npm run build -w @bst/api
npx wrangler deploy --dry-run --config cloudflare/wrangler.jsonc

Не запускает миграции, seed, reset или deploy. Сохраняет существующий локальный
SQLite factory, seed, verify, generator index.js, конфигурации, Worker API и модели.
При несовпадении ожидаемой структуры останавливается до записи файлов. Проверен
на тестовом наборе, воспроизводящем присланные фрагменты, не на текущем checkout.
Если остановится, пришлите ошибку и первые строки файла, на который она указывает.
Перед git push проверьте git diff и убедитесь, что секреты/дампы не добавлены.
