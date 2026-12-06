import {simulate} from './model.mjs';
const el=id=>document.getElementById(id),plans=JSON.parse(el('demo').dataset.rates);
const busy=el('busy'),plan=el('plan'),money=n=>'$'+n.toLocaleString('en-CA');
const params=new URLSearchParams(location.search);
if(['0','1','2'].includes(params.get('plan')))plan.value=params.get('plan');
if(/^\d{1,3}$/.test(params.get('busy'))&&Number(params.get('busy'))<=864)busy.value=params.get('busy');
function render(){
 const n=Number(busy.value),p=plans[plan.value],s=simulate(p,n);
 el('pattern').textContent='Ordinary traffic is '+s.low+' Gbps. Busy intervals reach '+s.high+' Gbps. The service threshold is '+p.threshold+' Gbps.';
 el('duration').textContent=Math.floor(n/12)+' h '+(n%12)*5+' min';
 busy.setAttribute('aria-valuetext',el('duration').textContent);
 el('less').disabled=n===0;el('more').disabled=n===864;
 for(const b of document.querySelectorAll('[data-n]'))b.setAttribute('aria-pressed',String(Number(b.dataset.n)===n));
 el('demo').style.setProperty('--busy',n/s.total*100+'%');
 el('counts').textContent='Busy readings in gold · '+n+'. The white line marks the first 5%. Busy readings still counted · '+Math.max(0,n-s.discard)+'.';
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
 el('price').textContent=money(s.price);
 el('why').textContent=s.over?'Above '+p.threshold+' Gbps. If this persists and TorIX upgrades the service, the full tier costs '+money(p.full-p.annual)+' more per year.':'Within '+p.threshold+' Gbps. The lower tier fits this pattern. Try 36 hours, then add five minutes.';
 el('compare').textContent='Same '+p.gbps+' Gbps port. At 36 busy hours the example uses '+money(p.annual)+' a year. At 36 hours and five minutes it illustrates the '+money(p.full)+' full rate if upgraded.';
 el('share').href='?plan='+plan.value+'&busy='+n+'#demo';
}
for(const b of document.querySelectorAll('[data-n]'))b.onclick=()=>{busy.value=b.dataset.n;render()};
el('less').onclick=()=>{busy.stepDown();render()};
el('more').onclick=()=>{busy.stepUp();render()};
busy.oninput=plan.onchange=render;
render();el('demo').hidden=false;
if(location.hash==='#demo')el('demo').scrollIntoView();
