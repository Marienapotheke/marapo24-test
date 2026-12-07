import {fields,id,capture,hasRole,fail} from './domain.mjs';import {cutoffFor} from './retention.mjs';
const digest=async input=>Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(input)))).toString('hex');
const accessFor=profile=>"u.active=1 AND ("+(hasRole(profile,'office')?"EXISTS(SELECT 1 FROM json_each(u.roles) WHERE value='office') OR ":'')+"(s.driver_id=u.uid AND EXISTS(SELECT 1 FROM json_each(u.roles) WHERE value='driver')))";
const unstarted=t=>t?.status==='open'&&!t.started_at&&!t.start_id&&t.created_at>=cutoffFor();
const revision=async(db,tourId)=>(await db.prepare('SELECT revision FROM tour_activity_versions WHERE tour_id=?').bind(tourId).first())?.revision||0;
async function sourceAccess(db,uid,profile,tourId){
 if(!hasRole(profile,'office')&&!hasRole(profile,'driver'))fail('permission-denied','Kein aktiver Büro- oder Fahrerzugang.');
 const access=accessFor(profile);
 const row=await db.prepare(`SELECT s.* FROM tours s JOIN users u ON u.uid=? WHERE s.id=? AND ${access}`).bind(uid,tourId).first();
 if(!row)fail('permission-denied','Nur Büro oder zugewiesener Fahrer können dieses Päckchen umordnen.');return row;
}
async function eligibleStop(db,tourId,stopId){
 const stop=await db.prepare('SELECT * FROM stops WHERE id=? AND tour_id=?').bind(stopId,tourId).first();
 if(!stop||stop.status!=='offen'||stop.proof_id||stop.completed_at)fail('failed-precondition','Nur noch offene Päckchen ohne Zustellabschluss können verschoben werden.');
 const archived=await db.prepare("SELECT 1 FROM proofs WHERE stop_id=? UNION ALL SELECT 1 FROM customer_photos WHERE stop_id=? UNION ALL SELECT 1 FROM delivery_amendments WHERE stop_id=? LIMIT 1").bind(stopId,stopId,stopId).first();
 if(archived||JSON.parse(stop.data).removed)fail('failed-precondition','Ein Päckchen mit archiviertem Zustell-, Entfernungs-, Foto- oder Betragsnachweis darf nicht verschoben werden.');return stop;
}
export async function packageTransferTargets(db,uid,profile,input){
 fields(input,['tourId','stopId','baseRevision']);id(input.tourId);id(input.stopId);if(!Number.isSafeInteger(input.baseRevision)||input.baseRevision<0)fail('invalid-argument','Päckchenversion prüfen.');
 const source=await sourceAccess(db,uid,profile,input.tourId);if(!unstarted(source))fail('failed-precondition','Die bisherige Tour darf noch nicht gestartet sein.');const stop=await eligibleStop(db,source.id,input.stopId),data=JSON.parse(stop.data);
 const access=accessFor(profile);
 if((data._editVersion||0)!==input.baseRevision)fail('failed-precondition','Päckchen inzwischen geändert. Bitte aktualisieren.');
 // Only tour metadata is returned. A driver never receives another driver's
 // customer list or customer data merely to select a destination.
 const targets=(await db.prepare(`SELECT t.id,t.type,t.date,t.driver_id AS driverId,v.display_name AS driverName,COALESCE(a.revision,0) AS activityRevision,EXISTS(SELECT 1 FROM self_delivery_tours m WHERE m.tour_id=t.id) AS selfDelivery FROM tours t LEFT JOIN users v ON v.uid=t.driver_id LEFT JOIN tour_activity_versions a ON a.tour_id=t.id
 WHERE t.date=? AND t.id!=? AND t.status='open' AND t.started_at IS NULL AND t.start_id IS NULL AND t.created_at>=?
 AND (?='privat' OR t.regular_type IS NOT 'saturday') AND NOT EXISTS(SELECT 1 FROM signed_accounting_tours WHERE tour_id=t.id)
 AND EXISTS(SELECT 1 FROM tours s JOIN users u ON u.uid=? WHERE s.id=? AND s.status='open' AND s.started_at IS NULL AND s.start_id IS NULL AND ${access}) ORDER BY t.created_at,t.id LIMIT 101`).bind(source.date,source.id,cutoffFor(),data.type,uid,source.id).all()).results;
 if(targets.length>100)fail('resource-exhausted','Zu viele mögliche Zieltouren. Bitte Büro informieren.');return {sourceRevision:await revision(db,source.id),sourceDriverId:source.driver_id,targets};
}
function normalizedOrder(stops,saved){const allowed=new Set(stops.map(s=>s.id)),result=[];for(const value of [...saved,...stops.map(s=>s.id)])if(allowed.delete(value))result.push(value);return result;}
export async function transferPackage(db,uid,profile,input){
 fields(input,['tourId','targetTourId','stopId','baseRevision','sourceRevision','targetRevision','expectedSourceDriverId','expectedTargetDriverId','completionId','capturedAt']);capture(input);for(const field of ['tourId','targetTourId','stopId'])id(input[field]);for(const field of ['baseRevision','sourceRevision','targetRevision'])if(!Number.isSafeInteger(input[field])||input[field]<0)fail('invalid-argument','Päckchen- und Tourversionen prüfen.');for(const field of ['expectedSourceDriverId','expectedTargetDriverId'])if(input[field]!==null)id(input[field]);
 if(!hasRole(profile,'office')&&!hasRole(profile,'driver'))fail('permission-denied','Kein aktiver Zugang.');if(input.tourId===input.targetTourId)fail('invalid-argument','Bitte eine andere Tour auswählen.');
 const fingerprint=await digest(input),existing=await db.prepare('SELECT data FROM stops WHERE id=?').bind(input.stopId).first(),history=existing?JSON.parse(existing.data)._corrections||[]:[],saved=history.find(c=>c.id===input.completionId);
 if(saved){if(saved.kind==='tour'&&saved.by===uid&&saved.fingerprint===fingerprint)return {moved:true};fail('already-exists','Vorgangskennung bereits verwendet.');}
 const source=await sourceAccess(db,uid,profile,input.tourId),target=await db.prepare('SELECT * FROM tours WHERE id=?').bind(input.targetTourId).first();
 if(!unstarted(source)||!unstarted(target)||source.date!==target.date)fail('failed-precondition','Quell- und Zieltour müssen vom selben Tag und noch nicht gestartet sein.');
 const stop=await eligibleStop(db,source.id,input.stopId),data=JSON.parse(stop.data),corrections=data._corrections||[];
 if((data._editVersion||0)!==input.baseRevision||source.driver_id!==input.expectedSourceDriverId||target.driver_id!==input.expectedTargetDriverId)fail('failed-precondition','Päckchen oder Fahrerzuweisung geändert. Bitte erneut prüfen.');
 if(target.regular_type==='saturday'&&data.type!=='privat')fail('failed-precondition','Samstagstouren sind nur für Privatkunden.');if(corrections.length>=100)fail('resource-exhausted','Verlaufsgrenze erreicht. Bitte Büro informieren.');
 const ids=JSON.stringify([source.id,target.id]),orders=(await db.prepare('SELECT tour_id,stop_ids FROM tour_orders WHERE tour_id IN(SELECT value FROM json_each(?))').bind(ids).all()).results,open=(await db.prepare("SELECT id,tour_id FROM stops WHERE tour_id IN(SELECT value FROM json_each(?)) AND status='offen' ORDER BY created_at,id").bind(ids).all()).results;
 const orderFor=tourId=>normalizedOrder(open.filter(s=>s.tour_id===tourId),JSON.parse(orders.find(o=>o.tour_id===tourId)?.stop_ids||'[]'));
 const sourceOrder=orderFor(source.id).filter(value=>value!==stop.id),targetOrder=[...orderFor(target.id),stop.id],at=new Date().toISOString();
 const record={id:input.completionId,kind:'tour',by:uid,actorName:profile.displayName,at,capturedAt:input.capturedAt,afterDelivery:false,fromTourId:source.id,toTourId:target.id,before:{tour:source.type+' · '+source.date},after:{tour:target.type+' · '+target.date},fingerprint};
 const access=accessFor(profile);
 const update=db.prepare(`UPDATE stops SET tour_id=?,data=? WHERE id=? AND tour_id=? AND data=? AND status='offen' AND proof_id IS NULL AND completed_at IS NULL
 AND NOT EXISTS(SELECT 1 FROM proofs WHERE stop_id=stops.id) AND NOT EXISTS(SELECT 1 FROM customer_photos WHERE stop_id=stops.id)
 AND NOT EXISTS(SELECT 1 FROM delivery_amendments WHERE stop_id=stops.id)
 AND EXISTS(SELECT 1 FROM tours s JOIN tours t ON t.id=? JOIN users u ON u.uid=? WHERE s.id=stops.tour_id AND s.date=t.date AND s.status='open' AND t.status='open' AND s.started_at IS NULL AND t.started_at IS NULL AND s.start_id IS NULL AND t.start_id IS NULL AND s.created_at>=? AND t.created_at>=?
 AND s.driver_id IS ? AND t.driver_id IS ? AND COALESCE((SELECT revision FROM tour_activity_versions WHERE tour_id=s.id),0)=? AND COALESCE((SELECT revision FROM tour_activity_versions WHERE tour_id=t.id),0)=?
 AND NOT EXISTS(SELECT 1 FROM signed_accounting_tours WHERE tour_id IN(s.id,t.id)) AND ${access}) RETURNING id`).bind(target.id,JSON.stringify({...data,_editVersion:input.baseRevision+1,_corrections:[...corrections,record]}),stop.id,source.id,stop.data,target.id,uid,cutoffFor(),cutoffFor(),input.expectedSourceDriverId,input.expectedTargetDriverId,input.sourceRevision,input.targetRevision);
 const order=(tourId,values)=>db.prepare('INSERT INTO tour_orders(tour_id,stop_ids,revision,updated_at) SELECT ?,?,1,? WHERE changes()=1 ON CONFLICT(tour_id) DO UPDATE SET stop_ids=excluded.stop_ids,revision=tour_orders.revision+1,updated_at=excluded.updated_at').bind(tourId,JSON.stringify(values),at);
 const results=await db.batch([update,order(source.id,sourceOrder),order(target.id,targetOrder)]);
 if(results[0].results?.length!==1){const current=await db.prepare('SELECT data FROM stops WHERE id=?').bind(stop.id).first(),retry=current&&JSON.parse(current.data)._corrections?.find(c=>c.id===input.completionId);if(retry?.kind==='tour'&&retry.by===uid&&retry.fingerprint===fingerprint)return {moved:true};fail('failed-precondition','Päckchen, Reihenfolge, Fahrer oder Tourstart inzwischen geändert. Bitte aktualisieren und neu zuordnen.');}
 return {moved:true};
}
