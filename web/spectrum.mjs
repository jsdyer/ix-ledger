// ISED final results, updated 20 December 2021. Licences won excludes transitioned
// licences. Total price includes both clock and assignment prices. These links
// identify related carriers by reviewed ARIN registrations, never by substring.
const source='https://ised-isde.canada.ca/site/spectrum-management-telecommunications/en/spectrum-allocation/spectrum-auctions/spectrum-auction-publications/3500-mhz-auction-final-results';
const total=8911563543;
const bidders=[
 [[812],'Rogers Communications Canada Inc.',325,3325600269],
 [[577],'Bell Mobility Inc.',271,2074088697], // Bell Canada network, related mobile bidder
 [[852,54841],'TELUS Communications Inc.',142,1947488091],
 [[5769],'Vidéotron ltée',294,829966483],
 [[11290],'Cogeco Connexion Inc.',38,295091254],
 [[4540],'Sogetel inc.',15,14538000],
 [[396420],'Valley Fiber Ltd.',8,4808000],
 [[32277],'TBayTel',4,1106743],
 [[33164],'Iristel Inc.',8,483219],
];
const money=n=>'$'+n.toLocaleString('en-CA');
function element(tag,text){
 const e=document.createElement(tag);
 if(text)e.textContent=text;
 return e;
}
function link(label,url){
 const a=element('a',label);
 a.href=url;
 return a;
}

export function spectrumContext(asns){
 const selected=new Set(Array.from(asns,Number));
 const matches=bidders.filter(([ids])=>ids.some(id=>selected.has(id)));
 if(!matches.length)return null;
 const box=element('aside');
 box.className='net-spectrum';
 box.append(element('h3','What did the carrier bid for wireless spectrum?'));
 for(const [ids,name,count,price] of matches){
  const p=element('p',name+' won '+count+' licences for ');
  p.append(element('strong',money(price)),', '+(100*price/total).toFixed(2)+'% of the national auction total.');
  const bar=element('meter');
  bar.max=total;
  bar.value=price;
  bar.setAttribute('aria-label',name+' share of the auction total');
  bar.setAttribute('aria-valuetext',(100*price/total).toFixed(2)+'%');
  bar.style.display='block';
  bar.style.width='100%';
  const labels=ids.filter(id=>selected.has(id)).map(id=>link('AS'+id,'https://rdap.arin.net/registry/autnum/'+id));
  const related=element('small','Related network'+(labels.length===1?'':'s')+' in ARIN · ');
  labels.forEach((a,i)=>related.append(i?' · ':'',a));
  p.append(bar,related);
  box.append(p);
 }
 box.append(element('p','Canada’s 2021 auction for the 3500 MHz band totalled CAD '+money(total)+'. These one-time auction prices cover spectrum licences across service areas. They are separate from exchange fees and stay fixed as you change snapshot dates.'));
 const details=element('details');
 details.append(element('summary','Compare the three largest winning totals'));
 const list=element('ol');
 for(const [,name,count,price] of bidders.slice(0,3)){
  list.append(element('li',name+' · '+money(price)+' · '+count+' licences'));
 }
 details.append(list);
 const sources=element('p');
 sources.append(link('ISED auction results by bidder and area',source),' · ',
  link('Explore 3550 MHz in Spectrum Explorer','https://coolcode.ca/spectrum-explorer/?mhz=3550#spectrum'),' · ',
  link('Find licensed radio sites in Spectrum Atlas','https://coolcode.ca/spectrumatlas/'));
 box.append(details,sources);
 return box;
}
