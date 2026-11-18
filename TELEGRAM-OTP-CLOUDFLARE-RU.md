# BST Navigator — Telegram OTP + Cloudflare без собственного домена

## Пользовательский сценарий

1. Пользователь отправляет `/start` существующему боту.
2. Нажимает Telegram-кнопку отправки **собственного** контакта (`contact.user_id` должен совпадать с `message.from.id`).
3. Бот присылает шестизначный код обычным сообщением (стандартный Bot API, без платной SMS/Gateway отправки).
4. Пользователь **отправляет код обратно в чат**. Код действует 5 минут, до 5 попыток, повторный запрос не чаще раза в 60 секунд. В SQLite/D1 хранится хеш кода, а не сам код.
5. После успешной проверки бот выдаёт кнопку с **одноразовой ссылкой на `/test`**, действующей 5 минут. Автоматически открыть браузер бот не может — пользователь нажимает кнопку.
6. Сайт принимает ссылку, определяет пользователя, предлагает выбрать класс, начинает 15-вопросный тест. После результата — заявка и уведомление в Telegram.

**Важно:** код в том же Telegram-чате проверяет доступ к чату, но не является независимым доказательством владения телефонным номером. Собственный контакт `contact.user_id` проверяется отдельно. Если требуется именно подтверждение владения SIM/номером, понадобится отдельная процедура.

## Локальная установка PATCH на Windows

- Сохранить копию `apps/api/prisma/dev.db` и `.env`, остановить старые процессы (`Ctrl+C`).
- Распаковать PATCH поверх папки `bst-navigator`, затем в PowerShell:

```powershell
cd $env:USERPROFILE\Desktop\bst-navigator
npm run db:sync -w @bst/api
npm run test:telegram-otp
.\START-LOCAL-WINDOWS.cmd
```

В `telegram-python-bot/.env` должны оставаться свои настройки и перевыпущенный `BOT_TOKEN`; не присылайте токен в чат. Python-бот с polling используется **только локально**.

## Размещение на Cloudflare без собственного домена

Cloudflare Workers даёт HTTPS-адрес автоматически, например:

- сайт и API: `https://bst-navigator.<ваш-subdomain>.workers.dev`
- админ-панель: `https://bst-navigator-admin.<ваш-subdomain>.workers.dev`

Это **примеры**, итоговые адреса будут показаны после `wrangler deploy`. Админка остаётся отдельной папкой и Worker; Cloudflare Access/разрешённый email необходимы для работы с персональными данными.

В новом Worker используйте `cloudflare/migrations/0001_init.sql` и `seed.sql`. В уже созданной D1 миграция `0002_telegram_otp.sql` добавляет таблицу одноразовых кодов, не удаляя старые записи. Никакие персональные данные не кладите в ZIP/Git.

```powershell
cd $env:USERPROFILE\Desktop\bst-navigator
npm install
npx wrangler login
npx wrangler d1 create bst-navigator-db
```

Запишите настоящий `database_id` из вывода в `cloudflare/wrangler.jsonc`, затем:

```powershell
npm run cf:db:remote
# Для пустой новой D1, и только для неё:
npm run cf:seed:remote
```

Установите секреты `JWT_SECRET`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET`, `PUBLIC_SITE_ORIGIN`, `CF_ACCESS_TEAM_DOMAIN`, `CF_ACCESS_AUD`, `CF_ADMIN_EMAILS` согласно `CLOUDFLARE-SETUP-RU.md`. `PUBLIC_SITE_ORIGIN` должен быть **фактическим HTTPS workers.dev URL** сайта, а не `localhost`. Выполните `npm run cf:deploy`.

**Перед регистрацией webhook остановите Python-бота с polling.** Только один способ получения обновлений Telegram на один токен. Затем `node cloudflare/scripts/register-webhook.mjs` согласно инструкции в проекте.

Cloudflare автоматически даёт TLS/HTTPS на `workers.dev`, но лимиты тарифного плана остаются; при реальном приёме заявок проверьте Cloudflare Access, защиту персональных данных, резервное копирование D1 и правила хранения заявок. Облачная публикация и живой обмен с Telegram должны быть проверены после развёртывания.
