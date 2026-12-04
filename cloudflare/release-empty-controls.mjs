import {regularName} from './tour-selection.mjs';
export function installEmptyTourRelease({get,call,reload,message}){
 function render(){const g=get();for(const t of g.state.tours){if(t.status!=='open'||t.startedAt||t.selfDelivery||(!t.regularType&&!regularName(t.type))||(g.state.stops[t.id]||[]).length||g.role==='driver'&&t.driverId!==g.current?.uid)continue;
  const root=g.role==='office'?document.querySelector('#officeTours [data-followup-tour="'+t.id+'"]'):g.role==='driver'&&g.selected===t.id?document.getElementById('tourDeletionControls'):null;if(!root)continue;
  const button=document.createElement('button');button.type='button';button.className='secondary';button.dataset.releaseEmptyTour=t.id;button.textContent='Vorbereitung zurücknehmen · Tour wieder freigeben';button.disabled=!navigator.onLine||g.syncing||g.queue.some(q=>q.input.tourId===t.id);
  button.onclick=async()=>{const active=get(),uid=active.current?.uid,epoch=active.epoch;if(!navigator.onLine||active.syncing||active.queue.some(q=>q.input.tourId===t.id))return message('Zuerst ausstehende Vorgänge übertragen.');if(!confirm('Leere Vorbereitung „'+t.type+'“ zurücknehmen? Die Fahrerzuweisung wird aufgehoben. Die reguläre Tour erscheint anschließend wieder ohne vorbereitete Fahrt zur Auswahl.'))return;
   button.disabled=true;try{await call('releaseEmptyTour',{tourId:t.id,baseRevision:t.activityRevision||0,expectedDriverId:t.driverId||null});if(get().epoch!==epoch||get().current?.uid!==uid)return;await reload();message('Leere Vorbereitung zurückgenommen. Die reguläre Tour ist wieder frei.');}catch(error){if(get().epoch===epoch)message(error.message);}finally{button.disabled=false;}};root.append(button);
 }}return {render};
}
