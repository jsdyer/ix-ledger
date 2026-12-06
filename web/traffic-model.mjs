// Dates are ISO calendar days. A threshold reached on a snapshot day counts
// by the end of that day. Neither source gives an ordering within that day.
export const day=s=>Date.parse(s+'T00:00:00Z')/86400000;
export const iso=n=>new Date(n*86400000).toISOString().slice(0,10);
export function asOf(rows,date){
 return rows.findLast(([d])=>d<=date)??null;
}
export function interval(records,from,to){
 const first=asOf(records,from),last=asOf(records,to);
 const changes=records.filter(([d])=>d>from&&d<=to);
 return {first,last,changes,delta:first&&last?last[1]-first[1]:null};
}
export function milestones(records,snapshots,from,to){
 return [...new Set([from,to,...records.map(r=>r[0]),...snapshots.map(r=>r[0])]
   .filter(d=>d>=from&&d<=to))].sort();
}

// A milestone on a directory date belongs to the interval ending that day.
export function around(snapshots,d){
 const before=snapshots.findLast(([stamp])=>stamp<d);
 const after=snapshots.find(([stamp])=>stamp>=d);
 return before&&after?[before[0],after[0]]:null;
}
export function biggest(records,start,end){
 let best=null,prior=asOf(records,start);
 for(const row of interval(records,start,end).changes){
  const rise=prior?row[1]-prior[1]:0;
  if(rise>(best?.rise??0))best={date:row[0],rise};
  prior=row;
 }
 return best;
}
