# BST Navigator: сайт и админка в отдельных папках

Структура **рядом**, не внутри друг друга:

```text
Desktop/
├── bst-navigator/          # сайт, API, Cloudflare D1, Telegram webhook
└── bst-navigator-admin/    # отдельный Vue admin и Cloudflare Worker
```

Публичные адреса (пример):
- `https://bst.example.uz/` — сайт, API и Telegram webhook;
- `https://admin.example.uz/` — отдельная админка с Cloudflare Access.

Обе части используют **один и тот же backend и D1**. Админка не имеет собственной
базы и не получает секреты Telegram или Prisma. Её Worker проксирует только
административные API-маршруты к Worker `bst-navigator` через Cloudflare Service Binding.

## Установка на существующий проект

1. Сохраните копии `apps/api/.env`, `telegram-python-bot/.env` и `apps/api/prisma/dev.db`.
2. Распакуйте `SITE-PATCH.zip` поверх `Desktop/bst-navigator`.
3. Распакуйте `ADMIN.zip` в `Desktop/`, чтобы появилась папка `bst-navigator-admin`, а **не** `bst-navigator/bst-navigator-admin`.
4. После проверки наличия обеих папок в терминале `bst-navigator` выполните:

```powershell
node scripts/remove-embedded-admin.mjs
npm install
npm run test:cloudflare
```

Отдельная админка:

```powershell
cd $env:USERPROFILE\Desktop\bst-navigator-admin
npm install
npm run test:split
npm run dev
```

Локальный Vite на порту 5174 проксирует `/api` к Wrangler на 8787. Этот способ
**не заменяет Cloudflare Access**: без правильно настроенного Access/JWT доступа к
данным админка получит 401/403. Для полноценной проверки используйте staging
поддомен Cloudflare с Zero Trust Access. Не отключайте проверку токенов ради локального теста.

## Публикация в Cloudflare

1. Из `bst-navigator` настройте D1 и секреты по `CLOUDFLARE-SETUP-RU.md`.
2. Разверните основной Worker `bst-navigator`:

```powershell
npm run cf:deploy
```

3. Создайте в Cloudflare Zero Trust **Self-hosted Access application**, защищающую
   весь `admin.example.uz/*`. Разрешите только email сотрудников.
4. В Cloudflare Workers поставьте секреты для основного Worker:
   `CF_ACCESS_TEAM_DOMAIN`, `CF_ACCESS_AUD` (из Access application для **admin hostname**),
   `CF_ADMIN_EMAILS` (разрешённые адреса сотрудников). При необходимости задайте
   `ADMIN_ORIGIN=https://admin.example.uz` — старые ссылки `/admin` будут перенаправляться.
5. В папке `bst-navigator-admin` задайте **те же** три параметра с помощью:

```powershell
npx wrangler secret put CF_ACCESS_TEAM_DOMAIN
npx wrangler secret put CF_ACCESS_AUD
npx wrangler secret put CF_ADMIN_EMAILS
npm run cf:deploy
```

6. Привяжите Worker `bst-navigator-admin` к `admin.example.uz/*`. Его `wrangler.jsonc`
   содержит `services: [{binding: 'API',service:'bst-navigator'}]`.
7. Для кнопки администратора в пользовательском сайте задайте `VITE_ADMIN_URL`
   **перед сборкой** (например через `.env.production`, не включая секреты):

```dotenv
VITE_ADMIN_URL=https://admin.example.uz
```

8. Проверьте Access: сотрудник видит реальные данные, посторонний получает 403;
   заявка, отправленная через Telegram, появляется в отдельно размещённой админке;
   смена статуса сохраняется в общей D1. После проверки настройте backup D1.

## Важно

- Секреты API/D1 и Telegram остаются только в `bst-navigator`/Cloudflare, не в админке.
- Код с локальным `dev.db` и Python polling не удалён.
- Локальная админка сама по себе не будет показывать реальные данные без Access.
- Выкладка не выполнялась: потребуются ваши домены/Cloudflare Access/секреты.
- Перевыпустите ранее раскрытый токен Telegram до публичного запуска.
