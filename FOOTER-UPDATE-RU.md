# Обновление футера BST YURT RAVNAQI

Распакуйте архив в текущую корневую папку bst-navigator. Замените только apps/web/src/components/Footer.vue, добавьте apps/web/public/bst-telegram-qr.png. Остальные правки, включая возможности и логотипы партнёров, не затрагиваются.

Контакты: существующий телефон +998 65 220 22 55; e-mail buxsoliq@inbox.uz и адрес из https://nqaae.uz/uz/vocational/203329634; карточка Яндекс Карт https://yandex.uz/maps/org/120973612275/; расписание пн–пт 08:00–17:00 из https://www.goldenpages.uz/uz/company/?Id=97090 (проверьте актуальность перед публикацией). Сайт soliqtexnikum.uz. Telegram https://t.me/bux_soliqtexnikum. QR сгенерирован заново для этой ссылки, локальный PNG проверен декодированием. Неподтверждённый Instagram не отображается до настройки VITE_INSTAGRAM_URL.

Проверено: компиляция Vue SFC (script/template/scoped CSS), имена иконок, декодирование QR. Полная сборка и визуальная проверка живой карты не выполнялись. Карта загружается лениво из внешнего iframe, отдельная ссылка на карточку учреждения остаётся доступной. Backend, Worker, D1 и бот не изменялись.

Проверка и публикация из корня проекта:

```powershell
npm run cf:build
```

Если сборка успешна и используется автоматический деплой Git:

```powershell
git add apps/web/src/components/Footer.vue apps/web/public/bst-telegram-qr.png
git commit -m "Add college contacts, Yandex map and Telegram QR to footer"
git push origin main
```

При ручном деплое вместо Git-публикации: `npm run cf:deploy`.
