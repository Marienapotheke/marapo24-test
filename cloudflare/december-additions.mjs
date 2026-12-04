import {fields,id,text,capture,hasRole,requireRole,fail} from './domain.mjs';
import {cutoffFor} from './retention.mjs';
const digest=async value=>Buffer.from(await crypto.subtle.digest('SHA-256',typeof value==='string'?new TextEncoder().encode(value):value)).toString('hex');
const officeSql="EXISTS(SELECT 1 FROM users WHERE uid=? AND active=1 AND EXISTS(SELECT 1 FROM json_each(users.roles) WHERE value='office'))";
export async function cusanusSettlement(db,uid,profile,action,input,{open,validate,key}){
 if(action==='downloadCusanusSettlement'){
  requireRole(profile,'office');fields(input,['tourId']);const row=await db.prepare('SELECT data FROM cusanus_settlements WHERE tour_id=? AND '+officeSql).bind(id(input.tourId),uid).first();
  if(!row)fail('not-found','Cusanus-Abrechnungsnachweis fehlt oder Zugriff geändert.');return {proof:JSON.parse(row.data),filename:'Abrechnung-Cusanus-'+input.tourId+'.pdf'};
 }
 const office=hasRole(profile,'office');if(!office)requireRole(profile,'driver');fields(input,['tourId','signerName','collectedCents','completionId','capturedAt','sealedSignature']);capture(input);
 const tour=await db.prepare('SELECT * FROM tours WHERE id=?').bind(id(input.tourId)).first();
 if(!tour||!office&&tour.driver_id!==uid)fail('permission-denied','Diese Fahrt gehört einem anderen Fahrer.');
 if(tour.status!=='finished'||tour.created_at<cutoffFor())fail('failed-precondition','Zuerst Tourende bestätigen lassen; Aufbewahrungsfrist beachten.');
 const signerName=text(input.signerName,80,true);if(signerName.length<2||!Number.isSafeInteger(input.collectedCents)||input.collectedCents<=0)fail('invalid-argument','Cusanus-Abrechnung nur mit kassiertem Betrag über 0 € und Namen.');
 const fingerprint=await digest(JSON.stringify(input)),existing=await db.prepare('SELECT * FROM cusanus_settlements WHERE tour_id=?').bind(tour.id).first();
 const retry=row=>row&&row.completion_id===input.completionId&&row.fingerprint===fingerprint&&JSON.parse(row.data).settledByUid===uid;
 if(existing){if(retry(existing))return {saved:true};fail('already-exists','Cusanus-Abrechnung bereits unterschrieben.');}
 const opened=await open(input.sealedSignature,{uid,tourId:tour.id,purpose:'cusanus-cash-settlement',completionId:input.completionId},key);
 if(opened.capturedAt!==input.capturedAt)fail('invalid-argument','Erfassungszeit verändert.');await validate(opened.signature);
 const amount=await db.prepare("SELECT coalesce(sum(effective_collected_cents),0) cents FROM current_proof_payments WHERE tour_id=? AND json_extract(data,'$.status')='zugestellt' AND effective_origin='Cusanus-Apotheke'").bind(tour.id).first();
 if(amount.cents!==input.collectedCents)fail('failed-precondition','Cusanus-Kassenbetrag geändert. Tour aktualisieren und erneut prüfen.');
 const driver=await db.prepare('SELECT display_name FROM users WHERE uid=?').bind(tour.driver_id).first();
 const proof={kind:'cash-settlement',origin:'Cusanus-Apotheke',tourId:tour.id,tourType:tour.type,tourDate:tour.date,driverId:tour.driver_id,driverName:driver?.display_name||'Archivierter Zugang',signerName,settledByUid:uid,settledByName:profile.displayName,signerIdentity:office?'name-entered-on-office-device':'name-entered-on-driver-device',collectedCents:amount.cents,tourEndedAt:tour.ended_at,capturedAtClient:input.capturedAt,completedAt:new Date().toISOString(),retentionAt:tour.created_at,signature:opened.signature,signatureSha256:await digest(Buffer.from(opened.signature.slice(22),'base64'))};
 try{await db.prepare('INSERT INTO cusanus_settlements VALUES (?,?,?,?,?,?,?)').bind(tour.id,tour.driver_id,input.completionId,fingerprint,amount.cents,tour.created_at,JSON.stringify(proof)).run();}
 catch{const row=await db.prepare('SELECT * FROM cusanus_settlements WHERE tour_id=?').bind(tour.id).first();if(retry(row))return {saved:true};fail('failed-precondition','Cusanus-Abrechnung nicht gespeichert. Betrag, Berechtigung und Nachweis erneut prüfen.');}
 return {saved:true};
}
export async function customerPhoto(db,uid,profile,action,input,{open,validate,key}){
 if(action==='downloadCustomerPhoto'){
  requireRole(profile,'office');fields(input,['photoId']);const row=await db.prepare('SELECT * FROM customer_photos WHERE id=? AND '+officeSql).bind(id(input.photoId),uid).first();
  if(!row||row.retention_at<cutoffFor())fail('not-found','Kundenfoto fehlt oder Zugriff geändert.');
  const identity={uid:row.actor_uid,tourId:row.tour_id,stopId:row.stop_id,completionId:row.completion_id,purpose:'customer-photo'};
  // Age was checked at insertion; viewing an archived image must not change its
  // original capture date or artificially extend its retention clock.
  const payload=await open(JSON.parse(row.envelope),identity,key,Date.parse(row.captured_at),{photo:true});
  if(payload.capturedAt!==row.captured_at||await digest(payload.signature)!==row.sha256)fail('failed-precondition','Foto-Prüfsumme stimmt nicht.');
  return {image:payload.signature,capturedAt:row.captured_at,storedAt:row.stored_at};
 }
 fields(input,['tourId','stopId','completionId','capturedAt','sealedPhoto']);capture(input);
 if(!profile?.active||!(hasRole(profile,'driver')||hasRole(profile,'office')))fail('permission-denied','Foto gehört zu einer anderen Fahrt.');
 const tour=await db.prepare('SELECT * FROM tours WHERE id=?').bind(id(input.tourId)).first(),stopId=id(input.stopId);
 const fingerprint=await digest(JSON.stringify(input)),existing=await db.prepare('SELECT * FROM customer_photos WHERE completion_id=?').bind(input.completionId).first();
 const retry=row=>row&&row.actor_uid===uid&&row.fingerprint===fingerprint;
 if(existing){if(retry(existing))return {completed:true};fail('already-exists','Foto-Vorgang bereits verwendet.');}
 if(!tour||tour.driver_id!==uid)fail('permission-denied','Foto gehört zu einer anderen Fahrt.');
 if(!['running','finished'].includes(tour.status)||tour.created_at<cutoffFor()||tour.ended_at&&Date.parse(input.capturedAt)>Date.parse(tour.ended_at)+300000)fail('failed-precondition','Foto muss während der Tour aufgenommen werden.');
 const identity={uid,tourId:tour.id,stopId,completionId:input.completionId,purpose:'customer-photo'},payload=await open(input.sealedPhoto,identity,key,Date.now(),{photo:true});
 if(payload.capturedAt!==input.capturedAt)fail('invalid-argument','Fotozeit verändert.');await validate(payload.signature,{photo:true});
 try{await db.prepare('INSERT INTO customer_photos VALUES (?,?,?,?,?,?,?,?,?,?,?)').bind(input.completionId,tour.id,stopId,uid,input.completionId,fingerprint,input.capturedAt,new Date().toISOString(),tour.created_at,JSON.stringify(input.sealedPhoto),await digest(payload.signature)).run();}
 catch{const row=await db.prepare('SELECT * FROM customer_photos WHERE completion_id=?').bind(input.completionId).first();if(retry(row))return {completed:true};fail('failed-precondition','Foto nicht gespeichert. Zuordnung, Berechtigung und Grenze von fünf Fotos pro Stopp prüfen.');}
 return {completed:true};
}
