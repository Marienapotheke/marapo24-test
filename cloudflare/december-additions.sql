-- Additive preparation only. Apply to production only after operator release
-- approval and a fresh encrypted backup with an isolated restore test.
CREATE TABLE IF NOT EXISTS cusanus_settlements (
 tour_id TEXT PRIMARY KEY,driver_id TEXT NOT NULL,completion_id TEXT NOT NULL,
 fingerprint TEXT NOT NULL,collected_cents INTEGER NOT NULL CHECK(collected_cents>0),
 retention_at TEXT NOT NULL,data TEXT NOT NULL CHECK(json_valid(data))
);
CREATE TRIGGER IF NOT EXISTS cusanus_insert_guard BEFORE INSERT ON cusanus_settlements BEGIN
 SELECT CASE WHEN NOT EXISTS (
 SELECT 1 FROM tours t JOIN users u ON u.uid=json_extract(NEW.data,'$.settledByUid')
 WHERE t.id=NEW.tour_id AND t.status='finished' AND t.driver_id=NEW.driver_id AND u.active=1
 AND (EXISTS(SELECT 1 FROM json_each(u.roles) WHERE value='office') OR
 (t.driver_id=u.uid AND EXISTS(SELECT 1 FROM json_each(u.roles) WHERE value='driver')))
 AND NEW.retention_at=t.created_at AND json_extract(NEW.data,'$.origin')='Cusanus-Apotheke'
 AND json_extract(NEW.data,'$.collectedCents')=NEW.collected_cents
 AND NOT EXISTS(SELECT 1 FROM stops WHERE tour_id=t.id AND status='offen')
 AND NEW.collected_cents=(SELECT coalesce(sum(effective_collected_cents),0) FROM current_proof_payments WHERE tour_id=t.id AND json_extract(data,'$.status')='zugestellt' AND effective_origin='Cusanus-Apotheke')
 ) THEN RAISE(ABORT,'cusanus authorization or amount') END;
END;
CREATE TRIGGER IF NOT EXISTS cusanus_immutable_update BEFORE UPDATE ON cusanus_settlements BEGIN SELECT RAISE(ABORT,'immutable cusanus settlement'); END;
CREATE TRIGGER IF NOT EXISTS cusanus_immutable_delete BEFORE DELETE ON cusanus_settlements BEGIN SELECT RAISE(ABORT,'immutable cusanus settlement'); END;
CREATE VIEW IF NOT EXISTS signed_accounting_tours AS SELECT tour_id FROM cash_settlements UNION SELECT tour_id FROM cusanus_settlements;
-- Either signed pharmacy receipt closes subsequent corrections. The other
-- pharmacy can still sign its own receipt, without rewriting the first one.
CREATE TRIGGER IF NOT EXISTS cusanus_stop_lock BEFORE UPDATE OF data ON stops WHEN NEW.data!=OLD.data AND EXISTS(SELECT 1 FROM cusanus_settlements WHERE tour_id=OLD.tour_id) BEGIN SELECT RAISE(ABORT,'signed cusanus accounting'); END;
CREATE TRIGGER IF NOT EXISTS cusanus_amendment_lock BEFORE INSERT ON delivery_amendments WHEN EXISTS(SELECT 1 FROM cusanus_settlements WHERE tour_id=NEW.tour_id) BEGIN SELECT RAISE(ABORT,'signed cusanus accounting'); END;
CREATE TRIGGER IF NOT EXISTS cusanus_odometer_lock BEFORE INSERT ON tour_odometer_corrections WHEN EXISTS(SELECT 1 FROM cusanus_settlements WHERE tour_id=NEW.tour_id) BEGIN SELECT RAISE(ABORT,'signed cusanus accounting'); END;
CREATE TABLE IF NOT EXISTS customer_photos (
 id TEXT PRIMARY KEY,tour_id TEXT NOT NULL,stop_id TEXT NOT NULL,
 actor_uid TEXT NOT NULL,completion_id TEXT NOT NULL UNIQUE,fingerprint TEXT NOT NULL,
 captured_at TEXT NOT NULL,stored_at TEXT NOT NULL,retention_at TEXT NOT NULL,
 envelope TEXT NOT NULL CHECK(json_valid(envelope)),sha256 TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS customer_photos_stop ON customer_photos(stop_id);
CREATE TRIGGER IF NOT EXISTS customer_photo_insert_guard BEFORE INSERT ON customer_photos BEGIN
 SELECT CASE WHEN NOT EXISTS (
 SELECT 1 FROM tours t JOIN stops s ON s.tour_id=t.id JOIN users u ON u.uid=NEW.actor_uid
 WHERE t.id=NEW.tour_id AND s.id=NEW.stop_id AND t.driver_id=u.uid AND u.active=1
 AND (EXISTS(SELECT 1 FROM json_each(u.roles) WHERE value='driver') OR
 EXISTS(SELECT 1 FROM self_delivery_tours m WHERE m.tour_id=t.id AND m.office_uid=u.uid))
 AND t.status IN ('running','finished') AND NEW.retention_at=t.created_at
 AND NOT coalesce(json_extract(s.data,'$.removed'),0)
 AND NOT EXISTS(SELECT 1 FROM proofs p WHERE p.stop_id=s.id AND json_extract(p.data,'$.removed')=1)
 AND NOT EXISTS(SELECT 1 FROM delivery_amendments WHERE stop_id=s.id AND kind='reopen')
 AND (t.ended_at IS NULL OR julianday(NEW.captured_at)<=julianday(t.ended_at)+300.0/86400)
 AND (SELECT count(*) FROM customer_photos WHERE stop_id=s.id)<5
 ) THEN RAISE(ABORT,'customer photo authorization or limit') END;
END;
CREATE TRIGGER IF NOT EXISTS customer_photo_immutable_update BEFORE UPDATE ON customer_photos BEGIN SELECT RAISE(ABORT,'immutable customer photo'); END;
CREATE TRIGGER IF NOT EXISTS customer_photo_immutable_delete BEFORE DELETE ON customer_photos BEGIN SELECT RAISE(ABORT,'immutable customer photo'); END;
CREATE TRIGGER IF NOT EXISTS activity_customer_photo_insert AFTER INSERT ON customer_photos BEGIN INSERT INTO tour_activity_versions(tour_id,revision) VALUES(NEW.tour_id,1) ON CONFLICT(tour_id) DO UPDATE SET revision=revision+1; END;
