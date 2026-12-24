// Membership is by network number within one exchange ID on one date.
// A city, a brand name and the number of ports are not matching keys.
export function pairRows(exchanges, left, right) {
  if (left === right) throw new RangeError('Choose two different networks');
  const rows = [];
  for (const ix of exchanges.values()) {
    const a = ix.members.find(m => m[0] === left);
    const b = ix.members.find(m => m[0] === right);
    if (a || b) rows.push({ix, a, b, shared: Boolean(a && b)});
  }
  return rows.sort((a,b) => Number(b.shared)-Number(a.shared) ||
    a.ix.city.localeCompare(b.ix.city,'en-CA') || a.ix.name.localeCompare(b.ix.name,'en-CA'));
}

export function pairHistory(editions, left, right) {
  return [...editions].map(([date, exchanges]) => {
    const rows = pairRows(exchanges, left, right);
    return {date, rows, shared: rows.filter(r => r.shared),
      left: rows.filter(r => r.a).length, right: rows.filter(r => r.b).length};
  });
}
