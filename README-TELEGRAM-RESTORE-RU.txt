BST Navigator — восстановление статистики Telegram (основной проект)

Патч рассчитан на bst-navigator (11).zip + admission-frozen-hotfix + frozen-security-test-fix.
НЕ распаковывать в bst-navigator-admin. Сохраните копию текущих файлов.

Возвращены четыре защищённых маршрута /api/cf-admin/telegram-*; запись событий
в уже существующие TelegramFunnelEvent, TelegramBotVisitor, TelegramBotActivity.
Старые данные не изменяются. Переходы на сайт/поддержку фиксируются через
подписанные ссылки с ограниченным сроком действия (7 суток). Старые ссылки,
отправленные ранее, по-прежнему ведут на сайт, но не измеряются. Новое меню /menu
или /start выдаёт новые ссылки. Открытие URL не доказывает человеческий клик
(возможен предпросмотр). Подтверждённый вход/тест учитываются только при совпадении
Telegram ID с проверенной referral-cookie; cookie не является авторизацией.
Первое событие этапа считается один раз, повтор webhook не дублирует запись
журнала. Это не гарантия дедупликации остальных действий Telegram webhook.
Прямые посетители сайта не отправляют дополнительный site-visit запрос.
Для Telegram-аналитики предусмотрены дополнительные обращения к D1 на событиях;
не добавлены polling, cron, новые сервисы, отдельный Worker и секреты.

Порядок действий на Windows PowerShell из корня основного проекта:
  node cloudflare/scripts/check-frozen-backend.mjs
  node --experimental-sqlite scripts/check-frozen-telegram-analytics.mjs
  node scripts/check-admission-catalog.mjs
  npm run cf:build
  npm run test:security:worker -- --frozen
Все проверки должны пройти до отправки изменений в GitHub.
Проверка 29 SQL-сценариев из этого архива пройдена в Linux, как и синтаксис JS,
контрольные суммы frozen-worker и неизменённых исходников. Полный workerd-тест
на Windows НЕ был запущен в среде подготовки патча.

Перед деплоем убедитесь, что таблицы в основной удалённой D1 уже существуют:
  npx wrangler d1 execute bst-navigator-db --remote --config cloudflare/wrangler.frontend.jsonc --command "SELECT name FROM sqlite_master WHERE type='table' AND name IN ('TelegramFunnelEvent','TelegramBotVisitor','TelegramBotActivity');"
Должны быть 3 строки. Если какой-либо таблицы нет, проверьте список миграций:
  npx wrangler d1 migrations list bst-navigator-db --remote --config cloudflare/wrangler.frontend.jsonc
Нужны ранее существовавшие 0006_telegram_funnel_events.sql и 0007_telegram_activity.sql.
Если только они ожидают применения, после резервной копии D1 можно применить
миграции командой d1 migrations apply с тем же конфигом и --remote. Если есть
другие pending миграции, НЕ запускайте их вслепую. Не выполнять reset/seed/delete.
Патч новых миграций не создаёт и не изменяет старые.

Настройки Cloudflare не менять:
Build: node cloudflare/scripts/check-frozen-backend.mjs && npm run cf:build
Deploy: npx wrangler deploy --config cloudflare/wrangler.frontend.jsonc
НЕ использовать npm run cf:deploy основного проекта: он использует старый исходник.
В Git добавлять только файлы патча, не .env, .dev.vars, локальные базы и кеши.
После успешного деплоя основного Worker — отдельно обновить админку.
Проверить /start, /menu, переход по новой ссылке, вход по коду, тест и статистику.
Проверить директорскую роль: общая статистика доступна, детали 403.
Проверить старые заявки, форму выбора школ и новую тестовую заявку.

Ограничения: восстановление внесено непосредственно в frozen worker.js, а не
в устаревшие TypeScript-исходники. Обновлён только ожидаемый SHA-256 worker.js,
не манифест исходников и не WASM. Не подтверждена реальная доставка Telegram,
не проверена удалённая база и не был выполнен production деплой. Пропущенные
в период сбоя события восстановить невозможно. Подтверждённые ранее события
отображаются при наличии их в D1. Статистика считается по записанным событиям.
