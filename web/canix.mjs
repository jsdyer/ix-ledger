import {cities,cityFor,day,article,eventLabel,observations,historyUrl} from './canix-history.mjs';
import {get,node,link,archiveUrl,initial} from './ui.mjs?v=continuity';

function snapshot(title,row){
  const box=node('div',null,'cx-reading');
  box.append(node('span',title),node('strong',row.count+(row.count===1?' network':' networks')),
    node('span',row.name),link(day(row.date)+' · source JSON',archiveUrl(row.date)));
  return box;
}
export function showCanix(editions) {
  const panel=get('canix'), list=get('cx-cities'), story=get('cx-story');
  const chooser=get('cx-select');
  chooser.replaceChildren(...cities.map(c=>new Option(c.city,c.id)));
  chooser.onchange=()=>select(cityFor(Number(chooser.value)),true);
  panel.hidden=false;
  document.title='CANIX history by city and PeeringDB listings | IX Ledger';
  const select=(city,update)=>{
    chooser.value=city.id;
    for(const button of list.children)button.setAttribute('aria-pressed',String(Number(button.value)===city.id));
    if(update)history.replaceState(null,'',historyUrl(city.id));
    const {first,last,gap}=observations(city,editions);
    const published=city.published||city.date;
    const headline=city.previous ? city.previous+' became CANIX '+city.city : 'CANIX '+city.city;
    story.replaceChildren(node('p',eventLabel(city)+' · '+city.kind,'cx-date'),
      node('h3',headline),node('p',city.note),link('CANIX post · '+day(published),article(city)));
    if(gap){
      story.append(node('p','The exchange appeared in our PeeringDB snapshots '+gap+
        (gap===1?' day':' days')+' before it opened to peers. A listing alone cannot tell us when traffic started.','cx-gap'));
    }
    if(!first){
      story.append(node('p','This exchange has no entry in the snapshots we have saved.'));
      return;
    }
    const readings=node('div',null,'cx-readings');
    readings.append(snapshot('First saved listing',first));
    if(last!==first) readings.append(snapshot('Most recent listing',last));
    const href='?'+new URLSearchParams({exchange:city.id,from:first.date,to:last.date})+'#title';
    const actions=node('div',null,'cx-actions');
    actions.append(link(last===first?'Inspect the listing':'Compare the network lists →',href),
      link('Link to '+city.city,historyUrl(city.id)));
    story.append(readings,node('p','Each count includes every distinct network number listed here, including exchange services. It cannot measure traffic or paying customers.','fine'),actions);
    get('exchange-mode').href=href;
  };
  for(const c of cities){
    const button=node('button');
    button.type='button';button.value=c.id;
    button.append(node('strong',c.city),node('span',eventLabel(c)));
    button.onclick=()=>select(c,true);
    list.append(button);
  }
  select(cityFor(Number(initial.get('exchange')))||cities[0],false);
}
