# Кнопка «Начать тест» — ссылка на обычный сайт

Главное меню Telegram-бота теперь inline: кнопка «Начать тест» — обычная URL-кнопка, **не Web App**. Одно нажатие ведёт на `https://bst-navigator.qabul.workers.dev/?lang=...`. Остальные семь категорий обрабатываются через `callback_query` внутри чата.

## Обновление

1. Замените файлы проекта этой версией и опубликуйте Worker: `npm run cf:deploy` (либо push GitHub с успешным Cloudflare Deploy).
2. Настройте webhook на приём `callback_query`: в корне проекта выполните `powershell -ExecutionPolicy Bypass -File .\scripts\enable-telegram-inline-menu.ps1`. Скрипт попросит токен бота и **тот же** `TELEGRAM_WEBHOOK_SECRET`, который уже сохранён в Cloudflare Runtime Secrets. Не публикуйте токены.
3. Отправьте боту `/start`, выберите язык и при необходимости поделитесь контактом заново — чтобы получить новое главное меню.
4. Проверьте, что URL-кнопка открывает обычный сайт (не Telegram Web App), а категории отвечают в чате.

Примечание: обычный URL может открыться во встроенном браузере Telegram в зависимости от настроек Telegram. Это не Mini App. Нельзя заставить Telegram всегда открывать Chrome или Safari из бота.
