// Separate namespaced counters in the existing operational usage table. No schema change.
// 1,000/month is deliberately far below the documented 20,000/month free allowance.
export function tomtomUsage(db,{deadline=Date.now()+45000,now=()=>Date.now(),sleep=ms=>new Promise(r=>setTimeout(r,ms))}={}){
 return async amount=>{
  if(amount!==1)return false;
  const month=()=>new Date(now()).toISOString().slice(0,7)+'-01:tomtom-month';
  for(let attempts=0;attempts<4;attempts++){
   const at=now();if(at>=deadline)return false;
   const monthRow=await db.prepare('SELECT credits FROM routing_usage WHERE day=?').bind(month()).first();if((monthRow?.credits||0)>=1000)return false;
   const rate=await db.prepare('INSERT INTO routing_usage(day,credits) VALUES (?,?) ON CONFLICT(day) DO UPDATE SET credits=excluded.credits WHERE routing_usage.credits<=? RETURNING credits').bind(new Date(at).toISOString().slice(0,10)+':tomtom-rate',at,at-1100).first();
   if(rate){const counted=await db.prepare('INSERT INTO routing_usage(day,credits) VALUES (?,1) ON CONFLICT(day) DO UPDATE SET credits=credits+1 WHERE credits<1000 RETURNING credits').bind(month()).first();return !!counted;}
   if(deadline-now()<1100)return false;await sleep(1100);
  }
  return false;
 };
}
