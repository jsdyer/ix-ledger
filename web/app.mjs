import {setupLookup} from './lookup.mjs?v=answers';
import {directory} from './network-model.mjs?v=answers';
import {pairPanel} from './pair.mjs?v=find1';
import {operatorPanel} from './books-ui.mjs?v=operator';
import {snapshotExplorer} from './scrubber.mjs';
import {continuityPanel} from './continuity.mjs';
import {cityFor,historyUrl} from './canix-history.mjs';
import {overlapPanel} from './overlap.mjs?v=vanix27';
import {networkView} from './network.mjs?v=vanix27';
import {regionNote} from './region-note.mjs';
import {label,shortName} from './exchange-names.mjs';
import {exchangePicker} from './exchange-picker.mjs';
import {pricing,hasSchedule} from './pricing.mjs?v=vanix27';
import {extraPanel} from './extra-fees.mjs?v=fees2';
import {vanixPanel} from './vanix-fees.mjs?v=vanix27';
import {showMemberHistory} from './member-history.mjs';
import {traffic} from './traffic.mjs?v=localdates';
import {node,get,options,archiveUrl,data,fmt,table,link,csv,initial,share,failure} from './ui.mjs?v=vanix27';
import {compare,usable} from './model.mjs?v=flow1';
import {drawComparison,networkFields} from './visual.mjs?v=network2';
const ids=['exchange','from','to','change','outside','query','peer'];
let editions=new Map(),dates=[],visible=[],updateSeries,updateMap,drawOverlap,drawContinuity;
const names={added:'Appeared',removed:'Disappeared',changed:'Connection changed',same:'Same listed connection',unknown:'Baseline unavailable'};
// Rank distinct member ASNs in the later edition. Preserve keyboard focus
// when the active exchange changes without replacing the ranking.
function rankExchanges(date, selected) {
 const list=get('leaders');
 if(list.dataset.date!==date){
  const top=[...editions.get(date).values()].sort((a,b)=>
   b.members.length-a.members.length || a.name.localeCompare(b.name)).slice(0,4);
  get('rank-date').textContent=date+' · Select an exchange';
  list.replaceChildren(...top.map(exchange=>{
   const button=node('button'),bar=node('span',null,'meter');
   button.type='button';
   button.dataset.exchange=exchange.id;
   bar.style.setProperty('--share',100*exchange.members.length/Math.max(1,top[0].members.length)+'%');
   button.append(node('span',exchange.name),node('strong',fmt(exchange.members.length)),bar);
   button.title=label(exchange);
   button.setAttribute('aria-label',label(exchange)+', '+exchange.members.length+' listed networks');
   button.onclick=()=>{
    get('exchange').value=exchange.id;
    render('exchange');
    get('title').focus();
   };
   return button;
  }));
  list.dataset.date=date;
  list.closest('.leaders').hidden=!top.length;
 }
 for(const button of list.children)button.setAttribute('aria-pressed',Number(button.dataset.exchange)===selected);
}
function render(cause){
 let from=get('from').value,to=get('to').value;
 if(from>to){if(cause==='from')get('to').value=from;else get('from').value=to;from=get('from').value;to=get('to').value}
 const key=Number(get('exchange').value),a=editions.get(from).get(key),b=editions.get(to).get(key),name=b||a||[...editions.values()].reverse().map(d=>d.get(key)).find(Boolean);
 rankExchanges(to,key);
 operatorPanel(key,cause);
 updateSeries(key,from,to);
 get('link-state').textContent='';
 drawOverlap(key,to);
 drawContinuity(key,shortName(name),from,to);
 const history=(box,asn)=>showMemberHistory(box,editions,key,asn,from,to);
 const priceTarget=key===24?'pricing':key===863?'vanix-pricing':hasSchedule(key)?'extra-pricing':null;
 const panel=get('fee-panel');
 panel.hidden=!priceTarget;
 get('fee-shortcut').hidden=!priceTarget;
 if(priceTarget)get('fee-shortcut').href='#'+priceTarget;
 get('fee-label').textContent=shortName(name)+' · Network speed history and public fees';
 if(!cause&&location.hash==='#'+priceTarget)panel.open=true;
 pricing(key,from,to,a,b,history);
 vanixPanel(key,from,to,a,b,history);
 extraPanel(key,from,to,a,b,history);
 if(!cause&&priceTarget&&location.hash==='#'+priceTarget)requestAnimationFrame(()=>get(priceTarget).scrollIntoView());
 get('network-mode').href='?'+new URLSearchParams({network:'Akamai',from,to})+'#network';
 const previous=get('outside').options.length?get('outside').value:initial.get('outside');
 options('outside',[['','No exchange filter'],...[...editions.get(to).values()].filter(x=>x.id!==key).map(x=>[x.id,label(x)])],previous);
 // Without a later exchange listing the cross-exchange filter has no meaning.
 if(!b)get('outside').value='';
 get('outside').disabled=!b;
 get('change').disabled=!a||!b||from===to;
 if(get('change').disabled)get('change').value='all';
 const other=editions.get(to).get(Number(get('outside').value));
 get('title').textContent=label(name);
 const city=cityFor(key), jump=get('canix-jump');
 get('yeg-cost').hidden=key!==1169;
 get('kelowna-jump').hidden=get('kelowna').hidden=key!==863;
 jump.hidden=!city;
 if(city){
  jump.href=historyUrl(key);
  jump.textContent='How '+city.city+' joined CANIX · see the operator’s account and the first saved listing →';
 }
 const rows=compare(a,b);
 drawComparison(a,b,from,to,rows,get('change').value,names);
 const trafficReady=traffic(key,from,to,a,b,rows,editions,(left,right)=>{
  get('from').value=left;get('to').value=right;render('dates');
 });
 const available=dates.filter(d=>editions.get(d).has(key));
 const first=available[0],last=available.at(-1);
 const total=ix=>fmt(ix.members.length)+(ix.members.length===1?' network':' networks');
 const summary=get('exchange-answer');
 summary.replaceChildren(node('strong',shortName(name)),node('span',b?
  total(b)+' listed on '+to:'No listing on '+to+'. Last seen on '+last+'.'));
 if(a&&b&&from!==to){
  const delta=b.members.length-a.members.length;
  summary.append(node('small',(delta?(delta>0?'Up ':'Down ')+fmt(Math.abs(delta))+' from ':'Unchanged from ')+total(a)+' on '+from));
 }
 const latest=editions.get(dates.at(-1)).has(key);
 const aliases=[...new Set(available.map(d=>editions.get(d).get(key).name))].filter(n=>n!==name.name);
 get('exchange-note').textContent=(latest?'':'Historical listing. Last seen here on '+last+'. ')+
  (aliases.length?'Other names in these snapshots include '+aliases.join(', ')+'. ':'')+
  (key===4196?'PeeringDB listed Montreal for this virtual exchange and recorded no facilities in its November 1, 2023 entry. ':'')+
  'PeeringDB exchange '+key+'.';
 updateMap(key,to);
 const range=get('range');
 range.hidden=from===first&&to===last;
 if(available.length===1)get('coverage').textContent='This exchange appears in just one snapshot, on '+first+'.';
 range.textContent=first===last?'Show '+first:'Compare '+first+' to '+last;
 range.onclick=()=>{get('from').value=first;get('to').value=last;render('range');get('title').focus()};

 visible=usable(rows,get('change').value,get('query').value,other);
 get('reset').hidden=get('change').value==='all'&&!other&&!get('query').value;
 const single=from===to;
 get('networks').textContent=single?'Network listings':'Network changes';
 get('change').parentElement.hidden=single;
 get('outside-label').textContent=single?'Exclude networks listed at':'Exclude networks listed here on the later date';
 get('network-context').textContent=shortName(name)+' · '+from+(single?'':' to '+to);
 if(single)get('network-context').append(' · ',link('PeeringDB snapshot',archiveUrl(from)));
 get('matches').textContent=fmt(visible.length)+(visible.length===1?' matching network':' matching networks')+(other?' listed here and absent from '+label(other)+' on '+to:'')+'. '+(visible.length>1?'Bars compare listed speeds on one scale. ':'')+'Filters leave the exchange totals above unchanged.';
 get('records').classList.toggle('single-day',single);
 table('records',single?['Network','Listed speed']:['Network','Change',from,to],networkFields(visible,from,to,names,a,b,key,priceTarget));
 get('records').parentElement.scrollTop=0;
 get('jump').textContent='View matching networks ('+fmt(visible.length)+') ↓';
 get('export').disabled=!visible.length;
 get('sources').replaceChildren(link('Earlier PeeringDB snapshot',archiveUrl(from)),' · ',link('Later snapshot',archiveUrl(to)),' · ',latest?link('Exchange in PeeringDB','https://www.peeringdb.com/ix/'+key):link('Last archived exchange entry · '+last+' (large JSON file)',archiveUrl(last)),' · ',link('CAIDA archive documentation','https://www.caida.org/catalog/datasets/peeringdb/'));
 // Keep the opening chart address stable while the directory loads. Its own
 // copy button can still share the current exchange selection.
 if(cause || get('port-story').hidden) share([...ids,'cohort']);
 return trafficReady;
}
async function start(){
 const state=await data('editions');
 dates=state.dates;
 editions=new Map(dates.map(d=>[d,new Map(state.editions[d].map(x=>[x.id,x]))]));
 get('archive-credit').replaceChildren('The CAIDA UCSD PeeringDB Dataset, '+state.dates[0]+' to '+state.dates.at(-1)+'. ',link('CAIDA dataset record','https://www.caida.org/catalog/datasets/peeringdb/'));
 get('stamp').textContent=state.exchanges+' exchanges listed · '+dates.length+' snapshots · Updated weekly';
 if(initial.get('view')==='canix'){
  get('canix-mode').setAttribute('aria-current','page');
  get('exchange-view').hidden=true;
  const {showCanix}=await import('./canix.mjs?v=find1');
  showCanix(editions);
  if(location.hash==='#canix')get('canix').scrollIntoView();
  return;
 }
 const byNetwork=initial.has('network')||location.hash==='#network';
 get(byNetwork?'network-mode':'exchange-mode').setAttribute('aria-current','page');
 get('exchange-view').hidden=byNetwork;
 if(byNetwork){
  document.title='Canadian network map by company or ASN | IX Ledger';
  return networkView(editions);
 }
 get('op-nav').href='#nonprofits';
 get('exchange-map').after(regionNote(editions,false));
 updateSeries=snapshotExplorer(editions,(earlier,later)=>{
  get('from').value=earlier;
  get('to').value=later;
  render('dates');
 });
 get('share-exchange').onclick=async()=>{
  const url=new URL(location.href);
  url.search='';
  for(const id of [...ids,'cohort'])if(get(id).value)url.searchParams.set(id,get(id).value);
  url.hash='title';
  try{
   await navigator.clipboard.writeText(url.href);
   get('link-state').textContent='Copied';
  }catch{
   get('link-state').replaceChildren(link('Open link to copy',url.href));
  }
 };
 const all=new Map();for(const e of editions.values())for(const [id,x]of e)all.set(id,x);
 const choices=[...all.values()].sort((a,b)=>a.name.localeCompare(b.name));
 const latest=editions.get(dates.at(-1));
 const exchanges=choices.map(x=>{
  const seen=dates.filter(d=>editions.get(d).has(x.id));
  const aliases=[...new Set(seen.map(d=>editions.get(d).get(x.id).name))].filter(n=>n!==x.name);
  const description=label(x)+(aliases.length?' · Also listed as '+aliases.join(', '):'');
  return {name:x.name,title:shortName(x),id:x.id,description,last:seen.at(-1)};
 });
 const networks=directory(editions);
 setupLookup(networks,exchanges,latest,dates.at(-1));
 drawOverlap=overlapPanel(editions);
 drawContinuity=continuityPanel(editions);
 options('exchange',exchanges.map(x=>[
  x.id,x.description+(latest.has(x.id)?'':' · Historical, last seen '+x.last)
 ]),initial.get('exchange')||'863');
 updateMap=exchangePicker(choices,editions,key=>{
  get('exchange').value=key;get('exchange-map').open=false;render('exchange');get('title').focus();
 });
 options('from',dates.map(d=>[d,d]),initial.get('from')||dates.find(d=>editions.get(d).has(Number(get('exchange').value)))||dates[0]);options('to',dates.map(d=>[d,d]),initial.get('to')||dates.at(-1));
 if([...get('change').options].some(o=>o.value===initial.get('change')))get('change').value=initial.get('change');
 get('query').value=initial.get('query')||'';
 for(const button of get('groups').querySelectorAll('button')){
  button.onclick=()=>{
   get('change').value=get('change').value===button.dataset.kind?'all':button.dataset.kind;
   render('change');
  };
 }
 for(const id of ids)get(id).addEventListener(id==='query'?'input':'change',()=>render(id));
 get('reset').onclick=()=>{
  get('query').value=get('outside').value='';
  get('change').value='all';
  render('reset');
  get('networks').focus();
 };
 get('export').onclick=()=>csv('ix-ledger-'+get('exchange').value,['ASN','Network','Change','Earlier snapshot','Earlier Mbps','Earlier interfaces without rate','Later snapshot','Later Mbps','Later interfaces without rate','Earlier interfaces','Later interfaces'],visible.map(r=>[r.asn,r.name,names[r.change],get('from').value,r.old?.[3],r.old?.[4],get('to').value,r.now?.[3],r.now?.[4],r.old?.[2],r.now?.[2]]));
 const openRecord=location.hash==='#main'||(initial.has('exchange')&&!location.hash);
 if(openRecord)get('exchange-summary').closest('.switchboard').after(get('together'));
 const ready=render();
 pairPanel(editions,networks);
 if(openRecord)get('exchange-summary').scrollIntoView({block:'start'});
 // The asynchronous TorIX chart grows above these listings. Anchor only
 // after its rows are in place so the chosen record stays in view.
 if(location.hash==='#networks')await Promise.all([ready,document.fonts.ready]);
}
window.addEventListener('hashchange',()=>{
 const id=location.hash.slice(1);
 if(['pricing','vanix-pricing','extra-pricing'].includes(id)&&!get(id).hidden){
  get('fee-panel').open=true;
  get(id).scrollIntoView();
 }
});
const openTraffic=location.hash==='#traffic';
start().then(()=>{
 if(['#networks','#overlap','#continuity','#title','#kelowna','#operator','#nonprofits','#cira'].includes(location.hash)) get(location.hash.slice(1)).scrollIntoView();
 if(openTraffic&&!get('traffic').hidden)get('traffic').scrollIntoView();
}).catch(failure);
