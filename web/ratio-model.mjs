import {listedRate} from './model.mjs?v=flow1';
import {asOf,day} from './traffic-model.mjs';

// Each denominator is a real directory snapshot. Never backfill a record
// from the future or assign a new ratio beyond the last traffic check.
export function ratios(snapshots,records,checked,from,to){
 return snapshots.filter(([d])=>d>=from&&d<=to).map(([date,exchange])=>{
  const {gbps,missing,ports}=listedRate(exchange.members);
  const record=checked&&date<=checked?asOf(records,date):null;
  const peak=record?.[1]??null,stamp=record?.[0]??null;
  const age=stamp?day(date)-day(stamp):null;
  const percent=peak!=null&&gbps>0?100*peak/gbps:null;
  return {date,stamp,age,peak,gbps,missing,ports,percent};
 });
}

export const columns=['Directory date','TorIX milestone date','Age in days','Standing milestone (Gbps)',
 'Known listed port speeds (Gbps)','Listed interfaces','Missing speeds',
 'Record / known speeds (%)','Scenario only: record / half of known speeds (%)'];
export function values(row){
 const {date,stamp,age,peak,gbps,ports,missing,percent}=row;
 return [date,stamp,age,peak,gbps,ports,missing,percent==null?null:+percent.toFixed(5),
  percent==null?null:+(2*percent).toFixed(5)];
}
