# BST Navigator — заявка после теста: фамилия + имя

В модальном окне «Подать заявку» достаточно **двух слов: фамилия и имя**. Отчество необязательно.

Примеры допустимых значений: `Toxirov Anzur`, `Murodov Shoxrux`, `Тохиров Анзур`, `Мурадов Шохрух`, `Иванов Иван`. Старые ФИО из трёх слов сохраняют поддержку. Только одно имя в заявке не принимается (до тестирования оно по-прежнему допустимо).

Что изменено:
- `shared/person-name.ts`: `isPlausibleFullName` принимает 2, 3 и 4 части, фильтр мусора и смешанной письменности оставлен.
- `apps/web/src/components/AdmissionApplicationModal.vue`: заголовок поля, плейсхолдер, тексты ошибок и согласия изменены; `minlength=5`.
- `cloudflare/api.ts` и `apps/api/src/index.ts`: серверное правило для заявки принимает два слова и не требует отчества.
- `apps/web/src/views/Results.vue`: пояснение перед подачей заявки согласовано с новой формой.
- `scripts/check-admission-two-part-name.mjs`, `package.json`: автоматическая проверка.

## Установка патча на Windows

1. Распакуйте `bst-admission-name-surname-patch.zip` непосредственно в `C:\Users\user\Desktop\bst-navigator`, с заменой файлов. Внутри патча пути от корня проекта, без дополнительной вложенной папки.
2. Выполните:

```powershell
cd C:\Users\user\Desktop\bst-navigator
npm run test:admission-two-part
npm run cf:deploy
```

Важное замечание: база D1 в используемом Cloudflare аккаунте называется `bts`, а не `bst-navigator-db`; UUID остаётся прежним `843aba26-af43-40bd-a3c9-7584a8663dc7`. Если `cf:deploy` не находит базу, проверьте `cloudflare/wrangler.jsonc` и замените **только** `database_name` на `bts`. Патч конфигурацию не перезаписывает; в полном архиве она уже указана как `bts`.

Не требуется миграция D1, очистка таблиц или развёртывание админки. Полная Cloudflare-сборка на стороне автора патча не выполнялась (в среде нет project node_modules).
