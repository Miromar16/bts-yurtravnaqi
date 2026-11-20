-- DESTRUCTIVE ONE-TIME PRODUCTION RESET. Run manually after exporting a backup.
-- Does NOT remove TestVersion, Question, AnswerOption, Institution,
-- Specialty, EducationProgram, StudyGroup, AdmissionRequirement or AdminDirection.
-- Delete child rows first to respect D1 / SQLite foreign keys.
DELETE FROM "TelegramApplicationNotice";
DELETE FROM "AdmissionApplication";
DELETE FROM "Recommendation";
DELETE FROM "StudentAnswer";
DELETE FROM "LearningTask";
DELETE FROM "LearningPath";
DELETE FROM "ConsultationRequest";
DELETE FROM "SavedProgram";
DELETE FROM "AdminAuditLog";
DELETE FROM "StudentProfile";
DELETE FROM "TelegramLoginTicket";
DELETE FROM "TelegramOtpChallenge";
DELETE FROM "WebsitePhoneOtp";
DELETE FROM "TelegramBotPreference";
DELETE FROM "TestSession";
DELETE FROM "User";
-- Verify empty. If any is not zero, investigate before reopening registration.
SELECT (SELECT COUNT(*) FROM "User") AS users,
       (SELECT COUNT(*) FROM "TestSession") AS test_sessions,
       (SELECT COUNT(*) FROM "AdmissionApplication") AS admissions,
       (SELECT COUNT(*) FROM "WebsitePhoneOtp") AS pending_codes,
       (SELECT COUNT(*) FROM "TelegramBotPreference") AS telegram_preferences;

-- Correct legacy public copy from the original illustrative seed; do NOT
-- change the internal verification statuses of programs or institutions.
UPDATE "Institution"
SET "descriptionRu" = 'Бухарский налоговый техникум. Актуальные сведения о программах и приёме уточняйте в администрации.',
    "descriptionUz" = 'Buxoro soliq texnikumi. Dasturlar va qabul shartlarini ma’muriyatdan aniqlang.'
WHERE ("nameRu" = 'Buxoro Soliq Texnikumi' OR "nameUz" = 'Buxoro Soliq Texnikumi')
  AND ("descriptionRu" LIKE '%демонстрац%' OR "descriptionUz" LIKE '%demodagi%');
