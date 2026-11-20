# BST Navigator — исправление локального запуска (18.11.2026)

Эта версия исправляет четыре ошибки из пользовательского лога:

- `UnicodeDecodeError: ... cp1251` в Python 3.14: тесты теперь всегда читают исходники через UTF-8; Windows-скрипт также запускает Python с `-X utf8`.
- `FileNotFoundError: AdmissionApplicationModal.vue`: файл формы заявки, стили и связанные страницы включены в PATCH (в прошлый LOCAL PATCH компонент не вошёл).
- Старый `apps/api/.env` с `CHANGE_THIS_...` / `REPLACE_WITH_...`: локальный подготовительный скрипт автоматически создаёт **только отсутствующие или шаблонные** JWT/bridge секреты. Он не меняет настоящие секреты, URL базы, пользователей, `dev.db` или токен бота.
- Проверка бота теперь распознаёт `BOT_TOKEN` или `TELEGRAM_BOT_TOKEN` в конфигурации бота, а также `TELEGRAM_BOT_TOKEN` в API .env (который Python-бот уже умел подхватывать). Диагностика показывает, что именно не настроено, но никогда не печатает токены.

## Установка (PowerShell)

Остановите ранее запущенные процессы. Скопируйте `.env` и `apps/api/prisma/dev.db` в безопасное место. Распакуйте `BST-Navigator-Local-Start-REPAIR-PATCH.zip` поверх существующего проекта `bst-navigator` (пути в архиве уже относительные; не создавайте дополнительную вложенную папку):

```powershell
cd C:\Users\user\Desktop\bst-navigator
Expand-Archive -LiteralPath "$env:USERPROFILE\Downloads\BST-Navigator-Local-Start-REPAIR-PATCH.zip" -DestinationPath . -Force
.\SETUP-LOCAL-WINDOWS.cmd
```

После сообщения `Setup complete` проверьте статус (никаких секретов в выводе нет):

```powershell
node scripts/local-doctor.mjs --require-bot
```

Если все пункты `[ OK ]`, запустите:

```powershell
.\START-LOCAL-WINDOWS.cmd
```

Сайт: http://localhost:5173. Проверка API: http://127.0.0.1:3000/api/health. Бот доступен через Telegram Desktop на **том же** компьютере. Остановите старую копию бота, чтобы не было конфликта двух polling-процессов.

## Если статус токена всё ещё `[FIX]`

Откройте **локально** `notepad .\telegram-python-bot\.env`. Проверьте, что одна строка выглядит так:

```dotenv
BOT_TOKEN="ТОКЕН_ОТ_BOTFATHER"
BST_LOCAL_TEST_MODE="true"
BST_PUBLIC_WEB_URL="http://127.0.0.1:5173"
BST_BOT_API_URL="http://127.0.0.1:3000"
```

Не копируйте метки `ТОКЕН_ОТ_BOTFATHER`, `bot` перед токеном или ссылку `https://api.telegram.org/...`. Значение должно быть самим токеном. **Не присылайте** `.env`, токен, секрет или их снимки в чат. Если токен когда-либо был опубликован, перевыпустите его в BotFather.

Секрет `BST_BOT_BRIDGE_SECRET` в `telegram-python-bot/.env` обычно **не нужен**: Python-бот берёт его из `apps/api/.env`. Если в первом файле остался старый/шаблонный секрет, удалите только эту строку, иначе она перекроет правильный ключ.

Никогда не запускайте `prisma migrate reset` и не удаляйте SQLite-базу ради этого обновления. Локальный HTTP предназначен только для разработки, для публичного запуска нужен HTTPS и безопасная конфигурация сервера.
