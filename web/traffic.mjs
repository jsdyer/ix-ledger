import {get,node,fmt,data,link,portTotal} from './ui.mjs?v=localdates';
import {listedRate} from './model.mjs?v=flow1';
import {drawRatios} from './ratios.mjs';
import {day,iso,asOf,interval,milestones,around,biggest,lookupMilestone} from './traffic-model.mjs?v=localdates';

const dateFmt=new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
const date=d=>dateFmt.format(new Date(d+'T00:00:00Z'));
const rate=n=>n==null?'Unknown':fmt(n)+' Gbps';
const pct=n=>fmt(Math.round(n*10)/10)+'%';
const put=(id,text)=>get(id).textContent=text;
const source='https://www.torix.ca/traffic-statistics/';
let pending,selection=0,previous='';
function svg(tag,attrs){
 const el=document.createElementNS('http://www.w3.org/2000/svg',tag);
 for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);
 return el;
}
function facts(d,peak,exchange,checked){
 const card=node('div',null,'tx-card');
 const label=peak?'Milestone reached '+date(peak[0]):'No earlier milestone available';
 card.append(node('b',date(d)),node('strong',peak?rate(peak[1]):'Unknown'),node('small',label));
 if(checked&&d>checked)card.append(node('small','Traffic checked only through '+date(checked)));
 if(exchange){
  const r=listedRate(exchange.members);
  card.append(node('span',fmt(exchange.members.length)+' listed networks'),
    node('span',portTotal(r.gbps)+' in listed port speeds'+(r.missing?' ('+r.missing+(r.missing===1?' rate':' rates')+' missing)':'')));
 }else card.append(node('span','No TorIX directory entry'));
 return card;
}
function explain(result,a,b,rows,from,to,checked){
 const {first,last,changes,delta}=result;
 if(from===to)return 'One snapshot is selected. Choose two dates to compare the record and the network listings.';
 let story;
 if(delta===null)story='There is no published baseline for this comparison.';
 else if(delta===0)story='The table shows no higher record between these dates. Traffic could still have varied throughout the period.';
 else story='The published record rose by '+rate(delta)+' ('+pct(delta/first[1]*100)+')'+(changes.length===1?' on '+date(last[0]):' across '+changes.length+' record days')+'.';
 if(checked&&to>checked)story+=' The traffic check ends before the later snapshot.';
 if(a&&b){
  const n=b.members.length-a.members.length;
  if(n)story+=' The directory listed '+fmt(Math.abs(n))+(n>0?' more':' fewer')+' network'+(Math.abs(n)===1?'':'s')+' overall.';
  const count=k=>rows.filter(r=>r.change===k).length;
  const added=count('added'),removed=count('removed'),changed=count('changed');
  story+=added||removed||changed?' Of the listings, '+added+' appeared, '+removed+' disappeared and '+changed+' changed connection details.':' All '+fmt(a.members.length)+' networks had the same listed connection details on both dates.';
 }
 return story;
}

// The staircase carries a record forward. Orange ticks are independent
// directory observations. Never interpolate membership between snapshots.
function timeline(records,snapshots,start,end,focus,compareDates){
 const plot=get('tx-plot'),slider=get('tx-day');
 const events=milestones(records,snapshots,start,end);
 const {first,changes}=interval(records,start,end);
 const points=[...(first?[[start,first[1]]]:[]),...changes];
 const lo=points[0]?.[1]??0,hi=points.at(-1)?.[1]??0;
 const zoom=get('tx-zoom');
 zoom.disabled=lo===hi;
 if(zoom.disabled)zoom.checked=false;
 const floor=zoom.checked?lo:0;
 const span=day(end)-day(start);
 // Give the final calendar day its own visible step in short comparisons.
 const x=d=>1000*(day(d)-day(start)+.5)/(span+1);
 const edge=d=>x(d)-500/(span+1);
 const y=v=>160-137*(v-floor)/Math.max(1,hi-floor);
 const layers=[];
 if(points.length){
  let path='M'+edge(points[0][0])+' '+y(points[0][1]);
  for(const [d,v] of points.slice(1))path+=' H'+edge(d)+' V'+y(v);
  path+=' H1000';
  layers.push(svg('path',{d:path+' V160 H'+edge(points[0][0])+' Z',fill:'#164952'}),
    svg('path',{d:path,fill:'none',stroke:'#65f1d0','stroke-width':3,'vector-effect':'non-scaling-stroke'}));
 }
 for(const [d] of snapshots)if(d>=start&&d<=end)
  layers.push(svg('path',{d:'M'+x(d)+' 172v14',stroke:'#ffb167','stroke-width':4,'vector-effect':'non-scaling-stroke'}));
 const cursor=svg('path',{stroke:'#fff','stroke-width':1.6,'vector-effect':'non-scaling-stroke'});
 plot.replaceChildren(...layers,cursor);
 put('tx-high',rate(hi));put('tx-low',rate(floor));
 put('tx-start',date(start));put('tx-end',date(end));
 // Align the thumb with the middle of each calendar day, even in a short week.
 slider.style.setProperty('--inset',span?50/(span+1)+'%':'0%');
 slider.min=day(start);slider.max=day(end);slider.disabled=!span;
 function seek(d){
  slider.value=day(d);
  const peak=asOf(records,d),snapshot=asOf(snapshots,d);
  cursor.setAttribute('d','M'+x(d)+' 0v190');
  const mark=get('tx-mark');
  mark.hidden=!peak;
  if(peak){mark.style.left=x(d)/10+'%';mark.style.top=y(peak[1])/1.9+'%'}
  put('tx-when',date(d));
  const record=peak?rate(peak[1])+' · set '+date(peak[0]):'No earlier record';
  const listing=snapshot?fmt(snapshot[1].members.length)+' networks · '+date(snapshot[0]):'No earlier snapshot';
  const pair=around(snapshots,d),compare=get('tx-around');
  compare.hidden=!pair;
  if(pair){
   compare.textContent='Compare networks from '+date(pair[0])+' to '+date(pair[1]);
   compare.disabled=pair[0]===get('from').value&&pair[1]===get('to').value;
   compare.onclick=()=>compareDates(...pair);
  }
  put('tx-context',pair?(compare.disabled?'These snapshots already bracket the selected day.':'Inspect the two directory snapshots around this day.'):'There are no directory snapshots on both sides of this day.');
  put('tx-record',record);put('tx-listing',listing);
  slider.setAttribute('aria-valuetext',date(d)+'. Record '+record+'. Directory '+listing);
  const prev=events.findLast(t=>t<d),next=events.find(t=>t>d);
  for(const [id,target] of [['tx-prev',prev],['tx-next',next]]){
   get(id).disabled=!target;get(id).onclick=()=>{if(target)seek(target)};
  }
 }
 slider.oninput=()=>seek(iso(+slider.value));
 plot.onclick=e=>{
  const r=plot.getBoundingClientRect();
  const f=Math.min(1,Math.max(0,(e.clientX-r.left)/r.width));
  seek(iso(day(start)+Math.min(span,Math.floor((span+1)*f))));
 };
 const jump=biggest(records,start,end),button=get('tx-biggest');
 button.hidden=!jump;
 if(jump){
  button.textContent='Largest record increase · +'+rate(jump.rise)+' on '+date(jump.date);
  button.onclick=()=>seek(jump.date);
 }
 seek(focus);
}
const entry=new URL(location.href);
let openLookup=entry.hash==='#milestone'&&entry.searchParams.get('exchange')==='24';
function milestoneFinder({bands,verification},from,to,redraw){
 const section=get('milestone'),field=get('tx-gbps'),jump=get('tx-locate'),perma=get('tx-permalink');
 section.hidden=!bands?.length||!verification;
 if(section.hidden)return;
 const max=bands.at(-1)[0],{through,received,days}=verification;
 const preset=Number(entry.searchParams.get('gbps'));
 if(!field.max)field.value=lookupMilestone(bands,preset)?preset:1344;
 field.max=max;
 put('tx-limit','1 to '+fmt(max)+' Gbps · full history');
 put('tx-audit','All '+fmt(through)+' dates in the TorIX export received '+date(received)+' matched the public table, covering '+fmt(days)+' distinct days.');
 const picks=get('tx-picks');
 picks.replaceChildren();
 for(const n of new Set([1000,1093,1344,2000,max])){
  const button=node('button',fmt(n));
  button.type='button';
  button.setAttribute('aria-label',rate(n));
  button.onclick=()=>{field.value=n;show()};
  button.value=n;
  picks.append(button);
 }
 function show(){
  const n=field.valueAsNumber;
  const hit=lookupMilestone(bands,n);
  for(const button of picks.children)button.setAttribute('aria-pressed',String(+button.value===n));
  field.setAttribute('aria-invalid',String(!hit));
  perma.hidden=!hit;
  jump.hidden=!hit||hit.stamp>to;
  for(const id of ['tx-row','tx-range','tx-note'])put(id,'');
  if(!hit){
   put('tx-found','Enter a whole number from 1 to '+fmt(max)+'.');
   return;
  }
  const {stamp,label,ranges,count}=hit;
  put('tx-found',rate(n)+' · '+date(stamp));
  put('tx-row','Table label '+label+' · '+(n<=through?'Date confirmed':'Public table only'));
  const spans=ranges.map(([a,b])=>a===b?fmt(b):fmt(a)+'–'+fmt(b)).join(' and ');
  put('tx-range',count===1?'Only one threshold is listed for this day.':fmt(count)+' thresholds share this day, covering '+spans+' Gbps.');
  if(['2020-11-09','2020-11-10'].includes(stamp))
   put('tx-note','Both sources date 1,093 Gbps to 10 November 2020 and 1,094 Gbps to 9 November. The lookup preserves both dates.');
  const url=new URL(location.href);
  url.search=new URLSearchParams({exchange:'24',gbps:n});
  url.hash='milestone';
  perma.href=url.href;
  if(openLookup||location.hash==='#milestone'){
   const current=new URL(location.href);
   current.searchParams.set('gbps',n);
   current.hash='milestone';
   history.replaceState(null,'',current);
  }
  if(stamp>to)put('tx-note',[get('tx-note').textContent,'Choose a later end date to see this milestone on the chart.'].filter(Boolean).join(' '));
  jump.onclick=()=>{
   if(stamp<from)get('tx-full').checked=true;
   redraw(stamp);
   get('tx-day').focus();
  };
 }
 field.oninput=show;
 show();
 if(openLookup){openLookup=false;section.scrollIntoView()}
}
export async function traffic(key,from,to,a,b,rows,editions,choose){
 const panel=get('traffic'),signature=[key,from,to].join('/');
 if(previous===signature)return;
 previous=signature;
 const token=++selection;
 panel.hidden=key!==24;
 get('traffic-jump').hidden=panel.hidden;
 get('ratio-jump').hidden=true;
 if(panel.hidden)get('ratios').hidden=true;
 if(panel.hidden)return;
 let file;
 try{
  file=await (pending??=data('torix'));
  if(!file.records?.length)throw Error('Empty traffic history');
 }catch{
  pending=null;
  if(token===selection){get('tx-body').hidden=true;get('ratio-jump').hidden=true;put('tx-status','Traffic history unavailable. The network comparison still works.');}
  return;
 }
 if(token!==selection)return;
 const {records,checked,warning}=file;
 const snapshots=[...editions].filter(([,m])=>m.has(24)).map(([d,m])=>[d,m.get(24)]);
 const result=interval(records,from,to);
 get('tx-body').hidden=false;
 put('tx-status',[warning,checked?'TorIX table checked '+date(checked)+'.':'', 'Latest record in the saved table dated '+date(records.at(-1)[0])+'.'].filter(Boolean).join(' '));
 get('tx-facts').replaceChildren(facts(from,result.first,a,checked),...(from===to?[]:[facts(to,result.last,b,checked)]));
 const exact=get('tx-exact');
 exact.replaceChildren();
 let rounded=false;
 for(const [d,exchange] of (from===to?[[from,a]]:[[from,a],[to,b]])){
  if(!exchange)continue;
  const r=listedRate(exchange.members);
  if(r.gbps!==null&&!Number.isInteger(r.gbps))rounded=true;
  exact.append(node('p',date(d)+' · '+rate(r.gbps)+' · '+fmt(r.missing)+' missing '+(r.missing===1?'rate':'rates')));
 }
 get('tx-precision').hidden=!rounded;
 put('tx-story',explain(result,a,b,rows,from,to,checked));
 const full=get('tx-full');
 full.checked=false;
 get('tx-zoom').checked=false;
 const compareDates=(left,right)=>{choose(left,right);get('tx-heading').focus()};
 const redraw=d=>timeline(records,snapshots,full.checked?records[0][0]:from,to,d,compareDates);
 full.onchange=()=>redraw(to);
 get('tx-zoom').onchange=()=>redraw(iso(+get('tx-day').value));
 full.onchange();
 milestoneFinder(file,from,to,redraw);
 const examples=get('tx-examples');
 examples.replaceChildren();
 for(const [left,right,title] of [['2026-11-11','2026-11-18','One week in November 2026'],[snapshots[0][0],snapshots.at(-1)[0],'First to latest snapshot']]){
  if(!editions.has(left)||!editions.has(right))continue;
  const button=node('button',title);
  const active=left===from&&right===to;
  button.type='button';
  button.setAttribute('aria-pressed',String(active));
  if(active){button.prepend('✓ ');button.setAttribute('aria-disabled','true')}
  else button.onclick=()=>compareDates(left,right);
  examples.append(button);
 }
 get('tx-custom').hidden=!!examples.querySelector('[aria-pressed=true]');
 const list=get('tx-log');
 list.replaceChildren(...result.changes.map(([d,v])=>node('li',date(d)+' · '+rate(v))));
 put('tx-count',result.changes.length+(result.changes.length===1?' new record day':' new record days')+' between snapshots');
 get('tx-log-details').hidden=!result.changes.length;
 const url=new URL(location.href);
 url.search=new URLSearchParams({exchange:'24',from,to});
 url.hash='traffic';
 get('tx-share').href=url.href;
 get('tx-source').replaceChildren(link('TorIX traffic statistics and original table',source));
 drawRatios(file,snapshots,from,to,choose);
 get('ratio-jump').hidden=false;
}
