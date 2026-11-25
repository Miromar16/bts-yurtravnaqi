-- Unique first-time stages per Telegram user. No historical rows are fabricated.
CREATE TABLE IF NOT EXISTS TelegramFunnelEvent (
  telegramId TEXT NOT NULL,
  event TEXT NOT NULL CHECK(event IN ('started','sharedContact','clickedSite','openedSite','registered','startedTest','completedTest')),
  occurredAt INTEGER NOT NULL,
  PRIMARY KEY(telegramId,event)
);
CREATE INDEX IF NOT EXISTS TelegramFunnelEvent_event_occurredAt_idx
  ON TelegramFunnelEvent(event,occurredAt);
