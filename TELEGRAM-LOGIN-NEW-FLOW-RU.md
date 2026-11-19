# Новый вход BST Navigator через Telegram

## Бот (Cloudflare webhook)
`/start` → выбор языка → кнопка «Поделиться номером» → **сразу кнопка «Начать тест»**.
Не просит шестизначный код в чате. Принимается только собственный контакт: `contact.user_id === from.id`.
Одноразовая ссылка открывает `https://bst-navigator.qabul.workers.dev/` с временным токеном для входа, после чего сайт убирает токен из URL.
Старая структура меню (8 разделов) и локальный Python-бот не удаляются.

## Вход и регистрация на сайте
Открыть `/login` → ввести номер телефона, который ранее был отправлен боту → получить шестизначный код **в чате от BST Navigator**, ввести код на сайте.
Нельзя отправить код произвольному номеру: бот должен быть заранее запущен владельцем номера. Доставка работает через Telegram Bot API, не через официальный чат Verification Codes (для него потребуется Telegram Gateway и отдельный платный доступ).
Код действует 5 минут, не более 5 попыток, повторный запрос через 60 секунд; состояние хранится в Cloudflare D1 и не теряется между Worker-запросами.

## Публикация
1. Обновить код основного `bst-navigator` (не `bst-navigator-admin`).
2. Запустить в корне `npm run cf:db:remote`, чтобы применить `0004_website_telegram_otp.sql`.
3. `npm run cf:deploy` **или** push в GitHub с подключённой автоматической сборкой Cloudflare.
4. В Cloudflare Runtime Variables настроить `TELEGRAM_BOT_TOKEN` (Secret), `TELEGRAM_WEBHOOK_SECRET` (Secret), `PUBLIC_SITE_ORIGIN=https://bst-navigator.qabul.workers.dev` (без `/test`).
5. Webhook Telegram должен вести на `https://bst-navigator.qabul.workers.dev/api/telegram/webhook`.
6. Проверить `/start` → язык → собственный контакт → кнопку на главную страницу и `/login` → код в Telegram → вход.

**Секреты не включены в ZIP.** Не добавляйте токены в `wrangler.jsonc`, репозиторий или скриншоты.
