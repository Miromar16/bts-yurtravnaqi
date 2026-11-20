# BST Navigator — переход на продакшн и очистка D1

**ВНИМАНИЕ: очистка необратимо удалит аккаунты, персональные данные, результаты и заявки из рабочей D1.**
Админские учётные записи в **User** (если они есть) также удаляются. Отдельный проект админки не изменён.

Скрипт также заменяет устаревшую фразу о демонстрации в описании техникума, если она ещё есть в D1, но не объявляет непроверенные программы официально подтверждёнными.

## Что изменено
- `/test` и `/results/:id` требуют зарегистрированного пользователя; неавторизованные переходят на `/login?redirect=/test`.
- API сам проверяет реального пользователя с подтверждённым телефоном в D1, а не только JWT и не cookie гостя.
- Новый тест создаётся только с `userId`, не с guestKey.
- Вход по номеру через Telegram-код сохранён. После входа пользователь возвращается к тесту.
- Сайт больше не показывает публичную маркировку «демо». Непроверенные программы не выдаются за проверенные. Вымышленные карточки выпускников убраны.
- Вопросы, опубликованная версия теста, направления и настройки остаются.

## Порядок на Windows (PowerShell)

### 1. Опубликуй файлы через подключённый GitHub
```powershell
git add .
git commit -m "Require verified registration before test and prepare production reset"
git push origin main
```
Убедись, что сборка Cloudflare прошла успешно. Желательно проводить обнуление в период без посетителей, чтобы никто не регистрировался одновременно с удалением. Для ручного деплоя: `npm run cf:deploy`.

### 2. Резервная копия удаляемых данных (обязательно)
В корне BST Navigator выполни:
```powershell
npx wrangler d1 export bst-navigator-db --remote --output .\bst-backup-before-reset.sql --config cloudflare/wrangler.jsonc
```
Не публикуй резервную копию в GitHub: в ней будут номера и персональные данные. Храни её в приватном месте.

### 3. Только после проверки резервной копии очисти D1
```powershell
npx wrangler d1 execute bst-navigator-db --remote --file=cloudflare/manual/reset-user-data.sql --config cloudflare/wrangler.jsonc
```
**Выполняй ОДИН РАЗ.** Не добавляй `reset-user-data.sql` в `cloudflare/migrations` и не запускай его как шаг сборки. Скрипт специально лежит в `cloudflare/manual`, чтобы он не удалял новых пользователей при будущих деплоях.

### 4. Проверь, что аккаунтов больше нет
```powershell
npx wrangler d1 execute bst-navigator-db --remote --command="SELECT COUNT(*) AS users FROM User" --config cloudflare/wrangler.jsonc
npx wrangler d1 execute bst-navigator-db --remote --command="SELECT COUNT(*) AS tests FROM TestVersion" --config cloudflare/wrangler.jsonc
```
Первый запрос должен вернуть `0`. Второй — хотя бы `1`, если тест был ранее заполнен.

### 5. Проверь браузер
Открой сайт в режиме инкогнито и перейди на `https://bst-navigator.qabul.workers.dev/test` — должен открыться `/login`.
Для первого пользователя: `/start` → выбор языка → передача своего контакта → вход на сайте по Telegram (с помощью кода или одноразовой ссылки). Новые пользователи после этого могут проходить тест.

**Примечание:** миграции применяются отдельно (`npm run cf:db:remote`), но `reset-user-data.sql` — это не миграция и сам не запускается. Нельзя очистить удалённую базу простым обновлением ZIP или GitHub.
