import {get, node, link, initial, archiveUrl} from './ui.mjs?v=localdates';
import {directory} from './network-model.mjs?v=fees2';
import {shortName} from './exchange-names.mjs';
import {pairHistory} from './pair-model.mjs';

const examples = [
  ['A town and a tech giant', 400200, 8075],
  ['Eastlink and TekSavvy', 11260, 5645],
  ['A library and a university', 27623, 239],
];

export function pairPanel(editions) {
  const panel = get('together');
  const entries = directory(editions).sort((a,b) => a.name.localeCompare(b.name, 'en-CA'));
  const networks = new Map(entries.map(n => [n.asn, n.name]));
  if (entries.length < 2) return;
  const dates = [...editions.keys()];
  const day = get('pair-day'), left = get('pair-a'), right = get('pair-b');
  for (const select of [left,right]) {
    select.replaceChildren(...entries.map(({asn,name}) => new Option(name + ' · AS' + asn, asn)));
  }
  day.replaceChildren(...dates.slice().reverse().map(date => new Option(date,date)));
  const [a,b] = (initial.get('pair') || '').split('-').map(Number);
  const valid = networks.has(a) && networks.has(b) && a !== b;
  const picks = examples.filter(([,x,y]) => networks.has(x) && networks.has(y));
  const start = valid ? [a,b] : picks.length ? picks[0].slice(1) : [entries[0].asn, entries[1].asn];
  left.value=start[0];
  right.value=start[1];
  if (dates.includes(initial.get('on'))) day.value=initial.get('on');
  const buttons = picks.map(([title,x,y]) => {
    const button=node('button',title);
    button.type='button';
    button.onclick=()=>{
      left.value=x;
      right.value=y;
      day.value=dates.at(-1);
      draw(true);
    };
    return button;
  });
  get('pair-picks').replaceChildren(...buttons);
  function draw(update) {
    const x=Number(left.value), y=Number(right.value);
    for (const [sel,other] of [[left,y],[right,x]])
      for (const opt of sel.options) opt.disabled=Number(opt.value)===other;
    buttons.forEach((btn,i) => btn.setAttribute('aria-pressed',picks[i][1]===x && picks[i][2]===y));
    const historyRows=pairHistory(editions,x,y);
    const now=historyRows.find(d=>d.date===day.value);
    const first=historyRows.find(d=>d.shared.length);
    const n=now.shared.length;
    const name=(key,asn)=>now.rows.find(r=>r[key])?.[key][1] || networks.get(asn);
    const who=name('a',x), other=name('b',y);
    get('pair-answer').textContent=n===1 ? 'Both appear at '+shortName(now.shared[0].ix)+'.' :
      n ? 'Both appear at '+n+' of the '+now.rows.length+' exchanges below.' :
      !now.left && !now.right ? 'Neither network appears in this Canadian snapshot.' :
      !now.left || !now.right ? 'No Canadian listing here for '+(!now.left?who:other)+' on this date.' :
      'Both appear in Canada, at different exchanges.';
    get('pair-totals').textContent=day.value+' · '+who+' appears on '+now.left+' '+(now.left===1?'list':'lists')+' and '+other+' on '+now.right+'.';
    const head=node('tr');
    for (const title of ['Exchange',who,other]) {
      const cell=node('th',title);
      cell.scope='col';
      head.append(cell);
    }
    const rows=now.rows.map(({ix,a,b,shared})=>{
      const row=node('tr',null,shared?'twin':'');
      const th=node('th'); th.scope='row';
      th.append(link(shortName(ix),'?exchange='+ix.id+'&to='+day.value+'&from='+day.value+'#networks'));
      row.append(th);
      for (const listing of [a,b]) {
        const td=node('td');
        if (listing) {
          const badge=node('span','Listed');
          badge.title=listing[1]+' · AS'+listing[0]+' · '+listing[2]+' operational '+(listing[2]===1?'interface':'interfaces');
          td.append(badge);
        } else td.append('Absent');
        row.append(td);
      }
      return row;
    });
    get('pair-grid').hidden=!rows.length;
    get('pair-grid').tHead.replaceChildren(head);
    get('pair-grid').tBodies[0].replaceChildren(...rows);
    const story=get('pair-first');
    story.replaceChildren();
    if (first) {
      const jump=node('button',first.date);
      jump.type='button';
      jump.disabled=first.date===day.value;
      jump.onclick=()=>{day.value=first.date; day.focus(); draw(true);};
      story.append('The earliest shared listing we saved is from ',jump,'. Earlier snapshots can be months apart.');
    } else story.append('No shared exchange in these '+dates.length+' snapshots. Private connections can be missing from this public directory.');
    const target='?pair='+x+'-'+y+'&on='+day.value+'#together';
    get('pair-link').href=target;
    get('pair-proof').replaceChildren(
      link('Map AS'+x,'?network=AS'+x+'&to='+day.value+'#network'),' · ',
      link('Map AS'+y,'?network=AS'+y+'&to='+day.value+'#network'),' · ',
      link('Canadian extract','./data/'+day.value+'.json'),' · ',
      link('PeeringDB archive (large JSON)',archiveUrl(day.value)));
    if (update) history.replaceState(null,'',target);
  }
  for (const control of [left,right,day]) control.addEventListener('change',()=>draw(true));
  panel.hidden=false;
  panel.open=valid || location.hash==='#together' || (!initial.size && !location.hash);
  draw(valid || location.hash==='#together');
  if (location.hash==='#together') panel.scrollIntoView();
}
