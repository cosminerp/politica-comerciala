-- ELECTRIC 0.26.0: MariaDB 10.11+ / MySQL 8.0+
-- Import only into an EMPTY dedicated database. No existing data is deleted.
SET NAMES utf8mb4;
CREATE TABLE `electric_schema` (
 id INT NOT NULL PRIMARY KEY, version INT NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;
CREATE TABLE `transfer_control` (
 id INT NOT NULL PRIMARY KEY, revision BIGINT NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;
CREATE TABLE `users` (
 id VARCHAR(255) NOT NULL PRIMARY KEY, username VARCHAR(80) NOT NULL, name TEXT NOT NULL, role VARCHAR(20) NOT NULL, password VARCHAR(255) NOT NULL, active INT NOT NULL DEFAULT 1, created_at VARCHAR(40) NOT NULL, UNIQUE KEY users_username_unique(username)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;
CREATE TABLE `settings` (
 `key` VARCHAR(255) NOT NULL PRIMARY KEY, value LONGTEXT NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;
CREATE TABLE `attempts` (
 `key` VARCHAR(255) NOT NULL PRIMARY KEY, `count` INT NOT NULL, reset_at BIGINT NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;
CREATE TABLE `sessions` (
 token CHAR(64) NOT NULL PRIMARY KEY, user_id VARCHAR(255) NOT NULL, expires_at BIGINT NOT NULL, KEY sessions_user(user_id), KEY sessions_expiry(expires_at), CONSTRAINT sessions_user_fk FOREIGN KEY(user_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;
CREATE TABLE `editions` (
 id VARCHAR(255) NOT NULL PRIMARY KEY, name TEXT NOT NULL, status VARCHAR(20) NOT NULL, revision INT NOT NULL DEFAULT 1, parent_id VARCHAR(255) NULL, state LONGTEXT NOT NULL, created_at VARCHAR(40) NOT NULL, updated_at VARCHAR(40) NOT NULL, created_by VARCHAR(255) NOT NULL, CONSTRAINT editions_creator_fk FOREIGN KEY(created_by) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;
CREATE TABLE `offers` (
 id VARCHAR(255) NOT NULL PRIMARY KEY, number VARCHAR(100) NOT NULL, title TEXT NOT NULL, customer TEXT NOT NULL, county VARCHAR(255) NOT NULL, segment VARCHAR(40) NOT NULL, edition_id VARCHAR(255) NOT NULL, parent_id VARCHAR(255) NULL, snapshot LONGTEXT NOT NULL, created_by VARCHAR(255) NOT NULL, created_at VARCHAR(40) NOT NULL, request_key VARCHAR(255) NOT NULL, UNIQUE KEY offers_number_unique(number), UNIQUE KEY offers_request_key_unique(request_key), KEY offers_owner_date(created_by,created_at), CONSTRAINT offers_edition_fk FOREIGN KEY(edition_id) REFERENCES editions(id), CONSTRAINT offers_creator_fk FOREIGN KEY(created_by) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;
CREATE TABLE `deliveries` (
 id VARCHAR(255) NOT NULL PRIMARY KEY, offer_id VARCHAR(255) NOT NULL, recipient TEXT NOT NULL, subject TEXT NOT NULL, actor VARCHAR(255) NOT NULL, request_key VARCHAR(255) NOT NULL, payload_hash VARCHAR(64) NOT NULL, status VARCHAR(30) NOT NULL, provider_id VARCHAR(255) NULL, created_at VARCHAR(40) NOT NULL, UNIQUE KEY deliveries_request_key_unique(request_key), CONSTRAINT deliveries_offer_fk FOREIGN KEY(offer_id) REFERENCES offers(id), CONSTRAINT deliveries_actor_fk FOREIGN KEY(actor) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;
CREATE TABLE `audit` (
 id VARCHAR(255) NOT NULL PRIMARY KEY, actor VARCHAR(255) NOT NULL, action TEXT NOT NULL, detail LONGTEXT NOT NULL, created_at VARCHAR(40) NOT NULL, CONSTRAINT audit_actor_fk FOREIGN KEY(actor) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;
CREATE TABLE `transfer_packages` (
 id VARCHAR(255) NOT NULL PRIMARY KEY, kind VARCHAR(30) NOT NULL, actor VARCHAR(255) NOT NULL, created_at VARCHAR(40) NOT NULL, expires_at VARCHAR(40) NULL, baseline BIGINT NOT NULL, summary LONGTEXT NOT NULL, applied_at VARCHAR(40) NULL, backup_id VARCHAR(255) NULL, KEY transfer_packages_kind_date(kind,created_at), CONSTRAINT packages_actor_fk FOREIGN KEY(actor) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;
CREATE TABLE `transfer_chunks` (
 id VARCHAR(255) NOT NULL PRIMARY KEY, package_id VARCHAR(255) NOT NULL, part INT NOT NULL, content LONGTEXT NOT NULL, UNIQUE KEY transfer_chunks_package(package_id,part), CONSTRAINT chunks_package_fk FOREIGN KEY(package_id) REFERENCES transfer_packages(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;
INSERT INTO transfer_control(id,revision) VALUES(1,0);
INSERT INTO electric_schema(id,version) VALUES(1,1);
