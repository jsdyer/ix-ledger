import {node,fmt,link,archiveUrl} from './ui.mjs?v=traffic3';

export function observations(editions,key,asn,from,to){
 const points=[];
 for(const [date,exchanges] of editions){
  if(date<from||date>to)continue;
  const members=exchanges.get(key)?.members;
  const m=members?.find(row=>row[0]===Number(asn));
  const total=members?.reduce((s,r)=>s+r[3],0);
  const speed=m?.[3]?m[3]/1000:null;
  points.push({date,speed,missing:m?.[4],ports:m?.[2],share:speed&&total?100*m[3]/total:null,
   label:!members?'Exchange missing':!m?'No listing':!speed?'Speed unknown':fmt(speed)+' Gbps'+(m[4]?' + unknown':'')});
 }
 return points;
}
export function showMemberHistory(box,editions,key,asn,from,to){
 const rows=observations(editions,key,asn,from,to);
 const a=rows[0],b=rows.at(-1);
 box.replaceChildren();
 if(!a)return;
 const changes=rows.filter((r,i)=>!i||i===rows.length-1||r.label!==rows[i-1].label||r.ports!==rows[i-1].ports||r.missing!==rows[i-1].missing);
 const max=Math.max(1,...rows.map(r=>r.speed||0));
 const wrap=node('div',null,'member-history');
 wrap.append(node('h3','What changed for AS'+asn+' here?'));
 if(a!==b&&a.speed&&b.speed&&!a.missing&&!b.missing){
  const delta=b.speed-a.speed;
  const multiple=b.speed/a.speed;
  wrap.append(node('p',delta===0?'The listed speed was the same at both ends of this comparison.':
   fmt(Math.abs(delta))+' Gbps '+(delta>0?'more':'less')+' than on '+a.date+' ('+fmt(multiple)+'× the earlier speed).'));
 }
 wrap.append(node('p','First and last observations plus changes in between. Dates show when a listing was seen. The actual change could have happened earlier.','fine'));
 const list=node('ol');
 for(const r of changes){
  const item=node('li'),track=node('span',null,'member-track'),fill=node('i');
  fill.style.width=(100*(r.speed||0)/max)+'%';
  track.append(fill);
  const pct=r.share==null?'':(r.share<0.01?'<0.01':r.share.toFixed(2))+'% of known speeds';
  item.append(link(r.date,archiveUrl(r.date)),node('strong',r.label),track,node('span',pct,'fine'));
  list.append(item);
 }
 wrap.append(list,node('p','Bars compare this network’s reported speeds. Percentages use all known speeds at this exchange on each date. Select a date for the large source file.','fine'),
  link('Map AS'+asn+' across Canada →','?'+new URLSearchParams({network:'AS'+asn,from,to})+'#network'));
 box.append(wrap);
}
