import {matching} from './network-model.mjs?v=answers';

const fold = text => text.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();

// Use the same aliases as the network map and the exchange selector. The
// destinations always identify a directory entry, never the typed query.
export function lookup(networks, exchanges, query, latest) {
  const q = fold(query.trim());
  if (!q) return [];
  // Historical results should open on a date that actually has a listing.
  const on = last => last < latest ? '&to='+last : '';
  const hits = [];
  const rank = name => {
    const key = fold(name);
    return key === q ? 0 : key.startsWith(q) ? 1 : 2;
  };
  for (const {name, asn, last} of matching(networks, q)) {
    hits.push({name, rank: /^(?:asn?\s*)?\d+$/.test(q) ? 0 : rank(name), asn, last, href:'?network=AS'+asn+on(last)+'#network'});
  }
  for (const {name, title, description, id, last} of exchanges) {
    if (fold(description).includes(q)) {
      hits.push({name, rank: rank(name), title, description, id, last, href:'?exchange='+id+on(last)+'#main'});
    }
  }
  return hits.sort((a,b) => a.rank-b.rank || b.last.localeCompare(a.last) || a.name.localeCompare(b.name));
}
