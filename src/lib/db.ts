import "server-only";
import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
import { CURRENT_USER, SEED_INBOUND_SWIPES, SEED_PROFILES, CURRENT_USER_ID } from "./seed-data";

export type Db = DatabaseSync;

const SCHEMA = `
CREATE TABLE IF NOT EXISTS profiles (
  id         TEXT PRIMARY KEY,
  name       TEXT    NOT NULL,
  age        INTEGER NOT NULL,
  photo      TEXT    NOT NULL,
  bio        TEXT    NOT NULL,
  location   TEXT    NOT NULL,
  interests  TEXT    NOT NULL  -- JSON array of strings
);

-- One row per (swiper, target). The primary key makes a second swipe on the
-- same person impossible, so a swiped profile can never come back.
CREATE TABLE IF NOT EXISTS swipes (
  swiper_id  TEXT NOT NULL REFERENCES profiles(id),
  target_id  TEXT NOT NULL REFERENCES profiles(id),
  direction  TEXT NOT NULL CHECK (direction IN ('like', 'pass')),
  created_at TEXT NOT NULL,
  PRIMARY KEY (swiper_id, target_id),
  CHECK (swiper_id <> target_id)
);

-- Lets "who liked me?" lookups use an index. Only the server ever runs them.
CREATE INDEX IF NOT EXISTS swipes_by_target ON swipes (target_id, direction);

-- A match is stored once per pair, with the ids in sorted order.
CREATE TABLE IF NOT EXISTS matches (
  user_a     TEXT NOT NULL REFERENCES profiles(id),
  user_b     TEXT NOT NULL REFERENCES profiles(id),
  created_at TEXT NOT NULL,
  PRIMARY KEY (user_a, user_b),
  CHECK (user_a < user_b)
);
`;

/** Runs `fn` inside a write transaction, rolling back if it throws. */
export function withTransaction<T>(db: Db, fn: () => T): T {
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = fn();
    db.exec("COMMIT");
    return result;
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

export function seed(db: Db): void {
  const insertProfile = db.prepare(
    `INSERT INTO profiles (id, name, age, photo, bio, location, interests)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  );
  const insertSwipe = db.prepare(
    `INSERT INTO swipes (swiper_id, target_id, direction, created_at) VALUES (?, ?, ?, ?)`,
  );
  const seededAt = new Date().toISOString();

  withTransaction(db, () => {
    for (const p of [CURRENT_USER, ...SEED_PROFILES]) {
      insertProfile.run(p.id, p.name, p.age, p.photo, p.bio, p.location, JSON.stringify(p.interests));
    }
    for (const s of SEED_INBOUND_SWIPES) {
      insertSwipe.run(s.swiperId, CURRENT_USER_ID, s.direction, seededAt);
    }
  });
}

/** Opens (creating if needed) a database, applies the schema and seeds it once. */
export function openDatabase(file: string): Db {
  if (file !== ":memory:") fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec("PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;");
  if (file !== ":memory:") db.exec("PRAGMA journal_mode = WAL;");
  db.exec(SCHEMA);

  const { count } = db.prepare("SELECT COUNT(*) AS count FROM profiles").get() as { count: number };
  if (count === 0) seed(db);
  return db;
}

/** Wipes all swipes and matches and restores the seed data. Used by the demo reset button. */
export function resetDatabase(db: Db): void {
  withTransaction(db, () => {
    db.exec("DELETE FROM matches; DELETE FROM swipes; DELETE FROM profiles;");
  });
  seed(db);
}

const globalForDb = globalThis as unknown as { coyDb?: Db };

/** The app-wide database, cached on globalThis so dev hot reloads reuse one connection. */
export function getDb(): Db {
  if (!globalForDb.coyDb) {
    const file = process.env.COY_DB_PATH ?? path.join(process.cwd(), "data", "coy.db");
    globalForDb.coyDb = openDatabase(file);
  }
  return globalForDb.coyDb;
}
