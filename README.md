# BST YURT RAVNAQI

**[Актуальная инструкция по запуску и проверке](START-RU.md)**

Для локальной демонстрации установите Node.js 24 LTS и запустите START-WINDOWS.cmd или выполните `npm ci` и `npm run dev`. Бот для демонстрации не требуется. Ниже сохранены исторические заметки из исходного репозитория.

---

# Запуск сайта + вашего Python Telegram-бота локально

**Для Windows:** см. [LOCAL-SETUP-RU.md](LOCAL-SETUP-RU.md). Один раз запустите `SETUP-LOCAL-WINDOWS.cmd`, вставьте токен в `telegram-python-bot/.env`, затем используйте `START-LOCAL-WINDOWS.cmd`. Секрет связи API подхватывается автоматически. Сайт без бота по-прежнему работает через `npm run dev`.

---

## 2026 BST: 8 listed directions and updated career interests test

See [BST-8-DIRECTIONS-UPDATE.md](BST-8-DIRECTIONS-UPDATE.md). To install this update on an existing local database, stop the dev server and run `npm run db:seed -w @bst/api` once, followed by `npm run dev`. Do not delete the SQLite database.

## Обновление: классы 5–11 и фотографии рекомендаций (16 ноября 2026)

Тест из **15 вопросов** теперь доступен для учеников **5, 6, 7, 8, 9, 10 и 11 классов**. Для 5–8 классов рекомендации являются только ориентиром для будущего образования — поступление возможно после соответствующего этапа школы и по действующим официальным правилам. В персональном отчёте фото учебной среды показываются рядом с рекомендуемыми программами, а программы ранжируются **строго по убыванию баллов**, включая старые отчёты. Фотографии — иллюстрации из локальной галереи BST, а не подтверждение обучения изображённого ученика на конкретной специальности.

Схему Prisma менять не надо: поле `grade` уже числовое. Для обновления существующего проекта выполните `npm run dev`; `db:setup` и удаление `dev.db` **не нужны**. Для быстрой проверки логики без npm-зависимостей: `npm run test:grade-recommendations` (Node.js 22). Новые картинки расположены в `apps/web/public/directions/`.

# BST YURT RAVNAQI — 3D Edition (Vue + Prisma MVP)

## UI redesign: campus-first homepage (November 2026)

The homepage now contains the complete searchable program directory, a scrolling alumni showcase and a real-photo campus hero. Header links lead to those homepage sections, while `/opportunities` is a dedicated college overview and future-paths page. The previous separate `/catalog` page redirects to `/#directions` to preserve legacy links. The decorative 9/11 route-switching panel is removed; the assessment now supports students in grades 5–11. Grades 5–8 receive exploratory, not admission-ready, recommendations. Original photos and the BST logo are included locally. Full details: `CAMPUS-REDESIGN-UPDATE.md`.

**Buxoro Soliq Texnikumi · Бухара, Узбекистан**

Проект использует оригинальный логотип BST, контрастный редакционный 3D-дизайн и фирменные navy `#0B0B49` и золотой `#D4AF37`. Интерфейс поддерживает **UZ / EN / RU**. Узбекские тексты используют обновлённую латиницу с буквами Ö, Ğ, Ş, Ç. Новый закон вступает в силу 22 апреля 2027 года.

> **Новый дизайн:** см. [`3D-DESIGN-NOTES.md`](3D-DESIGN-NOTES.md). Для визуального просмотра без Node.js откройте [`BST-Navigator-3D-PREVIEW.html`](BST-Navigator-3D-PREVIEW.html). Эта HTML-страница — только демо оформления, а рабочий сайт остаётся на Vue + API.

> **Уже есть настроенный проект?** Скопируйте обновлённые файлы поверх старых и запустите только `npm run dev`. `db:setup` повторять не надо, если база уже существует. Если предыдущая попытка не дошла до `Seed complete`, один раз выполните `npm run db:seed -w @bst/api`. На Windows можно воспользоваться `START-WINDOWS.cmd`.

> **Важное ограничение:** это **MVP для локальной разработки**, а не готовый публичный сервис. В базе есть 15 работающих вопросов и 12 **исключительно демонстрационных** программ, которые не являются проверенными действующими предложениями учебных заведений. До публикации нужны верификация данных, юридическая проверка обработки данных детей и полноценное тестирование.

## Архитектура

```text
bst-navigator/
├─ apps/
│  ├─ web/                 Vue 3 + TypeScript + Vite + Pinia + Router + Tailwind
│  │  ├─ public/bst-logo.jpg         Исходный логотип BST
│  │  └─ src/
│  │     ├─ views/         Home, Test, Results, Catalog, Institution, Compare,
│  │     │                Dashboard, Login, Admin
│  │     ├─ components/    Header, Footer, Radar, FuturePath, ConsultationModal
│  │     ├─ stores/        Локализация и сессия
│  │     └─ lib/           Типизированный клиент API
│  └─ api/                 Node.js + Express + TypeScript
│     ├─ prisma/           SQLite schema, seed, демонстрационные данные
│     └─ src/             REST API, local recommendation engine, Vitest
├─ tests/                  Сценарии Playwright
├─ .env.example
└─ playwright.config.ts
```

### Сначала настраиваемые данные, потом рекомендации

Приложение не использует внешний AI API. Алгоритм `apps/api/src/common/engine.ts` преобразует ответы в шесть векторов интересов, сопоставляет их с профилями специальностей, проверяет ступень образования, фильтрует по выбранному городу/формату и выдаёт ранжированные **условные** баллы. Он **не** диагностирует интеллект, не измеряет вероятность поступления и не подменяет эксперта по профориентации.

### Что реализовано

- Главная страница, фирменный дизайн, адаптивная навигация, три языка: узбекский (новая латиница), английский и русский.
- Выбор класса с 5-го по 11-й, города и формата, 15 поддерживающих, конкретных вопросов в 5 блоках, сохранение после каждого ответа в базе SQLite, восстановление незавершённого теста.
- Отдельные правила рекомендаций: для 5–8 классов — знакомство с направлениями на будущее; 9-й — программы после 9-го; 10–11-й — программы после 11-го. Это не проверка права на зачисление.
- Детерминированный локальный движок рекомендаций, сортировка по баллам от большего к меньшему, тематические фото учебной среды в рекомендациях, история запусков, визуализация Career DNA, объяснение по сильным сторонам и иллюстративная схема образовательного маршрута.
- Каталог программ и учреждений, фильтры, карточка учреждения, демонстрационные группы, сравнение до 3 программ.
- Вход/регистрация по номеру +998 и одноразовому коду (в локальной версии код выводится в терминале; SMS ещё не подключена), HttpOnly JWT cookie, личный кабинет, сохранённые программы и история пройденных тестов.
- Заявка на консультацию **только при отдельном согласии** и управление её статусом сотрудниками.
- Админ-панель с реальной статистикой из SQLite, просмотром заявок, редактированием формулировок вопросов и статусов программ/учреждений. Создание учреждений/программ/групп предусмотрено в API.
- Ключевые проверки логики Vitest и сценарии Playwright (исходники тестов).

### Что ещё не закончено (следующие этапы)

- Реальная, подтверждённая база учебных заведений, программ, условий приёма и свободных мест.
- Полный конструктор версий теста и весов внутри UI админ-панели (сейчас доступно через структуру seed / backend).
- Объективная валидация алгоритма совместно с образовательными консультантами и исследование качества рекомендаций.
- Parent View с механизмом подтверждённого согласия, игровые задания Career Quest, полноценный Skill Gap Analysis, интерактивный AI Career Mentor.
- Учебный план с проверенными дедлайнами и расширенная аналитика по обезличенным данным.
- Дополнительная безопасность для production: обязательная политика приватности, управление согласием, anti-CSRF, мониторинг, бэкапы, правовые основания, проверка требований Узбекистана к данным несовершеннолетних.

## Запуск на Windows (PowerShell)

Понадобятся **Node.js 22 LTS или 20 LTS**, npm и доступ к интернету для первой установки.

Распакуйте ZIP в удобную папку, откройте терминал **в корневой папке** `bst-navigator`.

```powershell
npm install
npm run db:setup
npm run dev

# При следующих запусках: только npm run dev
```

Откройте:

- **Frontend:** http://localhost:5173
- **Backend:** http://localhost:3000/api/health
- **Prisma Studio (по желанию):** `npm run db:studio`

База SQLite создаётся автоматически в `apps/api/prisma/dev.db`.

> Если `npm install` не выполнен, сервер не запустится. Зависимости намеренно не вложены в ZIP. В среде сборки, в которой формировался архив, npm registry был недоступен — **полноценную сборку и тесты здесь выполнить не удалось**. Перед использованием запустите команды ниже на своём компьютере.

### Вход по номеру (+998) и база данных

Электронная почта и пароль больше не используются для входа. Пользователь вводит девять цифр после `+998`, запрашивает **6-значный одноразовый код**, подтверждает его и попадает в личный кабинет. Если номера ещё нет в базе, аккаунт создаётся после подтверждения кода.

**Локальная разработка:** SMS-провайдер пока не подключён. Одноразовый код появится только в окне PowerShell, в котором запущен backend, в строке вида `[BST LOCAL OTP] +998...: 123456`. Код действует 5 минут, лимит 5 неверных попыток и 60 секунд между запросами на один номер. Коды не возвращаются по API и не показываются в браузере. В публичном режиме без SMS-провайдера вход закрыт (HTTP 503); **не публикуйте такой backend в интернете**.

Файл `apps/api/.env` создаётся автоматически при первом `npm run dev` или `npm run db:setup`, с уникальным секретом JWT. Укажите свой номер для администратора в `apps/api/.env`:

```dotenv
DATABASE_URL="file:./dev.db"
JWT_SECRET="PASTE_A_UNIQUE_RANDOM_SECRET_AT_LEAST_32_CHARACTERS"
BST_ADMIN_PHONE="+998XXXXXXXXX"  # Замените X на ваш номер без пробелов
BST_DEV_OTP="true"
PORT=3000
WEB_ORIGIN="http://localhost:5173"
```

После изменения `BST_ADMIN_PHONE` выполните один раз `npm run db:seed -w @bst/api`, чтобы связать проверенный номер с ролью администратора.

**Если вы уже запускали предыдущую версию с SQLite и хотите сохранить данные** — остановите `npm run dev`, сделайте копию `apps/api/prisma/dev.db`, затем выполните один раз:

```powershell
npm run db:upgrade
npm run dev
```

Команда `db:upgrade` добавляет новые необязательные поля номера телефона в текущую базу без удаления пользователей, тестов и результатов и повторно запускает seed. На Windows `START-WINDOWS.cmd` автоматически выполняет обновление один раз для существующей базы. Для нового проекта без базы используйте `npm install`, `npm run db:setup`, `npm run dev`.

Существующие аккаунты с email остаются в БД, но старые сессии входа становятся недействительными и у аккаунтов нет подтверждённых телефонов; их нужно привязать к номеру вручную с проверкой владельца. Аккаунт администратора из старой версии можно связать с `BST_ADMIN_PHONE` через `BST_ADMIN_EMAIL` в конфигурации перед запуском seed; повторный запуск seed не удаляет старые записи. Войдите под номером администратора, используя код из терминала, и откройте `/admin`.

### Проверки

```powershell
npm run build
npm run test
npx playwright install chromium
npm run test:e2e
```

Перед E2E сначала настройте базу (`db:setup` для новой, `db:upgrade` для существующей). E2E запускает dev-сервер автоматически. При повторном запуске тестов могут создаваться новые гостевые сессии.

### API (выборочно)

- `GET /api/tests/current`
- `POST /api/tests/sessions`
- `PUT /api/tests/sessions/:id/answers`
- `POST /api/tests/sessions/:id/complete`
- `GET /api/recommendations/:sessionId`
- `GET /api/institutions`, `GET /api/programs`, `GET /api/programs/compare?ids=...`
- `POST /api/auth/phone/request`, `POST /api/auth/phone/verify`, `GET /api/auth/me`
- `GET /api/profile/results`, `GET /api/profile/saved`, `POST /api/profile/saved`
- `POST /api/consultations`
- `GET /api/admin/dashboard`, `GET /api/admin/questions`, `PATCH /api/admin/questions/:id`

Все чувствительные операции проверяют аутентификацию на backend. Гостевые сессии привязаны к HttpOnly browser cookie; после подтверждения номера они переносятся в аккаунт. История рекомендаций сохраняется с идентификатором набора вычислений и версией алгоритма.

### Чек-лист перед запуском для реальных школьников

1. Удалить или заменить все DEMO-записи реальными проверенными сведениями.
2. Обсудить тест и подбор баллов с профориентологом; проверить справедливость и понятность результатов.
3. Проверить вопросы, связанные с несовершеннолетними, согласиями и национальными правилами защиты данных.
4. Запустить сборку, Vitest и Playwright, проверить мобильные браузеры и безопасность API.
5. Добавить официальную политику конфиденциальности и процедуру удаления данных, провести проверку безопасности перед production.

Содержание задания, переданного при разработке, сохранено в `SPECIFICATION_RU.md`.

При локальном тестировании OTP включён по умолчанию, если `NODE_ENV` не `production` и запрос идёт с localhost. Для отключения поставьте `BST_DEV_OTP="false"` в `apps/api/.env`. Код из терминала доступен только при запуске с локального компьютера.

## Existing Telegram bot (Python aiogram)

The actual uploaded Buxoro Soliq bot has been adapted in [`telegram-python-bot/`](telegram-python-bot/), with UZ / RU / EN, the eight up-to-date programs, owner-verified contact, one-time link to BST's 15-question test and the post-result application workflow. Read `telegram-python-bot/README.md` before installing. The uploaded `.env` / token are intentionally excluded from all downloads; rotate the old token before public deployment.

# bts-navigator
