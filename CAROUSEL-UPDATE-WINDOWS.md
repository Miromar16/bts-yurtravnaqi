# Как установить карусель выпускников на работающий BST Navigator

На старом скриншоте жёлтая бегущая строка означает, что `Home.vue` из новой версии не попал в запущенный проект. Замена только CSS не поможет.

## Обновление только блока выпускников (самый безопасный путь)

1. Остановите Vite в терминале (`Ctrl+C`).
2. Сохраните резервную копию папки проекта, особенно SQLite `apps/api/prisma/dev.db` и ваши `.env`.
3. Скачайте ZIP **BST-Navigator-GRADUATES-PATCH.zip** и положите его в `Downloads`.
4. Откройте PowerShell в `C:\Users\user\Desktop\bst-navigator` и выполните:

```powershell
Expand-Archive -LiteralPath "$env:USERPROFILE\Downloads\BST-Navigator-GRADUATES-PATCH.zip" -DestinationPath . -Force
Select-String -Path .\apps\web\src\views\Home.vue -Pattern 'AlumniCarousel'
npm run dev
```

Вывод `Select-String` должен показать строки импорта и `<AlumniCarousel/>`. Если этого нет, изменена другая папка — найдите ту, где лежит `package.json` и откуда реально запускается `npm run dev`.

5. Откройте `http://localhost:5173` и нажмите `Ctrl+F5`.

## Что меняется

- `apps/web/src/views/Home.vue`: удалена текстовая лента, вставлен `<AlumniCarousel/>` сразу после первого экрана.
- `apps/web/src/components/AlumniCarousel.vue`: демо-карточки четырёх выпускников, три языка, навигация, автопрокрутка и свайп.
- `apps/web/src/alumni-carousel.css`: три карточки на компьютере, две на планшете, одна на телефоне.
- `apps/web/src/main.ts`: импорт стилей.
- `apps/web/public/alumni/`: локальные заглушки на случай, если временные фото Unsplash не загрузятся.

**Важно:** карточки вымышленные. Не объявляйте имена, истории и фотографии настоящими выпускниками BST, пока не получите реальные данные и разрешение на публикацию. Удаление `node_modules` или `db:setup` для обновления внешнего вида НЕ требуется.
