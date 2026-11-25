-- Run ONCE when upgrading an already deployed D1 database.
CREATE TABLE IF NOT EXISTS "TelegramOtpChallenge" (
  "telegramId" TEXT PRIMARY KEY,
  "userId" TEXT NOT NULL,
  "codeHash" TEXT NOT NULL,
  "expiresAt" DATETIME NOT NULL,
  "issuedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "attempts" INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS "TelegramOtpChallenge_expiresAt_idx" ON "TelegramOtpChallenge" ("expiresAt");
