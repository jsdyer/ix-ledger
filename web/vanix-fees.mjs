import {feeTable,feeRow} from './fee-table.mjs';
// VANIX physical port services, CAD. Columns after the installation charge
// are annual rates in the three schedules, newest first. null means unlisted.
const source='https://vanix.ca/fee-schedule/';
const periods=['2026','2024–25','2022–23'];
export const services=[
 // description, total Gbps, physical ports, new install, annual charges
 ['1 Gbps port',1,1,500,750,750,1000],
 ['1 Gbps on a 10 Gbps port',1,1,500,750,750,750],
 ['10 Gbps port',10,1,500,1500,2000,3000],
 ['2 × 10 Gbps bundle',20,2,1000,3000,4000,4500],
 ['20 Gbps on a 100 Gbps port',20,1,2000,4000,4500,null],
 ['40 Gbps on a 100 Gbps port',40,1,2000,8000,9000,9000],
 ['100 Gbps port',100,1,2000,13000,15000,17000],
 ['2 × 100 Gbps bundle',200,2,4000,19500,22500,null],
 ['4 × 100 Gbps bundle',400,4,8000,32500,37500,null]
];
const money=n=>'$'+n.toLocaleString('en-CA',{maximumFractionDigits:2});
const range=values=>Math.min(...values)===Math.max(...values)?money(values[0]):money(Math.min(...values))+'–'+money(Math.max(...values));

// Match total service speed to a published offering. Also compare buying
// identical 100G services separately when a bundle exists. Never split the
// directory entry into inferred physical ports or pool different ASNs.
export function examples(member){
 if(!member||member[4]!==0||!Number.isSafeInteger(member[3])||member[3]<=0)return [];
 const speed=member[3]/1000;
 const rows=services.filter(s=>s[1]===speed).map(([label,,ports,install,annual])=>({label,ports,annual,install}));
 if(speed===200||speed===400){
  const n=speed/100;
  const single=services.find(s=>s[1]===100);
  rows.push({label:n+' separate 100 Gbps services',ports:n,annual:n*single[4],install:n*single[3]});
 }
 return rows;
}
const el=(tag,text,cls)=>{
 const item=document.createElement(tag);
 if(text!=null)item.textContent=text;
 if(cls)item.className=cls;
 return item;
};
function sourceLink(){
 const a=el('a','VANIX fee schedule');
 a.href=source;
 return a;
}
export function checkText(check){
 const when=check?.checked?' on '+check.checked:'';
 if(check?.status==='changed')return 'Warning — the published schedule changed'+when+'. These saved examples may be outdated. Check VANIX before using them.';
 if(check?.status==='matched')return 'Schedule matched'+when+'.';
 return 'The latest schedule could not be verified'+when+'. Confirm these saved prices with VANIX.';
}
let checks;
function credit(){
 const line=el('p',null,'fine');
 const status=el('span','Checking the saved schedule status…');
 line.append(sourceLink(),' · Effective 1 Jan 2026 · Reviewed 6 Dec 2026. ',status);
 checks??=fetch('./data/fee-checks.json').then(r=>r.ok?r.json():null).catch(()=>null);
 checks.then(result=>{
  status.textContent=checkText(result?.vanix);
  if(result?.vanix?.status!=='matched')status.style.fontWeight='bold';
 });
 return line;
}
function detail(member){
 const box=el('div');
 if(!member){box.append(el('p','No listing for this ASN in this snapshot.'));return box;}
 const [asn,,ports,mbps,missing]=member;
 const rows=examples(member);
 const description='AS'+asn+' · '+ports+' listed interface'+(ports===1?'':'s');
 if(missing){
  box.append(el('p',description+' · '+missing+' missing speed'+(missing===1?'':'s')+'. No comparison.'));
  return box;
 }
 box.append(el('p',description+' · '+(mbps/1000).toLocaleString('en-CA')+' Gbps'));
 if(!rows.length){box.append(el('p','No matching speed in the selected VANIX examples.'));return box;}
 box.append(el('strong',range(rows.map(r=>r.annual))+' per year'));
 box.append(feeTable('New physical service · CAD',rows.map(feeRow)),
  el('p','Annual cost per Gbps, before setup · '+range(rows.map(r=>r.annual/(mbps/1000))), 'fine'));
 if(rows.length===2&&rows[0].ports===rows[1].ports&&rows[0].annual<rows[1].annual){
  const saved=rows[1].annual-rows[0].annual;
  box.append(el('p','The bundle saves '+money(saved)+' per year ('+(100*saved/rows[1].annual).toFixed(1)+'%) compared with separate services at these prices.'));
 }
 if(rows.every(r=>r.ports!==ports))box.append(el('p','Speed comparison only. These examples use a different port count from the directory interface count.','fine'));
 return box;
}
const scope='Examples match total listed speed. A directory interface can represent several ports, and the purchased service can be slower than the physical port. Actual orders and bills are unknown.';
const extras='Prices assume a full year of physical service and a new installation. VANIX prorates the first calendar year and waives setup for some upgrades. Taxes, equipment, virtual services and fibre to VANIX are excluded.';
function address(id,from=document.getElementById('from')?.value,to=document.getElementById('to')?.value){
 const q=new URLSearchParams({exchange:863,priceAsn:id});
 if(from)q.set('from',from);
 if(to)q.set('to',to);
 return '?'+q+'#vanix-pricing';
}
export function vanixPricing(members,from,to){
 const box=el('div',null,'fee-summary');
 if(!members?.length)return el('div','No later VANIX listing to price.');
 box.append(el('strong','2026 physical service examples · CAD/year'));
 for(const m of members){
  const row=el('div'),link=el('a','AS'+m[0]),rows=examples(m);
  link.href=address(m[0],from,to);
  row.append(link,' · ',rows.length?range(rows.map(r=>r.annual)):m[4]?'Speed incomplete.':'No matching example.');
  if(rows.length)row.append(feeTable('CAD · New installation',rows.map(feeRow)));
  box.append(row);
 }
 box.append(el('div',scope+' '+extras),credit());
 return box;
}
function picker(id,title,choices,initial){
 const label=el('label',title);
 const select=el('select');
 select.id=id;
 for(const [key,text] of choices)select.add(new Option(text,String(key)));
 select.value=String(initial);
 label.append(select);
 return label;
}
function trend(index){
 const [label,speed,,install,...annual]=services[index];
 const box=el('div');
 const start=annual[2]??annual[1];
 const since=annual[2]==null?periods[1]:periods[2];
 const difference=start-annual[0];
 box.append(el('strong',label+' · '+(difference?money(difference)+' less per year than in '+since+' ('+(100*difference/start).toFixed(1)+'% lower)':'Same annual price as in '+since)));
 const bars=el('div',null,'bars');
 bars.style.marginBlock='1rem';
 for(let i=2;i>=0;i--){
  const row=el('div',null,'bar');
  const bar=el('span',null,'track'),fill=el('i',null,'fill');
  fill.style.width=((annual[i]??0)/Math.max(...annual)*100)+'%';
  if(annual[i]==null)bar.style.visibility='hidden';
  bar.append(fill);
  row.append(el('span',periods[i]),bar,el('span',annual[i]==null?'Unlisted':money(annual[i])));
  bars.append(row);
 }
 box.append(bars,el('p','At the 2026 rate that works out to '+money(annual[0]/speed)+' per Gbps per year. A new installation adds '+money(install)+' once.'));
 return box;
}
let requested=Number(new URLSearchParams(globalThis.location?.search).get('priceAsn'))||20940;
let open=globalThis.location?.hash==='#vanix-pricing';
let previous='';
export function vanixPanel(key,from,to,a,b,showHistory){
 const panel=document.getElementById('vanix-pricing');
 panel.hidden=Number(key)!==863;
 if(panel.hidden){previous='';return;}
 if(previous===from+'/'+to)return;
 previous=from+'/'+to;
 const old=new Map((a?.members??[]).map(m=>[m[0],m]));
 const current=new Map((b?.members??[]).map(m=>[m[0],m]));
 const both=new Map([...old,...current]);
 const choices=[...both].sort(([,x],[,y])=>x[1].localeCompare(y[1])).map(([id,m])=>[id,m[1]+' · AS'+id]);
 const initial=both.has(requested)?requested:both.has(20940)?20940:choices[0]?.[0];
 const service=panel.querySelector('#vanix-service')?.value??services.findIndex(s=>s[1]===100);
 panel.replaceChildren(el('p','VANIX · VANCOUVER · CAD','fine'),el('h2','What would that connection cost at VANIX?'),
  el('p','Pick a network to price both snapshots at the same 2026 rates. Then explore how VANIX changed its prices over time.'));
 if(choices.length){
  const filters=el('div',null,'filters');
  const pick=picker('vanix-asn','Network at VANIX',choices,initial);
  filters.append(pick);
  const comparison=el('div',null,'twocol');
  comparison.id='vanix-comparison';
  comparison.setAttribute('aria-live','polite');
  const historyBox=el('div');
  const share=el('a','Link to this network’s VANIX comparison');
  const warning=el('p','AS'+requested+' has no listing on these dates. Showing another network.','fine');
  warning.hidden=both.has(requested);
  function update(){
   const id=Number(pick.querySelector('select').value);
   comparison.replaceChildren();
   const pairs=from===to?[[to,current,b]]:[[from,old,a],[to,current,b]];
   for(const [day,entries,available] of pairs){
    const card=el('div',null,'panel');
    card.append(el('h3',day),available?detail(entries.get(id)):el('p','VANIX is absent from this snapshot.'));
    comparison.append(card);
   }
   historyBox.replaceChildren();
   showHistory?.(historyBox,id);
   share.href=address(id,from,to);
  }
  pick.addEventListener('change',()=>{
   requested=Number(pick.querySelector('select').value);
   warning.hidden=true;
   update();
   const url=new URL(location.href);
   url.searchParams.set('priceAsn',requested);
   url.hash='vanix-pricing';
   history.replaceState(null,'',url);
  });
  const shareLine=el('p');
  shareLine.append(share);
  panel.append(filters,warning,historyBox,comparison,el('p',scope+' '+extras,'fine'),shareLine);
  update();
 }
 const heading=el('h3','How have the posted annual fees changed?');
 const filters=el('div',null,'filters');
 const pick=picker('vanix-service','Compare the same service across fee schedules',services.map((s,i)=>[i,s[0]]),service);
 filters.append(pick);
 const chart=el('div');
 chart.id='vanix-trend';
 chart.setAttribute('aria-live','polite');
 const draw=()=>chart.replaceChildren(trend(Number(pick.querySelector('select').value)));
 pick.addEventListener('change',draw);
 draw();
 panel.append(heading,filters,chart,el('p','VANIX prorates the first calendar year and waives installation for certain upgrades. Prices are in Canadian dollars as published, without inflation adjustment. An unlisted service has no comparable price in that schedule.','fine'),credit());
 if(open){open=false;requestAnimationFrame(()=>{if(!panel.hidden)panel.scrollIntoView();});}
}
