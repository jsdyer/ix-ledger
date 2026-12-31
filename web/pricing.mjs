import {node,get,fmt,link,data,initial} from './ui.mjs?v=vanix27';
import {examples,quote,packageName,subtotal} from './pricing-model.mjs?v=vanix27';
import {vanixPricing,examples as vanixExamples} from './vanix-fees.mjs?v=vanix27';

import {extraSchedules,extraExamples,extraNetworkPricing} from './extra-fees.mjs?v=fees2';
export const hasSchedule=id=>[24,863].includes(Number(id))||Object.hasOwn(extraSchedules,id);
export const scheduleLabel='Toronto and Vancouver publish port rates. Calgary lists setup charges and optional support. Winnipeg charges by membership. Saskatoon lists a 10 Gbps service without naming the currency. The comparison adds only matching Canadian-dollar port examples.';
import {feeTable,money} from './fee-table.mjs';
const excluded='These examples assume a full year at the listed rate and a new installation. They exclude taxes, routers, customer optics, fibre to the exchange and any facility or extension charges. Discounts, upgrades and partial years can change the price. The directory does not disclose orders or payments.';
const date=d=>new Date(d+'T12:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
const speed=m=>!m?'No listing':m[4]?(m[3]?fmt(m[3]/1000)+' Gbps known · ':'')+'Speed incomplete':fmt(m[3]/1000)+' Gbps';
const unavailable=m=>!m?'No listing in this snapshot.':m[4]?'Missing speed data. No price calculated.':'No matching full-rate example for this total.';
const range=options=>{
 const fees=options.map(o=>quote(o).annual);
 return money(fees[0])+(fees.at(-1)===fees[0]?'':'–'+money(fees.at(-1)));
};
function address(asn,from,to){
 const q=new URLSearchParams({exchange:24,priceAsn:asn});
 if(from)q.set('from',from);
 if(to)q.set('to',to);
 return '?'+q+'#pricing';
}
let pending;
function load(){
 return pending??=Promise.all([data('pricing'),data('fee-checks').catch(()=>null)])
  .then(([card,checks])=>({card,checks,check:checks?.torix}))
  .catch(e=>{pending=null;throw e});
}
function source(card,check){
 const box=node('div',null,'fee-source');
 box.append(link('TorIX '+card.year+' prices',card.source),' · Reviewed '+date(card.checked));
 if(check?.status==='matched'){if(check.checked!==card.checked)box.append(' · Schedule matched '+date(check.checked))}
 else box.append(node('strong',check?.status==='changed'?
  'The published schedule changed. These saved examples need review.':
  'Latest price check unavailable. Confirm rates with TorIX.','fee-warning'));
 return box;
}

// One line per ASN. Combining totals before pricing would invent a shared order.
export function networkPricing(exchangeId,members,from=get('net-from')?.value,to=get('net-to')?.value){
 if(extraSchedules[exchangeId])return extraNetworkPricing(Number(exchangeId),members,from,to);
 if(Number(exchangeId)===863)return vanixPricing(members,from,to);
 const box=node('div',null,'fee-summary');
 if(Number(exchangeId)!==24||!members?.length){
  box.textContent=Number(exchangeId)===24?'No later TorIX listing to price.':'No fee comparison here.';
  return box;
 }
 box.textContent='Loading TorIX prices…';
 load().then(({card,check})=>{
  box.replaceChildren(node('strong',card.year+' full-rate examples · CAD/year'));
  for(const member of members){
   const options=examples(card,member);
   const row=node('div');
   row.append(link('AS'+member[0]+' port details',address(member[0],from,to)),
    ' · ',options.length?range(options):unavailable(member));
   if(options.length){
    row.append(feeTable('Full-rate primary service · CAD',options.map(o=>{
     const q=quote(o);return [packageName(o),q.annual,q.setup,q.first];
    })));
   }
   box.append(row);
  }
  box.append(node('div','Same listed speed. Backup is extra. '+excluded),burstLink(members.find(m=>m[3]===100000)),source(card,check));
 }).catch(()=>{box.textContent='TorIX prices unavailable.'});
 return box;
}

function burstLink(member){
 const plan=member?.[2]===1&&member[3]===100000&&!member[4]?1:0;
 return link('Can a short traffic spike change the price? Try TorIX’s 95th percentile rule.','./95th-percentile-billing/?plan='+plan);
}

function line(label,value){
 const row=node('div',null,'fee-line');
 row.append(node('span',label),node('strong',value));
 return row;
}
function drawBill(box,options){
 let choice=0;
 const backup=node('input');backup.type='checkbox';backup.id='price-backup';
 const label=node('label',null,'fee-check');
 label.append(backup,' Include a matching backup connection in every price');
 const receipt=node('div',null,'fee-bill');receipt.setAttribute('aria-live','polite');
 const buttons=options.map((opt,i)=>{
  const b=node('button',packageName(opt),'fee-choice');b.type='button';
  b.onclick=()=>{choice=i;update()};
  return b;
 });
 const table=feeTable('',buttons.map(b=>[b,'','','']));
 const rows=table.querySelectorAll('tbody tr');
 function update(){
  const totals=options.map(o=>quote(o,backup.checked)),selected=totals[choice];
  table.querySelector('caption').textContent='CAD · '+(backup.checked?'Primary and backup, including both installations':'Primary only')+' · Select a service for the breakdown';
  rows.forEach((row,i)=>{
   buttons[i].setAttribute('aria-pressed',String(i===choice));
   const q=totals[i];
   [q.annual,q.setup,q.first].forEach((amount,j)=>row.cells[j+1].textContent=money(amount));
  });
  receipt.replaceChildren(node('h4',packageName(options[choice])));
  receipt.append(line('Primary per year',money(selected.base)));
  if(backup.checked)receipt.append(line('Backup per year',money(selected.extra)));
  receipt.append(line(backup.checked?'Setup for both connections':'New setup',money(selected.setup)),
   line('One full year plus setup',money(selected.first)),
   node('small',money(selected.unit)+' per primary Gbps each year, excluding setup.'));
  if(backup.checked)receipt.append(node('small','TorIX applies a combined traffic limit to its discounted backup service.'));
 }
 backup.onchange=update;
 box.append(node('p',excluded),label,table,receipt);
 update();
}

function explain(card){
 const details=node('div');
 details.append(node('h4','What else can change the price?'),
  node('p','A network chooses a port service and compatible equipment. TorIX supplies the optics at its switch. The network supplies its router and optics at the other end. LR1 and LR4 are different optical standards for carrying 100 Gbps.'),
  node('p','The data centre can charge for the fibre cross-connect. A route through a shared meet-me room can also incur a TorIX extension fee. At 151 Front Street West, for example, TorIX asks customers to request pricing for the Equinix TR1 and Cologix TOR1 meet-me room links.'),
  node('p','The examples exclude those costs and tax. TorIX lists 13% Ontario HST in its guide. Availability depends on the site. A new installation includes a one-time charge (NRC). An existing customer’s upgrade terms may differ.'),
  node('h4','Why the actual bill can be lower'),
  node('p','A network with less sustained traffic may qualify for a sub-rate plan. TorIX can move it to a higher tier if its 95th-percentile traffic exceeds the threshold. PeeringDB does not show that measurement.'));
 for(const p of card.subrates)details.append(line(p.gbps+'G '+p.optics+' · '+p.threshold+' Gbps threshold',money(p.annual)+'/yr'));
 details.append(node('p','The calculator uses full-rate primary packages with the same total speed as the listing. Where no single package fits, it tries up to four identical orders, using the largest evenly fitting package for each port type. Other combinations and billing arrangements are possible. A directory interface can represent several physical ports.'),
  link('Read the TorIX '+card.year+' service fee guide (PDF)',card.guide));
 return details;
}

let requested=Number(initial.get('priceAsn'))||20940,previous='',open=location.hash==='#pricing';
export function pricing(key,from,to,a,b,showHistory){
 const panel=get('pricing');
 panel.hidden=Number(key)!==24;
 if(panel.hidden){previous='';return}
 const token=from+'/'+to;
 if(previous===token)return;
 previous=token;
 panel.classList.add('panel');
 panel.replaceChildren(node('p','Loading TorIX port prices…'));
 load().then(({card,check})=>{
  if(previous!==token)return;
  const first=new Map(a?.members.map(m=>[m[0],m])),last=new Map(b?.members.map(m=>[m[0],m]));
  const members=[...new Map([...first,...last]).values()].sort((x,y)=>x[1].localeCompare(y[1]));
  if(!members.length){panel.textContent='No TorIX listings on these dates.';return}
  const title=node('h2','What would that much speed cost at TorIX?');
  const select=node('select');select.id='price-asn';
  for(const m of members)select.add(new Option(m[1]+' · AS'+m[0],m[0]));
  select.value=String(requested);
  const absent=select.selectedIndex<0;
  if(absent)select.value=String(first.has(20940)||last.has(20940)?20940:members[0][0]);
  const label=node('label','TorIX network','fee-select');label.append(select);
  const warning=node('p',absent?'AS'+requested+' has no listing on these dates. Showing another network.':'','fee-warning');
  warning.hidden=!absent;
  const short=node('button',null,'fee-short');short.type='button';
  const historyBox=node('div'),dates=node('div',null,'fee-dates'),result=node('div'),share=link('Link to this network’s TorIX comparison','#pricing');
  result.setAttribute('aria-live','polite');
  panel.replaceChildren(node('div','TORONTO INTERNET EXCHANGE · PORT FEES','fee-eyebrow'),title,
   node('p','Choose a network, then try different ways to buy the same total speed. Both dates use the '+card.year+' public rates in Canadian dollars. A directory listing can combine physical ports. The customer’s actual bill is unknown.'),
   source(card,check),label,warning,short,historyBox,dates,result,explain(card),share);
  function render(){
   const asn=Number(select.value);
   historyBox.replaceChildren();
   showHistory?.(historyBox,asn);
   const pairs=from===to?[[to,last.get(asn)]]:[[from,first.get(asn)],[to,last.get(asn)]];
   function show(i){
    const member=pairs[i][1],options=examples(card,member);
    [...dates.children].forEach((button,j)=>button.setAttribute('aria-pressed',String(i===j)));
    short.textContent=date(pairs[i][0])+' · '+speed(member)+(options.length?' · Compare yearly fees and setup':' · No price example')+' ↓';
    short.onclick=()=>{dates.children[i].focus();dates.scrollIntoView({block:'start'})};
    result.replaceChildren();
    if(!options.length){result.append(node('p',unavailable(member)));return}
    result.append(node('h3',speed(member)+' at '+card.year+' full rates'));
    if(options.every(o=>o.orders>1))result.append(node('p','These examples repeat a published package at its list price. TorIX would need to confirm availability and pricing for multiple orders.','fine'));
    drawBill(result,options);
    result.append(burstLink(member));
   }
   dates.replaceChildren(...pairs.map(([d,m],i)=>{
    const button=node('button',date(d)+' · '+speed(m));button.type='button';
    button.onclick=()=>show(i);return button;
   }));
   show(last.has(asn)?pairs.length-1:0);
   share.href=address(asn,from,to);
  }
  select.onchange=()=>{
   requested=Number(select.value);warning.hidden=true;render();
   const url=new URL(location.href);
   url.searchParams.set('priceAsn',requested);url.hash='pricing';
   history.replaceState(null,'',url);
  };
  render();
  if(open){open=false;panel.scrollIntoView()}
 }).catch(e=>{
  if(previous!==token)return;
  panel.replaceChildren(link('Port examples unavailable. See TorIX pricing.','https://www.torix.ca/pricing/'));
  console.error(e);
 });
}

const band=({low,high})=>money(low)+(high===low?'':'–'+money(high));
const listing=r=>r.city+' · '+r.name+' · AS'+r.asn;
export function networkSubtotal(rows,to){
 const box=node('div',null,'fee-total');
 box.textContent='Checking published fees…';
 load().then(({card,checks})=>{
  const result=subtotal(rows,card,checks,vanixExamples,extraSchedules,extraExamples);
  const {priced,skipped}=result,count=priced.length+skipped.length;
  box.replaceChildren(node('h3','What would matching port speeds cost?'));
  if(!count){box.append(node('p','No selected listings on '+date(to)+'.'));return}
  const amounts=r=>[band(r),band({low:r.setupLow,high:r.setupHigh}),band({low:r.firstLow,high:r.firstHigh})];
  if(priced.length){
   const summary=node('div');
   summary.append(node('strong',band(result)+' CAD/year','fee-number'),
    node('p',(skipped.length?'Partial subtotal':'Example subtotal')+' for '+priced.length+' of '+count+' selected network listings on '+date(to)+'.'));
   box.append(summary,node('p',excluded),
    node('p','Backup and optional contributions are extra. A $0 annual port charge can still involve a setup payment. Each row matches total speed and may use different equipment from the actual connection.'));
   if(priced.some(r=>r.id===863)){
    const note=node('p','This subtotal uses 2026 rates across all exchanges. The individual VANIX listing below uses the 2027 schedule. ','fine');
    note.append(link('Compare Vancouver rates by year','./port-fees/#history'));
    box.append(note);
   }
   const lines=[];
   for(const r of priced){
    const label=node('span',listing(r)),credit=node('small');
    credit.append(link('Rates',extraSchedules[r.id]?.source||(r.id===24?card.source:'https://vanix.ca/fee-schedule/')),' checked '+date(r.checked));
    label.append(credit);
    lines.push([label,...amounts(r)]);
   }
   lines.push([node('strong',skipped.length?'Partial subtotal':'Example subtotal'),...amounts(result)]);
   box.append(feeTable('2026 prices in CAD · New installations at the listed speeds',lines),
    node('p','Each range runs from the lowest to the highest example in that column. The last column pairs each service with its own installation charge. Vancouver prorates the initial calendar year. Calgary offers optional support at $1,200 a year.','fine'));
  }else box.append(node('p','None of the '+count+' selected listings on '+date(to)+' can be included. An unknown cost is never counted as zero.'));
  if(skipped.length){
   const list=node('ul');
   for(const r of skipped){
    const item=node('li',listing(r)+' · '+r.reason);
    const s=extraSchedules[r.id];
    if(s&&!s.subtotal)item.append('. ',s.summary,' ',link('Check '+s.name+' rates',s.source));
    list.append(item);
   }
   box.append(node('h4','Excluded from the calculation ('+skipped.length+')'),list);
  }
 }).catch(()=>{box.textContent='The price comparison could not be loaded.'});
 return box;
}
