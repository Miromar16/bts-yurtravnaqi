# BST Navigator — выпускники на главной

Старую движущуюся жёлтую ленту с повторяющимися словами убрали из `apps/web/src/views/Home.vue`. Вместо неё показывается горизонтальная карусель **«Лучшие выпускники»** сразу под первым экраном.

## Сейчас

- Три карточки с фото сверху и именем, направлением, описанием снизу на широком экране.
- Две карточки на планшете, одна на телефоне.
- Кнопки «влево/вправо», индикаторы и перелистывание пальцем на телефоне.
- Автоматическое переключение раз в 6,5 секунд; останавливается при наведении/фокусе и при включённом режиме «уменьшение анимаций».
- Русский, узбекский и английский языки.
- Фотографии временно берутся из Unsplash через HTTPS, при отсутствии интернета показываются локальные SVG-заглушки.
- Сейчас все имена и описания **вымышленные**. Компонент содержит заметную пометку «Демо», чтобы не выдавать персонажей за реальных выпускников BST.

## Как поставить реальные данные

Откройте `apps/web/src/components/AlumniCarousel.vue`, найдите массив `graduates` и измените поля `name`, `direction`, `description` и `photo`. Для надёжности лучше поместить подтверждённые фото в `apps/web/public/alumni/` и задать пути вида `/alumni/имя-файла.jpg`. Использовать фотографию, полное имя и сведения о выпускнике на публичном сайте следует с согласия человека и после проверки данных. После заполнения настоящих данных можно убрать пометки «Демо».

## Файлы, которые были изменены

- `apps/web/src/components/AlumniCarousel.vue`
- `apps/web/src/views/Home.vue`
- `apps/web/src/style-3d.css`
- `apps/web/src/alumni-carousel.css` (новый)
- `apps/web/src/main.ts`

Остальные части проекта (включая Prisma, тест из 15 вопросов, вход по телефону и каталог) не изменены.

## Added graduation profile (November 2026)

The carousel includes `Soxibov Ulugbek` as the first card, with a local portrait at
`apps/web/public/alumni/soxibov-ulugbek.jpg`. Graduation year 2025 and occupation
programmer are supplied by the project owner. The other six entries remain fictional
demos, visibly marked. Before publishing this site, confirm the graduate's consent to
publish their portrait, name and employment information.
