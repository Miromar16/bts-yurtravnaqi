CREATE TABLE IF NOT EXISTS "User" (
  "id" TEXT PRIMARY KEY,
  "email" TEXT,
  "passwordHash" TEXT,
  "phone" TEXT,
  "phoneVerifiedAt" DATETIME,
  "telegramId" TEXT,
  "role" TEXT NOT NULL DEFAULT 'student',
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX IF NOT EXISTS "User_email_key" ON "User" ("email");

CREATE UNIQUE INDEX IF NOT EXISTS "User_phone_key" ON "User" ("phone");

CREATE UNIQUE INDEX IF NOT EXISTS "User_telegramId_key" ON "User" ("telegramId");

CREATE TABLE IF NOT EXISTS "StudentProfile" (
  "id" TEXT PRIMARY KEY,
  "userId" TEXT NOT NULL,
  "nickname" TEXT,
  "grade" INTEGER,
  "city" TEXT,
  "language" TEXT NOT NULL DEFAULT 'uz',
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "StudentProfile_userId_key" ON "StudentProfile" ("userId");

CREATE TABLE IF NOT EXISTS "Institution" (
  "id" TEXT PRIMARY KEY,
  "nameRu" TEXT NOT NULL,
  "nameUz" TEXT NOT NULL,
  "city" TEXT NOT NULL,
  "type" TEXT NOT NULL,
  "descriptionRu" TEXT NOT NULL,
  "descriptionUz" TEXT NOT NULL,
  "website" TEXT,
  "logoUrl" TEXT,
  "status" TEXT NOT NULL DEFAULT 'DEMO',
  "lastVerifiedAt" DATETIME,
  "updatedAt" DATETIME NOT NULL
);

CREATE TABLE IF NOT EXISTS "Specialty" (
  "id" TEXT PRIMARY KEY,
  "slug" TEXT NOT NULL,
  "nameRu" TEXT NOT NULL,
  "nameUz" TEXT NOT NULL,
  "descriptionRu" TEXT NOT NULL,
  "descriptionUz" TEXT NOT NULL,
  "dimensionsJson" TEXT NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS "Specialty_slug_key" ON "Specialty" ("slug");

CREATE TABLE IF NOT EXISTS "EducationProgram" (
  "id" TEXT PRIMARY KEY,
  "institutionId" TEXT NOT NULL,
  "specialtyId" TEXT NOT NULL,
  "nameRu" TEXT NOT NULL,
  "nameUz" TEXT NOT NULL,
  "duration" TEXT,
  "mode" TEXT NOT NULL DEFAULT 'day',
  "language" TEXT NOT NULL DEFAULT 'uz',
  "eligibleAfter" TEXT NOT NULL DEFAULT 'BOTH',
  "status" TEXT NOT NULL DEFAULT 'DEMO',
  "isActive" INTEGER NOT NULL DEFAULT 1,
  "admissionDetails" TEXT,
  "lastVerifiedAt" DATETIME,
  FOREIGN KEY ("institutionId") REFERENCES "Institution" ("id") ON DELETE NO ACTION ON UPDATE CASCADE,
  FOREIGN KEY ("specialtyId") REFERENCES "Specialty" ("id") ON DELETE NO ACTION ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS "StudyGroup" (
  "id" TEXT PRIMARY KEY,
  "programId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "language" TEXT NOT NULL,
  "schedule" TEXT,
  "seats" INTEGER,
  "status" TEXT NOT NULL DEFAULT 'DEMO',
  "isActive" INTEGER NOT NULL DEFAULT 1,
  "updatedAt" DATETIME NOT NULL,
  FOREIGN KEY ("programId") REFERENCES "EducationProgram" ("id") ON DELETE NO ACTION ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS "AdmissionRequirement" (
  "id" TEXT PRIMARY KEY,
  "programId" TEXT NOT NULL,
  "requirementRu" TEXT NOT NULL,
  "requirementUz" TEXT NOT NULL,
  "verified" INTEGER NOT NULL DEFAULT 0,
  "updatedAt" DATETIME NOT NULL,
  FOREIGN KEY ("programId") REFERENCES "EducationProgram" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS "TestVersion" (
  "id" TEXT PRIMARY KEY,
  "version" INTEGER NOT NULL,
  "isPublished" INTEGER NOT NULL DEFAULT 0,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX IF NOT EXISTS "TestVersion_version_key" ON "TestVersion" ("version");

CREATE TABLE IF NOT EXISTS "Question" (
  "id" TEXT PRIMARY KEY,
  "code" TEXT NOT NULL,
  "testVersionId" TEXT NOT NULL,
  "section" TEXT NOT NULL,
  "promptRu" TEXT NOT NULL,
  "promptUz" TEXT NOT NULL,
  "kind" TEXT NOT NULL DEFAULT 'single',
  "position" INTEGER NOT NULL,
  "isRequired" INTEGER NOT NULL DEFAULT 1,
  FOREIGN KEY ("testVersionId") REFERENCES "TestVersion" ("id") ON DELETE NO ACTION ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "Question_code_key" ON "Question" ("code");

CREATE TABLE IF NOT EXISTS "AnswerOption" (
  "id" TEXT PRIMARY KEY,
  "questionId" TEXT NOT NULL,
  "textRu" TEXT NOT NULL,
  "textUz" TEXT NOT NULL,
  "impactJson" TEXT NOT NULL DEFAULT '{}',
  "position" INTEGER NOT NULL,
  FOREIGN KEY ("questionId") REFERENCES "Question" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS "TestSession" (
  "id" TEXT PRIMARY KEY,
  "userId" TEXT,
  "guestKey" TEXT,
  "testVersionId" TEXT NOT NULL,
  "grade" INTEGER NOT NULL,
  "nickname" TEXT,
  "city" TEXT,
  "language" TEXT NOT NULL DEFAULT 'uz',
  "willingToMove" INTEGER NOT NULL DEFAULT 0,
  "preferredMode" TEXT NOT NULL DEFAULT 'any',
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL,
  "completedAt" DATETIME,
  FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE NO ACTION ON UPDATE CASCADE,
  FOREIGN KEY ("testVersionId") REFERENCES "TestVersion" ("id") ON DELETE NO ACTION ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS "StudentAnswer" (
  "id" TEXT PRIMARY KEY,
  "sessionId" TEXT NOT NULL,
  "questionId" TEXT NOT NULL,
  "selectedIdsJson" TEXT NOT NULL,
  "updatedAt" DATETIME NOT NULL,
  FOREIGN KEY ("sessionId") REFERENCES "TestSession" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
  FOREIGN KEY ("questionId") REFERENCES "Question" ("id") ON DELETE NO ACTION ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "StudentAnswer_sessionId_questionId_key" ON "StudentAnswer" ("sessionId", "questionId");

CREATE TABLE IF NOT EXISTS "Recommendation" (
  "id" TEXT PRIMARY KEY,
  "sessionId" TEXT NOT NULL,
  "programId" TEXT NOT NULL,
  "score" INTEGER NOT NULL,
  "rank" INTEGER NOT NULL,
  "explanationJson" TEXT NOT NULL,
  "competencyJson" TEXT NOT NULL,
  "batchId" TEXT NOT NULL,
  "algorithmVersion" TEXT NOT NULL DEFAULT '1.0.0',
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY ("sessionId") REFERENCES "TestSession" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
  FOREIGN KEY ("programId") REFERENCES "EducationProgram" ("id") ON DELETE NO ACTION ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "Recommendation_sessionId_createdAt_idx" ON "Recommendation" ("sessionId", "createdAt");

CREATE TABLE IF NOT EXISTS "TelegramOtpChallenge" (
  "telegramId" TEXT PRIMARY KEY,
  "userId" TEXT NOT NULL,
  "codeHash" TEXT NOT NULL,
  "expiresAt" DATETIME NOT NULL,
  "issuedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "attempts" INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS "TelegramOtpChallenge_expiresAt_idx" ON "TelegramOtpChallenge" ("expiresAt");

CREATE TABLE IF NOT EXISTS "TelegramLoginTicket" (
  "tokenHash" TEXT PRIMARY KEY,
  "userId" TEXT NOT NULL,
  "expiresAt" DATETIME NOT NULL,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "TelegramLoginTicket_expiresAt_idx" ON "TelegramLoginTicket" ("expiresAt");

CREATE TABLE IF NOT EXISTS "AdmissionApplication" (
  "id" TEXT PRIMARY KEY,
  "userId" TEXT NOT NULL,
  "sessionId" TEXT NOT NULL,
  "programId" TEXT NOT NULL,
  "groupId" TEXT,
  "fullName" TEXT NOT NULL,
  "birthDate" DATETIME NOT NULL,
  "school" TEXT NOT NULL,
  "schoolStatus" TEXT NOT NULL,
  "consent" INTEGER NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'new',
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
  FOREIGN KEY ("sessionId") REFERENCES "TestSession" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
  FOREIGN KEY ("programId") REFERENCES "EducationProgram" ("id") ON DELETE NO ACTION ON UPDATE CASCADE,
  FOREIGN KEY ("groupId") REFERENCES "StudyGroup" ("id") ON DELETE NO ACTION ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "AdmissionApplication_sessionId_key" ON "AdmissionApplication" ("sessionId");

CREATE INDEX IF NOT EXISTS "AdmissionApplication_createdAt_idx" ON "AdmissionApplication" ("createdAt");

CREATE TABLE IF NOT EXISTS "TelegramApplicationNotice" (
  "id" TEXT PRIMARY KEY,
  "applicationId" TEXT NOT NULL,
  "telegramId" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'pending',
  "attempts" INTEGER NOT NULL DEFAULT 0,
  "nextAttemptAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "claimedAt" DATETIME,
  "claimToken" TEXT,
  "sentAt" DATETIME,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY ("applicationId") REFERENCES "AdmissionApplication" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "TelegramApplicationNotice_applicationId_key" ON "TelegramApplicationNotice" ("applicationId");

CREATE INDEX IF NOT EXISTS "TelegramApplicationNotice_status_nextAttemptAt_idx" ON "TelegramApplicationNotice" ("status", "nextAttemptAt");

CREATE TABLE IF NOT EXISTS "SavedProgram" (
  "id" TEXT PRIMARY KEY,
  "userId" TEXT NOT NULL,
  "programId" TEXT NOT NULL,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
  FOREIGN KEY ("programId") REFERENCES "EducationProgram" ("id") ON DELETE NO ACTION ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "SavedProgram_userId_programId_key" ON "SavedProgram" ("userId", "programId");

CREATE TABLE IF NOT EXISTS "ConsultationRequest" (
  "id" TEXT PRIMARY KEY,
  "userId" TEXT,
  "name" TEXT NOT NULL,
  "contact" TEXT NOT NULL,
  "direction" TEXT NOT NULL,
  "preferredTime" TEXT,
  "note" TEXT,
  "consent" INTEGER NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'new',
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE NO ACTION ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS "LearningPath" (
  "id" TEXT PRIMARY KEY,
  "userId" TEXT NOT NULL,
  "programId" TEXT NOT NULL,
  FOREIGN KEY ("programId") REFERENCES "EducationProgram" ("id") ON DELETE NO ACTION ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS "LearningTask" (
  "id" TEXT PRIMARY KEY,
  "pathId" TEXT NOT NULL,
  "titleRu" TEXT NOT NULL,
  "titleUz" TEXT NOT NULL,
  "dueDate" DATETIME,
  "completed" INTEGER NOT NULL DEFAULT 0,
  FOREIGN KEY ("pathId") REFERENCES "LearningPath" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS "AdminAuditLog" (
  "id" TEXT PRIMARY KEY,
  "actorId" TEXT NOT NULL,
  "action" TEXT NOT NULL,
  "entityId" TEXT,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY ("actorId") REFERENCES "User" ("id") ON DELETE NO ACTION ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS "InstitutionDataVerification" (
  "id" TEXT PRIMARY KEY,
  "institutionId" TEXT NOT NULL,
  "status" TEXT NOT NULL,
  "source" TEXT,
  "verifiedAt" DATETIME,
  "note" TEXT,
  FOREIGN KEY ("institutionId") REFERENCES "Institution" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS "AdminDirection" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "programId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "code" TEXT NOT NULL,
  "description" TEXT,
  "durationYears" INTEGER NOT NULL DEFAULT 2,
  "educationForm" TEXT NOT NULL DEFAULT 'kunduzgi',
  "status" TEXT NOT NULL DEFAULT 'inactive',
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS "AdminDirection_programId_key" ON "AdminDirection" ("programId");

CREATE UNIQUE INDEX IF NOT EXISTS "AdminDirection_code_key" ON "AdminDirection" ("code");
