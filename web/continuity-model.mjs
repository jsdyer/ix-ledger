// Count each network number once per dated exchange list. A missing exchange
// cannot establish whether any particular network was present on that date.
export function continuity(editions,key,from,to) {
  const samples=[];
  for(const [date,day] of editions) {
    if(date<from||date>to) continue;
    const exchange=day.get(key);
    const numbers=exchange ? new Set(exchange.members.map(row=>row[0])) : null;
    samples.push({date,numbers});
  }
  samples.sort((a,b)=>a.date.localeCompare(b.date));
  const known=samples.filter(row=>row.numbers);
  const first=known[0], last=known.at(-1);
  if(!first || first.date!==from || last.date!==to || known.length<3) return null;

  const frequency=new Map();
  for(const {numbers} of known) for(const number of numbers)
    frequency.set(number,(frequency.get(number)||0)+1);
  const empty=()=>({every:0,gap:0,first:0,last:0,middle:0});
  const counts=empty(), groups=new Map();
  for(const [number,hits] of frequency) {
    const start=first.numbers.has(number), end=last.numbers.has(number);
    let type;
    if(hits===known.length) type='every';
    else if(start && end) type='gap';
    else if(start) type='first';
    else if(end) type='last';
    else type='middle';
    counts[type]++;
    groups.set(number,type);
  }
  // Expose aggregate counts only. Missing dates are blank, including in CSV.
  let previous=null;
  const rows=samples.map(({date,numbers})=>{
    if(!numbers) return {date,total:null};
    const row={date,total:numbers.size,previous,...empty()};
    for(const number of numbers) row[groups.get(number)]++;
    previous=date;
    return row;
  });
  return {counts,rows,distinct:frequency.size,available:known.length,missing:samples.length-known.length};
}
