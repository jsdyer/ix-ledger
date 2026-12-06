import {feeTable,feeRow} from './fee-table.mjs';
// Public schedules as reviewed on 6 December 2026. The year identifies the
// review edition. These pages do not give a tariff start date.
export const extraSchedules={
 639:{key:'yycix',name:'YYCIX',city:'Calgary',source:'https://www.yycix.ca/faq.html',year:2026,subtotal:true,
  title:'Why does a Calgary port have a setup fee and no annual port charge?',
  summary:'YYCIX charges for each new installation, including upgrades and moves. Its side of the optical connection is included. The required recurring port fee is CAD $0. An optional $1,200 annual contribution supports the exchange.',
  preferred:16509},
 703:{key:'mbix',name:'MBIX',city:'Winnipeg',source:'https://mbix.org/fees/',year:2026,subtotal:false,
  reason:'membership billed per member, not per ASN',
  title:'How much does it cost to join the Manitoba Internet Exchange?',
  summary:'MBIX charges CAD $1,200 per member each year. Members can use exchange ports without a separate port charge. The directory does not identify who paid for a membership, so this example stays outside the network subtotal.',
  preferred:13335},
 1829:{key:'yxeix',name:'YXEIX',city:'Saskatoon',source:'https://www.yxeix.ca/faq.html',year:2026,subtotal:false,
  reason:'the FAQ does not specify the dollar currency',
  title:'What does a 10 Gbps connection cost in Saskatoon?',
  summary:'YXEIX lists $1,450 per year for 10 Gbps, plus $250 once for setup including an optic and patch cable. Ask the exchange about faster speeds. The FAQ uses $ without naming the currency, so this example stays outside the CAD subtotal.',
  preferred:13335}
};
const plans=[
 [1,500],[10,500],[25,500],[40,2500],[100,2500],[200,10000],[400,10000]
];
const fmt=n=>n.toLocaleString('en-CA');
const money=n=>'$'+fmt(n);
const one=(gbps,install,annual=0,ports=1)=>({label:ports+' × '+gbps+' Gbps',ports,annual,install:install*ports});
const membership={label:'One MBIX membership',annual:1200,install:null,ports:null};
const saskatoon=one(10,250,1450);

// At Calgary compare up to four identical new connections. Do not infer
// physical ports from interface counts or price a partial speed report.
export function extraExamples(id,member){
 if(!member)return [];
 if(Number(id)===703)return [membership];
 if(member[4]!==0||!Number.isSafeInteger(member[3])||member[3]<=0)return [];
 const speed=member[3]/1000;
 if(Number(id)===1829)return speed===10?[saskatoon]:[];
 if(Number(id)!==639)return [];
 return plans.slice().reverse().flatMap(([gbps,install])=>{
  const ports=speed/gbps;
  return Number.isInteger(ports)&&ports>=1&&ports<=4?[one(gbps,install,0,ports)]:[];
 });
}
export function multiYear(plan,years,support){
 const optional=support?1200:0;
 const recurring=plan.annual+optional;
 return {optional,recurring,total:(plan.install??0)+years*recurring};
}
function node(tag,text,cls){
 const n=document.createElement(tag);
 if(text!=null)n.textContent=text;
 if(cls)n.className=cls;
 return n;
}
function link(text,href){
 const a=node('a',text);a.href=href;return a;
}
function address(id,asn,from,to){
 const q=new URLSearchParams({exchange:id,priceAsn:asn});
 if(from)q.set('from',from);
 if(to)q.set('to',to);
 return '?'+q+'#extra-pricing';
}
let checks;
function credit(s){
 const row=node('div',null,'fee-source'),note=node('span');
 row.append(link(s.name+' published fees',s.source),' · Reviewed 6 Dec 2026. ',note);
 checks??=fetch('./data/fee-checks.json').then(r=>r.ok?r.json():null).catch(()=>null);
 checks.then(all=>{
  const check=all?.[s.key],when=check?.checked?' on '+check.checked:'';
  if(check?.status==='matched')note.textContent='Schedule matched'+when+'.';
  else{
   note.className='fee-warning';
   note.textContent=(check?.status==='changed'?'The published page changed':'The schedule could not be verified')+when+'. Confirm these saved examples with '+s.name+'.';
  }
 });
 return row;
}
function amount(id,m){
 const rows=extraExamples(id,m);
 if(!rows.length)return m?.[4]?'Missing speed. No comparison.':'No example for this speed.';
 if(+id===703)return 'CAD $1,200/year for one member, regardless of port count. Excluded from the per-ASN subtotal.';
 if(+id===1829)return '$1,450/year + $250 setup. Currency unspecified in the FAQ. Excluded from the CAD subtotal.';
 const amounts=rows.map(r=>r.install),low=Math.min(...amounts),high=Math.max(...amounts);
 return 'CAD $0 required per year + '+money(low)+(low===high?'':'–'+money(high))+' installation in the examples.';
}
export function extraNetworkPricing(id,members,from,to){
 const s=extraSchedules[id],box=node('div',null,'fee-summary');
 if(!s||!members?.length){box.textContent='No later listing to compare.';return box}
 box.append(node('strong',s.name+' · '+(+id===703?'Membership example':'Port examples')));
 box.append(node('p',s.summary));
 if(+id===703)box.append(feeTable('One membership · CAD',[feeRow(membership)]));
 for(const m of members){
  const row=node('div');
  row.append(link('AS'+m[0]+' fee details',address(id,m[0],from,to)));
  if(+id!==703){
   const options=extraExamples(id,m);
   if(options.length)row.append(feeTable(+id===1829?'Dollar currency unspecified':'CAD · Required charges',options.map(feeRow)));
   else row.append(' · ',amount(id,m));
  }
  box.append(row);
 }
 box.append(node('p','Facility charges, equipment and taxes are outside these examples. Actual orders are unknown.'),credit(s));
 return box;
}
function picker(id,label,rows,value){
 const wrap=node('label',label,'fee-select'),select=node('select');
 select.id=id;
 for(const [v,t] of rows)select.add(new Option(t,String(v)));
 select.value=String(value);
 if(select.selectedIndex<0)select.selectedIndex=0;
 wrap.append(select);
 return [wrap,select];
}
function line(label,value){
 const row=node('div',null,'fee-line');
 row.append(node('span',label),node('strong',value));
 return row;
}
function calculator(id,s,earlier,later,from,to){
 const box=node('div');
 const labels=[];
 if(id===639){
  for(const [date,m] of from===to?[[to,later]]:[[to,later],[from,earlier]]){
   if(!m)continue;
   const rows=extraExamples(id,m);
   labels.push(...rows.map(r=>[r,date+' · '+r.label]));
   if(!rows.length)box.append(node('p',date+' · '+amount(id,m),'fine'));
  }
  for(const [g,install] of plans)labels.push([one(g,install),'Try one '+g+' Gbps port']);
  box.append(node('p','Dated options match the total reported speed using up to four identical connections. Availability depends on the facility. A directory interface can represent multiple physical ports.','fine'));
 }else if(id===1829){
  labels.push([saskatoon,saskatoon.label]);
  const matches=[[from,earlier],[to,later]].filter(([,m])=>extraExamples(id,m).length).map(([d])=>d);
  box.append(node('p',matches.length?'The 10 Gbps example matches the listed total on '+[...new Set(matches)].join(' and ')+'.':'Neither selected listing has a complete 10 Gbps total. The calculator below illustrates a separate 10 Gbps service.','fine'));
 }else labels.push([membership,membership.label]);
 const grid=node('div',null,'fee-grid'),controls=node('div'),bill=node('div',null,'fee-bill');
 bill.setAttribute('aria-live','polite');
 const [choose,plan]=picker('extra-service','Connection to price',labels.map(([,text],i)=>[i,text]),0);
 if(id===639)controls.append(choose);
 const [period,years]=picker('extra-years','How long?',Array.from({length:10},(_,i)=>[i+1,(i+1)+(i?' years':' year')]),1);
 controls.append(period);
 const support=node('input');support.type='checkbox';support.id='extra-support';
 if(id===639){
  const label=node('label',null,'fee-check');
  label.append(support,'Include one optional $1,200 contribution each year');
  controls.append(label);
 }
 function update(){
  const p=labels[Number(plan.value)][0],n=Number(years.value);
  const quote=multiYear(p,n,support.checked);
  bill.replaceChildren(node('h4',p.label+' · '+(id===1829?'$ as published':'CAD')));
  bill.append(line('One-time setup',p.install==null?'Unlisted':money(p.install)));
  bill.append(line(id===703?'Membership each year':'Required each year',money(p.annual)));
  if(id===639)bill.append(line('Optional each year',money(quote.optional)));
  bill.append(line((id===703?'Membership':'Example')+' over '+n+(n===1?' year':' years'),money(quote.total)));
 }
 for(const input of [plan,years,support])input.onchange=update;
 update();
 grid.append(controls,bill);
 if(id===639)box.append(feeTable('Calgary · Required charges in CAD for one new port',plans.map(([g,install])=>feeRow(one(g,install)))));
 else box.append(feeTable(id===703?'Winnipeg · CAD per member':'Saskatoon · Dollar currency unspecified',[feeRow(labels[0][0])]));
 box.append(grid,node('p','Uses the reviewed schedule throughout, including for older speeds. Assumes unchanged rates and excludes tax, equipment, facility charges and any other costs. Actual configurations and payments are unknown.','fine'));
 return box;
}
const selected=new Map();
let previous='';
export function extraPanel(key,from,to,a,b,showHistory){
 const id=Number(key),s=extraSchedules[id],panel=document.getElementById('extra-pricing');
 panel.hidden=!s;
 if(!s){previous='';return}
 const token=id+'/'+from+'/'+to;
 if(previous===token)return;
 previous=token;
 const old=new Map((a?.members||[]).map(m=>[m[0],m]));
 const current=new Map((b?.members||[]).map(m=>[m[0],m]));
 const both=new Map([...old,...current]);
 panel.classList.add('panel');
 panel.replaceChildren(node('div',s.city.toUpperCase()+' · '+s.name+' · PUBLIC FEES','fee-eyebrow'),node('h2',s.title),node('p',s.summary),credit(s));
 const q=new URLSearchParams(location.search);
 const requested=selected.get(id)??(Number(q.get('exchange'))===id?Number(q.get('priceAsn')):0);
 const choices=[...both].sort(([,x],[,y])=>x[1].localeCompare(y[1])).map(([asn,m])=>[asn,m[1]+' · AS'+asn]);
 const result=node('div');
 if(!both.size){
  panel.append(node('p','No networks listed here on these dates. Try the public fee example.'),calculator(id,s,null,null,from,to));
  return;
 }
 const [wrap,select]=picker('extra-asn','Network at '+s.name,choices,both.has(requested)?requested:s.preferred);
 const warning=node('p','The requested ASN is absent on these dates. Showing another listing.','fine');
 warning.hidden=!requested||both.has(requested);
 panel.append(wrap,warning,result);
 function render(){
  const asn=Number(select.value),historyBox=node('div');
  showHistory?.(historyBox,asn);
  result.replaceChildren(historyBox,calculator(id,s,old.get(asn),current.get(asn),from,to),link('Link to this network and date comparison',address(id,asn,from,to)));
 }
 select.onchange=()=>{
  selected.set(id,Number(select.value));warning.hidden=true;render();
  const url=new URL(location.href);
  url.searchParams.set('priceAsn',select.value);url.hash='extra-pricing';
  history.replaceState(null,'',url);
 };
 render();
}
