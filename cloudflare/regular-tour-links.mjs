import {regularTours,fail} from './domain.mjs';
import {regularName} from './tour-selection.mjs';export {regularName};
export function namedRegularTour(value,date){const type=regularName(value);if(!type)return null;const item=regularTours(date).find(t=>t.id===type);if(!item)fail('failed-precondition','Diese reguläre Tour findet am gewählten Datum nicht statt. Für eine zusätzliche Fahrt ausdrücklich „Zusätzliche Fahrt“ auswählen.');return item;}
// Old free-text preparations must be offered instead of silently creating an
// empty regular tour. Conflicting historical tours require an office decision.
export async function preparedRegular(db,date,type){
 const rows=(await db.prepare('SELECT t.*,EXISTS(SELECT 1 FROM self_delivery_tours m WHERE m.tour_id=t.id) AS self_trip FROM tours t WHERE t.date=?').bind(date).all()).results;
 const candidates=rows.filter(t=>!t.self_trip&&(t.regular_type===type||t.regular_type===null&&regularName(t.type)===type));
 if(candidates.length>1)fail('failed-precondition','Mehrere gleichnamige Fahrten vorhanden. Bitte im Büro die vorbereitete Fahrt gezielt auswählen; es wird keine weitere leere Tour angelegt.');
 return candidates[0]||null;
}
