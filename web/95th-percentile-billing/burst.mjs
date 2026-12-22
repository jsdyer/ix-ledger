import {simulate} from './model.mjs';
const el=id=>document.getElementById(id),plans=JSON.parse(el('demo').dataset.rates);
const busy=el('busy'),plan=el('plan'),money=n=>'$'+n.toLocaleString('en-CA');
const params=new URLSearchParams(location.search);
if(['0','1','2'].includes(params.get('plan')))plan.value=params.get('plan');
if(/^\d{1,3}$/.test(params.get('busy'))&&Number(params.get('busy'))<=864)busy.value=params.get('busy');
function lesson(n){
 const mini=el('mini');mini.replaceChildren();
 for(let i=0;i<20;i++){
  const bar=document.createElement('span');
  bar.className=i<n?'spike':'';
  if(i<2){const label=document.createElement('b');label.textContent=(i?'↓ ':'× ')+(i<n?'6':'0.6');bar.append(label);}
  mini.append(bar);
 }
 for(const b of document.querySelectorAll('[data-spikes]'))b.setAttribute('aria-pressed',String(Number(b.dataset.spikes)===n));
 el('lesson').textContent=n===1
  ? 'One reading hits 6 Gbps. Cross it out and the fastest of the 19 left is 0.6 Gbps.'
  : 'Two readings hit 6 Gbps. Only one drops out. The second survives, so the speed that counts jumps to 6 Gbps. The peak never changed.';
}
for(const b of document.querySelectorAll('[data-spikes]'))b.onclick=()=>lesson(Number(b.dataset.spikes));
lesson(1);el('mini').hidden=false;document.querySelector('.legend').hidden=false;el('lesson-buttons').hidden=false;
function duration(n){
 const hours=Math.floor(n/12), minutes=n%12*5;
 if(!hours)return minutes+' min';
 return hours+' h'+(minutes?' '+minutes+' min':'');
}
function render(){
 const n=Number(busy.value),p=plans[plan.value],s=simulate(p,n);
 el('pattern').textContent='Ordinary traffic is '+s.low+' Gbps. Busy intervals reach '+s.high+' Gbps. The service threshold is '+p.threshold+' Gbps.';
 for(const b of el('pair').children){
  const count=Number(b.dataset.n),example=simulate(p,count);
  const price=document.createElement('strong'),note=document.createElement('span');
  price.textContent=money(example.price)+' / year';
  note.textContent=(example.over?'One busy reading counts':'All busy readings drop out')+' · '+example.percentile+' Gbps';
  b.replaceChildren(duration(count)+' busy',price,note);
 }
 el('duration').textContent=duration(n);
 busy.setAttribute('aria-valuetext',el('duration').textContent);
 el('less').disabled=n===0;el('more').disabled=n===864;
 for(const b of document.querySelectorAll('[data-n]'))b.setAttribute('aria-pressed',String(Number(b.dataset.n)===n));
 el('demo').style.setProperty('--busy',n/s.total*100+'%');
 el('counts').textContent=n+' busy readings in gold. The white line ends the 432 readings set aside. '+Math.max(0,n-s.discard)+' busy readings remain to its right.';
 const plot=el('plot');plot.replaceChildren();
 for(let i=s.discard-3;i<=s.discard+5;i++){
  const bar=document.createElement('div'),fill=document.createElement('i'),label=document.createElement('span');
  const speed=i<=n?s.high:s.low;
  fill.style.height=80*speed/s.high+'%';
  fill.className=i<=n?'high':'low';
  label.textContent=i;
  bar.append(String(speed),fill,label);
  if(i===s.discard+1)bar.className='decisive';
  plot.append(bar);
 }
 el('p95').textContent=s.percentile+' Gbps';
 el('price').textContent=money(s.price)+' CAD';
 el('why').textContent='Reading 433 is '+(s.over?'busy':'ordinary')+' at '+s.percentile+' Gbps, '+(s.over?'above':'below')+' the '+p.threshold+' Gbps limit. '+
  (s.over?'The full rate would cost '+money(p.full-p.annual)+' more per year. Remove '+duration(n-s.discard)+' of busy time to fit the lower tier.':
  'Another '+duration(s.discard+1-n)+' of busy time would put the first busy reading over the line.');
 el('compare').textContent='At this rate a full first year would cost '+money(s.price+p.setup)+' CAD including '+money(p.setup)+' installation. Tax, equipment and facility charges are extra. This example assumes the same tier all year.';
 el('copy-status').textContent='';
 el('share').href='?plan='+plan.value+'&busy='+n+'#demo';
}
for(const b of document.querySelectorAll('[data-n]'))b.onclick=()=>{busy.value=b.dataset.n;render()};
el('less').onclick=()=>{busy.stepDown();render()};
el('more').onclick=()=>{busy.stepUp();render()};
busy.oninput=plan.onchange=render;
render();el('demo').hidden=false;
for(const a of document.querySelectorAll('.interactive'))a.hidden=false;
if(['#demo','#twenty'].includes(location.hash))el(location.hash.slice(1)).scrollIntoView();
el('copy').onclick=async()=>{
 const url=el('share').href;
 try{
  await navigator.clipboard.writeText(url);
  if(el('share').href===url)el('copy-status').textContent='Link copied.';
 }catch{
  el('copy-status').textContent='Use “Link to this example” to copy the address.';
 }
};
