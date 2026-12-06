import {node,link} from './ui.mjs?v=traffic3';

// ARIN confirms the organization registered for a number. Keep the actual
// directory labels and memberships intact, including names used in older years.
const arin=asn=>'https://search.arin.net/rdap/?query=AS'+asn;
export function identity(selection){
 const notes=[];
 function note(title,copy,sources){
  const box=node('aside',null,'net-identity');
  box.append(node('strong',title),node('p',copy));
  sources.forEach(([label,url],i)=>box.append(i?' · ':'',link(label,url)));
  notes.push(box);
 }
 if(selection.has(25152))note('Which K-root server answered?',
  'RIPE NCC runs copies of a DNS root server that share the IPv4 address 193.0.14.129. This map shows exchanges listing its network, AS25152. To see where a particular query got an answer, replay a measured request in Anycast Compass.',
  [['Replay a Manitoba query','https://coolcode.ca/anycastcompass/?example=manitoba#map-panel'],['Who pays to host a copy?','https://coolcode.ca/anycastcompass/hosting-k-root/'],['RIPE NCC','https://www.ripe.net/analyse/dns/'],['IANA root addresses','https://www.iana.org/domains/root/servers']]);
 if([27299,55195,394354].some(asn=>selection.has(asn)))note('Why does CIRA have several network numbers?',
  'The directory lists the Canadian Internet Registration Authority’s .CA registry separately from its two DNS networks. Select one number below to see its exchanges. An exchange shared by two numbers counts once on the map. Fee examples treat each listing separately.',
  [['.CA registry at IANA','https://www.iana.org/domains/root/db/ca.html'],['Registry network',arin(27299)],['Cloud 1',arin(55195)],['Cloud 2',arin(394354)]]);
 if(selection.has(400200))note('Yes, the town has its own network number.',
  'ARIN registered AS400200 to the Town of New Glasgow, Nova Scotia, in November 2021. Halifax and Toronto are the exchange cities in the 1 December 2026 snapshot.',
  [['ARIN registration',arin(400200)],['Town listing in PeeringDB','https://www.peeringdb.com/asn/400200']]);
 if(selection.has(46156))note('SLF is Sun Life.',
  'The directory abbreviates the name to SLF. ARIN identifies AS46156 with Sun Life Assurance Company of Canada. Older snapshots show the network in both Montréal and Toronto.',
  [['ARIN registration',arin(46156)],['SLF in PeeringDB','https://www.peeringdb.com/asn/46156']]);
 if(selection.has(8075)||selection.has(14413))note('Why does LinkedIn appear separately from Microsoft?',
  'Microsoft acquired LinkedIn in December 2016. One company can operate several independently numbered networks. The directory lists LinkedIn under AS14413 and Microsoft under AS8075. IX Ledger follows each number across snapshots, so the purchase alone adds no listings to either map.',
  [['Microsoft annual report','https://www.microsoft.com/investor/reports/ar17/'],['LinkedIn registration',arin(14413)],['Microsoft registration',arin(8075)],
   selection.has(14413)?['Map Microsoft','?network=Microsoft#network']:['See LinkedIn in the archive','?network=LinkedIn&from=2018-11-01#network']]);
 if(selection.has(46489))note('Why does Twitch also match Amazon?',
  'The archive has used both Twitch and Amazon IVS for AS46489. A search follows the number through those name changes. The listed speeds cover the network and cannot isolate a streaming service.',
  [['Look up AS46489','?network=AS46489#network']]);
 return notes;
}
