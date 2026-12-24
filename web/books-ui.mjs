import {bridge,filings} from './books.mjs';
const get=id=>document.getElementById(id);
const dollars=n=>n.toLocaleString('en-CA',{style:'currency',currency:'CAD',maximumFractionDigits:0});
function tag(name,text=''){
 const el=document.createElement(name);el.textContent=text;return el;
}
const fields={revenue:'Revenue',registration:'Of which, registration',expenses:'Expenses',netGood:'Of which, Net Good program',first:'Before other income',other:'Other income, net',sale:'Of which, gain on sale of Fury',surplus:'Final surplus'};
const maximum=Math.max(...Object.values(filings).flatMap(r=>[r.expenses,r.revenue]));
function show(year){
 const r=bridge(year);
 for(const b of get('np-years').children)b.setAttribute('aria-pressed',String(b.dataset.year===year));
 if(['#cira','#nonprofits'].includes(location.hash)){
  const url=new URL(location.href);url.searchParams.set('books',year);
  history.replaceState(null,'',url);
 }
 get('np-link').href='?books='+year+'#nonprofits';
 const ledger=get('np-ledger');
 ledger.replaceChildren();
 for(const key of ['revenue','expenses']){
  const row=tag('div');row.className='np-bar';
  const label=tag('div',year+' '+fields[key].toLowerCase());label.append(tag('b',dollars(r[key])));
  const track=tag('div'),bar=tag('i');
  bar.style.width=(r[key]/maximum*100)+'%';
  track.append(bar);row.append(label,track);ledger.append(row);
 }
 const line=tag('div');line.className='np-equation';
 for(const [i,k]of ['first','other','surplus'].entries()){
  if(i)line.append(tag('span',i===1?'+':'='));
  const item=tag('div',fields[k]);item.append(tag('b',dollars(r[k])));line.append(item);
 }
 ledger.append(line,tag('p',year==='2025'?'The $9,940,000 gain on the sale of Fury is already in the other income total.':'There was no gain on the sale of Fury this year. The 2025 comparison includes one.'));
 const source=get('np-source');source.replaceChildren();
 for(const [key,label]of Object.entries(fields)){
  const item=tag('div',year+' · '+label);item.append(tag('b',dollars(r[key])));source.append(item);
 }
}
const input=new URLSearchParams(location.search).get('books');
show(input==='2025'?'2025':'2026');
get('np-years').hidden=false;
for(const b of get('np-years').children)b.onclick=()=>show(b.dataset.year);

// Keep the comparison addressable, even when the selected IX has no reviewed record.
function comparison(){
 const target=location.hash.slice(1);
 const visible=['nonprofits','cira'].includes(target);
 get('nonprofits').hidden=!visible;
 if(visible){
  const yr=new URLSearchParams(location.search).get('books');
  show(yr==='2025'?'2025':yr==='2026'?'2026':get('np-years').querySelector('[aria-pressed=true]').dataset.year);
  get(target).scrollIntoView();
 }
 if(target==='operator'&&!get('operator').hidden)get('operator').open=true;
}
comparison();
window.addEventListener('hashchange',comparison);

export function operatorPanel(key,cause){
 const box=get('operator'),body=get('op-body');
 if(box.dataset.key===String(key))return;
 box.dataset.key=key;
 const article=document.querySelector('.np-sources article[data-exchange="'+key+'"]');
 box.hidden=!article;
 body.replaceChildren();
 box.open=Boolean(article)&&location.hash==='#operator';
 if(cause&&['#nonprofits','#cira'].includes(location.hash)){
  history.replaceState(null,'',location.pathname+location.search);
  comparison();
 }
 if(!article)return;
 get('op-label').textContent=key===863?'VANIX · Who can see the accounts?':'TorIX · What do the public fees tell us?';
 get('op-link').href='?exchange='+key+'#operator';
 const copy=article.cloneNode(true);
 copy.removeAttribute('data-exchange');
 copy.querySelector('h3').remove();
 body.append(copy);
 if(key===863){
  const context=tag('div');
  context.append(tag('b','CIRA and the Okanagan exchange'),tag('p','CIRA names VANIX as the grant recipient. The project page gives no award amount. Its Net Good expenses cover the wider program.'));
  for(const [title,ref] of [['Read the Okanagan grant record','#kelowna'],['See CIRA’s audited accounts','#cira']]){
   const a=tag('a',title);a.href=ref;context.append(a);
  }
  body.append(context);
 }
}
