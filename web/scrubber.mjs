import {node, get, fmt, csv, archiveUrl} from './ui.mjs?v=continuity';
import {observations,datePairs} from './snapshots.mjs';

const units={networks:'networks',ports:'interfaces',speed:'Gbps'};
function reading(row,unit) {
  if(row.networks==null)return 'Exchange not listed';
  if(row[unit]==null)return 'Speed unreported';
  const suffix=unit==='speed' && row.missing?' + unreported':'';
  return fmt(row[unit])+' '+units[unit]+suffix;
}

export function snapshotExplorer(editions,selectDates){
  let rows,exchange,from,to,unit;
  const slider=get('snapshot-day'), bars=get('strip');
  function inspect() {
    const row=rows[slider.valueAsNumber];
    const label=row.date+' · '+reading(row,unit);
    get('reading').textContent=label;
    get('archive-file').href=archiveUrl(row.date);
    slider.setAttribute('aria-valuetext',label);
    for(const [i,bar] of Array.from(bars.children).entries()){
      bar.classList.toggle('cursor',i===slider.valueAsNumber);
    }
    get('as-start').disabled=row.networks==null || row.date>to || row.date===from;
    get('as-end').disabled=row.networks==null || row.date<from || row.date===to;
  }
  function draw() {
    unit=get('unit').value;
    const max=Math.max(...rows.map(r=>r[unit]??0),1);
    bars.replaceChildren(...rows.map((row,i)=>{
      const item=node('span');
      if(row[unit]==null)item.classList.add('gap');
      else item.style.setProperty('--height',100*row[unit]/max+'%');
      if(row.date===from||row.date===to)item.classList.add('selected');
      item.title=row.date+' · '+reading(row,unit);
      item.onclick=()=>{
        slider.value=String(i);
        inspect();
        slider.focus({preventScroll:true});
      };
      return item;
    }));
    get('timeline').replaceChildren(...rows.map(row=>{
      const item=node('div',null,'date-entry');
      item.append(node('time',row.date),node('span',reading(row,unit)));
      return item;
    }));
    get('series-note').textContent='Each bar is one snapshot. Time between dates varies. Violet marks the comparison dates. A dash means no exchange record'+
      (unit==='speed'?' or no reported speed. Speeds are the sum of known interface rates, not measured traffic.':' or an unavailable value.');
    inspect();
  }
  slider.oninput=inspect;
  get('unit').onchange=draw;
  get('as-start').onclick=()=>selectDates(rows[slider.valueAsNumber].date,to);
  get('as-end').onclick=()=>selectDates(from,rows[slider.valueAsNumber].date);
  get('series-csv').onclick=()=>csv('ix-ledger-'+exchange+'-snapshots',
    ['PeeringDB exchange ID','Snapshot','Exchange listed','Networks','Operational interfaces','Reported Gbps','Interfaces without speed','PeeringDB snapshot'],
    rows.map(r=>[exchange,r.date,r.networks!=null?'Yes':'No',r.networks,r.ports,r.speed,r.missing,archiveUrl(r.date)]));
  return function update(key,earlier,later) {
    if(exchange===key && earlier===from && later===to)return;
    if(exchange!==key) {
      rows=observations(editions,key);
      const pairs=datePairs(rows);
      for(const id of ['recent','annual']){
        const pair=pairs[id],button=get(id);
        button.disabled=!pair;
        button.hidden=!pair;
        button.title=pair?pair.join(' to '):'';
        button.onclick=pair?()=>selectDates(...pair):null;
      }
      slider.max=String(rows.length-1);
      get('earliest').textContent=rows[0].date;
      get('latest').textContent=rows.at(-1).date;
    }
    for(const id of ['recent','annual']){
      const button=get(id);
      button.setAttribute('aria-pressed',String(button.title===earlier+' to '+later));
    }
    const date=exchange===key && later===to?earlier:later;
    from=earlier;
    to=later;
    exchange=key;
    slider.value=String(rows.findIndex(r=>r.date===date));
    draw();
  };
}
