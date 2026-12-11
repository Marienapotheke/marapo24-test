// Keep the catalog outside the package form when the selected tour has ended.
// The package form is hidden for finished tours and must not hide the next tour.
export function showTourCatalog(tours,selected,effectiveStatus){return tours.length===0||effectiveStatus==='finished'||!tours.some(t=>t.id===selected);}
export function openTourOptions(catalog){return (catalog||[]).filter(t=>!t.status||t.status==='open'||t.status==='conflict');}

// Restore a deliberate choice; otherwise prefer work in progress over an old,
// empty tour. Never use a remembered ID belonging to another signed-in account.
export function chooseDriverTour(tours,preferred,date){
 if(tours.some(t=>t.id===preferred))return preferred;
 const newest=items=>[...items].sort((a,b)=>String(b.date).localeCompare(String(a.date))||String(b.createdAt||'').localeCompare(String(a.createdAt||'')))[0]?.id;
 return newest(tours.filter(t=>t.date===date&&t.status==='running'))||newest(tours.filter(t=>t.date===date&&t.status==='open'))||newest(tours.filter(t=>t.status==='running'))||newest(tours.filter(t=>t.status==='open'))||newest(tours)||'';
}
export function canEnterPackage(tour,view,effectiveStatus=tour?.status){return !!tour&&(view==='office'?tour.status==='open':['open','running'].includes(effectiveStatus));}
export function canAddPackage(tour,view,date,effectiveStatus=tour?.status){return canEnterPackage(tour,view,effectiveStatus)&&(view==='office'||tour.date===date);}

const normalizeTourName=value=>String(value).normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]/g,'').replace(/tour$/,'');
const regularLabels=[['doctor1','Ärztetour 1'],['doctor2','Ärztetour 2'],['partner','Partnerapotheken-Tour'],['hunsrueck','Hunsrück'],['eifel','Eifel'],['mosel','Mosel'],['saturday','Samstag: Privatkunden-Vormittag']];
export function regularName(value){const normalized=normalizeTourName(value);return regularLabels.find(([,label])=>normalizeTourName(label)===normalized)?.[0]||Object.entries({hunsrueck:'hunsrueck',aerztetour1:'doctor1',aerztetour2:'doctor2',partner:'partner'}).find(([key])=>key===normalized)?.[1]||null;}
