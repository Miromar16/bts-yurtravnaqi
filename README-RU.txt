BST YURT RAVNAQI — обновление публичного названия

Распакуйте в текущую папку bst-navigator (не старую копию).
PowerShell:
  node .\rename-bst-brand.mjs
  node .\rename-bst-brand.mjs --apply
  npm run cf:build

Скрипт меняет текст в текущих исходниках сайта, Cloudflare-бота,
локального Python-бота, и в соседней папке bst-navigator-admin,
если она присутствует. Не заменяет старые версии файлов целиком.
Проверьте git diff и git status в обоих проектах. Коммитьте только
нужные изменения; не добавляйте .env, токены и резервные копии БД.
Для основного Worker: npm run cf:deploy либо push при автодеплое.
Для админки (отдельный Worker): npm run cf:deploy из её папки
либо push в её репозиторий при автодеплое.

Название профиля Telegram меняется отдельно через @BotFather:
/setname -> выбрать существующего бота -> BST YURT RAVNAQI.
Если старое название есть в описаниях: /setdescription и /setabouttext.
Не создавайте нового бота, не меняйте токен, webhook или username.
Старые отправленные сообщения в Telegram не переименуются.
Идентификаторы bst-navigator и домен soliqtexnikum.uz сохраняются.
Официальное название учебного заведения и его логотип сохраняются.
