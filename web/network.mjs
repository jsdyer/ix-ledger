import {archiveUrl,csv,fmt,get,link,node,options} from './ui.mjs?v=vanix27';
import {directory,matching,presetSelection,footprint,totals,columns,exportRows,spread,cityPicks} from './network-model.mjs?v=answers';
import {regionNote} from './region-note.mjs';
import {cityPlot} from './city-plot.mjs';
import {label as exchangeLabel} from './exchange-names.mjs';
import {cities} from './network-map.mjs';
import {networkPricing,networkSubtotal,hasSchedule,scheduleLabel} from './pricing.mjs?v=vanix27';
import {spectrumContext} from './spectrum.mjs?v=2';

import {featured,groups,aliases} from './network-presets.mjs?v=fees2';
import {drawHistory,historyLayout} from './network-history.mjs';
import {identity} from './network-identities.mjs?v=fees2';
const initial=new URLSearchParams(location.search);
const pageSize=20;
const safe=v=>typeof v==='string'&&/^[\s]*[=+@-]/.test(v)?"'"+v:v;
const count=(n,s)=>fmt(n)+' '+s+(n===1?'':'s');
const rate=n=>fmt(n)+' Gbps';
const calendar=new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
const day=d=>calendar.format(new Date(d));
const button=(label,click)=>{
 const b=node('button',label);b.type='button';b.onclick=click;return b;
};
function jumpTo(id){const target=get(id);if(id==='net-map')target.querySelector('details').open=true;target.focus({preventScroll:true});target.scrollIntoView({block:'start'})}
const press=(b,on)=>b.setAttribute('aria-pressed',String(on));
const listURL=(id,from,to,asn)=>'?' + new URLSearchParams({exchange:id,from,to,...(asn?{query:'AS'+asn}:{})})+'#main';
const details=r=>count(r.ports,'interface')+(r.missing?' · '+fmt(r.missing)+' with no speed':'');
const speed=r=>!r.ports?'No listing':r.gbps==null?'Speed unknown':rate(r.gbps)+(r.missing?' known':'');

function summary(result,from,to){
 const {a,b}=result;
 const cards=get('net-stats');
 cards.replaceChildren();
 for(const [r,date] of [[a,from],[b,to]]){
  const card=node('div');
  card.append(node('span',day(date),'net-date'),node('strong',speed(r)),node('span',fmt(r.count)+' exchange'+(r.count===1?'':'s')+' · '+count(r.asns,'ASN')));
  if(r.ports)card.append(node('small',details(r)));
  cards.append(card);
 }
 const diff=node('div');
 diff.append(node('span','Listed speed change','net-date'));
 if(a.ports&&b.ports&&a.gbps!==null&&b.gbps!==null&&from!==to){
  const delta=b.gbps-a.gbps;
  diff.append(node('strong',(delta>0?'+':'')+rate(delta)));
  if(a.gbps)diff.append(node('span',fmt(Math.round(100*b.gbps/a.gbps)/100)+'× the earlier total'));
  if(a.missing||b.missing)diff.append(node('small','Known speeds only. Missing rates can change this comparison.'));
 }else diff.append(node('strong','Unavailable'),node('small',from===to?'Choose two different dates.':'Both dates need a listing with a reported speed.'));
 cards.append(diff);
 // Look for a complete, like-for-like increase in an individual listing.
 const gains=[];
 for(const row of result.rows)for(const m of row.b.members){
  const old=row.a.members.find(x=>x[0]===m[0]);
  if(old&&!old[4]&&!m[4]&&old[3]>0&&m[3]>old[3])gains.push({row,m,old,delta:m[3]-old[3]});
 }
 const best=gains.sort((x,y)=>y.delta-x.delta)[0],story=get('net-story');
 story.hidden=!best;
 if(best){
  const {row,m,old}=best;
  story.replaceChildren(m[1]+' (AS'+m[0]+') at '+exchangeLabel(row.b.ix||row.a.ix)+' went from ',
   node('strong',rate(old[3]/1000)+' to '+rate(m[3]/1000)+' ('+fmt(m[3]/old[3])+'×)'),
   '. This was the largest increase for a selected ASN at one exchange with complete speeds on both dates.');
 }
}

function drawMap(rows,selected,onSelect){
 const groups=new Map();
 for(const row of rows){
  if(!groups.has(row.city))groups.set(row.city,[]);
  groups.get(row.city).push(row);
 }
 const order=[...cities.keys()].filter(c=>groups.has(c)).concat([...groups.keys()].filter(c=>!cities.has(c)));
 const map=get('net-map'),{plot,add}=cityPlot();
 const graphic=node('details');graphic.open=map.querySelector('details')?.open??true;
 graphic.append(node('summary','Map of listed cities'),plot);
 const controls=node('div',null,'net-cities'),all=button('All cities',()=>onSelect(''));
 all.dataset.city='';press(all,!selected);controls.append(all);
 const unknown=[];
 for(const [i,city] of order.entries()){
  const group=groups.get(city),a=totals(group,'a'),b=totals(group,'b');
  const status=a.count&&b.count?'Both dates':b.count?'Later only':'Earlier only';
  const category=a.count&&b.count?'both':b.count?'later':'earlier';
  const label=b.count?(b.gbps==null?'Speed unknown':rate(b.gbps)+(b.missing?'*':'')):'Earlier only';
  const description=city+' · '+status+' · '+speed(a)+' → '+speed(b);
  const toggle=()=>onSelect(selected===city?'':city);
  const control=button('',toggle);
  control.dataset.city=city;control.dataset.period=category;press(control,city===selected);
  control.append(node('b',String(i+1)),document.createTextNode(city),node('small',status),node('small',b.count?speed(b):speed(a),'net-mobile-rate'));
  control.title=description;controls.append(control);
  if(!cities.has(city)){unknown.push(city);continue}
  add(city,i,selected,category,label,description,toggle);
 }
 const area=order.filter(place=>place!=='City unlisted');
 map.replaceChildren(button('Change network ↑',()=>jumpTo('net-search')),node('h3',area.length?fmt(area.length)+(area.length===1?' city':' cities')+' on the map':'Exchange cities'),
  node('p','Pick a city to filter the exchange list. Totals and history cover all cities.'),
  graphic,controls);
 if(selected){
  const group=groups.get(selected),summary=node('div',null,'net-city-note');
  const jump=button('See '+selected+' exchanges ↓',()=>jumpTo('net-heading'));
  summary.append(node('strong',selected+' · '+speed(totals(group,'a'))+' → '+speed(totals(group,'b'))),jump);
  map.append(summary);
 }
 if(rows.some(r=>r.b.missing))map.append(node('p','* Some interfaces have no reported speed. Only known speeds are added.'));
 map.append(node('p','City labels show the later total where available. “Earlier only” means the selected networks have no later listing here.'));
 if(unknown.length)map.append(node('p','Also in the list, without a map position: '+unknown.join(', ')+'.'));
 map.append(node('small','Approximate exchange cities in southern Canada. Several exchanges can share a city. Lines point to labels. Map boundaries from Natural Earth.'));
}

function speedBlock(m,observed,date,max,side){
 const box=node('div',null,'net-speed '+side);
 box.append(node('small',day(date)));
 if(!m){box.append(node('span',observed?'No listing':'Exchange missing'));return box}
 const r={ports:m[2],gbps:m[4]===m[2]?null:m[3]/1000,missing:m[4]};
 const track=node('div',null,'net-track'),fill=node('span');
 fill.style.width=100*m[3]/max+'%';track.append(fill);
 box.append(node('strong',speed(r)),track,node('small',details(r)));
 return box;
}
function exchangeCard(row,from,to,max){
 const card=node('article',null,'net-ix'),heading=node('h4');
 heading.append(link(exchangeLabel(row.b.ix||row.a.ix),listURL(row.id,from,to)));
 card.append(heading);
 if(row.a.ix&&row.a.ix.name!==row.name)card.append(node('p','Earlier name in the directory · '+exchangeLabel(row.a.ix)));
 const asns=new Set([...row.b.members,...row.a.members].map(m=>m[0]));
 for(const asn of asns){
  const a=row.a.members.find(m=>m[0]===asn),b=row.b.members.find(m=>m[0]===asn);
  const listing=node('div',null,'net-listing'),label=node('div');
  label.append(link((b||a)[1]+' · AS'+asn,listURL(row.id,from,to,asn)));
  if(a&&b&&a[1]!==b[1])label.append(node('small','Earlier name · '+a[1]));
  listing.append(label,speedBlock(a,row.a.ix,from,max,'early'),speedBlock(b,row.b.ix,to,max,'late'));
  card.append(listing);
 }
 if(row.b.members.length&&hasSchedule(row.id)){
  const fees=node('details',null,'net-row-fees');
  fees.append(node('summary','See comparable port fees at '+row.name),networkPricing(row.id,row.b.members,from,to));
  card.append(fees);
 }
 return card;
}

// Only static markup is parsed. All directory data and URL values use DOM text.
const layout=`
 <h2 id="net-title">Find a network in Canada</h2>
 <div class="net-lookup">
 <div id="net-answer" class="quick-answer" role="status" hidden></div>
 <div class="net-controls">
  <div><label for="net-search">Network name or ASN</label><input type="search" id="net-search" placeholder="Try Facebook or AS20940" autocomplete="off" spellcheck="false"></div>
  <label>Earlier date<select id="net-from"></select></label>
  <label>Later date<select id="net-to"></select></label>
 </div>
 <div id="net-picks" aria-label="Example networks" role="group"></div>
 <details id="net-more"><summary>More networks across Canada · try CIRA, K-root or New Glasgow</summary></details>
 <p id="net-alias" class="fine" hidden></p>
 </div>
 <div class="net-toolbar">
  <p id="net-status" role="status"></p>
  <div class="net-nav" id="net-jumps">
   <button type="button" data-target="net-map">Map ↓</button>
   <button type="button" data-target="net-history">History ↓</button>
   <button type="button" data-target="net-heading">Exchanges ↓</button>
   <button type="button" data-target="net-fees">Port fees ↓</button>
  </div>
 </div>
 <button type="button" id="net-recover" hidden></button>
 <div id="net-identity"></div>
 <fieldset id="net-selection"><legend>Network numbers (ASNs)</legend>
  <p>Check which numbers to combine. Names and owners can change over time.</p>
  <div class="net-nav" id="net-all"></div>
  <div id="net-asns"></div>
  <button type="button" id="net-expand" hidden></button>
 </fieldset>
 <div id="net-overview" tabindex="-1">
  <div id="net-stats"></div>
  <p id="net-story"></p>
  <div id="net-map" tabindex="-1"></div>
 </div>
 ${historyLayout}
 <div id="net-body">

  <p class="fine" id="net-coverage"></p>
  <div class="actions"><button type="button" id="net-export">Download all cities (.csv)</button><a id="net-share">Link to this network view</a></div>
  <h3 id="net-heading" tabindex="-1"></h3>
  <p class="fine">Choose an exchange or an ASN listing to open the exchange comparison. Bars use one scale across all cities. Fee examples use the later listings and public prices. They cannot tell us what anyone paid.</p>
  <div id="net-results"></div>
  <details id="net-costs"><summary>Compare yearly fees, new setup and what the prices leave out</summary>
   <p id="net-schedules" class="fine"></p><div id="net-fees" tabindex="-1"></div>
  </details>
  <div id="net-context"></div>
  <button type="button" data-target="net-search">Change network ↑</button>
  <p id="net-sources" class="fine"></p>
 </div>`;

export function networkView(editions){
 const panel=get('network');
 if(!panel)return;
 let initialized=false;
 function open(){
  if(initialized||!(location.hash==='#network'||initial.has('network')))return;
  initialized=true;
  panel.classList.add('panel');panel.setAttribute('aria-labelledby','net-title');
  panel.innerHTML=layout;panel.hidden=false;
  get('net-map').after(regionNote(editions,true));
  const dates=[...editions.keys()],entries=directory(editions);
  const search=get('net-search'),from=get('net-from'),to=get('net-to');
  search.value=initial.get('network')??'Akamai';
  const choices=dates.map(d=>[d,day(d)]);
  options(from.id,choices,initial.get('from')||dates[0]);
  options(to.id,choices,dates.includes(initial.get('to'))?initial.get('to'):dates.at(-1));
  if(from.value>to.value)from.value=to.value;
  let selection=new Set(),matches=[],city=initial.get('city')||'',result;
  function share(){
   const q=new URLSearchParams({network:search.value.trim(),from:from.value,to:to.value});
   if(selection.size!==matches.length||search.value.trim().toLowerCase()==='meta')q.set('asns',[...selection].join(','));
   if(city)q.set('city',city);
   const url='?'+q+'#network';
   get('net-share').href=url;
   history.replaceState(null,'',url);
  }
  function showCities(){
   const {rows}=result;
   if(!rows.some(r=>r.city===city))city='';
   drawMap(rows,city,next=>{
    const active=document.activeElement?.dataset.city;
    city=next;showCities();share();
    if(active!==undefined)[...get('net-map').querySelectorAll('button')].find(b=>b.dataset.city===active)?.focus({preventScroll:true});
   });
   const visible=rows.filter(r=>!city||r.city===city);
   const max=Math.max(1,...rows.flatMap(r=>[...r.a.members,...r.b.members].map(m=>m[3])));
   get('net-heading').textContent=(city||'All cities')+' · '+visible.length+' exchange'+(visible.length===1?'':'s');
   get('net-results').replaceChildren(...visible.map(r=>exchangeCard(r,from.value,to.value,max)));
  }
  function render(){
   const a=editions.get(from.value),b=editions.get(to.value);
   result=footprint(a,b,selection);
   const found=result.rows.length>0;
   const answer=get('net-answer');
   answer.hidden=!found;
   if(found){
    const name=selection.size===1?matches.find(n=>selection.has(n.asn)).name:count(selection.size,'ASN');
    const summary=result.b.count?count(result.b.count,'exchange')+' · '+speed(result.b)+(result.b.gbps==null?'':' in listed ports'):'No listing';
    const places=[...new Set(result.rows.filter(row=>row.b.members.length).map(row=>row.city))];
    answer.replaceChildren(node('strong',name),node('span',summary+' · '+day(to.value)));
    if(places.length)answer.append(node('small',places.join(' · ')));
   }
   get('net-status').textContent=!search.value.trim()?'Type part of a network name, enter an ASN or choose an example.':
    !matches.length?'No name or ASN matches in this archive. Try a shorter name or a different spelling.':
    !selection.size?(matches.length>pageSize?fmt(matches.length)+' matches. Keep typing or select the ASNs to include.':'Select at least one ASN to compare.'):
    !found?'No selected ASN appears on either date. Try dates within the listing ranges below.':
    count(selection.size,'ASN')+' selected. Comparing '+day(from.value)+' with '+day(to.value)+'.';
   get('net-identity').replaceChildren(...identity(selection));
   const recover=get('net-recover');
   recover.hidden=true;
   if(selection.size){
    const {widest,lastSeen}=spread(editions,selection);
    const visibleCities=side=>new Set(result.rows.filter(r=>r[side].members.length&&r.city!=='City unlisted').map(r=>r.city)).size;
    const suggested=widest.cities>Math.max(1,visibleCities('a'),visibleCities('b'))?widest:!found?lastSeen:null;
    if(suggested){
     recover.hidden=false;
     recover.textContent='Compare '+count(suggested.count,'exchange')+' on '+day(suggested.date)+' with the latest snapshot';
     recover.onclick=()=>{
      from.value=suggested.date;to.value=dates.at(-1);city='';render();jumpTo('net-map');
     };
    }
   }
   get('net-jumps').hidden=get('net-overview').hidden=get('net-body').hidden=!found;
   drawHistory(editions,selection,to.value,{day,safe,compare:(start,end)=>{
    from.value=start;to.value=end;city='';render();jumpTo('net-overview');
   }});
   if(found){
    summary(result,from.value,to.value);
    get('net-fees').replaceChildren(networkSubtotal(result.rows,to.value),button('Change network ↑',()=>jumpTo('net-search')));
    showCities();
    get('net-coverage').textContent='The archive covers '+a.size+' exchanges on the earlier date and '+b.size+' on the later date. Totals add known interface speeds across matching listings. A missing listing can reflect a change in coverage. A listing alone cannot confirm traffic, a physical connection, a particular peering partner or all of a network’s Canadian capacity.';
    const context=spectrumContext(selection);
    get('net-context').replaceChildren(...(context?[context]:[]));
    get('net-sources').replaceChildren('CAIDA PeeringDB archives (large JSON files) · ',link(day(from.value),archiveUrl(from.value)),' · ',link(day(to.value),archiveUrl(to.value)));
   }else city='';
   share();
  }
  function selectMatches(preset='',specified=null,typing=false){
   const alias=aliases.get(search.value.trim().toLowerCase());
   get('net-alias').hidden=!alias;
   get('net-alias').textContent=alias?'Including listings for '+alias+'. Check the ASN names below. These listings cover whole networks and cannot isolate traffic for one app.':'';
   matches=matching(entries,search.value);
   // A single letter can match hundreds of unrelated networks. Wait for an
   // explicit choice before drawing their listings, without changing old links.
   if(typing&&matches.length>pageSize)specified=new Set();
   selection=specified===null?presetSelection(matches,preset||search.value.trim()):new Set(matches.filter(m=>specified.has(m.asn)).map(m=>m.asn));
   get('net-selection').hidden=!matches.length;
   const boxes=get('net-asns');
   function choose(asns){
    selection=asns;
    for(const box of boxes.querySelectorAll('input'))box.checked=asns.has(Number(box.value));
    city='';render();
   }
   function choice(m){
    const label=node('label'),check=node('input'),copy=node('span');
    check.type='checkbox';check.value=m.asn;check.checked=selection.has(m.asn);
    check.onchange=()=>{if(check.checked)selection.add(m.asn);else selection.delete(m.asn);city='';render()};
    copy.append(node('strong',m.name+' · AS'+m.asn));
    const aliases=[...m.names].filter(n=>n!==m.name);
    if(aliases.length)copy.append(node('small','Also listed as '+aliases.join(', ')));
    copy.append(node('small','First and last seen · '+day(m.first)+' – '+day(m.last)));
    label.append(check,copy);
    const item=node('div',null,'net-choice');
    item.append(label);
    if(matches.length>1){
     const only=button('Only',()=>choose(new Set([m.asn])));
     only.setAttribute('aria-label','Select only AS'+m.asn);
     item.append(only);
    }
    return item;
   }
   const expand=get('net-expand');
   function appendPage(){
    const start=boxes.children.length;
    boxes.append(...matches.slice(start,start+pageSize).map(choice));
    const left=matches.length-boxes.children.length;
    expand.hidden=!left;
    expand.textContent='Show '+Math.min(left,pageSize)+' more matches ('+fmt(left)+' left)';
    if(start)boxes.children[start].querySelector('input').focus();
   }
   boxes.replaceChildren();
   expand.onclick=appendPage;
   appendPage();
   const bulk=get('net-all');
   bulk.hidden=matches.length<2;
   bulk.replaceChildren(button('Select all '+fmt(matches.length),()=>choose(new Set(matches.map(m=>m.asn)))),button('Clear selection',()=>choose(new Set())));
   boxes.scrollTop=0;
   for(const b of panel.querySelectorAll('#net-picks button,#net-more button'))press(b,b.dataset.name.toLowerCase()===search.value.trim().toLowerCase());
   render();
  }
  get('net-schedules').replaceChildren(scheduleLabel,' ',link('See the fee guide and Meta example','./port-fees/'));
  for(const jump of panel.querySelectorAll('[data-target]'))jump.onclick=()=>{
   if(jump.dataset.target==='net-fees')get('net-costs').open=true;
   jumpTo(jump.dataset.target);
  };
  function addPick(parent,name,historicalDate=''){
   const pick=button(name,()=>{
    if(historicalDate){from.value=historicalDate;to.value=dates.at(-1)}
    search.value=name;city='';selectMatches(name);
    if(parent!==get('net-picks')){
     get('net-more').open=false;
     get('net-more').querySelector('summary').focus({preventScroll:true});
     get('net-status').scrollIntoView({block:'nearest'});
    }
   });
   pick.dataset.name=name;
   parent.append(pick);
   return pick;
  }
  for(const name of featured)addPick(get('net-picks'),name);
  const more=get('net-more'),{recent,earlier}=cityPicks(editions,entries);
  function cityGroup(label,items,historical){
   if(!items.length)return;
   const row=node('div',null,'net-presets');
   for(const item of items){
    const pick=addPick(row,item.name,historical?item.date:'');
    pick.className='net-city-pick';
    pick.append(' ',node('small',(historical?day(item.date)+' · ':'')+count(item.count,'exchange')));
   }
   more.append(node('h3',label),row);
  }
  more.append(node('p','Counts show distinct exchanges on '+day(dates.at(-1))+'. These networks span at least two cities. Pick one to compare your selected dates. Other names, including Toronto-only listings, still work in search.','net-guide'));
  cityGroup('Three or more exchanges',recent.filter(item=>item.count>=3),false);
  cityGroup('Two exchanges',recent.filter(item=>item.count===2),false);
  cityGroup('Earlier maps · compare the date shown with the latest snapshot',earlier,true);
  for(const [label,names] of groups){
   const row=node('div',null,'net-presets');
   for(const name of names)addPick(row,name);
   get('net-more').append(node('h3',label),row);
  }
  search.oninput=()=>{city='';selectMatches('',null,true)};
  from.onchange=()=>{if(from.value>to.value)to.value=from.value;render()};
  to.onchange=()=>{if(from.value>to.value)from.value=to.value;render()};
  get('net-export').onclick=()=>{
   csv('ix-network-'+from.value+'-'+to.value,columns,exportRows(result.rows,from.value,to.value).map(r=>r.map(safe)));
  };
  selectMatches(search.value.trim().toLowerCase()==='meta'?'Meta':'',initial.has('asns')?new Set(initial.get('asns').split(',').map(Number)):null);
  panel.scrollIntoView();
 }
 open();
 window.addEventListener('hashchange',open);
}
