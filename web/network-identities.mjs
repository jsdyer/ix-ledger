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
