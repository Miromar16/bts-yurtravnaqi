# BTS Navigator — аудит безопасности бэкенда

> Дополнение после аудита: по отдельному поручению пользователя локальная SQLite сохранена в backup и миграция AuthSession применена. Проверки целостности, сохранения количества строк, readiness и каталога прошли. Исторические указания ниже о неприменённых миграциях описывают состояние на момент аудита; для локальной базы этот шаг уже выполнен. Удалённый D1 не изменён. Текущий статус и команды: [BACKEND_OPERATIONS_RU.md](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/BACKEND_OPERATIONS_RU.md).

Дата: 21 ноября 2026 года. Область: Node.js API, Vue-клиент, Prisma/SQLite, Cloudflare Worker/D1, Telegram-бот, авторизация, роли, обработка данных и эксплуатационная конфигурация.

## Результат и границы

Подтверждённые проблемы исправлены в рабочей копии. Критических P0 в проверенной области не подтверждено. Найдены существенные проблемы управления сессиями, конкурентных операций, ограничений запросов и согласованности аудита; исправления проверены автоматическими регрессиями. Это прикладной аудит исходников и локальных исполнений, а не сертификация или доказательство отсутствия всех уязвимостей.

Рабочая база, пользовательские записи, `.env` и резервные копии не изменялись в рамках аудита. Проверки выполнялись на временных SQLite/D1 с искусственными пользователями. Не выполнялись production-запросы к Telegram, удалённому D1, публикация, push или развёртывание. Реальный Cloudflare Access/SSO проверялся только через локальные криптографические фикстуры и границы доверия в коде.

**Перед запуском обновлённой версии необходимы новые миграции. На рабочую базу они намеренно не применены.**

## Подтверждённые находки и исправления

Приоритеты: P1 — высокий, P2 — средний, P3 — низкий. Приоритет учитывает предусловия эксплуатации; наличие маршрута само по себе не считается уязвимостью.

| Приоритет | Проблема и условие | Исправление | Проверка |
|---|---|---|---|
| P1 | Ранее выданная cookie продолжала действовать после logout; изменение привилегированной роли не отзывалось надёжно по состоянию БД | Общая проверка JWT и постоянный реестр AuthSession; проверяются issuer, audience, алгоритм, срок, sub, jti и текущая роль пользователя; logout удаляет сессию | Повтор cookie после logout, понижение роли, отрицательная матрица ролей, синтетические JWT |
| P2 | Неполная защита изменяющих browser-запросов от CSRF; SameSite уже снижал риск, но не заменял проверку происхождения | Origin allowlist, запрет null/cross-site, обязательный X-BST-Request при отсутствии Origin; отдельная секретная аутентификация webhook/bridge | Запросы с чужим Origin, без заголовков, с доверенным Origin |
| P2 | Worker хранил ограничения в памяти экземпляра; параллельные OTP обходили последовательный cooldown; IP-заголовкам требовалась граница доверия | Атомарные D1-счётчики и cooldown; очистка подставных IP-заголовков; Node использует адрес соединения; bridge получает отдельный бюджет только после проверки секрета | Конкурентные OTP, подмена IP, попытка менять telegramId без действительного секрета |
| P2 | Параллельное завершение теста могло дублировать результаты; запись ответов недостаточно учитывала закрытие теста | Node-транзакция с условным завершением; уникальный D1-маркер завершения и batch; запись ответов только в открытый тест | Два завершения дают 200/409; проверены закрытые ответы и четыре подходящие рекомендации для 9 класса |
| P2 | Изменение администратором и запись аудита не всегда были одной атомарной операцией | Prisma-транзакции и D1 batch; фиксированный список таблиц/полей, связанные SQL-параметры | Искусственная ошибка вставки аудита откатывает изменение и в SQLite, и в D1 |
| P2 | Повтор webhook мог повторить обработку; незавершённый захват требовал восстановления | Постоянные receipts, lease и claimToken; завершённый повтор подтверждается, выполняющийся повтор получает 503 для повторной доставки | Повтор update_id и контроль секрета; реальные Telegram-обновления не отправлялись |
| P2 | Одноразовый билет входа передавался в query и мог попасть в HTTP-логи URL | Новые ссылки используют fragment; клиент немедленно убирает билет; старые query-ссылки поддерживаются | Браузерные сценарии для нового fragment и старого query |
| P2 | Ответ запроса OTP явно раскрывал регистрацию телефона | Единый успешный формат для существующего и неизвестного номера, одинаковый cooldown; текст интерфейса приведён в соответствие | Сравнение формы ответов и параллельных запросов; временной канал полностью не устранён |
| P2 | Реальный Worker использовал неподходящую точку входа Prisma; успешного bundling было недостаточно для работоспособности | Используется edge entrypoint, добавлена строгая проверка типов Worker | Реальный локальный workerd/D1, каталог и защищённые операции; deploy dry-run |
| P2 | Закрытие аккаунта могло падать из-за зависимостей learning tasks/paths; удаление сотрудника конфликтовало с аудитом | Правильный порядок удаления зависимостей и атомарность; удаление staff запрещено, сохранение аудита явно учитывается | Интеграционные проверки удаления и отказа для staff |
| P3 | Избыточные детали ошибок, небезопасные defaults dev OTP, отсутствие части ограничений ресурсов | Безопасные ответы, requestId, таймауты сервера/Telegram, ограниченные OTP-кэши; dev OTP только при явном флаге вне production на loopback | Ошибочный JSON, лимиты, отрицательные сценарии; браузерный API не раскрывает код |

Новая оценка доступна только аутентифицированному студенту с подтверждённым телефоном. Существующий доступ владельца к историческим гостевым результатам сохранён. Ответы API используют no-store; Worker добавляет защитные заголовки без изменения дизайна. Новых зависимостей и принудительных major-обновлений на этапе аудита не добавлялось.

## Основные участки кода

- [Общие сессии](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/apps/api/src/security/sessions.ts:1), [защита запросов](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/apps/api/src/security/requests.ts:1), [ключи ограничений](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/apps/api/src/security/auth-rate-key.ts:1).
- [Node API](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/apps/api/src/app.ts:1), [admin](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/apps/api/src/routes/admin.ts:1), [auth](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/apps/api/src/routes/auth.ts:1), [Telegram](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/apps/api/src/routes/telegram.ts:1), [ошибки](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/apps/api/src/middleware/errors.ts:1), [HTTP-сервер](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/apps/api/src/index.ts:1).
- [Worker API](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/cloudflare/api.ts:1), [атомарные административные операции](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/cloudflare/audited-write.ts:1), [обёртка Worker](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/cloudflare/worker.ts:1).
- [Миграция SQLite](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/apps/api/prisma/migrations/20261121090000_auth_sessions/migration.sql:1), [D1 сессии](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/cloudflare/migrations/0005_auth_sessions.sql:1), [D1 защитные таблицы](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/cloudflare/migrations/0006_security_limits.sql:1).

Ниже приведена инвентаризация маршрутов с номерами строк текущей рабочей копии. Она показывает непосредственные guards в объявлениях; общие middleware и проверки внутри обработчиков необходимо учитывать дополнительно. Пустая колонка guards не означает отсутствие защиты.

## Выполненные проверки

| Проверка | Результат |
|---|---|
| npm run test:security | 75 тестов API в пяти файлах + 91 проверка локального Worker/D1, успешно |
| npm run test:e2e | 6 браузерных сценариев, успешно |
| Каталог в браузере | Все восемь направлений и оба фильтра присутствуют; проверено на изолированном стенде |
| npm run test:telegram-python | 13 тестов, успешно |
| npm run cf:build | Prisma Client, сборка Vue и подготовка assets, успешно |
| npm run build -w @bst/api | Проверка типов Node, успешно; этот workspace использует tsc --noEmit и запускается через tsx |
| npm run typecheck:cloudflare | Строгая проверка типов, успешно |
| wrangler deploy --dry-run | Успешная упаковка; публикация не выполнялась |
| npm audit, сохранённый результат | 0 известных уязвимостей; это результат базы advisories, а не гарантия безопасности |
| git diff --check | Успешно; предупреждения LF/CRLF не являются ошибками whitespace |
| Lint | Отдельная конфигурация/команда не настроена, результат lint не заявляется |

Дополнительно пройдены контрактные проверки Telegram, OTP, Prisma, Cloudflare layout, локального стека, школьных заявок и локальной авторизации staff. Эти статические проверки дополняют реальные HTTP-тесты, а не заменяют их.

Доказательства прогонов сохранены локально в игнорируемом `.cache`: `security-final-tests.log`, `security-final-e2e.log`, `security-final-build.log`, `security-final-dry-run.log`, `security-audit-dependencies.json`, `security-route-inventory.json`. Для повторного запуска используйте команды из таблицы; они не заменяют проверку production-конфигурации.

## Секреты и история

Проверено 190 текстовых файлов рабочей копии, а также 247 текстовых Git-объектов из 16 коммитов. Подтверждённых секретов в этой проверке не обнаружено. Один исторический кандидат в TELEGRAM-APPLICATION-FLOW.md:36 классифицирован как шаблон с маркерами подстановки; действительному локальному токену он не соответствует. Значения `.env` не публиковались. Ротация секрета или переписывание истории исключительно из-за этого шаблона не требуется. Ограничения сканера, иные форматы секретов и внешние журналы остаются вне такого доказательства.

## Изменённые файлы

Изменения данного аудита перечислены группами; часть файлов также содержит форматирование.

- API: `apps/api/src/app.ts`, `index.ts`, `middleware/errors.ts`, `routes/admin.ts`, `routes/auth.ts`, `routes/context.ts`, `routes/telegram.ts`; новые `security/sessions.ts`, `security/requests.ts`, `security/auth-rate-key.ts` и его тест; `access-security.test.ts`, `app.integration.test.ts`.
- БД: обе `prisma/schema.prisma`, новая SQLite-миграция `20261121090000_auth_sessions`, D1-миграции `0005_auth_sessions.sql`, `0006_security_limits.sql`.
- Cloudflare: `api.ts`, `worker.ts`, новые `audited-write.ts`, `tsconfig.json`.
- Веб: `apps/web/src/App.vue`, `main.ts`, `lib/api.ts`, `views/Login.vue`, `views/Test.vue`. Обновлены передача билета, заголовок запроса и пояснение OTP; дизайн не перерабатывался.
- Telegram: `telegram-python-bot/bot.py`, `bot_helpers.py`, тесты `test_application_notification.py`, `test_bot_flow.py`, `test_web_contract.py`.
- Проверки: `scripts/check-worker-security.mjs`, `security-inventory.mjs`, `source-contract.mjs`, `check-admission-school.mjs`, `check-local-stack.mjs`, `check-staff-telegram-local.mjs`, `check-telegram-flow.mjs`, `check-telegram-otp.mjs`, `start-e2e.mjs`, `verify-prisma-client.mjs`, `tests/flow.spec.ts`.
- Конфигурация и документация: `package.json`, `.gitignore`, этот отчёт. Lockfile в рамках аудита не менялся.

Имеющиеся изменения `AlumniCarousel.vue` и `program-photos.ts` не относятся к аудиту безопасности и не включены в его результат.

## Что необходимо перед выкладкой

1. Сделать и проверить резервную копию целевой БД. Для локального Node после проверки DATABASE_URL выполнить `npm run db:deploy -w @bst/api`. Команда применяет все ожидающие миграции: сначала изучить их статус. Не использовать reset, seed или повторную baseline для обновления существующей базы.
2. Для D1 проверить историю миграций и после резервного копирования применить новые `0005` и `0006` штатным процессом оператора. Удалённое применение в рамках аудита не выполнялось. Новая схема должна быть готова до переключения трафика на новую версию.
3. Учесть, что cookie authVersion 2 больше не принимаются: пользователям потребуется повторный вход. Проверить `/api/ready`; без новой AuthSession он не должен показывать готовность.
4. Проверить HTTPS, реальные WEB_ORIGIN/ADMIN_ORIGIN/PUBLIC_SITE_ORIGIN, закрытые JWT/bridge/webhook secrets и production-флаги. Не копировать тестовые ключи из проверок. Проверить Access audience/team, список разрешённых сотрудников и MFA на реальном Cloudflare Access.
5. Проверить границы прокси: Node не должен безусловно доверять forwarded-заголовкам; при добавлении reverse proxy задать конкретные доверенные адреса. У Worker проверить поведение платформенного CF-Connecting-IP в фактической схеме размещения.
6. На staging вручную пройти реальный Telegram-вход, вход администратора/консультанта, отзыв роли, logout, заявку и восстановление из резервной копии. Эти действия с реальными внешними системами не заменены локальными фикстурами.

## Оставшиеся ограничения и практические улучшения

- Node использует ограничения в памяти процесса. Для нескольких реплик нужен общий store; D1-вариант уже хранит счётчики постоянно. Подобрать бюджеты под школьный NAT и реальную нагрузку, добавить WAF и наблюдение за 429/5xx без содержимого чувствительных запросов.
- OTP больше не раскрывает регистрацию явным ответом, но время доставки и выполнения может различаться. Если требуется строгая приватность, перенести доставку в очередь с единообразным ответом. Не заявляется constant-time поведение.
- Срок сессии — семь дней; отдельного idle timeout и интерфейса «завершить все сессии» нет. Для staff полезны более короткий срок, управление устройствами и MFA через Access.
- Telegram — доставка как минимум один раз. Сбой между внешней отправкой и фиксацией результата может дать повтор уведомления; абсолютно однократная внешняя доставка не обещается.
- Проверены повторное завершение и запрет изменения закрытого теста. Произвольное расписание одновременного ответа из другой вкладки и чтения снимка для расчёта отдельно не доказано. При необходимости строгой согласованности добавить версию ответов и optimistic concurrency.
- Исторические query-билеты могли попасть в ранее существовавшие журналы. Новые fragment-ссылки предотвращают передачу билета серверу в URL, но не очищают внешнюю историю. Пересмотреть сроки хранения журналов и доступ к ним.
- Требуются эксплуатационные политики резервных копий, восстановления, хранения персональных данных/аудита и мониторинга. Полная CSP для скриптов/изображений требует отдельной инвентаризации ресурсов; сейчас применены совместимые ограничения.

## Ответы по результату

**Были ли реальные проблемы?** Да: состояние привилегий и отзыв сессий, атомарность операций, ограничения Worker и ошибки реального D1-исполнения подтверждены кодом и воспроизводимыми локальными сценариями.

**Чем доказано исправление?** Негативными проверками ролей и JWT, повторным использованием cookie, конкурентными запросами, искусственным отказом аудита, реальным локальным Worker/D1 и браузерным прохождением пользовательского сценария.

**Можно ли выкладывать сразу?** Сборка и локальные проверки проходят. Без миграций и проверки реальных Access/Telegram/HTTPS-настроек production-готовность не подтверждается.

**Какие риски остались?** Эксплуатационные настройки, многорепличные лимиты Node, временной канал OTP, crash-повторы уведомлений и отдельно не доказанные межвкладочные расписания.

**Какие backend-функции действительно нужны дальше?** Отзыв всех сессий/управление устройствами, наблюдаемость очередей и отказов, процедуры восстановления и хранения данных. Новые бизнес-модули ради безопасности не нужны.

**Что улучшать практически?** Сначала миграции и staging-проверка интеграций, затем мониторинг/backup restore и общий store при масштабировании; дополнительные функции вводить по реальным требованиям.

## Методика

Проверка ориентировалась на [OWASP API Security Top 10 2023](https://api-security.owasp.org/editions/2023/en/0x00-header/) и применимые требования [OWASP ASVS](https://asvs.owasp.org/), без заявления о полной сертификации. Рассмотрены объектная и ролевая авторизация, аутентификация, потребление ресурсов, бизнес-потоки, конфигурация, инвентарь API и внешние интеграции. Для браузерных границ использованы принципы [CSRF Prevention](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html) и [CORS Security](https://cheatsheetseries.owasp.org/cheatsheets/CORS_Security_Cheat_Sheet.html): CORS сам по себе не заменяет CSRF-защиту.

## Приложение: маршруты текущей рабочей копии


Всего деклараций: 123. Маршруты двух реализаций перечислены отдельно.

| Метод | Путь | Источник | Непосредственные guards |
|---|---|---|---|
| GET | `/api/health` | [apps/api/src/app.ts:88](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/apps/api/src/app.ts:88) | — |
| GET | `/api/ready` | [apps/api/src/app.ts:96](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/apps/api/src/app.ts:96) | — |
| GET | `/api/tests/current` | [apps/api/src/app.ts:230](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/apps/api/src/app.ts:230) | — |
| GET | `/api/tests/versions/:id` | [apps/api/src/app.ts:257](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/apps/api/src/app.ts:257) | — |
| POST | `/api/tests/sessions` | [apps/api/src/app.ts:281](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/apps/api/src/app.ts:281) | requireLogin |
| GET | `/api/tests/sessions/:id` | [apps/api/src/app.ts:314](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/apps/api/src/app.ts:314) | ownerSession |
| PUT | `/api/tests/sessions/:id/answers` | [apps/api/src/app.ts:325](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/apps/api/src/app.ts:325) | ownerSession |
| POST | `/api/tests/sessions/:id/complete` | [apps/api/src/app.ts:469](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/apps/api/src/app.ts:469) | ownerSession |
| GET | `/api/recommendations/:sessionId` | [apps/api/src/app.ts:481](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/apps/api/src/app.ts:481) | ownerSession |
| POST | `/api/recommendations/:sessionId/recalculate` | [apps/api/src/app.ts:489](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/apps/api/src/app.ts:489) | ownerSession |
| GET | `/api/institutions` | [apps/api/src/app.ts:521](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/apps/api/src/app.ts:521) | — |
| GET | `/api/institutions/:id` | [apps/api/src/app.ts:539](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/apps/api/src/app.ts:539) | — |
| GET | `/api/programs` | [apps/api/src/app.ts:563](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/apps/api/src/app.ts:563) | — |
| GET | `/api/programs/compare` | [apps/api/src/app.ts:601](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/apps/api/src/app.ts:601) | — |
| GET | `/api/programs/:id` | [apps/api/src/app.ts:614](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/apps/api/src/app.ts:614) | — |
| GET | `/api/study-groups` | [apps/api/src/app.ts:630](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/apps/api/src/app.ts:630) | — |
| GET | `/api/profile` | [apps/api/src/app.ts:656](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/apps/api/src/app.ts:656) | requireLogin |
| PATCH | `/api/profile` | [apps/api/src/app.ts:666](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/apps/api/src/app.ts:666) | requireLogin |
| GET | `/api/profile/results` | [apps/api/src/app.ts:686](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/apps/api/src/app.ts:686) | requireLogin |
| GET | `/api/profile/saved` | [apps/api/src/app.ts:705](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/apps/api/src/app.ts:705) | requireLogin |
| POST | `/api/profile/saved` | [apps/api/src/app.ts:720](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/apps/api/src/app.ts:720) | requireLogin |
| DELETE | `/api/profile/saved/:programId` | [apps/api/src/app.ts:739](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/apps/api/src/app.ts:739) | requireLogin |
| POST | `/api/consultations` | [apps/api/src/app.ts:749](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/apps/api/src/app.ts:749) | — |
| GET | `/api/consultations/my` | [apps/api/src/app.ts:769](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/apps/api/src/app.ts:769) | requireLogin |
| GET | `/api/admin/dashboard` | [apps/api/src/routes/admin.ts:11](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/apps/api/src/routes/admin.ts:11) | requireAdmin |
| GET | `/api/admin/consultations` | [apps/api/src/routes/admin.ts:21](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/apps/api/src/routes/admin.ts:21) | requireAdmin |
| GET | `/api/admin/admissions` | [apps/api/src/routes/admin.ts:22](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/apps/api/src/routes/admin.ts:22) | requireAdmin |
| PATCH | `/api/admin/admissions/:id` | [apps/api/src/routes/admin.ts:30](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/apps/api/src/routes/admin.ts:30) | requireAdmin |
| PATCH | `/api/admin/consultations/:id` | [apps/api/src/routes/admin.ts:37](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/apps/api/src/routes/admin.ts:37) | requireAdmin |
| GET | `/api/admin/questions` | [apps/api/src/routes/admin.ts:38](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/apps/api/src/routes/admin.ts:38) | requireAdmin |
| PATCH | `/api/admin/questions/:id` | [apps/api/src/routes/admin.ts:39](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/apps/api/src/routes/admin.ts:39) | requireSuperAdmin |
| GET | `/api/admin/institutions` | [apps/api/src/routes/admin.ts:44](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/apps/api/src/routes/admin.ts:44) | requireAdmin |
| POST | `/api/admin/institutions` | [apps/api/src/routes/admin.ts:45](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/apps/api/src/routes/admin.ts:45) | requireSuperAdmin |
| PATCH | `/api/admin/institutions/:id` | [apps/api/src/routes/admin.ts:50](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/apps/api/src/routes/admin.ts:50) | requireSuperAdmin |
| GET | `/api/admin/programs` | [apps/api/src/routes/admin.ts:55](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/apps/api/src/routes/admin.ts:55) | requireAdmin |
| POST | `/api/admin/programs` | [apps/api/src/routes/admin.ts:56](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/apps/api/src/routes/admin.ts:56) | requireSuperAdmin |
| PATCH | `/api/admin/programs/:id` | [apps/api/src/routes/admin.ts:61](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/apps/api/src/routes/admin.ts:61) | requireSuperAdmin |
| GET | `/api/admin/groups` | [apps/api/src/routes/admin.ts:66](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/apps/api/src/routes/admin.ts:66) | requireAdmin |
| POST | `/api/admin/groups` | [apps/api/src/routes/admin.ts:67](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/apps/api/src/routes/admin.ts:67) | requireSuperAdmin |
| PATCH | `/api/admin/groups/:id` | [apps/api/src/routes/admin.ts:72](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/apps/api/src/routes/admin.ts:72) | requireSuperAdmin |
| GET | `/api/cf-admin/overview` | [apps/api/src/routes/admin.ts:94](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/apps/api/src/routes/admin.ts:94) | localAdminActor |
| PATCH | `/api/cf-admin/admissions/:id` | [apps/api/src/routes/admin.ts:109](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/apps/api/src/routes/admin.ts:109) | localAdminActor |
| GET | `/api/directions` | [apps/api/src/routes/admin.ts:116](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/apps/api/src/routes/admin.ts:116) | localAdminActor |
| POST | `/api/directions` | [apps/api/src/routes/admin.ts:120](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/apps/api/src/routes/admin.ts:120) | localAdminActor |
| PATCH | `/api/directions/:id` | [apps/api/src/routes/admin.ts:125](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/apps/api/src/routes/admin.ts:125) | localAdminActor |
| DELETE | `/api/directions/:id` | [apps/api/src/routes/admin.ts:147](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/apps/api/src/routes/admin.ts:147) | localAdminActor |
| POST | `/api/admissions` | [apps/api/src/routes/admissions.ts:14](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/apps/api/src/routes/admissions.ts:14) | requireLogin |
| GET | `/api/admissions/by-session/:sessionId` | [apps/api/src/routes/admissions.ts:46](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/apps/api/src/routes/admissions.ts:46) | requireLogin |
| POST | `/api/auth/phone/request` | [apps/api/src/routes/auth.ts:45](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/apps/api/src/routes/auth.ts:45) | — |
| POST | `/api/auth/phone/verify` | [apps/api/src/routes/auth.ts:82](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/apps/api/src/routes/auth.ts:82) | — |
| POST | `/api/auth/login` | [apps/api/src/routes/auth.ts:130](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/apps/api/src/routes/auth.ts:130) | — |
| POST | `/api/auth/register` | [apps/api/src/routes/auth.ts:133](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/apps/api/src/routes/auth.ts:133) | — |
| POST | `/api/auth/logout` | [apps/api/src/routes/auth.ts:136](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/apps/api/src/routes/auth.ts:136) | — |
| GET | `/api/auth/me` | [apps/api/src/routes/auth.ts:144](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/apps/api/src/routes/auth.ts:144) | — |
| DELETE | `/api/auth/me` | [apps/api/src/routes/auth.ts:160](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/apps/api/src/routes/auth.ts:160) | requireLogin |
| POST | `/api/telegram/bot/contact` | [apps/api/src/routes/telegram.ts:178](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/apps/api/src/routes/telegram.ts:178) | requireBotBridge |
| POST | `/api/telegram/bot/otp/verify` | [apps/api/src/routes/telegram.ts:193](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/apps/api/src/routes/telegram.ts:193) | requireBotBridge |
| POST | `/api/telegram/bot/handoff` | [apps/api/src/routes/telegram.ts:204](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/apps/api/src/routes/telegram.ts:204) | requireBotBridge |
| POST | `/api/telegram/bot/notifications/claim` | [apps/api/src/routes/telegram.ts:229](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/apps/api/src/routes/telegram.ts:229) | requireBotBridge |
| POST | `/api/telegram/bot/notifications/ack` | [apps/api/src/routes/telegram.ts:290](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/apps/api/src/routes/telegram.ts:290) | requireBotBridge |
| POST | `/api/telegram/consume` | [apps/api/src/routes/telegram.ts:333](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/apps/api/src/routes/telegram.ts:333) | — |
| GET | `/api/health` | [cloudflare/api.ts:68](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/cloudflare/api.ts:68) | — |
| GET | `/api/ready` | [cloudflare/api.ts:69](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/cloudflare/api.ts:69) | — |
| POST | `/api/telegram/bot/contact` | [cloudflare/api.ts:201](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/cloudflare/api.ts:201) | requireBotBridge |
| POST | `/api/telegram/bot/otp/verify` | [cloudflare/api.ts:207](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/cloudflare/api.ts:207) | requireBotBridge |
| POST | `/api/telegram/bot/handoff` | [cloudflare/api.ts:212](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/cloudflare/api.ts:212) | requireBotBridge |
| POST | `/api/telegram/bot/notifications/claim` | [cloudflare/api.ts:225](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/cloudflare/api.ts:225) | requireBotBridge |
| POST | `/api/telegram/bot/notifications/ack` | [cloudflare/api.ts:257](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/cloudflare/api.ts:257) | requireBotBridge |
| POST | `/api/telegram/consume` | [cloudflare/api.ts:275](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/cloudflare/api.ts:275) | — |
| POST | `/api/auth/phone/request` | [cloudflare/api.ts:296](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/cloudflare/api.ts:296) | — |
| POST | `/api/auth/phone/verify` | [cloudflare/api.ts:328](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/cloudflare/api.ts:328) | — |
| POST | `/api/auth/login` | [cloudflare/api.ts:351](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/cloudflare/api.ts:351) | — |
| POST | `/api/auth/register` | [cloudflare/api.ts:352](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/cloudflare/api.ts:352) | — |
| POST | `/api/auth/logout` | [cloudflare/api.ts:353](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/cloudflare/api.ts:353) | — |
| GET | `/api/auth/me` | [cloudflare/api.ts:354](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/cloudflare/api.ts:354) | — |
| DELETE | `/api/auth/me` | [cloudflare/api.ts:364](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/cloudflare/api.ts:364) | requireLogin |
| GET | `/api/tests/current` | [cloudflare/api.ts:384](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/cloudflare/api.ts:384) | requireVerifiedStudent |
| GET | `/api/tests/versions/:id` | [cloudflare/api.ts:392](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/cloudflare/api.ts:392) | requireVerifiedStudent |
| POST | `/api/tests/sessions` | [cloudflare/api.ts:398](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/cloudflare/api.ts:398) | requireVerifiedStudent |
| GET | `/api/tests/sessions/:id` | [cloudflare/api.ts:406](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/cloudflare/api.ts:406) | ownerSession |
| PUT | `/api/tests/sessions/:id/answers` | [cloudflare/api.ts:411](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/cloudflare/api.ts:411) | ownerSession |
| POST | `/api/tests/sessions/:id/complete` | [cloudflare/api.ts:459](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/cloudflare/api.ts:459) | ownerSession |
| GET | `/api/recommendations/:sessionId` | [cloudflare/api.ts:477](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/cloudflare/api.ts:477) | ownerSession |
| POST | `/api/recommendations/:sessionId/recalculate` | [cloudflare/api.ts:486](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/cloudflare/api.ts:486) | ownerSession |
| GET | `/api/institutions` | [cloudflare/api.ts:506](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/cloudflare/api.ts:506) | — |
| GET | `/api/institutions/:id` | [cloudflare/api.ts:511](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/cloudflare/api.ts:511) | — |
| GET | `/api/programs` | [cloudflare/api.ts:516](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/cloudflare/api.ts:516) | — |
| GET | `/api/programs/compare` | [cloudflare/api.ts:522](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/cloudflare/api.ts:522) | — |
| GET | `/api/programs/:id` | [cloudflare/api.ts:527](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/cloudflare/api.ts:527) | — |
| GET | `/api/study-groups` | [cloudflare/api.ts:532](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/cloudflare/api.ts:532) | — |
| GET | `/api/profile` | [cloudflare/api.ts:539](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/cloudflare/api.ts:539) | requireLogin |
| PATCH | `/api/profile` | [cloudflare/api.ts:544](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/cloudflare/api.ts:544) | requireLogin |
| GET | `/api/profile/results` | [cloudflare/api.ts:550](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/cloudflare/api.ts:550) | requireLogin |
| GET | `/api/profile/saved` | [cloudflare/api.ts:555](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/cloudflare/api.ts:555) | requireLogin |
| POST | `/api/profile/saved` | [cloudflare/api.ts:560](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/cloudflare/api.ts:560) | requireLogin |
| DELETE | `/api/profile/saved/:programId` | [cloudflare/api.ts:567](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/cloudflare/api.ts:567) | requireLogin |
| POST | `/api/consultations` | [cloudflare/api.ts:568](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/cloudflare/api.ts:568) | — |
| GET | `/api/consultations/my` | [cloudflare/api.ts:573](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/cloudflare/api.ts:573) | requireLogin |
| POST | `/api/admissions` | [cloudflare/api.ts:584](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/cloudflare/api.ts:584) | requireLogin |
| GET | `/api/admissions/by-session/:sessionId` | [cloudflare/api.ts:613](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/cloudflare/api.ts:613) | requireLogin |
| GET | `/api/admin/dashboard` | [cloudflare/api.ts:621](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/cloudflare/api.ts:621) | requireAdmin |
| GET | `/api/admin/consultations` | [cloudflare/api.ts:631](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/cloudflare/api.ts:631) | requireAdmin |
| GET | `/api/admin/admissions` | [cloudflare/api.ts:632](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/cloudflare/api.ts:632) | requireAdmin |
| PATCH | `/api/admin/admissions/:id` | [cloudflare/api.ts:640](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/cloudflare/api.ts:640) | requireAdmin |
| PATCH | `/api/admin/consultations/:id` | [cloudflare/api.ts:647](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/cloudflare/api.ts:647) | requireAdmin |
| GET | `/api/admin/questions` | [cloudflare/api.ts:648](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/cloudflare/api.ts:648) | requireAdmin |
| PATCH | `/api/admin/questions/:id` | [cloudflare/api.ts:649](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/cloudflare/api.ts:649) | requireSuperAdmin |
| GET | `/api/admin/institutions` | [cloudflare/api.ts:654](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/cloudflare/api.ts:654) | requireAdmin |
| POST | `/api/admin/institutions` | [cloudflare/api.ts:655](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/cloudflare/api.ts:655) | requireSuperAdmin |
| PATCH | `/api/admin/institutions/:id` | [cloudflare/api.ts:660](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/cloudflare/api.ts:660) | requireSuperAdmin |
| GET | `/api/admin/programs` | [cloudflare/api.ts:665](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/cloudflare/api.ts:665) | requireAdmin |
| POST | `/api/admin/programs` | [cloudflare/api.ts:666](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/cloudflare/api.ts:666) | requireSuperAdmin |
| PATCH | `/api/admin/programs/:id` | [cloudflare/api.ts:671](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/cloudflare/api.ts:671) | requireSuperAdmin |
| GET | `/api/admin/groups` | [cloudflare/api.ts:676](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/cloudflare/api.ts:676) | requireAdmin |
| POST | `/api/admin/groups` | [cloudflare/api.ts:677](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/cloudflare/api.ts:677) | requireSuperAdmin |
| PATCH | `/api/admin/groups/:id` | [cloudflare/api.ts:682](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/cloudflare/api.ts:682) | requireSuperAdmin |
| GET | `/api/cf-admin/overview` | [cloudflare/api.ts:728](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/cloudflare/api.ts:728) | cfIdentity |
| PATCH | `/api/cf-admin/admissions/:id` | [cloudflare/api.ts:747](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/cloudflare/api.ts:747) | adminActor |
| GET | `/api/directions` | [cloudflare/api.ts:753](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/cloudflare/api.ts:753) | cfIdentity |
| POST | `/api/directions` | [cloudflare/api.ts:758](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/cloudflare/api.ts:758) | adminActor |
| PATCH | `/api/directions/:id` | [cloudflare/api.ts:765](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/cloudflare/api.ts:765) | adminActor |
| DELETE | `/api/directions/:id` | [cloudflare/api.ts:784](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/cloudflare/api.ts:784) | adminActor |
| POST | `/api/telegram/webhook` | [cloudflare/api.ts:878](C:/Users/user/Downloads/bts-navigator-main/bts-navigator-main/cloudflare/api.ts:878) | — |
