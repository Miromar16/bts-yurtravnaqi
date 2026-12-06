BST Navigator — оценки теста (1–5)

База: bst-navigator (11).zip + ранее опубликованные admission frozen hotfix, security test fix, Telegram restore, remove university note. Если после 3 декабря менялись затронутые файлы, сначала сравните изменения; не заменяйте более свежий Worker вслепую.
Оценка добровольная, одна на завершённый тест, без комментария и без отображения персональных данных в админке. Повторная отправка возвращает уже сохранённую оценку. При удалении теста оценка удаляется каскадно. Администратор и директор видят обезличенные оценки. Новых cron, polling или Telegram-сообщений нет. При чтении результатов добавлено одно чтение D1; отправка — только по кнопке; статистика — только по открытию и обновлению раздела.

1. Распакуйте в bst-navigator. Сначала посмотрите git diff и git status.
2. Добавьте новую миграцию в индекс Git (проверка baseline использует git ls-files):
   git add cloudflare/migrations/0008_test_feedback.sql
3. Выполните:
   node cloudflare/scripts/check-frozen-backend.mjs
   node scripts/check-admission-catalog.mjs
   node --experimental-sqlite scripts/check-frozen-telegram-analytics.mjs
   npm run cf:build
   npm run test:security:worker -- --frozen
4. Только если все проверки PASS, примените новую таблицу к production D1 (идемпотентный файл; не запускайте все старые миграции повторно):
   npx wrangler d1 execute bst-navigator-db --remote --config cloudflare/wrangler.frontend.jsonc --file cloudflare/migrations/0008_test_feedback.sql
   npx wrangler d1 execute bst-navigator-db --remote --config cloudflare/wrangler.frontend.jsonc --command "SELECT name FROM sqlite_master WHERE name='TestFeedback';"
5. Проверьте diff, закоммитьте файлы патча, отправьте в GitHub и дождитесь успешного деплоя. Существующие Cloudflare Build/Deploy команды НЕ менять. Не использовать исходный wrangler.jsonc. Если миграция недоступна, результаты теста остаются доступны, блок оценки скрывается.
6. После успешного деплоя основного Worker обновите админку отдельным архивом. Проверьте реальным завершённым тестом оценку и её появление в админке. Не отправляйте тестовые оценки без необходимости в рабочую статистику.

Технически: изменены защищённый frozen Worker и его точный SHA-256, в source-manifest добавлена только запись новой миграции; прежние хеши сохранены. Исходный TypeScript backend не восстановлен. Локальная проверка Vue/TypeScript обоих проектов, синтаксиса Worker/теста, SQL (SQLite), каталога школ и аналитики Telegram прошла; полный workerd runtime, production build/deploy и реальная доставка Telegram в данном окружении не выполнены (Windows-зависимости). Новые проверки HTTP включены в существующий --frozen тест.
