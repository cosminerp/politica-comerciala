-- ELECTRIC 2.25.0: SQLite (laptopul, fără server). Aceleași tabele și aceleași coloane ca schema-mysql.sql.
-- Se importă doar într-o bază goală.
CREATE TABLE `electric_schema` (
 id INTEGER NOT NULL PRIMARY KEY, version INTEGER NOT NULL
);
CREATE TABLE `transfer_control` (
 id INTEGER NOT NULL PRIMARY KEY, revision INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE `users` (
 id TEXT NOT NULL PRIMARY KEY, username TEXT NOT NULL, name TEXT NOT NULL, role TEXT NOT NULL, password TEXT NOT NULL, active INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL,
 CONSTRAINT users_username_unique UNIQUE(username)
);
CREATE TABLE `settings` (
 `key` TEXT NOT NULL PRIMARY KEY, value TEXT NOT NULL
);
CREATE TABLE `attempts` (
 `key` TEXT NOT NULL PRIMARY KEY, `count` INTEGER NOT NULL, reset_at INTEGER NOT NULL
);
CREATE TABLE `sessions` (
 token TEXT NOT NULL PRIMARY KEY, user_id TEXT NOT NULL, expires_at INTEGER NOT NULL,
 CONSTRAINT sessions_user_fk FOREIGN KEY(user_id) REFERENCES users(id)
);
CREATE INDEX sessions_user ON sessions(user_id);
CREATE INDEX sessions_expiry ON sessions(expires_at);
CREATE TABLE `editions` (
 id TEXT NOT NULL PRIMARY KEY, name TEXT NOT NULL, status TEXT NOT NULL, revision INTEGER NOT NULL DEFAULT 1, parent_id TEXT NULL, state TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL, created_by TEXT NOT NULL,
 CONSTRAINT editions_creator_fk FOREIGN KEY(created_by) REFERENCES users(id)
);
CREATE TABLE `offers` (
 id TEXT NOT NULL PRIMARY KEY, number TEXT NOT NULL, title TEXT NOT NULL, customer TEXT NOT NULL, county TEXT NOT NULL, segment TEXT NOT NULL, edition_id TEXT NOT NULL, parent_id TEXT NULL, snapshot TEXT NOT NULL, created_by TEXT NOT NULL, created_at TEXT NOT NULL, request_key TEXT NOT NULL,
 CONSTRAINT offers_number_unique UNIQUE(number), CONSTRAINT offers_request_key_unique UNIQUE(request_key),
 CONSTRAINT offers_edition_fk FOREIGN KEY(edition_id) REFERENCES editions(id), CONSTRAINT offers_creator_fk FOREIGN KEY(created_by) REFERENCES users(id)
);
CREATE INDEX offers_owner_date ON offers(created_by, created_at);
CREATE TABLE `deliveries` (
 id TEXT NOT NULL PRIMARY KEY, offer_id TEXT NOT NULL, recipient TEXT NOT NULL, subject TEXT NOT NULL, actor TEXT NOT NULL, request_key TEXT NOT NULL, payload_hash TEXT NOT NULL, status TEXT NOT NULL, provider_id TEXT NULL, created_at TEXT NOT NULL,
 CONSTRAINT deliveries_request_key_unique UNIQUE(request_key),
 CONSTRAINT deliveries_offer_fk FOREIGN KEY(offer_id) REFERENCES offers(id), CONSTRAINT deliveries_actor_fk FOREIGN KEY(actor) REFERENCES users(id)
);
CREATE TABLE `audit` (
 id TEXT NOT NULL PRIMARY KEY, actor TEXT NOT NULL, action TEXT NOT NULL, detail TEXT NOT NULL, created_at TEXT NOT NULL,
 CONSTRAINT audit_actor_fk FOREIGN KEY(actor) REFERENCES users(id)
);
CREATE TABLE `transfer_packages` (
 id TEXT NOT NULL PRIMARY KEY, kind TEXT NOT NULL, actor TEXT NOT NULL, created_at TEXT NOT NULL, expires_at TEXT NULL, baseline INTEGER NOT NULL, summary TEXT NOT NULL, applied_at TEXT NULL, backup_id TEXT NULL,
 CONSTRAINT packages_actor_fk FOREIGN KEY(actor) REFERENCES users(id)
);
CREATE INDEX transfer_packages_kind_date ON transfer_packages(kind, created_at);
CREATE TABLE `transfer_chunks` (
 id TEXT NOT NULL PRIMARY KEY, package_id TEXT NOT NULL, part INTEGER NOT NULL, content TEXT NOT NULL,
 CONSTRAINT transfer_chunks_package UNIQUE(package_id, part),
 CONSTRAINT chunks_package_fk FOREIGN KEY(package_id) REFERENCES transfer_packages(id)
);
INSERT INTO transfer_control(id,revision) VALUES(1,0);
INSERT INTO electric_schema(id,version) VALUES(1,1);
