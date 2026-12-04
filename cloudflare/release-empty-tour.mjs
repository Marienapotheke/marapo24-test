import {fields,id,fail,hasRole} from './domain.mjs';import {regularName} from './regular-tour-links.mjs';
export async function releaseEmptyTour(db,uid,profile,input){
 fields(input,['tourId','baseRevision','expectedDriverId']);const tourId=id(input.tourId);if(!Number.isSafeInteger(input.baseRevision)||input.baseRevision<0)fail('invalid-argument','Tourversion prüfen.');if(input.expectedDriverId!==null)id(input.expectedDriverId);
 if(!hasRole(profile,'office')&&!hasRole(profile,'driver'))fail('permission-denied','Kein freigegebener Zugang.');
 const t=await db.prepare('SELECT * FROM tours WHERE id=?').bind(tourId).first();if(!t)return {released:true};
 if(!hasRole(profile,'office')&&t.driver_id!==uid)fail('permission-denied','Nur Büro oder zugewiesener Fahrer können diese Vorbereitung zurücknehmen.');
 if(!t.regular_type&&!regularName(t.type))fail('failed-precondition','Diese Funktion gilt für reguläre Tagestouren.');
 const result=await db.prepare(`DELETE FROM tours WHERE id=? AND status='open' AND started_at IS NULL AND start_id IS NULL
 AND driver_id IS ? AND COALESCE((SELECT revision FROM tour_activity_versions WHERE tour_id=tours.id),0)=?
 AND EXISTS(SELECT 1 FROM users WHERE uid=? AND active=1 AND (EXISTS(SELECT 1 FROM json_each(users.roles) WHERE value='office') OR (tours.driver_id=users.uid AND EXISTS(SELECT 1 FROM json_each(users.roles) WHERE value='driver'))))
 AND NOT EXISTS(SELECT 1 FROM self_delivery_tours WHERE tour_id=tours.id)
 AND NOT EXISTS(SELECT 1 FROM stops WHERE tour_id=tours.id)
 AND NOT EXISTS(SELECT 1 FROM proofs WHERE tour_id=tours.id)
 AND NOT EXISTS(SELECT 1 FROM signed_accounting_tours WHERE tour_id=tours.id)
 AND NOT EXISTS(SELECT 1 FROM delivery_amendments WHERE tour_id=tours.id)
 AND NOT EXISTS(SELECT 1 FROM tour_assignments WHERE tour_id=tours.id)
 AND NOT EXISTS(SELECT 1 FROM tour_handover_offers WHERE tour_id=tours.id)
 AND NOT EXISTS(SELECT 1 FROM tour_odometer_corrections WHERE tour_id=tours.id)
 AND NOT EXISTS(SELECT 1 FROM customer_photos WHERE tour_id=tours.id)`).bind(tourId,input.expectedDriverId,input.baseRevision,uid).run();
 if(result.meta.changes!==1)fail('failed-precondition','Nur eine unveränderte, leere und noch nicht gestartete reguläre Tour ohne Nachweise kann freigegeben werden. Bitte aktualisieren.');
 return {released:true};
}
