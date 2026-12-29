import {fmt,get,link,node} from './ui.mjs?v=localdates';
import {lookup} from './lookup-model.mjs?v=answers';

export function setupLookup(networks, exchanges, latest, date) {
  const form = get('ix-form'), input = get('ix-find'), list = get('ix-hits');
  const status = get('ix-count');
  const examples = get('ix-try');
  const counts = new Map();
  const rack = form.closest('.rack');
  const clear = get('ix-clear');
  const pair = get('together');
  let restoreExample = false;
  for (const ix of latest.values()) {
    for (const [asn] of ix.members) counts.set(asn,(counts.get(asn)||0)+1);
  }
  function show() {
    const typed = Boolean(input.value.trim());
    clear.hidden = !typed;
    rack.classList.toggle('has-search',typed);
    // Close just the automatic pair example. Keep deliberate pair links,
    // user-selected comparisons and the previous open state when clearing.
    if(typed && !location.search && !location.hash && pair.open && !restoreExample){
      pair.open = false;
      restoreExample = true;
    }else if(!typed && restoreExample){
      pair.open = true;
      restoreExample = false;
    }
    const hits = lookup(networks,exchanges,input.value,date);
    const total = hits.length;
    examples.hidden = total>0 || !input.value.trim();
    status.textContent = !input.value.trim() ? '' : !total ?
      'No match in the Canadian archive. Try a shorter name.' :
      (total === 1 ? '1 match' : fmt(total)+' matches')+' · PeeringDB '+date;
    list.replaceChildren(...hits.map(hit => {
      const result = link('',hit.href);
      const name = node('span',null,'hit-name');
      name.append(node('strong',hit.asn ? hit.name : hit.title || hit.description));
      if (!hit.asn && hit.title && hit.description!==hit.title) {
        name.append(node('span',hit.description.slice(hit.title.length).replace(/^\s*[—·]\s*/,''),'hit-detail'));
      }
      result.append(name);
      const count = hit.asn ? counts.get(hit.asn) : latest.get(hit.id)?.members.length;
      const unit = hit.asn ? 'exchange' : 'network';
      const summary = count==null ? 'Last seen '+hit.last : fmt(count)+' '+unit+(count===1?'':'s');
      const kind=node('small',null,'hit-kind');
      kind.append(node('b',hit.asn?'Network · AS'+hit.asn:'Exchange'),node('span',summary));
      result.append(kind);
      return result;
    }));
    list.scrollTop = 0;
  }
  function reset() {
    input.value = '';
    show();
    input.focus();
  }
  clear.addEventListener('click',reset);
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
      reset();
    }
  });
  input.addEventListener('input',show);
  form.hidden = false;
  show();
}
