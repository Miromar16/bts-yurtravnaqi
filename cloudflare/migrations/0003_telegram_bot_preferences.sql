-- Only the Telegram bot menu language preference. Contact verification,
-- OTP challenges, handoff and existing user data remain unchanged.
CREATE TABLE IF NOT EXISTS "TelegramBotPreference" (
  "telegramId" TEXT PRIMARY KEY,
  "language" TEXT NOT NULL DEFAULT 'uz' CHECK ("language" IN ('uz', 'ru', 'en'))
);
