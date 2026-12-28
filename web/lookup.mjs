import {fmt,get,link,node} from './ui.mjs?v=localdates';
import {lookup} from './lookup-model.mjs';

export function setupLookup(networks, exchanges, latest, date) {
  const form = get('ix-form'), input = get('ix-find'), list = get('ix-hits');
  const status = get('ix-count');
  const examples = get('ix-try');
  const counts = new Map();
  for (const ix of latest.values()) {
    for (const [asn] of ix.members) counts.set(asn,(counts.get(asn)||0)+1);
  }
  function show() {
    const hits = lookup(networks,exchanges,input.value,date);
    const total = hits.length;
    examples.hidden = total>0 || !input.value.trim();
    status.textContent = !input.value.trim() ? '' : !total ?
      'No match in the Canadian archive. Try a shorter name.' :
      (total === 1 ? '1 match' : fmt(total)+' matches')+' · PeeringDB '+date;
    list.replaceChildren(...hits.map(hit => {
      const result = link(hit.asn ? hit.name : hit.description,hit.href);
      const count = hit.asn ? counts.get(hit.asn) : latest.get(hit.id)?.members.length;
      const unit = hit.asn ? 'exchange' : 'network';
      const summary = count==null ? 'Last seen '+hit.last : fmt(count)+' '+unit+(count===1?'':'s');
      result.append(node('small',(hit.asn ? 'AS'+hit.asn+' · ' : '')+summary));
      return result;
    }));
    list.scrollTop = 0;
  }
  form.addEventListener('submit',event => {
    event.preventDefault();
    if (list.firstElementChild) list.firstElementChild.click();
    else {
      examples.hidden = false;
      input.focus();
    }
  });
  form.addEventListener('keydown',event => {
    if (event.key === 'ArrowDown' && event.target===input && list.firstElementChild) {
      event.preventDefault();
      list.firstElementChild.focus();
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      input.value = '';
      show();
      input.focus();
    }
  });
  input.addEventListener('input',show);
  form.hidden = false;
  show();
}
