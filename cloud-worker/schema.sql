-- Türkiye Fethi · Akın — Permanent Cloudflare D1 Schema

CREATE TABLE IF NOT EXISTS salvos (
  room TEXT NOT NULL,
  owner TEXT NOT NULL,
  week INTEGER NOT NULL,
  slot INTEGER NOT NULL,
  PRIMARY KEY (week, owner, slot)
);

CREATE TABLE IF NOT EXISTS saves (
  owner TEXT PRIMARY KEY NOT NULL,
  version INTEGER NOT NULL,
  state TEXT NOT NULL,
  updated INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS guilds22 (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  rev INTEGER NOT NULL,
  body TEXT NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS guilds22_name_unique ON guilds22 (name);

CREATE TABLE IF NOT EXISTS pacts22 (
  id TEXT PRIMARY KEY NOT NULL,
  sender TEXT NOT NULL,
  receiver TEXT NOT NULL,
  kind TEXT NOT NULL,
  accepted INTEGER NOT NULL,
  expires INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS players22 (
  owner TEXT PRIMARY KEY NOT NULL,
  uid TEXT NOT NULL,
  name TEXT NOT NULL,
  guild TEXT,
  ver INTEGER NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS players22_uid_unique ON players22 (uid);
CREATE UNIQUE INDEX IF NOT EXISTS players22_name_unique ON players22 (name);

CREATE TABLE IF NOT EXISTS prizes22 (
  uid TEXT NOT NULL,
  week INTEGER NOT NULL,
  kind TEXT NOT NULL,
  PRIMARY KEY (uid, week, kind)
);

CREATE TABLE IF NOT EXISTS tourney22 (
  uid TEXT NOT NULL,
  day INTEGER NOT NULL,
  week INTEGER NOT NULL,
  seq INTEGER NOT NULL,
  guild TEXT,
  score INTEGER NOT NULL,
  target INTEGER NOT NULL,
  ends INTEGER NOT NULL,
  last INTEGER NOT NULL,
  PRIMARY KEY (uid, day, seq)
);

CREATE TABLE IF NOT EXISTS referrals41 (
  invited TEXT PRIMARY KEY NOT NULL,
  inviter TEXT NOT NULL,
  paid INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS saves_updated_idx ON saves (updated DESC);

CREATE TABLE IF NOT EXISTS rankings22 (
  uid TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  hanlik TEXT NOT NULL,
  districts INTEGER NOT NULL DEFAULT 0,
  provinces INTEGER NOT NULL DEFAULT 0,
  regions INTEGER NOT NULL DEFAULT 0,
  keep_level INTEGER NOT NULL DEFAULT 1,
  wins INTEGER NOT NULL DEFAULT 0,
  istanbul INTEGER NOT NULL DEFAULT 0,
  points INTEGER NOT NULL DEFAULT 0,
  updated INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS rankings22_score_idx ON rankings22 (points DESC, districts DESC, uid ASC);

CREATE TABLE IF NOT EXISTS reports22 (
  id TEXT PRIMARY KEY NOT NULL,
  reporter_uid TEXT NOT NULL,
  reported_name TEXT NOT NULL,
  team_id TEXT,
  message TEXT NOT NULL,
  reason TEXT NOT NULL,
  created INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS reports22_created_idx ON reports22 (created DESC);

CREATE TABLE IF NOT EXISTS reward93 (
 uid TEXT NOT NULL, day INTEGER NOT NULL, bucket TEXT NOT NULL,
 ticket TEXT NOT NULL, kind TEXT NOT NULL, expires INTEGER NOT NULL,
 paid INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(uid,day,bucket,ticket)
);
CREATE INDEX IF NOT EXISTS reward93_cleanup ON reward93(day);
