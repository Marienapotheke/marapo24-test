// EU-only routing. Caller must enforce authorization, quota and a total deadline.
export class TomtomRoutingError extends Error{constructor(message,code='unavailable'){super(message);this.code=code;}}
const reject=(message,code)=>{throw new TomtomRoutingError(message,code);};
const point=value=>{if(!value||!Number.isFinite(value.lat)||!Number.isFinite(value.lon)||value.lat<47||value.lat>56||value.lon<5||value.lon>16)reject('Bestätigte Koordinaten in Deutschland erforderlich.','invalid-argument');return value.lat+','+value.lon;};
async function requestRoute({apiKey,locations,optimize,count,authorizeUsage,fetchImpl,deadline=Date.now()+45000}){
 if(typeof apiKey!=='string'||!/^[A-Za-z0-9_-]{20,128}$/.test(apiKey))reject('TomTom-Zugang ist noch nicht eingerichtet.','failed-precondition');
 if(typeof authorizeUsage!=='function'||await authorizeUsage(1)!==true)reject('Kostenloses TomTom-Kontingent nicht bestätigt. Bitte manuell sortieren.','resource-exhausted');
 const remaining=deadline-Date.now();if(remaining<=0)reject('TomTom-Zeitlimit erreicht. Reihenfolge unverändert.');
 const url=new URL('https://eu-api.tomtom.com/routing/1/calculateRoute/'+locations.map(point).join(':')+'/json');url.searchParams.set('key',apiKey);url.searchParams.set('travelMode','car');url.searchParams.set('traffic','false');url.searchParams.set('routeType','shortest');url.searchParams.set('routeRepresentation','summaryOnly');url.searchParams.set('computeBestOrder',String(optimize));
 let response,data;try{response=await fetchImpl(url,{headers:{Accept:'application/json'},redirect:'manual',signal:AbortSignal.timeout(Math.min(12000,remaining))});if(!response.ok)reject(response.status===429?'TomTom-Kontingent erreicht. Bitte manuell sortieren.':'TomTom-Berechnung nicht bestätigt. Reihenfolge unverändert.',response.status===429?'resource-exhausted':'unavailable');data=await response.json();}catch(error){if(error instanceof TomtomRoutingError)throw error;reject('TomTom-Berechnung nicht erreichbar. Reihenfolge unverändert.');}
 if(Date.now()>deadline)reject('TomTom-Zeitlimit erreicht. Reihenfolge unverändert.');
 const summary=data.routes?.[0]?.summary;if(!Array.isArray(data.routes)||data.routes.length!==1||!summary||!Number.isFinite(summary.lengthInMeters)||summary.lengthInMeters<0||!Number.isFinite(summary.travelTimeInSeconds)||summary.travelTimeInSeconds<0)reject('TomTom lieferte keinen eindeutig bestätigten Straßenweg.');
 let indexes=Array.from({length:count},(_,index)=>index);if(optimize&&count>1){const order=data.optimizedWaypoints;if(!Array.isArray(order)||order.length!==count||order.some(item=>!Number.isInteger(item.providedIndex)||item.providedIndex<0||item.providedIndex>=count||!Number.isInteger(item.optimizedIndex)||item.optimizedIndex<0||item.optimizedIndex>=count)||new Set(order.map(item=>item.providedIndex)).size!==count||new Set(order.map(item=>item.optimizedIndex)).size!==count)reject('TomTom lieferte keine vollständige eindeutige Reihenfolge.');indexes=[...order].sort((a,b)=>a.optimizedIndex-b.optimizedIndex).map(item=>item.providedIndex);}
 return {indexes,distance:summary.lengthInMeters,time:summary.travelTimeInSeconds,attribution:'TomTom'};
}
export async function optimizeTomtomTour({apiKey,stops,start,end,fixedFirstId=null,authorizeUsage,fetchImpl=fetch,deadline}){
 if(!Array.isArray(stops)||stops.length<2||stops.length>80||new Set(stops.map(stop=>stop.id)).size!==stops.length||stops.some(stop=>typeof stop.id!=='string'||!stop.id))reject('Vollständige Liste von zwei bis 80 offenen Stopps erforderlich.','invalid-argument');
 // End is deliberately mandatory: never invent a last customer for an open tour.
 point(start);point(end);for(const stop of stops)point(stop);
 const fixed=fixedFirstId===null?null:stops.find(stop=>stop.id===fixedFirstId);if(fixedFirstId!==null&&!fixed)reject('Gewählter erster Stopp fehlt.','invalid-argument');const remaining=fixed?stops.filter(stop=>stop.id!==fixedFirstId):stops;
 const result=await requestRoute({apiKey,locations:[fixed||start,...remaining,end],optimize:true,count:remaining.length,authorizeUsage,fetchImpl,deadline});return {...result,stopIds:[...(fixed?[fixed.id]:[]),...result.indexes.map(index=>remaining[index].id)]};
}
export async function compareTomtomStarts({apiKey,start,candidates,authorizeUsage,fetchImpl=fetch,deadline}){
 point(start);if(!Array.isArray(candidates)||!candidates.length||candidates.length>80)reject('Bestätigte Startstopps erforderlich.','invalid-argument');for(const candidate of candidates)point(candidate);const costs=[];
 for(const candidate of candidates){const result=await requestRoute({apiKey,locations:[start,candidate],optimize:false,count:0,authorizeUsage,fetchImpl,deadline});costs.push({id:candidate.id,time:result.time,distance:result.distance});}
 costs.sort((a,b)=>a.time-b.time||a.distance-b.distance);return costs[0];
}
