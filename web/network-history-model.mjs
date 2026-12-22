import {listedRate} from './model.mjs?v=flow1';

// An exchange occupies a row if any selected ASN appears there at least
// once. The ID is stable across renames. Preserve the dated labels for CSV.
export function exchangeHistory(editions,selection){
 const ids=new Map(),dates=[];
 for(const [date,exchanges] of editions){
  const matches=new Map();
  for(const [id,ix] of exchanges){
   const members=ix.members.filter(([asn])=>selection.has(asn));
   if(!members.length)continue;
   ids.set(id,ix.name);
   matches.set(id,members);
  }
  dates.push({date,exchanges,matches,count:matches.size});
 }
 const rows=[...ids].map(([id,name])=>{
  let count=0;
  const cells=dates.map(({exchanges,matches})=>{
   const ix=exchanges.get(id),members=matches.get(id);
   if(!ix)return {state:'missing'};
   if(!members)return {ix,state:'absent'};
   const rates=listedRate(members);
   count++;
   return {ix,members,...rates,state:rates.missing?'incomplete':'listed'};
  });
  return {id,name,cells,count};
 });
 rows.sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name)||a.id-b.id);
 return {dates,rows};
}

export const historyColumns=['Snapshot','Exchange ID','Exchange','Directory city','Selected ASNs',
 'Listing','Listed ASNs','Interfaces','Known Mbps','Missing rates','Source'];

export function historyRows({dates,rows},selection,source){
 const selected=[...selection].map(asn=>'AS'+asn).join(' ');
 return dates.flatMap(({date},i)=>rows.map(({id,cells})=>{
  const {ix,members,ports,missing}=cells[i];
  return [date,id,ix?.name,ix?.city,selected,
   members?'Listed':ix?'No listing':'Exchange missing',
   members?.map(([asn])=>'AS'+asn).join(' '),ports,
   members&&missing<ports?members.reduce((n,m)=>n+m[3],0):null,missing,source(date)];
 }));
}
