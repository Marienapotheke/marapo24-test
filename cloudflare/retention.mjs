export const RETENTION_POLICY='one-year-v1';
export const LIVE_DAYS=364,BACKUP_DAYS=30;
const day=86400000;
export function cutoffFor(now=new Date()){if(!Number.isFinite(+now)||+now<Date.parse('2020-01-01'))throw Error('Invalid retention clock');return new Date(+now-LIVE_DAYS*day).toISOString();}
export function backupExpiry(createdAt,oldestData){const created=Date.parse(createdAt),oldest=oldestData?Date.parse(oldestData):created;if(!Number.isFinite(created)||!Number.isFinite(oldest))throw Error('Invalid backup age');return new Date(Math.min(created+BACKUP_DAYS*day,oldest+LIVE_DAYS*day)).toISOString();}
export function deletionStatements(cutoff,withCash=false){const statements=[
 ["DROP TRIGGER proof_immutable_delete",[]],
 ["DELETE FROM proofs WHERE id IN (SELECT id FROM proofs WHERE json_extract(data,'$.completedAt') < ? LIMIT 1000)",[cutoff]],
 ["CREATE TRIGGER proof_immutable_delete BEFORE DELETE ON proofs BEGIN SELECT RAISE(ABORT,'immutable proof'); END",[]],
 ["DELETE FROM stops WHERE id IN (SELECT s.id FROM stops s LEFT JOIN proofs p ON p.id=s.proof_id WHERE coalesce(s.completed_at,s.created_at) < ? AND p.id IS NULL LIMIT 1000) RETURNING id",[cutoff]],
 ["DELETE FROM tour_orders WHERE tour_id IN (SELECT id FROM tours WHERE created_at < ? AND NOT EXISTS(SELECT 1 FROM stops WHERE tour_id=tours.id))",[cutoff]],
 ["DELETE FROM tours WHERE created_at < ? AND NOT EXISTS(SELECT 1 FROM stops WHERE tour_id=tours.id)",[cutoff]],
 ["DELETE FROM customers WHERE id IN (SELECT id FROM customers WHERE last_delivered_at < ? LIMIT 1000)",[cutoff]],
 ["DELETE FROM address_locations WHERE id IN (SELECT id FROM address_locations WHERE updated_at < ? LIMIT 1000)",[cutoff]],
 ["DELETE FROM routing_usage WHERE day < ?",[cutoff.slice(0,10)]]
 ];if(withCash)statements.push(
 ["DROP TRIGGER cash_settlement_immutable_delete",[]],
 ["DELETE FROM cash_settlements WHERE tour_id IN (SELECT tour_id FROM cash_settlements WHERE retention_at < ? LIMIT 1000)",[cutoff]],
 ["CREATE TRIGGER cash_settlement_immutable_delete BEFORE DELETE ON cash_settlements BEGIN SELECT RAISE(ABORT,'immutable cash settlement'); END",[]]);return statements;}
export async function purgeExpired(db,{policy,now=new Date()}={}){
 if(policy!==RETENTION_POLICY)throw Error('Retention activation requires explicit policy approval');
 const guard=await db.prepare("SELECT sql FROM sqlite_master WHERE type='trigger' AND name='proof_immutable_delete'").first();
 if(!guard?.sql?.includes('BEFORE DELETE ON proofs')||!guard.sql.includes("RAISE(ABORT,'immutable proof')"))throw Error('Unexpected archive protection; cleanup stopped');
 const withCash=!!(await db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='cash_settlements'").first());
 if(withCash){const cashGuard=await db.prepare("SELECT sql FROM sqlite_master WHERE type='trigger' AND name='cash_settlement_immutable_delete'").first();if(!cashGuard?.sql?.includes('BEFORE DELETE ON cash_settlements')||!cashGuard.sql.includes("RAISE(ABORT,'immutable cash settlement')"))throw Error('Unexpected cash archive protection; cleanup stopped');}
 const cutoff=cutoffFor(now),statements=deletionStatements(cutoff,withCash);
 const tables=new Set((await db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all()).results.map(r=>r.name));
 for(const [table,clock,guard,message] of [['cusanus_settlements','retention_at','cusanus_immutable_delete','immutable cusanus settlement'],['customer_photos','retention_at','customer_photo_immutable_delete','immutable customer photo'],['tour_odometer_corrections','retention_at','odometer_immutable_delete','immutable odometer correction'],['delivery_amendments','retention_at','amendment_immutable_delete','immutable amendment'],['tour_assignments','retention_at','assignment_immutable_delete','immutable assignment'],['tour_handover_offers','created_at',null,null],['work_starts','started_at',null,null]])if(tables.has(table)){if(guard)statements.push(['DROP TRIGGER '+guard,[]]);statements.push(['DELETE FROM '+table+' WHERE '+clock+' < ?',[cutoff]]);if(guard)statements.push(["CREATE TRIGGER "+guard+" BEFORE DELETE ON "+table+" BEGIN SELECT RAISE(ABORT,'"+message+"'); END",[]]);}
 const results=await db.batch(statements.map(([sql,values])=>values.length?db.prepare(sql).bind(...values):db.prepare(sql)));
 return {checkedAt:now.toISOString(),cutoff,maximumLiveDays:LIVE_DAYS,deleted:{proofs:results[1].meta.changes,stops:results[3].results?.length??results[3].meta.changes,tourOrders:results[4].meta.changes,tours:results[5].meta.changes,customers:results[6].meta.changes,addressLocations:results[7].meta.changes,cashSettlements:withCash?results[10].meta.changes:0}};
}
export function oldestBackupData(db){
 const tables=new Set(db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map(r=>r.name));
 const queries=[['cusanus_settlements','SELECT retention_at AS at FROM cusanus_settlements'],['customer_photos','SELECT retention_at AS at FROM customer_photos'],['stops','SELECT coalesce(completed_at,created_at) AS at FROM stops'],['proofs',"SELECT json_extract(data,'$.completedAt') AS at FROM proofs"],['customers','SELECT last_delivered_at AS at FROM customers'],['address_locations','SELECT updated_at AS at FROM address_locations'],['tour_odometer_corrections','SELECT retention_at AS at FROM tour_odometer_corrections'],['cash_settlements','SELECT retention_at AS at FROM cash_settlements'],['delivery_amendments','SELECT retention_at AS at FROM delivery_amendments'],['tour_assignments','SELECT retention_at AS at FROM tour_assignments'],['tour_handover_offers','SELECT created_at AS at FROM tour_handover_offers'],['work_starts','SELECT started_at AS at FROM work_starts']].filter(([name])=>tables.has(name)).map(([,sql])=>sql);
 const value=queries.length?db.prepare('SELECT min(at) AS at FROM ('+queries.join(' UNION ALL ')+')').get().at:null;
 if(value!==null&&!Number.isFinite(Date.parse(value)))throw Error('Invalid source data age');return value;
}
export function verifyCashArchive(db){
 if(!db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='cash_settlements'").get())return null;
 for(const [name,expected] of [['cash_settlement_insert_guard','BEFORE INSERT ON cash_settlements'],['cash_settlement_immutable_update','BEFORE UPDATE ON cash_settlements'],['cash_settlement_immutable_delete','BEFORE DELETE ON cash_settlements']]){const row=db.prepare("SELECT sql FROM sqlite_master WHERE type='trigger' AND name=?").get(name);if(!row?.sql?.includes(expected)||!row.sql.includes('RAISE(ABORT,'))throw Error('Cash protections missing from restored archive.');}
 return db.prepare('SELECT count(*) n FROM cash_settlements').get().n;
}
export function verifyWorkflowArchives(db){
 for(const [table,prefix] of [['cusanus_settlements','cusanus'],['customer_photos','customer_photo']])if(db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?").get(table)){
  for(const operation of ['insert_guard','immutable_update','immutable_delete']){const row=db.prepare("SELECT sql FROM sqlite_master WHERE type='trigger' AND name=?").get(prefix+'_'+operation);if(!row?.sql?.includes('RAISE(ABORT,'))throw Error('Additional archive protection missing.');}
  const required=table==='cusanus_settlements'?['signed_accounting_tours','cusanus_stop_lock','cusanus_amendment_lock','cusanus_odometer_lock']:['activity_customer_photo_insert'];
  for(const name of required)if(!db.prepare('SELECT 1 FROM sqlite_master WHERE name=?').get(name))throw Error('Additional workflow protection missing.');
 }
 if(db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='tour_odometer_corrections'").get()){for(const name of ['tour_finish_odometer_guard','activity_odometer_insert'])if(!db.prepare("SELECT 1 FROM sqlite_master WHERE type='trigger' AND name=?").get(name))throw Error('Odometer workflow protection missing.');}

 if(db.prepare("PRAGMA table_info('tours')").all().some(column=>column.name==='start_phone')){const guard=db.prepare("SELECT sql FROM sqlite_master WHERE type='trigger' AND name='tour_start_phone_guard'").get();if(!guard?.sql?.includes('RAISE(ABORT,')||!guard.sql.includes('OLD.start_id IS NOT NULL'))throw Error('Tour phone protection missing from restored archive.');if(db.prepare("SELECT 1 FROM tours WHERE start_phone IS NOT NULL AND start_phone NOT IN ('black','red','purple') LIMIT 1").get())throw Error('Invalid tour phone in restored archive.');}

 for(const [table,prefix] of [['tour_odometer_corrections','odometer'],['delivery_amendments','amendment'],['tour_assignments','assignment']])if(db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?").get(table)){
  for(const operation of ['insert_guard','immutable_update','immutable_delete']){const row=db.prepare("SELECT sql FROM sqlite_master WHERE type='trigger' AND name=?").get(prefix+'_'+operation);if(!row?.sql?.includes('RAISE(ABORT,'))throw Error('Workflow archive protection missing.');}
 }
 if(db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='delivery_amendments'").get()&&!db.prepare("SELECT 1 FROM sqlite_master WHERE type='view' AND name='effective_proof_payments'").get())throw Error('Effective accounting view missing.');
}
