# Локальная отдельная админка — подключение к SQLite

Сайт, API и Python Telegram продолжают работать через `START-LOCAL-WINDOWS.cmd`.
Админка — отдельная папка `bst-navigator-admin` рядом, не внутри сайта.

1. Остановите серверы, сделайте копию `apps/api/prisma/dev.db`.
2. Установите SITE-PATCH в `bst-navigator` и ADMIN-PATCH в `bst-navigator-admin`.
3. В `bst-navigator/apps/api/.env` добавьте `BST_ADMIN_PHONE=+998XXXXXXXXX` со **своим** номером.
4. Синхронизируйте базу: `npm run db:sync -w @bst/api`, затем `npm run db:seed -w @bst/api`.
5. Запустите сайт + API + бот: `./START-LOCAL-WINDOWS.cmd`.
6. В другом PowerShell откройте `bst-navigator-admin`, выполните `npm install`, `npm run dev`.
7. Откройте `http://localhost:5174`: введите номер администратора и нажмите «Получить код». Код будет **в первом терминале** в строке `[API] [BST LOCAL OTP]`. Введите его в админке.

Только для разработки! API привязан к 127.0.0.1, все новые admin API требуют роль `admin`, а операции изменения направления проверяют Origin.
В опубликованном Cloudflare-проекте используется **Cloudflare Access** вместо локального OTP. Не переносите локальную схему авторизации в production.

Не отправляйте `.env`, SMS/OTP-коды, токены и базу в чаты.
