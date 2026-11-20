-- Five-minute, one-use login codes issued only to verified Telegram contacts.
CREATE TABLE IF NOT EXISTS "WebsitePhoneOtp" (
 "requestId" TEXT PRIMARY KEY,
 "userId" TEXT NOT NULL,
 "codeHash" TEXT NOT NULL,
 "issuedAt" INTEGER NOT NULL,
 "expiresAt" INTEGER NOT NULL,
 "attempts" INTEGER NOT NULL DEFAULT 0,
 FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS "WebsitePhoneOtp_userId_issuedAt" ON "WebsitePhoneOtp"("userId","issuedAt");
CREATE INDEX IF NOT EXISTS "WebsitePhoneOtp_expiresAt" ON "WebsitePhoneOtp"("expiresAt");
