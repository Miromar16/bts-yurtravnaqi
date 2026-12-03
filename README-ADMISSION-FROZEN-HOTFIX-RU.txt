BST Navigator — исправление формы заявки на основе архива (11)

Это точечный hotfix защищённой замороженной сборки Cloudflare, а не восстановление
устаревших TypeScript-исходников backend. Не используйте для этого релиза обычный
cloudflare/wrangler.jsonc или npm run cf:deploy: они собирают другой, проблемный API.

Что изменилось:
- Buxoro shahri / Buxoro viloyati (без города Бухары).
- Davlat maktabi / Xususiy maktab, затем список школ, область сгруппирована по районам.
- 561 школа: 45 + 8 (город), 486 + 22 (область); дополнительно 4 варианта «Другая школа».
- Статус обучения удалён из формы; в существующее текстовое поле schoolStatus
  автоматически записывается unspecified. Старые studying/graduated принимаются.
- Полное название школы с районом и типом передаётся в существующее поле school.
- Проверки принадлежности сессии, телефона, согласия, доступа, CSRF, лимитов и
  атомарного аудита не изменены. База D1, миграции, WASM и конфиги не изменены.
- Новый каталог frontend хранится отдельно от замороженных исходников shared.
- В рабочем Worker изменены только список допустимых школ, default статуса и
  три информационных текста меню Telegram. SHA-256 нового worker.js зафиксирован
  в check-frozen-backend.mjs; контроль WASM и исходного baseline оставлен неизменным.
- Локальная страница Admin.vue не показывает статус; отдельный production admin
  отсутствует в архиве и может требовать адаптации отображения unspecified.

Шаги (PowerShell, из корня проекта):
1. Распаковать ZIP поверх актуального проекта (11), с заменой файлов.
2. node cloudflare/scripts/check-frozen-backend.mjs
3. node scripts/check-admission-catalog.mjs
4. npm run cf:build
5. npm run test:security:worker -- --frozen
   Это тест фактического замороженного Worker с отдельной локальной D1 и
   синтетическими данными, а не тест устаревшего cloudflare/api.ts. Не использует
   удалённую D1 и реальный Telegram-токен. Должен завершиться PASS.
   При любом падении теста НЕ деплоить, прислать лог. Не удалять проверки.
6. Только после успешных шагов 2–5: git status; добавить файлы патча (список ниже),
   commit/push. Существующие настройки Cloudflare оставить:
   Build: node cloudflare/scripts/check-frozen-backend.mjs && npm run cf:build
   Deploy: npx wrangler deploy --config cloudflare/wrangler.frontend.jsonc
7. После релиза проверить в браузере форму, новую заявку, отображение школы в
   отдельной админке и сообщение бота. Не создавать массовые тестовые заявки.
   Если релиз не работает, вернуться к предыдущей версии Worker через Cloudflare.

Проверено здесь: SHA-256 baseline и WASM; синтаксис worker.js; vue-tsc без ошибок;
565 допустимых значений каталога проверены на извлечённой схеме валидации Worker,
включая отсутствие статуса, старые статусы, недопустимые школы и отсутствие согласия.
Полный Vite build и локальный workerd/D1 тест здесь не запускались: архив содержит
Windows native зависимости, среда Linux. Старые тесты Telegram для bst_login
ссылаются на устаревший Test.vue и падают независимо от данной правки. Они не
заменяют локальный runtime тест. Исходный Express API и обычная TS-сборка Worker
всё ещё не синхронизированы с замороженной production-сборкой; это отдельная работа.

Файлы для коммита:
apps/web/src/components/AdmissionApplicationModal.vue
apps/web/src/lib/admission-schools.ts
apps/web/src/views/Admin.vue
cloudflare/frozen-production/worker.js
cloudflare/scripts/check-frozen-backend.mjs
scripts/check-admission-catalog.mjs
scripts/check-admission-school.mjs
scripts/check-worker-security.mjs
scripts/check-telegram-flow.mjs
telegram-python-bot/tests/test_web_contract.py
telegram-python-bot/bot.py
README-ADMISSION-FROZEN-HOTFIX-RU.txt
