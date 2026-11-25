-- Telegram person directory + action timeline. Only known Telegram sender data is stored.
-- Phone numbers are read from the pre-existing, verified User table and are NOT duplicated.
CREATE TABLE IF NOT EXISTS TelegramBotVisitor (
  telegramId TEXT PRIMARY KEY,
  username TEXT,
  firstName TEXT,
  lastName TEXT,
  firstSeenAt INTEGER NOT NULL,
  lastSeenAt INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS TelegramBotVisitor_lastSeenAt_idx ON TelegramBotVisitor(lastSeenAt DESC);

CREATE TABLE IF NOT EXISTS TelegramBotActivity (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  telegramId TEXT NOT NULL,
  event TEXT NOT NULL,
  occurredAt INTEGER NOT NULL,
  sourceKey TEXT UNIQUE,
  origin TEXT NOT NULL DEFAULT 'live' CHECK(origin IN ('live','historic')),
  FOREIGN KEY(telegramId) REFERENCES TelegramBotVisitor(telegramId) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS TelegramBotActivity_time_idx ON TelegramBotActivity(occurredAt DESC);
CREATE INDEX IF NOT EXISTS TelegramBotActivity_person_time_idx ON TelegramBotActivity(telegramId,occurredAt DESC);
CREATE INDEX IF NOT EXISTS TelegramBotActivity_event_time_idx ON TelegramBotActivity(event,occurredAt DESC);

-- Preserve actual first-observed timestamps from the already-deployed funnel.
-- These are NOT invented button clicks or repeated /start events.
INSERT OR IGNORE INTO TelegramBotVisitor(telegramId,firstSeenAt,lastSeenAt)
 SELECT telegramId,MIN(occurredAt),MAX(occurredAt) FROM TelegramFunnelEvent GROUP BY telegramId;
INSERT OR IGNORE INTO TelegramBotActivity(telegramId,event,occurredAt,sourceKey,origin)
 SELECT telegramId,
 CASE event WHEN 'started' THEN 'start' WHEN 'sharedContact' THEN 'contact_shared'
 WHEN 'clickedSite' THEN 'site_link_opened' WHEN 'openedSite' THEN 'site_loaded'
 WHEN 'registered' THEN 'registered' WHEN 'startedTest' THEN 'test_started'
 WHEN 'completedTest' THEN 'test_completed' END,
 occurredAt, 'historic:'||telegramId||':'||event,'historic'
 FROM TelegramFunnelEvent;
