> Обновление OTP: смотрите **TELEGRAM-OTP-CLOUDFLARE-RU.md**. Свой домен не обязателен: сначала можно использовать HTTPS `*.workers.dev`.

# BST Navigator — запуск на Cloudflare (раздельная админка)

**Два независимых проекта, один backend и одна база D1.**

| Компонент | Где работает | Папка |
|---|---|---|
| Сайт, тесты и анкета | `https://bst.example.uz` (Cloudflare Worker + assets) | `bst-navigator/apps/web` |
| API, заявки и уведомления | тот же Worker `/api/*` | `bst-navigator/cloudflare` |
| Telegram | webhook того же Worker | `bst-navigator/cloudflare/api.ts` |
| База учеников и заявок | Cloudflare D1 (binding `DB`) | миграция в `bst-navigator/cloudflare/migrations` |
| Админ-панель | **отдельный** `https://admin.example.uz` (другой Worker) | **`bst-navigator-admin` рядом с основным проектом** |
| Доступ к админке | Cloudflare Zero Trust Access + проверка RS256 JWT в обоих Workers | отдельный admin Worker и API |

Админка **не собирается в `/admin` основного сайта**. Связь между двумя Workers — Cloudflare Service Binding `API`; отдельной базы и токена Telegram в папке админки нет.

## 0. Безопасность

- Перевыпустите ранее опубликованный токен через BotFather, не отправляйте токен в чат.
- Сохраните резервную копию `apps/api/prisma/dev.db` и `.env`; не включайте их в Git/ZIP.
- Для персональных данных школьников настройте Access-политику, резервные копии и правила обработки/хранения.
- Перед публичным запуском испытайте рабочий сценарий на тестовой D1 и отдельном тестовом домене.

## 1. Папки

```text
Desktop/
├── bst-navigator/
└── bst-navigator-admin/
```

Если раньше стояла встроенная админка: распакуйте оба новых архива и в `bst-navigator` выполните `node scripts/remove-embedded-admin.mjs`. Скрипт трогает только старые исходники `apps/admin` и `Admin.vue`, не базу или `.env`.

## 2. Основной Worker и D1

В терминале `bst-navigator`:

```powershell
npm install
npm run test:cloudflare
npx wrangler login
npx wrangler d1 create bst-navigator-db
```

В `cloudflare/wrangler.jsonc` замените `PUT_YOUR_D1_DATABASE_ID_HERE` на выданный `database_id`.

```powershell
npm run cf:db:remote
```

Для **пустой тестовой базы** (для уже работающей D1 миграция `0002_telegram_otp.sql` применяется через `cf:db:remote` без удаления старых заявок):

```powershell
npm run cf:seed:remote
```

Для переноса своих записей **не смешивайте** импорт с `cf:seed:remote`. На резервной копии сначала проверьте:

```powershell
py cloudflare/scripts/export-local-db.py
npx wrangler d1 execute bst-navigator-db --remote --file=cloudflare/private-local-data.sql --config cloudflare/wrangler.jsonc
```

Приватный SQL содержит персональные данные. Храните его защищённо и удалите временный файл после проверки безопасной резервной копии. Проверяйте количество записей и связи до публикации.

## 3. Домен, секреты и Telegram

Задайте домен `bst.example.uz` Worker `bst-navigator`. Задайте секреты **для основного Worker** через запросы Wrangler (значения вводите только при запросе, не храните в истории команд):

```powershell
npx wrangler secret put JWT_SECRET --config cloudflare/wrangler.jsonc
npx wrangler secret put TELEGRAM_BOT_TOKEN --config cloudflare/wrangler.jsonc
npx wrangler secret put TELEGRAM_WEBHOOK_SECRET --config cloudflare/wrangler.jsonc
npx wrangler secret put PUBLIC_SITE_ORIGIN --config cloudflare/wrangler.jsonc
npx wrangler secret put CF_ACCESS_TEAM_DOMAIN --config cloudflare/wrangler.jsonc
npx wrangler secret put CF_ACCESS_AUD --config cloudflare/wrangler.jsonc
npx wrangler secret put CF_ADMIN_EMAILS --config cloudflare/wrangler.jsonc
```

`PUBLIC_SITE_ORIGIN` = настоящий `https://bst.example.uz` (без конечного слеша); `JWT_SECRET` ≥32 случайных символов; `CF_ACCESS_AUD` берётся из Access application **административного домена**. При необходимости задайте `ADMIN_ORIGIN=https://admin.example.uz` (перенаправление старых ссылок).

```powershell
npm run cf:deploy
```

**Остановите Python polling бота** на ПК/у друга перед подключением webhook (две копии одного бота одновременно не запускаются). Затем:

```powershell
node cloudflare/scripts/register-webhook.mjs
```

## 4. Независимый Worker админки

В Cloudflare Zero Trust создайте **Self-hosted Access application на весь** `admin.example.uz/*` и allowlist рабочих email. В отдельной папке `bst-navigator-admin`:

```powershell
npm install
npm run test:split
npx wrangler secret put CF_ACCESS_TEAM_DOMAIN
npx wrangler secret put CF_ACCESS_AUD
npx wrangler secret put CF_ADMIN_EMAILS
npm run cf:deploy
```

Привяжите Worker `bst-navigator-admin` к домену `admin.example.uz`. В `wrangler.jsonc` уже указан Service Binding к `bst-navigator` под именем `API`; оба Workers должны быть в одном Cloudflare-аккаунте.

**В обоих Workers должны быть одинаковы** `CF_ACCESS_TEAM_DOMAIN`, `CF_ACCESS_AUD`, `CF_ADMIN_EMAILS`. Данные остаются в основной D1. В админке нет `DB` binding, Telegram токена или `JWT_SECRET` для пользователей.

## 5. Проверка

1. `https://bst.example.uz/api/health` возвращает `ok:true`.
2. `https://admin.example.uz` требует вход через Access, неразрешённому email отказывает.
3. Войди как сотрудник: «Заявки», пользователи, результаты и направления должны браться из D1, а не из демоданных.
4. Через Telegram пройди 15 вопросов и отправь тестовую заявку; проверь уведомление и новую строку в админке.
5. Поменяй статус заявки в админке, перезагрузи страницу, проверь сохранение.
6. Проверь права с чужого браузера и с телефона. Настрой бэкапы D1.

Обновления D1 **не синхронизируются автоматически** с локальной `dev.db`.

## Ограничение

Это исходники для раздельной публикации, **не уже опубликованная и не проверенная через Cloudflare production-сборка**. Проверки структуры и локального mock Access-токена пройдены; требуется `npm install`, сборка Vite, реальный Wrangler deployment и проверка Cloudflare Access с вашими доменами.

См. `CLOUDFLARE-SPLIT-ADMIN-RU.md` и `../bst-navigator-admin/README-RU.md`.
