// Exchanges are from a single edition. Missing coverage is distinct from a
// recorded empty list. Each network number contributes to exactly one group.
export function overlap(edition, firstId, secondId) {
  const first=edition.get(firstId), second=edition.get(secondId);
  if (!first || !second || firstId===secondId) return null;
  const names=exchange=>new Map(exchange.members.map(([asn,name])=>[asn,name]));
  const a=names(first), b=names(second);
  const groups={first:[],shared:[],second:[]};
  for (const asn of new Set([...a.keys(),...b.keys()])) {
    const group=a.has(asn) ? (b.has(asn)?'shared':'first') : 'second';
    const name=[...new Set([a.get(asn),b.get(asn)].filter(Boolean))].join(' / ');
    groups[group].push({asn,name});
  }
  for (const group of Object.values(groups)) group.sort((x,y)=>x.name.localeCompare(y.name)||x.asn-y.asn);
  return {groups,first,second,total:a.size+groups.second.length};
}
