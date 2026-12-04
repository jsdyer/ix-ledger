export function compare(a,b){
 const earlier=new Map((a?.members||[]).map(m=>[m[0],m])),later=new Map((b?.members||[]).map(m=>[m[0],m]));
 return [...new Set([...earlier.keys(),...later.keys()])].map(asn=>{
 const old=earlier.get(asn),now=later.get(asn);
 let change='unknown';
 if(a&&b){if(!old)change='added';else if(!now)change='removed';else change=old.slice(2).join('/')===now.slice(2).join('/')?'same':'changed'}
 return {asn,name:(now||old)[1],old,now,change}
 }).sort((x,y)=>x.name.localeCompare(y.name)||x.asn-y.asn);
}
export function usable(rows,change,query,other){
 const q=query.toLowerCase().trim().replace(/^as(?=\d)/,'');const elsewhere=new Set((other?.members||[]).map(r=>r[0]));
 return rows.filter(r=>(change==='all'||r.change===change)&&(!q||String(r.asn)===q||r.name.toLowerCase().includes(q))&&(!other||(r.now&&!elsewhere.has(r.asn))));
}

// Give every ASN the same thickness. Leave a small gap between groups.
// Shared bands start above departures and end below arrivals.
export function membershipFlow(a,b,rows=compare(a,b)){
 if(!a||!b)return null;
 const counts={added:0,changed:0,same:0,removed:0};
 for(const row of rows)counts[row.change]++;
 const gap=4;
 const kinds=['added','changed','same','removed'].filter(k=>counts[k]);
 const scale=(100-gap*(kinds.length-1))/Math.max(1,rows.length);
 const offset=counts.added?counts.added*scale+gap:0;
 let y=0;
 const bands=kinds.map(kind=>{
  const size=counts[kind]*scale;
  const band={kind,size,left:kind==='added'?0:y-offset,right:y};
  y+=size+gap;
  return band;
 });
 const shared=counts.changed+counts.same;
 return {counts,bands,shared,net:counts.added-counts.removed};
}
export function listedRate(members){
 let mbps=0,missing=0,ports=0;
 for(const m of members){mbps+=m[3];missing+=m[4];ports+=m[2]}
 return {gbps:missing===ports&&ports>0?null:mbps/1000,missing,ports};
}
