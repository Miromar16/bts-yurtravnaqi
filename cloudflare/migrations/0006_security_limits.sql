CREATE TABLE ApiRateLimit (key TEXT PRIMARY KEY,totalHits INTEGER NOT NULL,expiresAt INTEGER NOT NULL);
CREATE INDEX ApiRateLimit_expiresAt_idx ON ApiRateLimit(expiresAt);
CREATE TABLE WebsiteOtpCooldown (subjectKey TEXT PRIMARY KEY,issuedAt INTEGER NOT NULL);
CREATE TABLE AssessmentCompletion (sessionId TEXT PRIMARY KEY REFERENCES TestSession(id) ON DELETE CASCADE);
CREATE TABLE TelegramWebhookReceipt (updateId INTEGER PRIMARY KEY,expiresAt INTEGER NOT NULL,state TEXT NOT NULL,claimToken TEXT NOT NULL,claimedUntil INTEGER NOT NULL);
CREATE INDEX TelegramWebhookReceipt_expiresAt_idx ON TelegramWebhookReceipt(expiresAt);
CREATE INDEX WebsiteOtpCooldown_issuedAt_idx ON WebsiteOtpCooldown(issuedAt);
