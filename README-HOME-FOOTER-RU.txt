BST YURT RAVNAQI — исправление главной страницы и футера

Распакуйте архив в существующую папку bst-navigator с заменой трех Vue-файлов.
Не заменяйте весь проект: архив основан на доступной копии с ранее примененными правками.

Изменения: OSON. и 4 перехода; без LEKIN, числовых меток Career DNA и EDU; FAQ с двумя крупными строками; фраза о первом шаге над финальным заголовком; телефон и Telegram в футере; уважительные кнопки теста.
Сохранены метки проверки данных и предупреждение об условиях поступления в каталоге и FAQ.

Instagram: официальный URL не подтвержден. Кнопка отображается неактивной до настройки VITE_INSTAGRAM_URL. После подтверждения ссылки задайте VITE_INSTAGRAM_URL в apps/web/.env.local для локальной сборки, либо в настройках переменных сборки Cloudflare для автодеплоя. Не добавляйте случайный URL. Пересоберите проект.

Команды:
npm run cf:build
git add apps/web/src/views/Home.vue apps/web/src/components/Footer.vue apps/web/src/components/Header.vue
git commit -m "Simplify homepage and add footer contacts"
git push origin main

Если автодеплой выключен, выполните npm run cf:deploy после успешной сборки.
Проверено: компиляция script/template/style трех Vue SFC и наличие всех требуемых изменений. Полная сборка актуального проекта не выполнялась. Backend, Prisma, D1 и бот не изменяются.
