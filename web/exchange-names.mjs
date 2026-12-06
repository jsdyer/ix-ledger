import {cityName} from './network-model.mjs?v=fees2';

// Reviewed PeeringDB name_long / aka values, shortened for display. Match the
// dated short name so a renamed record never acquires its successor's branding.
// Sources and refresh procedure are in README.md. Unknown names stay verbatim.
const descriptions=new Map(Object.entries({
 TorIX:'Toronto Internet Exchange',
 'PIX Vancouver':'Peer1 Internet Exchange','PIX Montreal':'Peer1 Internet Exchange','PIX Toronto':'Peer1 Internet Exchange',
 OttIX:'Ottawa Internet Exchange',QIX:'Quebec Internet Exchange','QIX Montreal':'Quebec Internet Exchange',
 'QIX Quebec city':'Quebec Internet Exchange',VANTX:'BCNET Vancouver Transit Exchange',
 'Equinix Toronto':'Equinix Internet Exchange','Equinix Montreal':'Equinix Internet Exchange',
 GTIIX:'Greater Toronto International Internet Exchange',YYCIX:'Calgary Internet Exchange',
 MBIX:'Manitoba Internet Exchange',WPGIX:'Winnipeg Internet Exchange',VANIX:'Vancouver Internet Exchange',
 HFXIX:'Halifax Internet Exchange',YEGIX:'Edmonton Internet Exchange','MegaIX Toronto':'Megaport Internet Exchange',
 YXEIX:'Saskatoon Internet Exchange',MonctonIX:'Moncton Internet Exchange',SJIX:'Saint John Internet Exchange',
 'UNM-Exch Canada-West':'UNMETERED.Exchange',OGIX:'Ottawa–Gatineau Internet Exchange',
 CSIX:'CloudSingularity Internet Exchange',FNIX:'First Nations Internet Exchange',ONIX:'Ontario Internet Exchange',
 XSIX:'Xentain Solutions Internet Exchange','XSIX VAN':'Xentain Solutions Internet Exchange',
 FVIXP:'Free Virtual Internet Exchange',
}));
const provinces=new Map(Object.entries({
 Vancouver:'BC',Calgary:'AB',Edmonton:'AB',Saskatoon:'SK',Regina:'SK',Winnipeg:'MB',
 Waterloo:'ON',Toronto:'ON',Bradford:'ON',Ottawa:'ON',Beauharnois:'QC',Montreal:'QC',
 "St. John's":'NL','St. John’s':'NL',Whitehorse:'YT',Yellowknife:'NT',Iqaluit:'NU',
 'Quebec City':'QC','Saint John':'NB',Moncton:'NB',Charlottetown:'PE',Halifax:'NS',
}));
export function place(ix){
 const city=cityName(ix.city);
 if(city==='Ottawa'&&/Gatineau/i.test(ix.city))return 'Ottawa, ON / Gatineau, QC';
 return city+(provinces.has(city)?', '+provinces.get(city):'');
}
export function shortName(ix){
 const city=cityName(ix.city);
 if(ix.name.toLowerCase().endsWith(' '+city.toLowerCase())&&!/Gatineau/i.test(ix.city))
  return ix.name+(provinces.has(city)?', '+provinces.get(city):'');
 return ix.name+' · '+place(ix);
}
export function longName(ix){
 return descriptions.get(ix.name)||(/^CANIX /.test(ix.name)?'Canada’s Internet Exchanges':'');
}
export function label(ix){
 return shortName(ix)+(longName(ix)?' — '+longName(ix):'');
}

const regions=new Map(Object.entries({
 BC:'British Columbia',AB:'Alberta',SK:'Saskatchewan',MB:'Manitoba',ON:'Ontario',QC:'Quebec',
 NB:'New Brunswick',NS:'Nova Scotia',PE:'Prince Edward Island',NL:'Newfoundland and Labrador',
 YT:'Yukon',NT:'the Northwest Territories',NU:'Nunavut',
}));

// Count the whole archive independently of the current network and two dates.
// Unrecognized cities make a claim of geographic absence unsafe.
export function regionalCoverage(editions){
 const seen=new Set(),unknown=new Set(),ids=new Set();
 for(const records of editions.values())for(const ix of records.values()){
  ids.add(ix.id);
  const city=cityName(ix.city),code=provinces.get(city);
  if(code)seen.add(code);else unknown.add(city);
  if(city==='Ottawa'&&/Gatineau/i.test(ix.city))seen.add('QC');
 }
 const missing=[...regions].filter(([code])=>!seen.has(code)).map(([,name])=>name);
 return {count:ids.size,covered:seen.size,total:regions.size,missing,unknown:[...unknown]};
}
