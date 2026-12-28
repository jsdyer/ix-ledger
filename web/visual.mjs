import {get,node,fmt,portTotal,link} from './ui.mjs?v=traffic3';
import {membershipFlow,listedRate} from './model.mjs?v=flow1';

const plural=(n,word)=>fmt(n)+' '+word+(n===1?'':'s');
const rateText=r=>r.gbps===null?'Unreported':fmt(r.gbps)+' Gbps'+(r.missing?' + unreported':'');
const rateNote=r=>plural(r.ports,'interface')+(r.missing?', '+fmt(r.missing)+' without a rate':'');
const svgNode=(tag,attrs={})=>{
 const el=document.createElementNS('http://www.w3.org/2000/svg',tag);
 for(const [name,value] of Object.entries(attrs))el.setAttribute(name,value);
 return el;
};

function bandChart(flow,names){
 const svg=svgNode('svg',{viewBox:'0 0 600 104',preserveAspectRatio:'none','aria-hidden':'true'});
 for(const {kind,left,right,size} of flow.bands){
  // The two short bands curve inwards to a free end. Only the height
  // at the dated edge encodes a count.
  const l=left+2,r=right+2;
  let d=`M0 ${l} C260 ${l} 340 ${r} 600 ${r} v${size} C340 ${r+size} 260 ${l+size} 0 ${l+size} Z`;
  if(kind==='added')d=`M600 ${r} H326 Q440 ${r+size} 600 ${r+size} Z`;
  if(kind==='removed')d=`M0 ${l} Q144 ${l} 274 ${r+size} Q144 ${l+size} 0 ${l+size} Z`;
  const path=svgNode('path',{d,'data-kind':kind});
  const title=svgNode('title');
  title.textContent=names[kind]+' · '+fmt(flow.counts[kind]);
  path.append(title);
  path.addEventListener('click',()=>get('groups').querySelector('[data-kind="'+kind+'"]').click());
  svg.append(path);
 }
 return svg;
}

export function drawComparison(a,b,from,to,rows,selected,names){
 const flow=membershipFlow(a,b,rows);
 const end=(date,x)=>{
  const p=node('div');
  p.append(node('time',date),node('strong',x?plural(x.members.length,'network'):'No record'));
  return p;
 };
 get('stats').replaceChildren(end(from,a),end(to,b));
 let summary;
 if(!flow){
  const missing=[...new Set([!a&&from,!b&&to].filter(Boolean))];
  summary='This exchange is missing from '+missing.join(' and ')+'. Choose two dates with records to see changes.';
 }else if(from===to){
  summary='Both dates are the same. Pick a different snapshot to compare changes.';
 }else{
  const net=flow.net===0?'No net change':fmt(Math.abs(flow.net))+(flow.net>0?' more':' fewer')+(Math.abs(flow.net)===1?' network':' networks')+' in the later list';
  summary=net+'. '+plural(flow.shared,'network')+' appeared on both dates. ';
  summary+=flow.counts.changed?plural(flow.counts.changed,'shared listing')+' changed in interface count or reported speed.':'No shared listing changed in interface count or reported speed.';
 }
 get('coverage').textContent=summary;
 const show=!!flow&&from!==to&&rows.length>0;
 for(const id of ['flow','groups','hint'])get(id).hidden=!show;
 const drawing=get('flow');
 drawing.replaceChildren(...(show?[bandChart(flow,names)]:[]));
 if(show){
  drawing.querySelector('path[data-kind="'+selected+'"]')?.classList.add('selected');
  for(const {kind,left,right,size} of flow.bands){
   if(size<11)continue;
   const label=node('span',fmt(flow.counts[kind])+' · '+names[kind],'band-label');
   const y=kind==='added'?right:kind==='removed'?left:(left+right)/2;
   label.dataset.kind=kind;
   label.style.top=(100*(2+y+size/2)/104)+'%';
   label.setAttribute('aria-hidden','true');
   drawing.append(label);
  }
 }
 for(const button of get('groups').querySelectorAll('button')){
  const k=button.dataset.kind;
  button.querySelector('b').textContent=flow?fmt(flow.counts[k]):'—';
  button.setAttribute('aria-pressed',String(selected===k));
 }
 const totals=[a,b].map(x=>{
  if(!x)return 'No record';
  const r=listedRate(x.members);
  if(x.id!==24||r.gbps===null)return rateText(r);
  return portTotal(r.gbps)+(r.missing?' + unreported':'');
 });
 get('capacity').textContent='Reported interface capacity across the exchange · '+totals.join(' → ')+'.';
}

function speedCell(member,max,when,observed){
 const box=node('div',null,'speed');
 box.append(node('span',when,'when'));
 if(!member){box.append(observed?'No listing':'Exchange missing');return box}
 const r=listedRate([member]);
 box.append(node('strong',rateText(r)));
 if(r.gbps!==null){
  const track=node('div',null,'track'),fill=node('i',null,'fill');
  fill.style.width=(100*r.gbps/max)+'%';
  track.append(fill);box.append(track);
 }
 box.append(node('small',rateNote(r)));
 return box;
}

export function networkFields(rows,from,to,names,a,b,key,priceTarget){
 const max=Math.max(1,...rows.flatMap(r=>[r.old?.[3]||0,r.now?.[3]||0]))/1000;
 return rows.map(r=>{
  const network=node('div',r.name,'network');
  network.append(node('small','AS'+r.asn));
  const links=node('div',null,'member-links');
  const map=link('Map network','?'+new URLSearchParams({network:'AS'+r.asn,from,to})+'#network');
  map.setAttribute('aria-label','Map AS'+r.asn+' across Canada');
  links.append(map);
  if(priceTarget){
   const fees=link('Port fees','?'+new URLSearchParams({exchange:key,from,to,priceAsn:r.asn})+'#'+priceTarget);
   fees.setAttribute('aria-label','Compare port fees for AS'+r.asn);
   links.append(fees);
  }
  network.append(links);
  if(from===to)return [network,speedCell(r.now,max,to,b)];
  const status=node('span',names[r.change],'status');
  status.dataset.kind=r.change;
  return [network,status,speedCell(r.old,max,from,a),speedCell(r.now,max,to,b)];
 });
}
