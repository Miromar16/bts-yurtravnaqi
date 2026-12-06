-- One voluntary rating per completed assessment. No personal data copied.
CREATE TABLE IF NOT EXISTS TestFeedback (
  sessionId TEXT PRIMARY KEY NOT NULL REFERENCES TestSession(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK(typeof(rating) = 'integer' AND rating BETWEEN 1 AND 5),
  createdAt INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS TestFeedback_createdAt_idx ON TestFeedback(createdAt DESC, sessionId DESC);
