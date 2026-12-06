import {regionalCoverage} from './exchange-names.mjs?v=regions';
import {node,link} from './ui.mjs?v=places';

export function regionNote(editions,network){
 const coverage=regionalCoverage(editions),dates=[...editions.keys()];
 const note=node('details',null,'region-note');
 const list=names=>new Intl.ListFormat('en-CA').format(names);
 const heading=coverage.unknown.length||!coverage.missing.length?'Which provinces and territories appear here?':
  'No exchange city listed in '+list(coverage.missing)+'. What does that mean?';
 const totals=node('p',network?'The network map only shows matching listings on your two dates. ':'');
 totals.append('Across all '+dates.length+' saved PeeringDB snapshots from '+dates[0]+' to '+dates.at(-1)+
  ', the directory cities for '+coverage.count+' distinct Canadian exchange IDs cover '+coverage.covered+' of '+coverage.total+' provinces and territories.');
 if(coverage.unknown.length)totals.append(' We still need to classify '+list(coverage.unknown)+', so the region count is incomplete.');
 const context=node('p','An internet exchange is a shared place where networks can hand traffic to one another. The map is cropped to southern Canada. The count above checks the entire Canadian archive, including cities outside the map. Networks can connect privately or at an exchange elsewhere. These records cannot tell us where a particular connection travels or rule out an unlisted exchange.');
 const examples=node('ul');
 function example(start,title,url,end){
  const item=node('li',start);item.append(link(title,url),end);examples.append(item);
 }
 example('Saint John is in New Brunswick. St. John’s is in Newfoundland and Labrador. The province describes the ',
  'Atlantic Cable Facility','https://www.gov.nl.ca/releases/2025/iet/0417n04/',
  ', a fibre link between St. John’s and Halifax. A cable carries traffic between places. The cable itself does not tell us where networks exchange traffic.');
 example('In the North, the ','Dempster Fibre Line','https://yukon.ca/dempster-fibre-project',
  ' runs 778 km from Dawson City, Yukon, to Inuvik, Northwest Territories. This map only marks exchanges, so the line has no marker.');
 example('In 2018, CIRA described ','discussions about a local exchange in Iqaluit','https://www.cira.ca/en/resources/news/state-of-internet/building-not-just-bringing-internet-iqaluit/',
  '. That proposal alone cannot establish whether an exchange operates there today.');
 const sources=node('p','Compare ');
 sources.append(link('CIRA’s Canadian exchange list','https://www.cira.ca/en/net-good/network-resilience/ixps/'),' and ',
  link('the Internet Society’s IXP Tracker','https://pulse.internetsociety.org/en/ixp-tracker/country/CA/'),
  '. Their coverage and dates can differ from this archive.');
 if(network)sources.append(' ',link('Browse all exchange cities','./#exchange-map'));
 note.append(node('summary',heading),totals,context,examples,sources);
 return note;
}
