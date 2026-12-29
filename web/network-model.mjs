import {listedRate} from './model.mjs?v=flow1';

import {aliases,candidates} from './network-presets.mjs?v=fees2';

const fold=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();

// Follow an ASN across spelling and branding changes. A name match does not
// establish common ownership, so retain each ASN and all of its names.
export function directory(editions){
 const entries=new Map();
 for(const [when,exchanges] of editions){
  for(const ix of exchanges.values())for(const [asn,name] of ix.members){
   if(!entries.has(asn))entries.set(asn,{asn,names:new Set(),first:when});
   const item=entries.get(asn);
   item.names.add(name);
   item.name=name;
   item.last=when;
  }
 }
 return [...entries.values()].sort((a,b)=>a.asn-b.asn);
}

// Names stay unchanged after directory() has assembled the snapshots.
// Reuse the folded spellings across keystrokes and the example searches.
const spellings=new WeakMap();
function searchNames(entry){
 if(!spellings.has(entry))spellings.set(entry,Array.from(entry.names,fold));
 return spellings.get(entry);
}
export function matching(entries,query){
 const raw=fold(query.trim());
 const q=fold(aliases.get(raw)||raw);
 if(!q)return [];
 const numeric=q.match(/^(?:as(?:n)?\s*)?(\d+)$/);
 return entries.filter(item=>numeric?item.asn===Number(numeric[1]):
  searchNames(item).some(n=>n.includes(q)||(q!==raw&&n.includes(raw))));
}

export function presetSelection(items,preset){
 // A plain substring search also finds Equinix Metal. Keep every match visible.
 const name=preset?.toLowerCase();
 const exact=name==='shaw'?/\bshaw\b/i:['meta','facebook','instagram'].includes(name)?/\b(meta|facebook)\b/i:null;
 return new Set(items.filter(m=>!exact||[...m.names].some(n=>exact.test(n))).map(m=>m.asn));
}

export function cityName(raw){
 const city=(raw||'').split(',')[0].trim();
 return /^Ottawa\s*\/?\s*Gatineau$/i.test(city)?'Ottawa':city||'City unlisted';
}

function endpoint(ix,selection){
 const members=ix?.members.filter(m=>selection.has(m[0]))||[];
 return {ix,members,...listedRate(members)};
}

export function totals(rows,side){
 const active=rows.filter(r=>r[side].members.length);
 const members=active.flatMap(r=>r[side].members);
 return {count:active.length,asns:new Set(members.map(m=>m[0])).size,...listedRate(members)};
}

export function footprint(earlier,later,selection){
 const rows=[];
 for(const id of new Set([...earlier.keys(),...later.keys()])){
  const a=endpoint(earlier.get(id),selection),b=endpoint(later.get(id),selection);
  if(!a.members.length&&!b.members.length)continue;
  const ix=b.ix||a.ix;
  rows.push({id,name:ix.name,city:cityName(ix.city),a,b});
 }
 rows.sort((x,y)=>(y.b.gbps??-1)-(x.b.gbps??-1)||(y.a.gbps??-1)-(x.a.gbps??-1)||x.name.localeCompare(y.name));
 return {rows,a:totals(rows,'a'),b:totals(rows,'b')};
}

// Export both observations, including missing exchanges and absent listings.
// Blank rates are unknown. Partial values retain the missing-interface count.
export const columns=['Snapshot','Exchange ID','Exchange','Directory city','ASN','Network','Listing','Interfaces','Known Mbps','Missing rates'];
export function exportRows(rows,from,to){
 const out=[];
 for(const row of rows){
  const asns=new Set([...row.a.members,...row.b.members].map(m=>m[0]));
  for(const asn of asns)for(const [day,end] of from===to?[[to,row.b]]:[[from,row.a],[to,row.b]]){
   const m=end.members.find(item=>item[0]===asn);
   out.push([day,row.id,end.ix?.name||row.name,end.ix?.city||'',asn,m?.[1]||'',
    m?'Listed':end.ix?'No listing':'Exchange missing',m?.[2],m&&m[2]!==m[4]?m[3]:null,m?.[4]]);
  }
 }
 return out;
}

// Each exchange counts once even if multiple selected ASNs appear there.
// Never combine cities from different editions to qualify a network.
export function spread(editions,selection){
 let latest=null,widest=null,lastSeen=null;
 for(const [date,exchanges] of editions){
  const cities=new Set();
  let count=0;
  for(const ix of exchanges.values()){
   if(!ix.members.some(m=>selection.has(m[0])))continue;
   count++;
   const city=cityName(ix.city);
   if(city!=='City unlisted')cities.add(city);
  }
  latest={date,count,cities:cities.size};
  if(count)lastSeen=latest;
  if(!widest||latest.cities>widest.cities||(latest.cities===widest.cities&&count>=widest.count))widest=latest;
 }
 return {latest,widest,lastSeen};
}

export function cityPicks(editions,entries){
 const recent=[],earlier=[];
 for(const name of candidates){
  const {latest,widest}=spread(editions,presetSelection(matching(entries,name),name));
  if(latest.cities>=2)recent.push({name,...latest});
  else if(widest.cities>=2)earlier.push({name,...widest});
 }
 for(const group of [recent,earlier])group.sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name));
 return {recent,earlier};
}
