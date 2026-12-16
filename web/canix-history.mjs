// Reviewed CANIX announcements. An announcement can describe an earlier event.
// Keep dated directory records and operational claims independent.
const blog = 'https://blog.canix.ca/';
const atlantic = {
  date:'2026-09-01', published:'2026-09-09', post:'atlantic-ixps-joins-canix',
  kind:'Merger', note:'Atlantic IXPs merged with CANIX. The local exchange already existed.'
};
export const cities = [
  {id:5135, city:'Regina', date:'2026-12-10', post:'canix-regina', kind:'Opened to peers',
    note:'CANIX opened its Saskatchewan exchange at SPYR Network, 2002 Victoria Avenue.'},
  {id:5137, city:'Winnipeg', date:'2026-11-27', post:'canix-winnipeg', kind:'Opened to peers',
    note:'CANIX opened at 167 Lombard Avenue. MBIX is a separate Winnipeg exchange.'},
  {...atlantic,id:5088,city:'Charlottetown',previous:'PEIX'},
  {...atlantic,id:906,city:'Halifax',previous:'HFXIX'},
  {...atlantic,id:2070,city:'Moncton',previous:'MonctonIX'},
  {id:4861, city:'Toronto', published:'2025-10-21', post:'2025-q4-toronto-launch', kind:'Launch announced',
    note:'CANIX reported three Toronto sites in its first phase. TorIX operates separately.'},
  {id:2584, city:'Ottawa', published:'2025-09-03', post:'2025-q3-ottawa-tech-update', kind:'Operations update',
    note:'CANIX reported that its operations team had taken over from the Ottawa–Gatineau exchange volunteers. Look for OGIX in older lists.'},
  {id:4604, city:'Québec City', period:'Jan–Mar 2025', published:'2025-06-01', post:'2025-q2-quebec-city-tech-update', kind:'Deployment began',
    note:'CANIX dates the first steps of its Québec City rollout to early 2025. The post gives no opening day.'},
  {id:355, city:'Montréal', period:'1995', published:'2025-10-26', post:'the-internet-is-evolving-and-so-are-we', kind:'QIX launched',
    note:'RISQ launched QIX in Montréal in 1995. In 2013, QIX became an independent non-profit. Its earlier names remain in the directory history.'}
];
export const article = city => blog + city.post + '/';
export const historyUrl = id => '?view=canix&exchange='+id+'#canix';
export const cityFor = id => cities.find(c=>c.id===id);
const dateFormat = new Intl.DateTimeFormat('en-CA',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
export const day = date => dateFormat.format(new Date(date+'T00:00:00Z'));
export const eventLabel = city => city.period || day(city.date || city.published);

export function observations(city, editions) {
  const rows = [];
  for (const [date,edition] of editions) {
    const record = edition.get(city.id);
    if (record) rows.push({date,name:record.name,count:new Set(record.members.map(m=>m[0])).size});
  }
  rows.sort((a,b)=>a.date.localeCompare(b.date));
  const first=rows[0], last=rows.at(-1);
  const gap = first && city.kind==='Opened to peers' && city.date && first.date<city.date
    ? (Date.parse(city.date)-Date.parse(first.date))/86400000 : null;
  return {first,last,gap};
}
