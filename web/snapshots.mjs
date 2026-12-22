import {listedRate} from './model.mjs?v=flow1';

// Preserve gaps in the exchange's own record. Intervals between snapshots vary.
export function observations(editions,key) {
  return Array.from(editions, ([date, map]) => {
    const exchange=map.get(key);
    if (!exchange) return {date};
    const {ports,gbps,missing}=listedRate(exchange.members);
    return {date,networks:exchange.members.length,ports,speed:gbps,missing};
  });
}

export function datePairs(rows) {
  const dates=rows.filter(row=>row.networks!=null).map(row=>row.date);
  if(dates.length<2) return {};
  const last=dates.at(-1);
  const target=new Date(last+'T00:00:00Z');
  target.setUTCFullYear(target.getUTCFullYear()-1);
  const offset=d=>Math.abs(Date.parse(d)-target.getTime());
  const closest=dates.slice(0,-1).sort((a,b)=>offset(a)-offset(b))[0];
  return {recent:[dates.at(-2),last],annual:offset(closest)<=45*86400000?[closest,last]:null};
}
