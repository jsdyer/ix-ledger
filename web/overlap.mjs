import {node,get,link,fmt,options,archiveUrl,initial} from './ui.mjs?v=vanix27';
import {overlap} from './overlap-model.mjs';
import {label} from './exchange-names.mjs';
import {hasSchedule} from './pricing.mjs?v=vanix27';

const feesFor=id=>id===24?'pricing':id===863?'vanix-pricing':'extra-pricing';

export function overlapPanel(editions) {
  const picker=get('peer'), buttons=[...get('overlap-groups').querySelectorAll('button')];
  const selected=get('cohort');
  if (buttons.some(b=>b.dataset.group===initial.get('cohort'))) selected.value=initial.get('cohort');
  let current, date;
  get('overlap-members').open=location.hash==='#overlap';
  function drawRows() {
    const group=selected.value, records=current.groups[group];
    const exchanges=group==='shared'?[current.first,current.second]:[current[group]];
    for (const button of buttons) {
      button.setAttribute('aria-pressed',button.dataset.group===group);
      button.querySelector('strong').textContent=fmt(current.groups[button.dataset.group].length);
    }
    const list=get('overlap-list');
    list.replaceChildren();
    for (const {asn,name} of records) {
      const item=node('li');
      const map=link('AS'+asn+' · '+name,'?'+new URLSearchParams({network:'AS'+asn,from:date,to:date})+'#network');
      const evidence=node('span');
      for (const exchange of exchanges) {
        const params=new URLSearchParams({exchange:exchange.id,from:date,to:date,query:'AS'+asn});
        if (evidence.childNodes.length) evidence.append(' · ');
        evidence.append(link(exchange.name+' listing','?'+params+'#networks'));
        if (hasSchedule(exchange.id)) {
          params.set('priceAsn',asn);
          evidence.append(' · ',link(exchange.name+' fees','?'+params+'#'+feesFor(exchange.id)));
        }
      }
      item.append(map,evidence);
      list.append(item);
    }
    list.scrollTop=0;
    get('overlap-members').hidden=!records.length;
    get('overlap-summary').textContent='Inspect '+fmt(records.length)+' network'+(records.length===1?'':'s')+' and public fees';
    get('overlap-empty').hidden=!!records.length;
    get('overlap-link').href='?'+new URLSearchParams({
      exchange:current.first.id,peer:current.second.id,cohort:group,from:date,to:date,
    })+'#overlap';
  }
  for (const button of buttons) button.onclick=()=>{
    selected.value=button.dataset.group;
    get('overlap-members').open=true;
    drawRows();
    const url=new URL(location.href);
    url.searchParams.set('cohort',selected.value);
    history.replaceState(null,'',url);
  };
  return (key,to)=>{
    const edition=editions.get(to);
    const previous=picker.value||initial.get('peer');
    if (current && current.first.id===key && current.second.id===Number(previous) && date===to) return;
    const alternatives=[...edition.values()].filter(x=>x.id!==key).sort((a,b)=>a.name.localeCompare(b.name));
    const defaultPeer=alternatives.find(x=>x.id===(key===24?863:24))||alternatives[0];
    // Keep an unavailable choice visible when stepping backwards in time.
    const missing=previous && Number(previous)!==key && !edition.has(Number(previous)) && /^\d+$/.test(previous);
    date=to;
    const pairs=alternatives.map(x=>[x.id,label(x)]);
    if (missing) pairs.unshift([previous,'Exchange '+previous+' · missing on this date']);
    options('peer',pairs,missing||alternatives.some(x=>x.id===Number(previous))?previous:defaultPeer?.id);
    picker.disabled=!edition.has(key)||!alternatives.length;
    current=overlap(edition,key,Number(picker.value));
    get('overlap-results').hidden=!current;
    get('overlap-base').textContent=(edition.has(key)?label(edition.get(key)):get('exchange').selectedOptions[0].textContent)+' · '+date;
    if (!current) {
      get('overlap-total').textContent='Both exchanges need a listing on '+date+'. Choose another exchange or a different later snapshot above.';
      return;
    }
    const {first,second,groups,total}=current;
    get('overlap-total').textContent=fmt(groups.second.length)+' additional ASNs at '+second.name+
      ' beyond the '+fmt(groups.first.length+groups.shared.length)+' listed at '+first.name+
      '. Together they list '+fmt(total)+' distinct ASNs on '+date+'.';
    get('overlap-first').textContent=first.name+' only';
    get('overlap-second').textContent=second.name+' only';
    get('overlap-source').href=archiveUrl(date);
    get('overlap-ids').textContent='PeeringDB exchange IDs '+key+' and '+second.id+'.';
    drawRows();
  };
}
