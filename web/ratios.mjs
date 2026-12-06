import {get,node,fmt,options,csv,table,initial,link,archiveUrl} from './ui.mjs?v=traffic3';
import {ratios,columns,values} from './ratio-model.mjs';
import {day} from './traffic-model.mjs';

const calendar=new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
const date=d=>calendar.format(new Date(d+'T00:00:00Z'));
const pct=n=>n.toFixed(1)+'%';
const rate=n=>fmt(n)+' Gbps';
const put=(id,text)=>get(id).textContent=text;
const mint='#73efd3',amber='#ffc275',white='#f5f9ff';
function svg(tag,attrs,text){
 const el=document.createElementNS('http://www.w3.org/2000/svg',tag);
 for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);
 if(text)el.textContent=text;
 return el;
}
function plotChart(rows,selected,half,pick){
 const plot=get('ratio-plot'),width=plot.clientWidth;
 if(!width||!rows.length)return;
 const left=45,right=width-14,top=17,bottom=202;
 const max=Math.max(1,...rows.map(r=>(r.percent??0)*(half?2:1)));
 const step=Math.max(5,Math.ceil(max/20)*5),limit=step*4;
 const first=day(rows[0].date),last=day(rows.at(-1).date);
 const x=r=>first===last?(left+right)/2:left+(right-left)*(day(r.date)-first)/(last-first);
 const y=n=>bottom-(bottom-top)*n/limit;
 const layers=[];
 for(let v=0;v<=limit;v+=step){
  layers.push(svg('line',{x1:left,x2:right,y1:y(v),y2:y(v),stroke:'#405171'}),
   svg('text',{x:left-7,y:y(v)+4,'text-anchor':'end',fill:white},v+'%'));
 }
 const tick=(r,anchor)=>svg('text',{x:x(r),y:228,'text-anchor':anchor,fill:white},date(r.date));
 if(first===last)layers.push(tick(rows[0],'middle'));
 else{
  layers.push(tick(rows[0],'start'),tick(rows.at(-1),'end'));
  if(width>510&&last-first>730){
   let prev=left+75;
   for(let year=Number(rows[0].date.slice(0,4))+1;year<=Number(rows.at(-1).date.slice(0,4));year++){
    const px=x({date:year+'-01-01'});
    if(px-prev>=66&&right-px>110){
     layers.push(svg('text',{x:px,y:228,'text-anchor':'middle',fill:'#b8cce5'},String(year)));
     prev=px;
    }
   }
  }
 }
 layers.push(svg('line',{x1:x(selected),x2:x(selected),y1:top,y2:bottom,stroke:white,opacity:.75}));
 for(const factor of half?[2,1]:[1]){
  const colour=factor===1?mint:amber;
  let path='',line=false;
  for(const r of rows){
   if(r.percent==null){line=false;continue}
   path+=(line?'L':'M')+x(r)+' '+y(factor*r.percent);
   line=true;
  }
  layers.push(svg('path',{d:path,stroke:colour,'stroke-width':2.4,'stroke-dasharray':factor===1?'none':'7 5',fill:'none'}));
  for(const r of rows)if(r.percent!=null)
   layers.push(svg('circle',{cx:x(r),cy:y(factor*r.percent),r:4,fill:r.age===0?colour:'#111934',stroke:colour,'stroke-width':2}));
  if(selected.percent!=null){
   const px=x(selected),py=y(factor*selected.percent);
   layers.push(svg('circle',{cx:px,cy:py,r:8,fill:'none',stroke:white,'stroke-width':2}));
   const rightSide=px<(left+right)/2;
   layers.push(svg('text',{x:px+(rightSide?13:-13),y:py<28?py+24:py-13,
    'text-anchor':rightSide?'start':'end',fill:colour,'font-weight':750,
    stroke:'#111934','stroke-width':5,'paint-order':'stroke'},pct(factor*selected.percent)));
  }
 }
 plot.replaceChildren(...layers);
 plot.onclick=e=>{
  const px=e.clientX-plot.getBoundingClientRect().left;
  pick(rows.reduce((best,r)=>Math.abs(x(r)-px)<Math.abs(x(best)-px)?r:best));
 };
}
function change(a,b){
 if(!a||a===b||a.percent==null||b.percent==null)return '';
 const diff=b.percent-a.percent;
 const direction=diff>0?'rose':diff<0?'fell':'held steady';
 const amount=Math.abs(diff)<.05&&diff!==0?'less than 0.1':Math.abs(diff).toFixed(1);
 const delta=diff?' by '+amount+' percentage points':'';
 const reason=a.peak===b.peak&&a.gbps!==b.gbps?' The record stayed the same while listed speeds '+(b.gbps>a.gbps?'increased.':'decreased.'):
  b.peak>a.peak&&diff<0?' The record rose, but listed speeds grew faster.':'';
 return 'Since '+date(a.date)+', the ratio '+direction+delta+'.'+reason;
}
function reading(row,previous,half){
 const box=get('ratio-reading');
 box.replaceChildren();
 const stat=(title,value,detail,cls)=>{
  const card=node('div',null,cls);
  card.append(node('span',title),node('strong',value),node('small',detail));
  box.append(card);
 };
 const age=row.age===0?'Same date label':row.age+' day'+(row.age===1?'':'s')+' earlier';
 stat('Standing record',row.peak==null?'Unavailable':rate(row.peak),row.stamp?date(row.stamp)+' · '+age:'No verified record for this date');
 stat('Listed port speeds',row.gbps==null?'Unknown':rate(row.gbps),date(row.date)+' · '+row.missing+' of '+row.ports+' rates missing');
 stat('Record ÷ listed speeds',row.percent==null?'Unavailable':pct(row.percent),'Based on known speeds','ratio-base');
 if(half)stat('Half-speed scenario',row.percent==null?'Unavailable':pct(row.percent*2),row.gbps==null?'No denominator':'Assumed denominator · '+rate(row.gbps/2),'ratio-model');
 put('ratio-change',change(previous,row));
}
let observer,firstLoad=true;
export function drawRatios(file,snapshots,from,to,choose){
 const panel=get('ratios'),same=get('ratio-same'),half=get('ratio-half');
 const all=ratios(snapshots,file.records,file.checked,from,to);
 const dates=snapshots.map(([d])=>[d,date(d)]);
 panel.hidden=false;
 options('ratio-from',dates,from);options('ratio-to',dates,to);
 const setRange=(a,b)=>{
  if(a===from&&b===to)render(b);
  else choose(a,b);
  get('ratio-title').focus();
 };
 get('ratio-from').onchange=e=>setRange(e.target.value,e.target.value>to?e.target.value:to);
 get('ratio-to').onchange=e=>setRange(e.target.value<from?e.target.value:from,e.target.value);
 const [start,end]=[dates[0][0],dates.at(-1)[0]];
 get('ratio-all').disabled=from===start&&to===end;
 get('ratio-all').onclick=()=>setRange(start,end);
 const example=get('ratio-example');
 example.hidden=!['2026-10-04','2026-11-11'].every(d=>dates.some(([s])=>s===d));
 example.onclick=()=>{same.checked=false;setRange('2026-10-04','2026-11-11')};
 if(firstLoad){
  half.checked=initial.get('half')==='1';
  same.checked=initial.get('sameDay')==='1';
 }
 let selected,rows=[];
 function share(){
  const url=new URL(location.href);
  url.search=new URLSearchParams({exchange:'24',from,to});
  if(selected)url.searchParams.set('snapshot',selected.date);
  if(half.checked)url.searchParams.set('half','1');
  if(same.checked)url.searchParams.set('sameDay','1');
  url.hash='ratios';
  get('ratio-share').href=url.href;
  if(location.hash==='#ratios'){
   const current=new URL(location.href);
   for(const key of ['from','to','snapshot','half','sameDay']){
    if(url.searchParams.has(key))current.searchParams.set(key,url.searchParams.get(key));
    else current.searchParams.delete(key);
   }
   history.replaceState(null,'',current);
  }
 }
 const redraw=()=>plotChart(rows,selected,half.checked,pick);
 function pick(row){
  selected=row;
  const i=rows.indexOf(row);
  get('ratio-date').value=row.date;
  get('ratio-prev').disabled=i===0;
  get('ratio-next').disabled=i===rows.length-1;
  get('ratio-prev').onclick=()=>pick(rows[i-1]);
  get('ratio-next').onclick=()=>pick(rows[i+1]);
  reading(row,rows[i-1],half.checked);
  get('ratio-archive').href=archiveUrl(row.date);
  redraw();share();
 }
 function render(preferred){
  rows=same.checked?all.filter(r=>r.age===0):all;
  const valid=rows.filter(r=>r.percent!=null);
  const a=valid[0],b=valid.at(-1);
  const count=all.filter(r=>r.age===0).length;
  const summary=valid.length>1?date(a.date)+' to '+date(b.date)+' · '+pct(a.percent)+' → '+pct(b.percent)+' across '+valid.length+' comparable snapshots. ':'';
  put('ratio-summary',summary+count+' of '+all.length+' snapshot dates match a new record.');
  get('ratio-assumption').hidden=get('ratio-key-half').hidden=!half.checked;
  get('ratio-interactive').hidden=get('ratio-archive').hidden=!rows.length;
  get('ratio-empty').hidden=!!rows.length;
  put('ratio-empty',same.checked?'No snapshot coincides with a new record in this range. Widen the dates or include earlier records.':'No TorIX snapshots in this range.');
  get('ratio-export').disabled=!rows.length;
  put('ratio-table-title','View snapshot values ('+rows.length+')');
  table('ratio-table',columns,rows.map(r=>values(r).map(v=>v??'Unavailable')));
  if(!rows.length){selected=null;share();return}
  options('ratio-date',rows.map(r=>[r.date,date(r.date)]),preferred);
  pick(rows.find(r=>r.date===preferred)??rows.at(-1));
 }
 get('ratio-date').onchange=e=>pick(rows.find(r=>r.date===e.target.value));
 same.onchange=half.onchange=()=>render(selected?.date);
 get('ratio-export').onclick=()=>csv('torix-record-ratios-'+from+'-'+to,columns,rows.map(values));
 const source=get('ratio-source');
 source.replaceChildren(link('TorIX milestones',file.source),' · '+(file.checked?'Table checked '+date(file.checked):'Check date unavailable')+' · ',
  link('PeeringDB snapshots via CAIDA','https://www.caida.org/catalog/datasets/peeringdb/'),file.warning?' · '+file.warning:'');
 render(firstLoad?initial.get('snapshot'):null);
 observer?.disconnect();
 observer=new ResizeObserver(()=>{if(rows.length)redraw()});
 observer.observe(get('ratio-plot'));
 if(firstLoad&&location.hash==='#ratios')panel.scrollIntoView();
 firstLoad=false;
}
