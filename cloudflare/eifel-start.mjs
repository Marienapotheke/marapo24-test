const words=value=>String(value||'').normalize('NFKC').toLocaleLowerCase('de-DE').replace(/\(mosel\)|an der mosel/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim().replace(/\s+/g,' ');
export const isEifelTour=tour=>tour?.regular_type==='eifel'||['eifel','eifeltour','eifel tour'].includes(words(tour?.type));
export function startLocality(data){if(data.postalCode!=='54470')return '';const city=words(data.city);return city==='lieser'?'Lieser':['andel','bernkastel kues andel','andel bernkastel kues'].includes(city)?'Andel':'';}
export const needsAndelDistrict=data=>data.postalCode==='54470'&&words(data.city)==='bernkastel kues';
// Only confirmed address-level provider metadata can identify an unspecified district.
export const confirmedAndel=properties=>['suburb','district','village','quarter','city','town'].some(key=>words(properties?.[key])==='andel');
export async function selectEifelStart({tour,rows,positions,allowWithoutStart,resolveDistrict,depot,request,credits,reject,compareStarts}){
 if(!isEifelTour(tour))return null;
 const candidates=[];let uncertainDistrict=false;
 for(let index=0;index<rows.length;index++){const data=JSON.parse(rows[index].data);let city=startLocality(data);if(!city&&needsAndelDistrict(data)){const result=await resolveDistrict(data);positions[index]=result;if(confirmedAndel(result.districtProperties))city='Andel';else if(!['suburb','quarter','village'].some(key=>{const value=words(result.districtProperties?.[key]);return value&&value!=='bernkastel kues';}))uncertainDistrict=true;}if(city)candidates.push({index,city});}
 if(uncertainDistrict){if(allowWithoutStart===true)return null;try{reject('failed-precondition','Eifeltour: Bei mindestens einer Anschrift in Bernkastel-Kues ist der Ortsteil nicht sicher erkennbar. Ein möglicher Andel-Stopp kann nicht sicher verglichen werden. Ohne Startregel sortieren oder selbst einsortieren?');}catch(error){error.eifelStartRequired=true;throw error;}}
 if(!candidates.length){if(allowWithoutStart===true)return null;try{reject('failed-precondition','Eifeltour: Kein bestätigter offener Stopp in Andel oder Lieser vorhanden. Ohne Startregel sortieren oder selbst einsortieren?');}catch(error){error.eifelStartRequired=true;throw error;}}
 if(candidates.length===1)return candidates[0];
 const start=await depot();if(compareStarts)return compareStarts(start,candidates);await credits(candidates.length);
 const matrix=await request('routematrix',{mode:'drive',sources:[{location:[start.lon,start.lat]}],targets:candidates.map(({index})=>({location:[positions[index].lon,positions[index].lat]}))});
 const cells=matrix.sources_to_targets;if(!Array.isArray(cells)||cells.length!==1||!Array.isArray(cells[0])||cells[0].length!==candidates.length)reject('unavailable','Startvergleich nicht vollständig bestätigt. Reihenfolge bleibt erhalten.');
 const reachable=[];for(const [at,cell] of cells[0].entries()){if(!cell||cell.source_index!==0||cell.target_index!==at)reject('unavailable','Startvergleich nicht eindeutig bestätigt. Reihenfolge bleibt erhalten.');if(cell.time===null||cell.distance===null)continue;if(!Number.isFinite(cell.time)||cell.time<0||!Number.isFinite(cell.distance)||cell.distance<0)reject('unavailable','Startvergleich ungültig. Reihenfolge bleibt erhalten.');reachable.push({...candidates[at],time:cell.time,distance:cell.distance});}
 if(!reachable.length)reject('unavailable','Andel und Lieser sind auf der Karte nicht erreichbar. Bitte Start manuell prüfen.');
 reachable.sort((a,b)=>a.time-b.time||a.distance-b.distance||a.index-b.index);return reachable[0];
}
