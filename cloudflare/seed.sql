-- BST Navigator: Cloudflare D1 starter data (generated from apps/api/prisma/seed-data.json).

-- Safe to run multiple times: existing ids, answers and completed sessions are retained.

-- DEMO content: verify programs with the institution before public admissions use.

-- Run AFTER: npm run cf:db:remote. Then: npm run cf:seed:remote.



-- Version 3: do not remove older versions or existing sessions.

INSERT INTO "TestVersion" ("id","version","isPublished") SELECT 'seed-bst-test-version-3', 3, 0 WHERE NOT EXISTS (SELECT 1 FROM "TestVersion" WHERE "version"=3);



-- Fifteen questions / sixty options. Existing question IDs are preserved.

INSERT INTO "Question" ("id","code","testVersionId","section","promptRu","promptUz","kind","position","isRequired")
SELECT 'seed-question-bst3-01', 'bst3-01', "id", 'interests', 'Какую задачу Вы выберете для школьного проекта?', 'Maktab loyihasi uchun qaysi vazifani tanlaysiz?', 'single', 1, 1
FROM "TestVersion" WHERE "version"=3 AND NOT EXISTS (SELECT 1 FROM "Question" WHERE "code"='bst3-01');

INSERT INTO "AnswerOption" ("id","questionId","textRu","textUz","impactJson","position")
SELECT 'seed-option-bst3-01-0', "id", 'Проверять список банковских платежей', 'Bank tölovlari röyxatini tekşiriş', '{"analytics":2,"management":1,"communication":1,"track:bank-inspector":3}', 0
FROM "Question" WHERE "code"='bst3-01' AND NOT EXISTS (SELECT 1 FROM "AnswerOption" WHERE "questionId"="Question"."id" AND "position"=0);

INSERT INTO "AnswerOption" ("id","questionId","textRu","textUz","impactJson","position")
SELECT 'seed-option-bst3-01-1', "id", 'Упорядочить данные в таблице', 'Ma’lumotlarni elektron jadvalga tartib bilan kiritiş', '{"technology":2,"analytics":2,"practice":1,"track:digital-data":3}', 1
FROM "Question" WHERE "code"='bst3-01' AND NOT EXISTS (SELECT 1 FROM "AnswerOption" WHERE "questionId"="Question"."id" AND "position"=1);

INSERT INTO "AnswerOption" ("id","questionId","textRu","textUz","impactJson","position")
SELECT 'seed-option-bst3-01-2', "id", 'Соединить компьютеры в сеть', 'Kompyuterlarni bir tarmoqqa ulaş', '{"technology":2,"practice":2,"track:it-networks":3}', 2
FROM "Question" WHERE "code"='bst3-01' AND NOT EXISTS (SELECT 1 FROM "AnswerOption" WHERE "questionId"="Question"."id" AND "position"=2);

INSERT INTO "AnswerOption" ("id","questionId","textRu","textUz","impactJson","position")
SELECT 'seed-option-bst3-01-3', "id", 'Создать афишу для проекта', 'Loyiha uçun afişa dizayn qiliş', '{"creativity":3,"technology":1,"track:graphic-design":3}', 3
FROM "Question" WHERE "code"='bst3-01' AND NOT EXISTS (SELECT 1 FROM "AnswerOption" WHERE "questionId"="Question"."id" AND "position"=3);

INSERT INTO "Question" ("id","code","testVersionId","section","promptRu","promptUz","kind","position","isRequired")
SELECT 'seed-question-bst3-02', 'bst3-02', "id", 'interests', 'Какая тема интереснее?', 'Qaysi mavzu Siz uchun qiziqroq?', 'single', 2, 1
FROM "TestVersion" WHERE "version"=3 AND NOT EXISTS (SELECT 1 FROM "Question" WHERE "code"='bst3-02');

INSERT INTO "AnswerOption" ("id","questionId","textRu","textUz","impactJson","position")
SELECT 'seed-option-bst3-02-0', "id", 'Как составляют налоговые отчёты?', 'Soliq hisobotlari qanday tayyorlanadi?', '{"analytics":3,"management":1,"track:taxation":3}', 0
FROM "Question" WHERE "code"='bst3-02' AND NOT EXISTS (SELECT 1 FROM "AnswerOption" WHERE "questionId"="Question"."id" AND "position"=0);

INSERT INTO "AnswerOption" ("id","questionId","textRu","textUz","impactJson","position")
SELECT 'seed-option-bst3-02-1', "id", 'Как организуют доставку грузов?', 'Yuklar qayerdan qayerga yetkaziladi?', '{"management":2,"practice":2,"analytics":1,"track:logistics":3}', 1
FROM "Question" WHERE "code"='bst3-02' AND NOT EXISTS (SELECT 1 FROM "AnswerOption" WHERE "questionId"="Question"."id" AND "position"=1);

INSERT INTO "AnswerOption" ("id","questionId","textRu","textUz","impactJson","position")
SELECT 'seed-option-bst3-02-2', "id", 'Как защищают онлайн-аккаунты?', 'Onlayn hisoblarni qanday himoyalaş mumkin?', '{"technology":2,"analytics":2,"practice":1,"track:cybersecurity":3}', 2
FROM "Question" WHERE "code"='bst3-02' AND NOT EXISTS (SELECT 1 FROM "AnswerOption" WHERE "questionId"="Question"."id" AND "position"=2);

INSERT INTO "AnswerOption" ("id","questionId","textRu","textUz","impactJson","position")
SELECT 'seed-option-bst3-02-3', "id", 'Как передаётся мобильный и интернет-сигнал?', 'Telefon va internet signali qanday yetib keladi?', '{"technology":2,"practice":2,"communication":1,"track:telecom":3}', 3
FROM "Question" WHERE "code"='bst3-02' AND NOT EXISTS (SELECT 1 FROM "AnswerOption" WHERE "questionId"="Question"."id" AND "position"=3);

INSERT INTO "Question" ("id","code","testVersionId","section","promptRu","promptUz","kind","position","isRequired")
SELECT 'seed-question-bst3-03', 'bst3-03', "id", 'interests', 'Чем бы Вы помогли учебному центру?', 'O‘quv markaziga yordam berish imkoniyatingiz bo‘lsa, nimani tanlaysiz?', 'single', 3, 1
FROM "TestVersion" WHERE "version"=3 AND NOT EXISTS (SELECT 1 FROM "Question" WHERE "code"='bst3-03');

INSERT INTO "AnswerOption" ("id","questionId","textRu","textUz","impactJson","position")
SELECT 'seed-option-bst3-03-0', "id", 'Привести в порядок сведения об оплате', 'Tölov qaydlarini tartibga soliş', '{"analytics":2,"management":1,"communication":1,"track:bank-inspector":3}', 0
FROM "Question" WHERE "code"='bst3-03' AND NOT EXISTS (SELECT 1 FROM "AnswerOption" WHERE "questionId"="Question"."id" AND "position"=0);

INSERT INTO "AnswerOption" ("id","questionId","textRu","textUz","impactJson","position")
SELECT 'seed-option-bst3-03-1', "id", 'Внести данные учеников в таблицу', 'Öquvçilar ma’lumotlarini jadvalga kiritiş', '{"technology":2,"analytics":2,"practice":1,"track:digital-data":3}', 1
FROM "Question" WHERE "code"='bst3-03' AND NOT EXISTS (SELECT 1 FROM "AnswerOption" WHERE "questionId"="Question"."id" AND "position"=1);

INSERT INTO "AnswerOption" ("id","questionId","textRu","textUz","impactJson","position")
SELECT 'seed-option-bst3-03-2', "id", 'Проверить работу Wi-Fi', 'Wi-Fi şaroitlarini tekşiriş', '{"technology":2,"practice":2,"track:it-networks":3}', 2
FROM "Question" WHERE "code"='bst3-03' AND NOT EXISTS (SELECT 1 FROM "AnswerOption" WHERE "questionId"="Question"."id" AND "position"=2);

INSERT INTO "AnswerOption" ("id","questionId","textRu","textUz","impactJson","position")
SELECT 'seed-option-bst3-03-3', "id", 'Подготовить объявления и баннеры', 'E’lon va bannerlar tayyorlaş', '{"creativity":3,"technology":1,"track:graphic-design":3}', 3
FROM "Question" WHERE "code"='bst3-03' AND NOT EXISTS (SELECT 1 FROM "AnswerOption" WHERE "questionId"="Question"."id" AND "position"=3);

INSERT INTO "Question" ("id","code","testVersionId","section","promptRu","promptUz","kind","position","isRequired")
SELECT 'seed-question-bst3-04', 'bst3-04', "id", 'skills', 'Что интереснее делать с таблицей или списком?', 'Jadval yoki ro‘yxat bilan ishlaganda nimani qilishni istaysiz?', 'single', 4, 1
FROM "TestVersion" WHERE "version"=3 AND NOT EXISTS (SELECT 1 FROM "Question" WHERE "code"='bst3-04');

INSERT INTO "AnswerOption" ("id","questionId","textRu","textUz","impactJson","position")
SELECT 'seed-option-bst3-04-0', "id", 'Посчитать суммы налога по примеру', 'Soliq summalarini misol asosida hisoblaş', '{"analytics":3,"management":1,"track:taxation":3}', 0
FROM "Question" WHERE "code"='bst3-04' AND NOT EXISTS (SELECT 1 FROM "AnswerOption" WHERE "questionId"="Question"."id" AND "position"=0);

INSERT INTO "AnswerOption" ("id","questionId","textRu","textUz","impactJson","position")
SELECT 'seed-option-bst3-04-1', "id", 'Распланировать время и адреса доставки', 'Yetkazib beriş vaqti va manzilini rejalaştiriş', '{"management":2,"practice":2,"analytics":1,"track:logistics":3}', 1
FROM "Question" WHERE "code"='bst3-04' AND NOT EXISTS (SELECT 1 FROM "AnswerOption" WHERE "questionId"="Question"."id" AND "position"=1);

INSERT INTO "AnswerOption" ("id","questionId","textRu","textUz","impactJson","position")
SELECT 'seed-option-bst3-04-2', "id", 'Проверить права доступа к данным', 'Ma’lumotga kiriş huquqlarini tekşiriş', '{"technology":2,"analytics":2,"practice":1,"track:cybersecurity":3}', 2
FROM "Question" WHERE "code"='bst3-04' AND NOT EXISTS (SELECT 1 FROM "AnswerOption" WHERE "questionId"="Question"."id" AND "position"=2);

INSERT INTO "AnswerOption" ("id","questionId","textRu","textUz","impactJson","position")
SELECT 'seed-option-bst3-04-3', "id", 'Проверить состояние оборудования связи', 'Aloqa uskunalarining holatini tekşiriş', '{"technology":2,"practice":2,"communication":1,"track:telecom":3}', 3
FROM "Question" WHERE "code"='bst3-04' AND NOT EXISTS (SELECT 1 FROM "AnswerOption" WHERE "questionId"="Question"."id" AND "position"=3);

INSERT INTO "Question" ("id","code","testVersionId","section","promptRu","promptUz","kind","position","isRequired")
SELECT 'seed-question-bst3-05', 'bst3-05', "id", 'skills', 'Какое практическое занятие Вы выберете?', 'Bo‘sh vaqtingizda qaysi amaliy mashg‘ulotni tanlagan bo‘lardingiz?', 'single', 5, 1
FROM "TestVersion" WHERE "version"=3 AND NOT EXISTS (SELECT 1 FROM "Question" WHERE "code"='bst3-05');

INSERT INTO "AnswerOption" ("id","questionId","textRu","textUz","impactJson","position")
SELECT 'seed-option-bst3-05-0', "id", 'Сравнить банковские документы', 'Bank hujjatlarini soliştiriş', '{"analytics":2,"management":1,"communication":1,"track:bank-inspector":3}', 0
FROM "Question" WHERE "code"='bst3-05' AND NOT EXISTS (SELECT 1 FROM "AnswerOption" WHERE "questionId"="Question"."id" AND "position"=0);

INSERT INTO "AnswerOption" ("id","questionId","textRu","textUz","impactJson","position")
SELECT 'seed-option-bst3-05-1', "id", 'Организовать digital-файлы', 'Elektron fayllarni tartiblaş', '{"technology":2,"analytics":2,"practice":1,"track:digital-data":3}', 1
FROM "Question" WHERE "code"='bst3-05' AND NOT EXISTS (SELECT 1 FROM "AnswerOption" WHERE "questionId"="Question"."id" AND "position"=1);

INSERT INTO "AnswerOption" ("id","questionId","textRu","textUz","impactJson","position")
SELECT 'seed-option-bst3-05-2', "id", 'Попробовать подключить роутер и кабели', 'Router va kabellarni ulab köriş', '{"technology":2,"practice":2,"track:it-networks":3}', 2
FROM "Question" WHERE "code"='bst3-05' AND NOT EXISTS (SELECT 1 FROM "AnswerOption" WHERE "questionId"="Question"."id" AND "position"=2);

INSERT INTO "AnswerOption" ("id","questionId","textRu","textUz","impactJson","position")
SELECT 'seed-option-bst3-05-3', "id", 'Создать изображение в графическом редакторе', 'Grafik muharrirda rasm tayyorlaş', '{"creativity":3,"technology":1,"track:graphic-design":3}', 3
FROM "Question" WHERE "code"='bst3-05' AND NOT EXISTS (SELECT 1 FROM "AnswerOption" WHERE "questionId"="Question"."id" AND "position"=3);

INSERT INTO "Question" ("id","code","testVersionId","section","promptRu","promptUz","kind","position","isRequired")
SELECT 'seed-question-bst3-06', 'bst3-06', "id", 'skills', 'Как бы Вы хотели применить новые знания?', 'Yangi bilimlarni qaysi ish orqali sinab ko‘rishni xohlaysiz?', 'single', 6, 1
FROM "TestVersion" WHERE "version"=3 AND NOT EXISTS (SELECT 1 FROM "Question" WHERE "code"='bst3-06');

INSERT INTO "AnswerOption" ("id","questionId","textRu","textUz","impactJson","position")
SELECT 'seed-option-bst3-06-0', "id", 'Заполнить образец налоговой декларации', 'Namunaviy soliq deklaratsiyasini töldiriş', '{"analytics":3,"management":1,"track:taxation":3}', 0
FROM "Question" WHERE "code"='bst3-06' AND NOT EXISTS (SELECT 1 FROM "AnswerOption" WHERE "questionId"="Question"."id" AND "position"=0);

INSERT INTO "AnswerOption" ("id","questionId","textRu","textUz","impactJson","position")
SELECT 'seed-option-bst3-06-1', "id", 'Составить маршрут доставки', 'Yuklar uçun yönalış xaritasini tuziş', '{"management":2,"practice":2,"analytics":1,"track:logistics":3}', 1
FROM "Question" WHERE "code"='bst3-06' AND NOT EXISTS (SELECT 1 FROM "AnswerOption" WHERE "questionId"="Question"."id" AND "position"=1);

INSERT INTO "AnswerOption" ("id","questionId","textRu","textUz","impactJson","position")
SELECT 'seed-option-bst3-06-2', "id", 'Проверить настройки безопасного входа', 'Xavfsiz kiriş sozlamalarini tekşiriş', '{"technology":2,"analytics":2,"practice":1,"track:cybersecurity":3}', 2
FROM "Question" WHERE "code"='bst3-06' AND NOT EXISTS (SELECT 1 FROM "AnswerOption" WHERE "questionId"="Question"."id" AND "position"=2);

INSERT INTO "AnswerOption" ("id","questionId","textRu","textUz","impactJson","position")
SELECT 'seed-option-bst3-06-3', "id", 'Измерить качество мобильного сигнала', 'Telefon aloqasi signalini ölçaş', '{"technology":2,"practice":2,"communication":1,"track:telecom":3}', 3
FROM "Question" WHERE "code"='bst3-06' AND NOT EXISTS (SELECT 1 FROM "AnswerOption" WHERE "questionId"="Question"."id" AND "position"=3);

INSERT INTO "Question" ("id","code","testVersionId","section","promptRu","promptUz","kind","position","isRequired")
SELECT 'seed-question-bst3-07', 'bst3-07', "id", 'scenarios', 'Какую работу Вы возьмёте на школьном мероприятии?', 'Maktab tadbiri uchun qaysi vazifani bajargan bo‘lardingiz?', 'single', 7, 1
FROM "TestVersion" WHERE "version"=3 AND NOT EXISTS (SELECT 1 FROM "Question" WHERE "code"='bst3-07');

INSERT INTO "AnswerOption" ("id","questionId","textRu","textUz","impactJson","position")
SELECT 'seed-option-bst3-07-0', "id", 'Проверить таблицу доходов и расходов', 'Kirim-çiqim jadvalini tekşiriş', '{"analytics":2,"management":1,"communication":1,"track:bank-inspector":3}', 0
FROM "Question" WHERE "code"='bst3-07' AND NOT EXISTS (SELECT 1 FROM "AnswerOption" WHERE "questionId"="Question"."id" AND "position"=0);

INSERT INTO "AnswerOption" ("id","questionId","textRu","textUz","impactJson","position")
SELECT 'seed-option-bst3-07-1', "id", 'Сделать электронный список участников', 'Qatnaşuvçilar röyxatini elektronlaştiriş', '{"technology":2,"analytics":2,"practice":1,"track:digital-data":3}', 1
FROM "Question" WHERE "code"='bst3-07' AND NOT EXISTS (SELECT 1 FROM "AnswerOption" WHERE "questionId"="Question"."id" AND "position"=1);

INSERT INTO "AnswerOption" ("id","questionId","textRu","textUz","impactJson","position")
SELECT 'seed-option-bst3-07-2', "id", 'Подключить компьютеры и принтеры', 'Kompyuter va printerlarni tarmoqqa ulaş', '{"technology":2,"practice":2,"track:it-networks":3}', 2
FROM "Question" WHERE "code"='bst3-07' AND NOT EXISTS (SELECT 1 FROM "AnswerOption" WHERE "questionId"="Question"."id" AND "position"=2);

INSERT INTO "AnswerOption" ("id","questionId","textRu","textUz","impactJson","position")
SELECT 'seed-option-bst3-07-3', "id", 'Создать визуальное оформление мероприятия', 'Tadbirning vizual bezagini yaratış', '{"creativity":3,"technology":1,"track:graphic-design":3}', 3
FROM "Question" WHERE "code"='bst3-07' AND NOT EXISTS (SELECT 1 FROM "AnswerOption" WHERE "questionId"="Question"."id" AND "position"=3);

INSERT INTO "Question" ("id","code","testVersionId","section","promptRu","promptUz","kind","position","isRequired")
SELECT 'seed-question-bst3-08', 'bst3-08', "id", 'scenarios', 'В школе проходит небольшая ярмарка. Чем Вы поможете?', 'Maktabda kichik yarmarka o‘tkazilmoqda. Qanday yordam berasiz?', 'single', 8, 1
FROM "TestVersion" WHERE "version"=3 AND NOT EXISTS (SELECT 1 FROM "Question" WHERE "code"='bst3-08');

INSERT INTO "AnswerOption" ("id","questionId","textRu","textUz","impactJson","position")
SELECT 'seed-option-bst3-08-0', "id", 'Показать пример расчёта налогов с продажи', 'Sotuvdan olinadigan soliqlarni misolda körsatiş', '{"analytics":3,"management":1,"track:taxation":3}', 0
FROM "Question" WHERE "code"='bst3-08' AND NOT EXISTS (SELECT 1 FROM "AnswerOption" WHERE "questionId"="Question"."id" AND "position"=0);

INSERT INTO "AnswerOption" ("id","questionId","textRu","textUz","impactJson","position")
SELECT 'seed-option-bst3-08-1', "id", 'Организовать доставку товаров', 'Mahsulotlarni yetkazib berişni taşkil etiş', '{"management":2,"practice":2,"analytics":1,"track:logistics":3}', 1
FROM "Question" WHERE "code"='bst3-08' AND NOT EXISTS (SELECT 1 FROM "AnswerOption" WHERE "questionId"="Question"."id" AND "position"=1);

INSERT INTO "AnswerOption" ("id","questionId","textRu","textUz","impactJson","position")
SELECT 'seed-option-bst3-08-2', "id", 'Защитить данные участников', 'Röyxatdagi şaxsiy ma’lumotlarni himoyalaş', '{"technology":2,"analytics":2,"practice":1,"track:cybersecurity":3}', 2
FROM "Question" WHERE "code"='bst3-08' AND NOT EXISTS (SELECT 1 FROM "AnswerOption" WHERE "questionId"="Question"."id" AND "position"=2);

INSERT INTO "AnswerOption" ("id","questionId","textRu","textUz","impactJson","position")
SELECT 'seed-option-bst3-08-3', "id", 'Проверить устройства связи', 'Aloqa vositalari işlaşini tekşiriş', '{"technology":2,"practice":2,"communication":1,"track:telecom":3}', 3
FROM "Question" WHERE "code"='bst3-08' AND NOT EXISTS (SELECT 1 FROM "AnswerOption" WHERE "questionId"="Question"."id" AND "position"=3);

INSERT INTO "Question" ("id","code","testVersionId","section","promptRu","promptUz","kind","position","isRequired")
SELECT 'seed-question-bst3-09', 'bst3-09', "id", 'scenarios', 'Класс хочет улучшить компьютерный кабинет. Что Вы выберете?', 'Sinf kompyuter xonasini yaxshilamoqchi. Siz nima qilgan bo‘lardingiz?', 'single', 9, 1
FROM "TestVersion" WHERE "version"=3 AND NOT EXISTS (SELECT 1 FROM "Question" WHERE "code"='bst3-09');

INSERT INTO "AnswerOption" ("id","questionId","textRu","textUz","impactJson","position")
SELECT 'seed-option-bst3-09-0', "id", 'Сравнить расходы на оборудование', 'Jihoz xarajatlarini soliştiriş', '{"analytics":2,"management":1,"communication":1,"track:bank-inspector":3}', 0
FROM "Question" WHERE "code"='bst3-09' AND NOT EXISTS (SELECT 1 FROM "AnswerOption" WHERE "questionId"="Question"."id" AND "position"=0);

INSERT INTO "AnswerOption" ("id","questionId","textRu","textUz","impactJson","position")
SELECT 'seed-option-bst3-09-1', "id", 'Создать цифровой список оборудования', 'Jihozlar röyxatini elektronlaştiriş', '{"technology":2,"analytics":2,"practice":1,"track:digital-data":3}', 1
FROM "Question" WHERE "code"='bst3-09' AND NOT EXISTS (SELECT 1 FROM "AnswerOption" WHERE "questionId"="Question"."id" AND "position"=1);

INSERT INTO "AnswerOption" ("id","questionId","textRu","textUz","impactJson","position")
SELECT 'seed-option-bst3-09-2', "id", 'Настроить подключения компьютерной сети', 'Tarmoq ulanişlarini sozlaş', '{"technology":2,"practice":2,"track:it-networks":3}', 2
FROM "Question" WHERE "code"='bst3-09' AND NOT EXISTS (SELECT 1 FROM "AnswerOption" WHERE "questionId"="Question"."id" AND "position"=2);

INSERT INTO "AnswerOption" ("id","questionId","textRu","textUz","impactJson","position")
SELECT 'seed-option-bst3-09-3', "id", 'Нарисовать понятные инструкции', 'Xona uçun tuşunarli yöriqnomalar çiziş', '{"creativity":3,"technology":1,"track:graphic-design":3}', 3
FROM "Question" WHERE "code"='bst3-09' AND NOT EXISTS (SELECT 1 FROM "AnswerOption" WHERE "questionId"="Question"."id" AND "position"=3);

INSERT INTO "Question" ("id","code","testVersionId","section","promptRu","promptUz","kind","position","isRequired")
SELECT 'seed-question-bst3-10', 'bst3-10', "id", 'preferences', 'С какими данными Вам интереснее работать?', 'Qaysi turdagi ma’lumotlar bilan ishlash Sizga yoqadi?', 'single', 10, 1
FROM "TestVersion" WHERE "version"=3 AND NOT EXISTS (SELECT 1 FROM "Question" WHERE "code"='bst3-10');

INSERT INTO "AnswerOption" ("id","questionId","textRu","textUz","impactJson","position")
SELECT 'seed-option-bst3-10-0', "id", 'Документы о налоговых платежах', 'Soliq tölovlariga oid hujjatlar', '{"analytics":3,"management":1,"track:taxation":3}', 0
FROM "Question" WHERE "code"='bst3-10' AND NOT EXISTS (SELECT 1 FROM "AnswerOption" WHERE "questionId"="Question"."id" AND "position"=0);

INSERT INTO "AnswerOption" ("id","questionId","textRu","textUz","impactJson","position")
SELECT 'seed-option-bst3-10-1', "id", 'Список грузов и адресов', 'Yuklar va manzillar röyxati', '{"management":2,"practice":2,"analytics":1,"track:logistics":3}', 1
FROM "Question" WHERE "code"='bst3-10' AND NOT EXISTS (SELECT 1 FROM "AnswerOption" WHERE "questionId"="Question"."id" AND "position"=1);

INSERT INTO "AnswerOption" ("id","questionId","textRu","textUz","impactJson","position")
SELECT 'seed-option-bst3-10-2', "id", 'Настройки доступа и конфиденциальности', 'Ruxsat va maxfiylik sozlamalari', '{"technology":2,"analytics":2,"practice":1,"track:cybersecurity":3}', 2
FROM "Question" WHERE "code"='bst3-10' AND NOT EXISTS (SELECT 1 FROM "AnswerOption" WHERE "questionId"="Question"."id" AND "position"=2);

INSERT INTO "AnswerOption" ("id","questionId","textRu","textUz","impactJson","position")
SELECT 'seed-option-bst3-10-3', "id", 'Параметры сигнала связи', 'Aloqa tarmoği signallari', '{"technology":2,"practice":2,"communication":1,"track:telecom":3}', 3
FROM "Question" WHERE "code"='bst3-10' AND NOT EXISTS (SELECT 1 FROM "AnswerOption" WHERE "questionId"="Question"."id" AND "position"=3);

INSERT INTO "Question" ("id","code","testVersionId","section","promptRu","promptUz","kind","position","isRequired")
SELECT 'seed-question-bst3-11', 'bst3-11', "id", 'preferences', 'Какую самостоятельную работу Вам было бы интересно сделать?', 'Mustaqil tayyorlaydigan ishingiz qanday bo‘lishini istaysiz?', 'single', 11, 1
FROM "TestVersion" WHERE "version"=3 AND NOT EXISTS (SELECT 1 FROM "Question" WHERE "code"='bst3-11');

INSERT INTO "AnswerOption" ("id","questionId","textRu","textUz","impactJson","position")
SELECT 'seed-option-bst3-11-0', "id", 'Пример отчёта с банковскими расчётами', 'Bank hisob-kitoblari bilan namunaviy hisobot', '{"analytics":2,"management":1,"communication":1,"track:bank-inspector":3}', 0
FROM "Question" WHERE "code"='bst3-11' AND NOT EXISTS (SELECT 1 FROM "AnswerOption" WHERE "questionId"="Question"."id" AND "position"=0);

INSERT INTO "AnswerOption" ("id","questionId","textRu","textUz","impactJson","position")
SELECT 'seed-option-bst3-11-1', "id", 'Удобная электронная таблица', 'Toza va tartibli elektron jadval', '{"technology":2,"analytics":2,"practice":1,"track:digital-data":3}', 1
FROM "Question" WHERE "code"='bst3-11' AND NOT EXISTS (SELECT 1 FROM "AnswerOption" WHERE "questionId"="Question"."id" AND "position"=1);

INSERT INTO "AnswerOption" ("id","questionId","textRu","textUz","impactJson","position")
SELECT 'seed-option-bst3-11-2', "id", 'Схема компьютерной сети', 'Kompyuter tarmoği çizmasi', '{"technology":2,"practice":2,"track:it-networks":3}', 2
FROM "Question" WHERE "code"='bst3-11' AND NOT EXISTS (SELECT 1 FROM "AnswerOption" WHERE "questionId"="Question"."id" AND "position"=2);

INSERT INTO "AnswerOption" ("id","questionId","textRu","textUz","impactJson","position")
SELECT 'seed-option-bst3-11-3', "id", 'Набор графики и цветов для сайта', 'Sayt uçun rasmlar va ranglar töplami', '{"creativity":3,"technology":1,"track:graphic-design":3}', 3
FROM "Question" WHERE "code"='bst3-11' AND NOT EXISTS (SELECT 1 FROM "AnswerOption" WHERE "questionId"="Question"."id" AND "position"=3);

INSERT INTO "Question" ("id","code","testVersionId","section","promptRu","promptUz","kind","position","isRequired")
SELECT 'seed-question-bst3-12', 'bst3-12', "id", 'preferences', 'За работой какого специалиста хотелось бы понаблюдать?', 'Qaysi mutaxassisning ishini yaqindan kuzatishni xohlaysiz?', 'single', 12, 1
FROM "TestVersion" WHERE "version"=3 AND NOT EXISTS (SELECT 1 FROM "Question" WHERE "code"='bst3-12');

INSERT INTO "AnswerOption" ("id","questionId","textRu","textUz","impactJson","position")
SELECT 'seed-option-bst3-12-0', "id", 'Сотрудник, готовящий налоговые отчёты', 'Soliq hisobotlarini tayyorlovçi xodim', '{"analytics":3,"management":1,"track:taxation":3}', 0
FROM "Question" WHERE "code"='bst3-12' AND NOT EXISTS (SELECT 1 FROM "AnswerOption" WHERE "questionId"="Question"."id" AND "position"=0);

INSERT INTO "AnswerOption" ("id","questionId","textRu","textUz","impactJson","position")
SELECT 'seed-option-bst3-12-1', "id", 'Координатор поставок', 'Yetkazib berişni muvofiqlaştiruvçi', '{"management":2,"practice":2,"analytics":1,"track:logistics":3}', 1
FROM "Question" WHERE "code"='bst3-12' AND NOT EXISTS (SELECT 1 FROM "AnswerOption" WHERE "questionId"="Question"."id" AND "position"=1);

INSERT INTO "AnswerOption" ("id","questionId","textRu","textUz","impactJson","position")
SELECT 'seed-option-bst3-12-2', "id", 'Специалист по информационной безопасности', 'Axborot xavfsizligi mutaxassisi', '{"technology":2,"analytics":2,"practice":1,"track:cybersecurity":3}', 2
FROM "Question" WHERE "code"='bst3-12' AND NOT EXISTS (SELECT 1 FROM "AnswerOption" WHERE "questionId"="Question"."id" AND "position"=2);

INSERT INTO "AnswerOption" ("id","questionId","textRu","textUz","impactJson","position")
SELECT 'seed-option-bst3-12-3', "id", 'Инженер телекоммуникаций', 'Telekommunikatsiya muhandisi', '{"technology":2,"practice":2,"communication":1,"track:telecom":3}', 3
FROM "Question" WHERE "code"='bst3-12' AND NOT EXISTS (SELECT 1 FROM "AnswerOption" WHERE "questionId"="Question"."id" AND "position"=3);

INSERT INTO "Question" ("id","code","testVersionId","section","promptRu","promptUz","kind","position","isRequired")
SELECT 'seed-question-bst3-13', 'bst3-13', "id", 'plans', 'Какой короткий курс Вы попробуете в следующем месяце?', 'Kelasi oy qaysi qisqa kursni sinab ko‘rgan bo‘lardingiz?', 'single', 13, 1
FROM "TestVersion" WHERE "version"=3 AND NOT EXISTS (SELECT 1 FROM "Question" WHERE "code"='bst3-13');

INSERT INTO "AnswerOption" ("id","questionId","textRu","textUz","impactJson","position")
SELECT 'seed-option-bst3-13-0', "id", 'Основы банковского дела', 'Bank işi asoslari', '{"analytics":2,"management":1,"communication":1,"track:bank-inspector":3}', 0
FROM "Question" WHERE "code"='bst3-13' AND NOT EXISTS (SELECT 1 FROM "AnswerOption" WHERE "questionId"="Question"."id" AND "position"=0);

INSERT INTO "AnswerOption" ("id","questionId","textRu","textUz","impactJson","position")
SELECT 'seed-option-bst3-13-1', "id", 'Работа с электронными таблицами и данными', 'Elektron jadvallar va ma’lumotlar', '{"technology":2,"analytics":2,"practice":1,"track:digital-data":3}', 1
FROM "Question" WHERE "code"='bst3-13' AND NOT EXISTS (SELECT 1 FROM "AnswerOption" WHERE "questionId"="Question"."id" AND "position"=1);

INSERT INTO "AnswerOption" ("id","questionId","textRu","textUz","impactJson","position")
SELECT 'seed-option-bst3-13-2', "id", 'Основы сетей и IT-поддержки', 'Tarmoqlar va IT-servis asoslari', '{"technology":2,"practice":2,"track:it-networks":3}', 2
FROM "Question" WHERE "code"='bst3-13' AND NOT EXISTS (SELECT 1 FROM "AnswerOption" WHERE "questionId"="Question"."id" AND "position"=2);

INSERT INTO "AnswerOption" ("id","questionId","textRu","textUz","impactJson","position")
SELECT 'seed-option-bst3-13-3', "id", 'Графические редакторы', 'Grafik dizayn muharrirlari', '{"creativity":3,"technology":1,"track:graphic-design":3}', 3
FROM "Question" WHERE "code"='bst3-13' AND NOT EXISTS (SELECT 1 FROM "AnswerOption" WHERE "questionId"="Question"."id" AND "position"=3);

INSERT INTO "Question" ("id","code","testVersionId","section","promptRu","promptUz","kind","position","isRequired")
SELECT 'seed-question-bst3-14', 'bst3-14', "id", 'plans', 'Над каким проектом хотелось бы работать в будущем?', 'Kelajakda qaysi loyiha ustida ishlashni istaysiz?', 'single', 14, 1
FROM "TestVersion" WHERE "version"=3 AND NOT EXISTS (SELECT 1 FROM "Question" WHERE "code"='bst3-14');

INSERT INTO "AnswerOption" ("id","questionId","textRu","textUz","impactJson","position")
SELECT 'seed-option-bst3-14-0', "id", 'Сделать налоговый учёт удобнее', 'Soliq hujjatlarini qulayroq yuritiş', '{"analytics":3,"management":1,"track:taxation":3}', 0
FROM "Question" WHERE "code"='bst3-14' AND NOT EXISTS (SELECT 1 FROM "AnswerOption" WHERE "questionId"="Question"."id" AND "position"=0);

INSERT INTO "AnswerOption" ("id","questionId","textRu","textUz","impactJson","position")
SELECT 'seed-option-bst3-14-1', "id", 'Улучшить доставку товаров', 'Tovarlarni tezroq yetkazib beriş', '{"management":2,"practice":2,"analytics":1,"track:logistics":3}', 1
FROM "Question" WHERE "code"='bst3-14' AND NOT EXISTS (SELECT 1 FROM "AnswerOption" WHERE "questionId"="Question"."id" AND "position"=1);

INSERT INTO "AnswerOption" ("id","questionId","textRu","textUz","impactJson","position")
SELECT 'seed-option-bst3-14-2', "id", 'Улучшить безопасность школьного сайта', 'Maktab saytining xavfsizligini yaxşilaş', '{"technology":2,"analytics":2,"practice":1,"track:cybersecurity":3}', 2
FROM "Question" WHERE "code"='bst3-14' AND NOT EXISTS (SELECT 1 FROM "AnswerOption" WHERE "questionId"="Question"."id" AND "position"=2);

INSERT INTO "AnswerOption" ("id","questionId","textRu","textUz","impactJson","position")
SELECT 'seed-option-bst3-14-3', "id", 'Улучшить качество связи и интернета', 'Internet aloqasi sifatini yaxşilaş', '{"technology":2,"practice":2,"communication":1,"track:telecom":3}', 3
FROM "Question" WHERE "code"='bst3-14' AND NOT EXISTS (SELECT 1 FROM "AnswerOption" WHERE "questionId"="Question"."id" AND "position"=3);

INSERT INTO "Question" ("id","code","testVersionId","section","promptRu","promptUz","kind","position","isRequired")
SELECT 'seed-question-bst3-15', 'bst3-15', "id", 'plans', 'Какой готовый проект Вы бы показали в портфолио?', 'Portfoliongizda qaysi tayyor ishingizni ko‘rsatishni xohlaysiz?', 'single', 15, 1
FROM "TestVersion" WHERE "version"=3 AND NOT EXISTS (SELECT 1 FROM "Question" WHERE "code"='bst3-15');

INSERT INTO "AnswerOption" ("id","questionId","textRu","textUz","impactJson","position")
SELECT 'seed-option-bst3-15-0', "id", 'Отчёт по банковским операциям', 'Bank operatsiyalari böyiça hisobot', '{"analytics":2,"management":1,"communication":1,"track:bank-inspector":3}', 0
FROM "Question" WHERE "code"='bst3-15' AND NOT EXISTS (SELECT 1 FROM "AnswerOption" WHERE "questionId"="Question"."id" AND "position"=0);

INSERT INTO "AnswerOption" ("id","questionId","textRu","textUz","impactJson","position")
SELECT 'seed-option-bst3-15-1', "id", 'Электронную таблицу с данными', 'Ma’lumotlar bilan elektron jadval', '{"technology":2,"analytics":2,"practice":1,"track:digital-data":3}', 1
FROM "Question" WHERE "code"='bst3-15' AND NOT EXISTS (SELECT 1 FROM "AnswerOption" WHERE "questionId"="Question"."id" AND "position"=1);

INSERT INTO "AnswerOption" ("id","questionId","textRu","textUz","impactJson","position")
SELECT 'seed-option-bst3-15-2', "id", 'Настроенную небольшую сеть', 'Kiçik tarmoqni ulaş va sozlaş', '{"technology":2,"practice":2,"track:it-networks":3}', 2
FROM "Question" WHERE "code"='bst3-15' AND NOT EXISTS (SELECT 1 FROM "AnswerOption" WHERE "questionId"="Question"."id" AND "position"=2);

INSERT INTO "AnswerOption" ("id","questionId","textRu","textUz","impactJson","position")
SELECT 'seed-option-bst3-15-3', "id", 'Графический постер или макет бренда', 'Grafik poster yoki brend maketi', '{"creativity":3,"technology":1,"track:graphic-design":3}', 3
FROM "Question" WHERE "code"='bst3-15' AND NOT EXISTS (SELECT 1 FROM "AnswerOption" WHERE "questionId"="Question"."id" AND "position"=3);



-- Education specialty definitions / recommendation dimensions.

INSERT INTO "Specialty" ("id","slug","nameRu","nameUz","descriptionRu","descriptionUz","dimensionsJson")
SELECT 'seed-spec-bank-inspector', 'bank-inspector', 'Банковский контролёр', 'Bank nazoratçisi', 'Знакомство с банковскими документами, расчётами и контролем операций.', 'Bank hujjatlari, hisob-kitoblar va bank operatsiyalarini tekşiriş bilan tanişiş.', '{"analytics":92,"technology":45,"communication":60,"management":60,"creativity":12,"practice":38}'
WHERE NOT EXISTS (SELECT 1 FROM "Specialty" WHERE "slug"='bank-inspector');

INSERT INTO "Specialty" ("id","slug","nameRu","nameUz","descriptionRu","descriptionUz","dimensionsJson")
SELECT 'seed-spec-digital-data', 'digital-data', 'Мастер обработки цифровой информации', 'Raqamli axborotlarni qayta işlaş ustasi', 'Работа с электронными таблицами, документами, вводом и обработкой данных.', 'Elektron jadvallar, hujjatlar, ma’lumotlarni kiritiş, qayta işlaş va tizimlaştiriş.', '{"analytics":87,"technology":86,"communication":25,"management":32,"creativity":26,"practice":75}'
WHERE NOT EXISTS (SELECT 1 FROM "Specialty" WHERE "slug"='digital-data');

INSERT INTO "Specialty" ("id","slug","nameRu","nameUz","descriptionRu","descriptionUz","dimensionsJson")
SELECT 'seed-spec-it-networks', 'it-networks', 'Компьютерные сети и IT-сервис', 'Kompyuter tarmoqlari va IT-servis', 'Настройка компьютерных сетей, оборудования и техническая поддержка.', 'Kompyuter tarmoqlarini ulaş, sozlaş va foydalanuvçilarga texnik yordam körsatiş.', '{"analytics":66,"technology":98,"communication":40,"management":30,"creativity":22,"practice":90}'
WHERE NOT EXISTS (SELECT 1 FROM "Specialty" WHERE "slug"='it-networks');

INSERT INTO "Specialty" ("id","slug","nameRu","nameUz","descriptionRu","descriptionUz","dimensionsJson")
SELECT 'seed-spec-graphic-design', 'graphic-design', 'Графика и технологии дизайна', 'Grafik va dizayn texnologiyasi', 'Создание графики, цифровых макетов, презентаций и визуальных материалов.', 'Grafik materiallar, raqamli maketlar, taqdimot va vizual materiallar tayyorlaş.', '{"analytics":34,"technology":72,"communication":57,"management":22,"creativity":100,"practice":65}'
WHERE NOT EXISTS (SELECT 1 FROM "Specialty" WHERE "slug"='graphic-design');

INSERT INTO "Specialty" ("id","slug","nameRu","nameUz","descriptionRu","descriptionUz","dimensionsJson")
SELECT 'seed-spec-taxation', 'taxation', 'Налоги и налогообложение', 'Soliq va soliqqa tortiş', 'Работа с налоговыми документами, отчётностью и базовыми расчётами.', 'Soliq hujjatlari, hisobotlar va asosiy hisob-kitoblar bilan işlaş.', '{"analytics":100,"technology":55,"communication":45,"management":68,"creativity":15,"practice":40}'
WHERE NOT EXISTS (SELECT 1 FROM "Specialty" WHERE "slug"='taxation');

INSERT INTO "Specialty" ("id","slug","nameRu","nameUz","descriptionRu","descriptionUz","dimensionsJson")
SELECT 'seed-spec-logistics', 'logistics', 'Логистика', 'Logistika', 'Планирование маршрутов, доставки, заказов и складских процессов.', 'Yuk va buyurtmalar harakatini rejalaştiriş, yetkazib beriş va ombor jarayonlari.', '{"analytics":73,"technology":50,"communication":57,"management":86,"creativity":24,"practice":89}'
WHERE NOT EXISTS (SELECT 1 FROM "Specialty" WHERE "slug"='logistics');

INSERT INTO "Specialty" ("id","slug","nameRu","nameUz","descriptionRu","descriptionUz","dimensionsJson")
SELECT 'seed-spec-cybersecurity', 'cybersecurity', 'Информационная безопасность', 'Axborot xavfsizligi', 'Защита учётных записей, настройка доступа и основы цифровой безопасности.', 'Hisoblarni himoyalaş, xavfsiz parollar, ruxsatlar va raqamli xavflarni aniqlaş.', '{"analytics":92,"technology":99,"communication":32,"management":40,"creativity":25,"practice":64}'
WHERE NOT EXISTS (SELECT 1 FROM "Specialty" WHERE "slug"='cybersecurity');

INSERT INTO "Specialty" ("id","slug","nameRu","nameUz","descriptionRu","descriptionUz","dimensionsJson")
SELECT 'seed-spec-telecom', 'telecom', 'Телекоммуникационные технологии', 'Telekommunikatsiya texnologiyalari', 'Основы связи, сигналов, кабелей и настройки телекоммуникационного оборудования.', 'Aloqa tarmoqlari, signallar, kabellar va uskunalarni sozlaş asoslari.', '{"analytics":70,"technology":97,"communication":38,"management":50,"creativity":18,"practice":98}'
WHERE NOT EXISTS (SELECT 1 FROM "Specialty" WHERE "slug"='telecom');



-- Educational institution; preserve any existing verified records.

INSERT INTO "Institution" ("id","nameRu","nameUz","city","type","descriptionRu","descriptionUz","status","updatedAt")
SELECT 'seed-inst-bst', 'Buxoro Soliq Texnikumi', 'Buxoro Soliq Texnikumi', 'Buxoro', 'TECHNIKUM', 'Бухарский налоговый техникум. Актуальные сведения о программах и приёме уточняйте в администрации.', 'Buxoro soliq texnikumi. Dasturlar va qabul şertlarini ma’muriyatdan aniqlang.', 'DEMO', CURRENT_TIMESTAMP
WHERE NOT EXISTS (SELECT 1 FROM "Institution" WHERE "nameRu"='Buxoro Soliq Texnikumi' OR "nameUz"='Buxoro Soliq Texnikumi');



-- Eight demo programs and corresponding study groups.

INSERT INTO "EducationProgram" ("id","institutionId","specialtyId","nameRu","nameUz","duration","mode","language","eligibleAfter","status","isActive","admissionDetails")
SELECT 'seed-program-bank-inspector-nine', i."id", s."id", 'Банковский контролёр', 'Bank nazoratçisi', NULL, 'day', 'uz', 'NINE', 'DEMO', 1, '9-sinf · Kunduzgi'
FROM "Institution" AS i JOIN "Specialty" AS s ON s."slug"='bank-inspector'
WHERE i."nameUz"='Buxoro Soliq Texnikumi' AND NOT EXISTS (SELECT 1 FROM "EducationProgram" AS ep WHERE ep."institutionId"=i."id" AND ep."specialtyId"=s."id" AND ep."eligibleAfter"='NINE');

INSERT INTO "StudyGroup" ("id","programId","name","language","schedule","status","isActive","updatedAt")
SELECT 'seed-group-bank-inspector-nine', ep."id", 'BST-NINE-bank-inspector-KUNDUZGI', 'uz', 'Kunduzgi', 'DEMO', 1, CURRENT_TIMESTAMP
FROM "EducationProgram" ep JOIN "Institution" i ON i."id"=ep."institutionId" JOIN "Specialty" s ON s."id"=ep."specialtyId"
WHERE i."nameUz"='Buxoro Soliq Texnikumi' AND s."slug"='bank-inspector' AND ep."eligibleAfter"='NINE'
AND NOT EXISTS (SELECT 1 FROM "StudyGroup" g WHERE g."programId"=ep."id" AND g."name"='BST-NINE-bank-inspector-KUNDUZGI');

INSERT INTO "AdminDirection" ("programId","name","code","description","durationYears","educationForm","status","updatedAt")
SELECT ep."id", ep."nameUz", 'BANK_INSPECTOR', 'Bank hujjatlari, hisob-kitoblar va bank operatsiyalarini tekşiriş bilan tanişiş.', 2, 'kunduzgi', 'active', CURRENT_TIMESTAMP
FROM "EducationProgram" ep JOIN "Institution" i ON i."id"=ep."institutionId" JOIN "Specialty" s ON s."id"=ep."specialtyId"
WHERE i."nameUz"='Buxoro Soliq Texnikumi' AND s."slug"='bank-inspector' AND ep."eligibleAfter"='NINE'
AND NOT EXISTS (SELECT 1 FROM "AdminDirection" ad WHERE ad."programId"=ep."id" OR ad."code"='BANK_INSPECTOR');

INSERT INTO "EducationProgram" ("id","institutionId","specialtyId","nameRu","nameUz","duration","mode","language","eligibleAfter","status","isActive","admissionDetails")
SELECT 'seed-program-digital-data-nine', i."id", s."id", 'Мастер обработки цифровой информации', 'Raqamli axborotlarni qayta işlaş ustasi', NULL, 'day', 'uz', 'NINE', 'DEMO', 1, '9-sinf · Kunduzgi'
FROM "Institution" AS i JOIN "Specialty" AS s ON s."slug"='digital-data'
WHERE i."nameUz"='Buxoro Soliq Texnikumi' AND NOT EXISTS (SELECT 1 FROM "EducationProgram" AS ep WHERE ep."institutionId"=i."id" AND ep."specialtyId"=s."id" AND ep."eligibleAfter"='NINE');

INSERT INTO "StudyGroup" ("id","programId","name","language","schedule","status","isActive","updatedAt")
SELECT 'seed-group-digital-data-nine', ep."id", 'BST-NINE-digital-data-KUNDUZGI', 'uz', 'Kunduzgi', 'DEMO', 1, CURRENT_TIMESTAMP
FROM "EducationProgram" ep JOIN "Institution" i ON i."id"=ep."institutionId" JOIN "Specialty" s ON s."id"=ep."specialtyId"
WHERE i."nameUz"='Buxoro Soliq Texnikumi' AND s."slug"='digital-data' AND ep."eligibleAfter"='NINE'
AND NOT EXISTS (SELECT 1 FROM "StudyGroup" g WHERE g."programId"=ep."id" AND g."name"='BST-NINE-digital-data-KUNDUZGI');

INSERT INTO "AdminDirection" ("programId","name","code","description","durationYears","educationForm","status","updatedAt")
SELECT ep."id", ep."nameUz", 'DIGITAL_DATA', 'Elektron jadvallar, hujjatlar, ma’lumotlarni kiritiş, qayta işlaş va tizimlaştiriş.', 2, 'kunduzgi', 'active', CURRENT_TIMESTAMP
FROM "EducationProgram" ep JOIN "Institution" i ON i."id"=ep."institutionId" JOIN "Specialty" s ON s."id"=ep."specialtyId"
WHERE i."nameUz"='Buxoro Soliq Texnikumi' AND s."slug"='digital-data' AND ep."eligibleAfter"='NINE'
AND NOT EXISTS (SELECT 1 FROM "AdminDirection" ad WHERE ad."programId"=ep."id" OR ad."code"='DIGITAL_DATA');

INSERT INTO "EducationProgram" ("id","institutionId","specialtyId","nameRu","nameUz","duration","mode","language","eligibleAfter","status","isActive","admissionDetails")
SELECT 'seed-program-it-networks-nine', i."id", s."id", 'Компьютерные сети и IT-сервис', 'Kompyuter tarmoqlari va IT-servis', NULL, 'day', 'uz', 'NINE', 'DEMO', 1, '9-sinf · Kunduzgi'
FROM "Institution" AS i JOIN "Specialty" AS s ON s."slug"='it-networks'
WHERE i."nameUz"='Buxoro Soliq Texnikumi' AND NOT EXISTS (SELECT 1 FROM "EducationProgram" AS ep WHERE ep."institutionId"=i."id" AND ep."specialtyId"=s."id" AND ep."eligibleAfter"='NINE');

INSERT INTO "StudyGroup" ("id","programId","name","language","schedule","status","isActive","updatedAt")
SELECT 'seed-group-it-networks-nine', ep."id", 'BST-NINE-it-networks-KUNDUZGI', 'uz', 'Kunduzgi', 'DEMO', 1, CURRENT_TIMESTAMP
FROM "EducationProgram" ep JOIN "Institution" i ON i."id"=ep."institutionId" JOIN "Specialty" s ON s."id"=ep."specialtyId"
WHERE i."nameUz"='Buxoro Soliq Texnikumi' AND s."slug"='it-networks' AND ep."eligibleAfter"='NINE'
AND NOT EXISTS (SELECT 1 FROM "StudyGroup" g WHERE g."programId"=ep."id" AND g."name"='BST-NINE-it-networks-KUNDUZGI');

INSERT INTO "AdminDirection" ("programId","name","code","description","durationYears","educationForm","status","updatedAt")
SELECT ep."id", ep."nameUz", 'IT_NETWORKS', 'Kompyuter tarmoqlarini ulaş, sozlaş va foydalanuvçilarga texnik yordam körsatiş.', 2, 'kunduzgi', 'active', CURRENT_TIMESTAMP
FROM "EducationProgram" ep JOIN "Institution" i ON i."id"=ep."institutionId" JOIN "Specialty" s ON s."id"=ep."specialtyId"
WHERE i."nameUz"='Buxoro Soliq Texnikumi' AND s."slug"='it-networks' AND ep."eligibleAfter"='NINE'
AND NOT EXISTS (SELECT 1 FROM "AdminDirection" ad WHERE ad."programId"=ep."id" OR ad."code"='IT_NETWORKS');

INSERT INTO "EducationProgram" ("id","institutionId","specialtyId","nameRu","nameUz","duration","mode","language","eligibleAfter","status","isActive","admissionDetails")
SELECT 'seed-program-graphic-design-nine', i."id", s."id", 'Графика и технологии дизайна', 'Grafik va dizayn texnologiyasi', NULL, 'day', 'uz', 'NINE', 'DEMO', 1, '9-sinf · Kunduzgi'
FROM "Institution" AS i JOIN "Specialty" AS s ON s."slug"='graphic-design'
WHERE i."nameUz"='Buxoro Soliq Texnikumi' AND NOT EXISTS (SELECT 1 FROM "EducationProgram" AS ep WHERE ep."institutionId"=i."id" AND ep."specialtyId"=s."id" AND ep."eligibleAfter"='NINE');

INSERT INTO "StudyGroup" ("id","programId","name","language","schedule","status","isActive","updatedAt")
SELECT 'seed-group-graphic-design-nine', ep."id", 'BST-NINE-graphic-design-KUNDUZGI', 'uz', 'Kunduzgi', 'DEMO', 1, CURRENT_TIMESTAMP
FROM "EducationProgram" ep JOIN "Institution" i ON i."id"=ep."institutionId" JOIN "Specialty" s ON s."id"=ep."specialtyId"
WHERE i."nameUz"='Buxoro Soliq Texnikumi' AND s."slug"='graphic-design' AND ep."eligibleAfter"='NINE'
AND NOT EXISTS (SELECT 1 FROM "StudyGroup" g WHERE g."programId"=ep."id" AND g."name"='BST-NINE-graphic-design-KUNDUZGI');

INSERT INTO "AdminDirection" ("programId","name","code","description","durationYears","educationForm","status","updatedAt")
SELECT ep."id", ep."nameUz", 'GRAPHIC_DESIGN', 'Grafik materiallar, raqamli maketlar, taqdimot va vizual materiallar tayyorlaş.', 2, 'kunduzgi', 'active', CURRENT_TIMESTAMP
FROM "EducationProgram" ep JOIN "Institution" i ON i."id"=ep."institutionId" JOIN "Specialty" s ON s."id"=ep."specialtyId"
WHERE i."nameUz"='Buxoro Soliq Texnikumi' AND s."slug"='graphic-design' AND ep."eligibleAfter"='NINE'
AND NOT EXISTS (SELECT 1 FROM "AdminDirection" ad WHERE ad."programId"=ep."id" OR ad."code"='GRAPHIC_DESIGN');

INSERT INTO "EducationProgram" ("id","institutionId","specialtyId","nameRu","nameUz","duration","mode","language","eligibleAfter","status","isActive","admissionDetails")
SELECT 'seed-program-taxation-eleven', i."id", s."id", 'Налоги и налогообложение', 'Soliq va soliqqa tortiş', NULL, 'day', 'uz', 'ELEVEN', 'DEMO', 1, '11-sinf · Kunduzgi'
FROM "Institution" AS i JOIN "Specialty" AS s ON s."slug"='taxation'
WHERE i."nameUz"='Buxoro Soliq Texnikumi' AND NOT EXISTS (SELECT 1 FROM "EducationProgram" AS ep WHERE ep."institutionId"=i."id" AND ep."specialtyId"=s."id" AND ep."eligibleAfter"='ELEVEN');

INSERT INTO "StudyGroup" ("id","programId","name","language","schedule","status","isActive","updatedAt")
SELECT 'seed-group-taxation-eleven', ep."id", 'BST-ELEVEN-taxation-KUNDUZGI', 'uz', 'Kunduzgi', 'DEMO', 1, CURRENT_TIMESTAMP
FROM "EducationProgram" ep JOIN "Institution" i ON i."id"=ep."institutionId" JOIN "Specialty" s ON s."id"=ep."specialtyId"
WHERE i."nameUz"='Buxoro Soliq Texnikumi' AND s."slug"='taxation' AND ep."eligibleAfter"='ELEVEN'
AND NOT EXISTS (SELECT 1 FROM "StudyGroup" g WHERE g."programId"=ep."id" AND g."name"='BST-ELEVEN-taxation-KUNDUZGI');

INSERT INTO "AdminDirection" ("programId","name","code","description","durationYears","educationForm","status","updatedAt")
SELECT ep."id", ep."nameUz", 'TAXATION', 'Soliq hujjatlari, hisobotlar va asosiy hisob-kitoblar bilan işlaş.', 2, 'kunduzgi', 'active', CURRENT_TIMESTAMP
FROM "EducationProgram" ep JOIN "Institution" i ON i."id"=ep."institutionId" JOIN "Specialty" s ON s."id"=ep."specialtyId"
WHERE i."nameUz"='Buxoro Soliq Texnikumi' AND s."slug"='taxation' AND ep."eligibleAfter"='ELEVEN'
AND NOT EXISTS (SELECT 1 FROM "AdminDirection" ad WHERE ad."programId"=ep."id" OR ad."code"='TAXATION');

INSERT INTO "EducationProgram" ("id","institutionId","specialtyId","nameRu","nameUz","duration","mode","language","eligibleAfter","status","isActive","admissionDetails")
SELECT 'seed-program-logistics-eleven', i."id", s."id", 'Логистика', 'Logistika', NULL, 'day', 'uz', 'ELEVEN', 'DEMO', 1, '11-sinf · Kunduzgi'
FROM "Institution" AS i JOIN "Specialty" AS s ON s."slug"='logistics'
WHERE i."nameUz"='Buxoro Soliq Texnikumi' AND NOT EXISTS (SELECT 1 FROM "EducationProgram" AS ep WHERE ep."institutionId"=i."id" AND ep."specialtyId"=s."id" AND ep."eligibleAfter"='ELEVEN');

INSERT INTO "StudyGroup" ("id","programId","name","language","schedule","status","isActive","updatedAt")
SELECT 'seed-group-logistics-eleven', ep."id", 'BST-ELEVEN-logistics-KUNDUZGI', 'uz', 'Kunduzgi', 'DEMO', 1, CURRENT_TIMESTAMP
FROM "EducationProgram" ep JOIN "Institution" i ON i."id"=ep."institutionId" JOIN "Specialty" s ON s."id"=ep."specialtyId"
WHERE i."nameUz"='Buxoro Soliq Texnikumi' AND s."slug"='logistics' AND ep."eligibleAfter"='ELEVEN'
AND NOT EXISTS (SELECT 1 FROM "StudyGroup" g WHERE g."programId"=ep."id" AND g."name"='BST-ELEVEN-logistics-KUNDUZGI');

INSERT INTO "AdminDirection" ("programId","name","code","description","durationYears","educationForm","status","updatedAt")
SELECT ep."id", ep."nameUz", 'LOGISTICS', 'Yuk va buyurtmalar harakatini rejalaştiriş, yetkazib beriş va ombor jarayonlari.', 2, 'kunduzgi', 'active', CURRENT_TIMESTAMP
FROM "EducationProgram" ep JOIN "Institution" i ON i."id"=ep."institutionId" JOIN "Specialty" s ON s."id"=ep."specialtyId"
WHERE i."nameUz"='Buxoro Soliq Texnikumi' AND s."slug"='logistics' AND ep."eligibleAfter"='ELEVEN'
AND NOT EXISTS (SELECT 1 FROM "AdminDirection" ad WHERE ad."programId"=ep."id" OR ad."code"='LOGISTICS');

INSERT INTO "EducationProgram" ("id","institutionId","specialtyId","nameRu","nameUz","duration","mode","language","eligibleAfter","status","isActive","admissionDetails")
SELECT 'seed-program-cybersecurity-eleven', i."id", s."id", 'Информационная безопасность', 'Axborot xavfsizligi', NULL, 'day', 'uz', 'ELEVEN', 'DEMO', 1, '11-sinf · Kunduzgi · Dual ta’lim'
FROM "Institution" AS i JOIN "Specialty" AS s ON s."slug"='cybersecurity'
WHERE i."nameUz"='Buxoro Soliq Texnikumi' AND NOT EXISTS (SELECT 1 FROM "EducationProgram" AS ep WHERE ep."institutionId"=i."id" AND ep."specialtyId"=s."id" AND ep."eligibleAfter"='ELEVEN');

INSERT INTO "StudyGroup" ("id","programId","name","language","schedule","status","isActive","updatedAt")
SELECT 'seed-group-cybersecurity-eleven', ep."id", 'BST-ELEVEN-cybersecurity-DUAL', 'uz', 'Kunduzgi · Dual ta’lim', 'DEMO', 1, CURRENT_TIMESTAMP
FROM "EducationProgram" ep JOIN "Institution" i ON i."id"=ep."institutionId" JOIN "Specialty" s ON s."id"=ep."specialtyId"
WHERE i."nameUz"='Buxoro Soliq Texnikumi' AND s."slug"='cybersecurity' AND ep."eligibleAfter"='ELEVEN'
AND NOT EXISTS (SELECT 1 FROM "StudyGroup" g WHERE g."programId"=ep."id" AND g."name"='BST-ELEVEN-cybersecurity-DUAL');

INSERT INTO "AdminDirection" ("programId","name","code","description","durationYears","educationForm","status","updatedAt")
SELECT ep."id", ep."nameUz", 'CYBERSECURITY', 'Hisoblarni himoyalaş, xavfsiz parollar, ruxsatlar va raqamli xavflarni aniqlaş.', 2, 'dual', 'active', CURRENT_TIMESTAMP
FROM "EducationProgram" ep JOIN "Institution" i ON i."id"=ep."institutionId" JOIN "Specialty" s ON s."id"=ep."specialtyId"
WHERE i."nameUz"='Buxoro Soliq Texnikumi' AND s."slug"='cybersecurity' AND ep."eligibleAfter"='ELEVEN'
AND NOT EXISTS (SELECT 1 FROM "AdminDirection" ad WHERE ad."programId"=ep."id" OR ad."code"='CYBERSECURITY');

INSERT INTO "EducationProgram" ("id","institutionId","specialtyId","nameRu","nameUz","duration","mode","language","eligibleAfter","status","isActive","admissionDetails")
SELECT 'seed-program-telecom-eleven', i."id", s."id", 'Телекоммуникационные технологии', 'Telekommunikatsiya texnologiyalari', NULL, 'day', 'uz', 'ELEVEN', 'DEMO', 1, '11-sinf · Kunduzgi · Dual ta’lim'
FROM "Institution" AS i JOIN "Specialty" AS s ON s."slug"='telecom'
WHERE i."nameUz"='Buxoro Soliq Texnikumi' AND NOT EXISTS (SELECT 1 FROM "EducationProgram" AS ep WHERE ep."institutionId"=i."id" AND ep."specialtyId"=s."id" AND ep."eligibleAfter"='ELEVEN');

INSERT INTO "StudyGroup" ("id","programId","name","language","schedule","status","isActive","updatedAt")
SELECT 'seed-group-telecom-eleven', ep."id", 'BST-ELEVEN-telecom-DUAL', 'uz', 'Kunduzgi · Dual ta’lim', 'DEMO', 1, CURRENT_TIMESTAMP
FROM "EducationProgram" ep JOIN "Institution" i ON i."id"=ep."institutionId" JOIN "Specialty" s ON s."id"=ep."specialtyId"
WHERE i."nameUz"='Buxoro Soliq Texnikumi' AND s."slug"='telecom' AND ep."eligibleAfter"='ELEVEN'
AND NOT EXISTS (SELECT 1 FROM "StudyGroup" g WHERE g."programId"=ep."id" AND g."name"='BST-ELEVEN-telecom-DUAL');

INSERT INTO "AdminDirection" ("programId","name","code","description","durationYears","educationForm","status","updatedAt")
SELECT ep."id", ep."nameUz", 'TELECOM', 'Aloqa tarmoqlari, signallar, kabellar va uskunalarni sozlaş asoslari.', 2, 'dual', 'active', CURRENT_TIMESTAMP
FROM "EducationProgram" ep JOIN "Institution" i ON i."id"=ep."institutionId" JOIN "Specialty" s ON s."id"=ep."specialtyId"
WHERE i."nameUz"='Buxoro Soliq Texnikumi' AND s."slug"='telecom' AND ep."eligibleAfter"='ELEVEN'
AND NOT EXISTS (SELECT 1 FROM "AdminDirection" ad WHERE ad."programId"=ep."id" OR ad."code"='TELECOM');



-- Publish only once all 15 source questions and their options are present.

UPDATE "TestVersion" SET "isPublished"=1 WHERE "version"=3 AND (SELECT COUNT(*) FROM "Question" q WHERE q."testVersionId"="TestVersion"."id")>=15 AND (SELECT COUNT(*) FROM "AnswerOption" o JOIN "Question" q ON q."id"=o."questionId" WHERE q."testVersionId"="TestVersion"."id")>=60;

UPDATE "TestVersion" SET "isPublished"=0 WHERE "version"<>3 AND EXISTS (SELECT 1 FROM "TestVersion" WHERE "version"=3 AND "isPublished"=1);



-- Verification: 1 published version, 15 questions, 60 options, 8 programs on an empty DB.

SELECT "version", "isPublished" FROM "TestVersion" ORDER BY "version" DESC;

SELECT (SELECT COUNT(*) FROM "Question" q JOIN "TestVersion" t ON t."id"=q."testVersionId" WHERE t."version"=3) AS questions_v3, (SELECT COUNT(*) FROM "AnswerOption" o JOIN "Question" q ON q."id"=o."questionId" JOIN "TestVersion" t ON t."id"=q."testVersionId" WHERE t."version"=3) AS options_v3, (SELECT COUNT(*) FROM "EducationProgram" WHERE "isActive"=1) AS programs;

