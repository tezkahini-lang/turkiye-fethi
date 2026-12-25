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
