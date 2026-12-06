import {cities} from './network-map.mjs';
import {cityPlot} from './city-plot.mjs';
import {cityName} from './network-model.mjs?v=fees2';
import {label} from './exchange-names.mjs';
import {get,node,fmt} from './ui.mjs?v=traffic3';

export function exchangePicker(choices,editions,select){
 const panel=get('exchange-map'),box=get('exchange-plot');
 const groups=new Map();
 const lastSeen=new Map();
 for(const [day,records] of editions)for(const id of records.keys())lastSeen.set(id,day);
 for(const ix of choices){
  const city=cityName(ix.city);
  if(!groups.has(city))groups.set(city,[]);
  groups.get(city).push(ix);
 }
 const order=[...cities.keys()].filter(c=>groups.has(c)).concat([...groups.keys()].filter(c=>!cities.has(c)));
 let selected,date,city,dirty=true;
 const initialCity=new URL(location.href).searchParams.get('mapCity');
 function sync(){
  const url=new URL(location.href);
  if(panel.open){url.hash='exchange-map';url.searchParams.set('mapCity',city)}
  else{if(url.hash==='#exchange-map')url.hash='';url.searchParams.delete('mapCity')}
  history.replaceState(null,'',url);
 }
 function follow(){
  if(location.hash==='#exchange-map'){
   panel.open=true;
   requestAnimationFrame(()=>panel.scrollIntoView());
  }
 }
 window.addEventListener('hashchange',follow);
 follow();
 function draw(){
  if(!panel.open||!dirty)return;
  dirty=false;
  const {plot,add}=cityPlot(),buttons=node('div',null,'net-cities');
  const results=node('div',null,'exchange-choices');
  results.setAttribute('aria-live','polite');
  function show(next){
   city=next;panel.dataset.city=city;
   for(const b of buttons.children)b.setAttribute('aria-pressed',String(b.dataset.city===city));
   for(const pin of plot.querySelectorAll('.net-pin'))pin.classList.toggle('chosen',pin.dataset.city===city);
   results.replaceChildren(node('strong',city+' · Choose an exchange to compare using the selected dates'));
   for(const ix of groups.get(city)){
    const record=editions.get(date).get(ix.id);
    const b=node('button',label(ix));b.type='button';
    const last=lastSeen.get(ix.id);
    b.append(node('small',record?fmt(record.members.length)+' listed networks on '+date:
     last<date?'Last seen here on '+last:'Absent from the '+date+' snapshot'));
    b.setAttribute('aria-pressed',String(ix.id===selected));
    b.onclick=()=>select(ix.id);results.append(b);
   }
  }
  for(const [i,name] of order.entries()){
   const n=groups.get(name).length,amount=n+' exchange'+(n===1?'':'s');
   const b=node('button','');b.type='button';b.dataset.city=name;
   b.append(node('b',String(i+1)),name+' ('+n+')');
   b.onclick=()=>{show(name);sync()};buttons.append(b);
   if(cities.has(name))add(name,i,city,'all',amount,name+' · '+amount,()=>{
    show(name);sync();results.scrollIntoView({block:'nearest'});
   });
  }
  box.replaceChildren(plot,buttons,results);show(city);
 }
 panel.addEventListener('toggle',()=>{draw();sync()});
 return (key,to)=>{
  if(selected===key&&date===to)return;
  if(selected!==key)city=selected==null&&groups.has(initialCity)?initialCity:cityName(choices.find(ix=>ix.id===key).city);
  selected=key;date=to;dirty=true;draw();
 };
}
