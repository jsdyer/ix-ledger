import {continuity} from './continuity-model.mjs';
import {node,get,link,csv,fmt,archiveUrl,initial} from './ui.mjs?v=continuity';

const groups={
  every:['On every list','Present on every available list in this period.'],
  gap:['Both dates, with gaps','Present on both end dates but missing from at least one list in between.'],
  first:['At the start, absent at the end','Listed on the first date and missing from the last.'],
  last:['At the end, absent at the start','Missing from the first list and present on the last.'],
  middle:['Only in between','Missing from both end dates but listed at least once in between.']
};
const keys=Object.keys(groups);

export function continuityPanel(editions) {
  const details=get('continuity-history'), body=get('continuity-body');
  const buttons=get('continuity-groups'), chart=get('continuity-series');
  let selected=keys.includes(initial.get('history'))?initial.get('history'):'';
  let current='';
  return (key,name,from,to)=>{
    const params=new URLSearchParams({exchange:key,from,to});
    if(current===String(params))return;
    current=String(params);
    const result=continuity(editions,key,from,to);
    const status=get('continuity-status');
    get('continuity-name').textContent=name+' · '+from+' to '+to;
    body.hidden=!result;
    if(!result) {
      const dates=[...editions].filter(([,list])=>list.has(key)).map(([date])=>date).sort();
      if(dates.length<3) {
        status.textContent='There are fewer than three lists for this exchange in the archive. We need three to check what happened in between.';
      } else {
        const range=new URLSearchParams({exchange:key,from:dates[0],to:dates.at(-1)});
        status.replaceChildren('Choose two dates with an exchange listing and at least one saved list between them. ',
          link('Use all '+dates.length+' lists for this exchange','?'+range+'#continuity'));
      }
      return;
    }
    const {counts,rows,distinct,available,missing}=result;
    const summary=node('strong',fmt(counts.every)+' of the '+fmt(rows[0].total)+' networks in the first list appeared on all '+available+' available lists.');
    if(!rows[0].total) summary.textContent='The first list was empty.';
    status.replaceChildren(summary,' The final list shows '+fmt(rows.at(-1).total)+'. Across the full period, '+fmt(distinct)+' distinct network numbers appeared.');
    if(missing) status.append(' We excluded '+missing+(missing===1?' snapshot':' snapshots')+' with no exchange entry.');
    get('continuity-coverage').textContent=
      'One count per network number (ASN), regardless of ports or name changes. Snapshots are unevenly spaced. A gap in a directory does not establish a disconnection.';
    const share=get('continuity-link');
    const shareURL=()=>{
      const q=new URLSearchParams(params);
      if(selected)q.set('history',selected);
      share.href='?'+q+'#continuity';
      details.dataset.history=selected;
    };
    function draw() {
      shareURL();
      for(const button of buttons.children) button.setAttribute('aria-pressed',String(button.dataset.kind===selected));
      details.hidden=!selected;
      if(!selected)return;
      details.open=true;
      const [label,meaning]=groups[selected];
      const count=counts[selected];
      get('continuity-caption').textContent=label+' · '+fmt(count);
      get('continuity-meaning').textContent=meaning+' Each bar counts how many of these '+fmt(count)+' appeared on that date.';
      chart.scrollTop=0;
      chart.replaceChildren(...rows.map(row=>{
        const item=node('li'), captured=link(row.date,archiveUrl(row.date));
        captured.setAttribute('aria-label','PeeringDB source for '+row.date+' (large JSON file)');
        item.append(captured);
        if(row.total===null) {
          item.append(node('span','Exchange missing','no-list'));
          return item;
        }
        const track=node('span',null,'continuity-track'), fill=node('i');
        fill.style.width=(count?100*row[selected]/count:0)+'%';
        track.append(fill);
        item.append(track,node('b',fmt(row[selected])));
        if(row.previous) {
          const pair=new URLSearchParams({exchange:key,from:row.previous,to:row.date});
          const jump=link('Compare dates','?'+pair+'#title');
          jump.setAttribute('aria-label','Compare full lists for '+row.previous+' and '+row.date);
          item.append(jump);
        }
        return item;
      }));
    }
    buttons.replaceChildren(...keys.map(type=>{
      const button=node('button');
      button.type='button';
      button.dataset.kind=type;
      button.setAttribute('aria-controls',details.id);
      button.append(node('strong',fmt(counts[type])),node('span',groups[type][0]));
      button.disabled=!counts[type];
      button.onclick=()=>{
        selected=type;
        draw();
        const currentURL=new URL(location.href);
        currentURL.searchParams.set('history',selected);
        currentURL.hash='continuity';
        history.replaceState(history.state,'',currentURL);
        details.scrollIntoView({block:'nearest'});
      };
      return button;
    }));
    get('continuity-csv').onclick=()=>csv('ix-ledger-lists-'+key+'-'+from+'-'+to,
      ['Exchange ID','Start','End','Snapshot','All listed',...keys.map(k=>groups[k][0]),'PeeringDB snapshot'],
      rows.map(row=>[key,from,to,row.date,row.total,...keys.map(k=>row[k]),archiveUrl(row.date)]));
    if(!counts[selected])selected='';
    draw();
  };
}
