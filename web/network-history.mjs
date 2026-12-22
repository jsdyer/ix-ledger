import {archiveUrl,csv,fmt,get,node} from './ui.mjs?v=traffic3';
import {exchangeHistory,historyRows,historyColumns} from './network-history-model.mjs';

export const historyLayout=`
 <section id="net-history" aria-labelledby="nh-title" tabindex="-1" hidden>
  <div class="nh-top">
   <h3 id="nh-title">Exchange history</h3>
   <button type="button" id="nh-export">All dates (.csv)</button>
  </div>
  <p id="nh-scope"></p>
  <div class="nh-legend">
   <span data-state="listed">Listed</span>
   <span data-state="incomplete">Some or all speeds missing</span>
   <span data-state="absent">No listing</span>
   <span data-state="missing">Exchange missing</span>
  </div>
  <div class="nh-row nh-axis" aria-hidden="true">
   <span>Exchange</span><div id="nh-scale"></div><span>Listed speeds</span>
  </div>
  <div id="nh-rows"></div>
  <div class="nh-control">
   <button type="button" id="nh-prev" aria-label="Previous snapshot">←</button>
   <input type="range" min="0" id="nh-index" aria-label="Preview a snapshot">
   <button type="button" id="nh-next" aria-label="Next snapshot">→</button>
  </div>
  <div class="nh-bottom">
   <div role="status"><strong id="nh-date"></strong> <span id="nh-count"></span></div>
   <button type="button" id="nh-compare">Compare with latest</button>
  </div>
  <p class="nh-help">Tap a column or move the slider to preview a date. Each column is a saved list. Time between lists varies. Changing coverage can leave gaps.</p>
 </section>`;

function reading(cell){
 if(cell.state==='missing')return 'Exchange missing';
 if(cell.state==='absent')return 'No listing';
 if(cell.gbps===null)return 'Speed unknown';
 return fmt(cell.gbps)+' Gbps'+(cell.missing?' known':'');
}

// The cursor only previews a date. Change the two-date comparison on an
// explicit action so a person scrubbing the archive keeps the original view.
export function drawHistory(editions,selection,to,{day,safe,compare}){
 const panel=get('net-history');
 panel.hidden=!selection.size;
 if(panel.hidden)return;
 const history=exchangeHistory(editions,selection);
 const {dates,rows}=history,last=dates.length-1;
 const present=dates.filter(entry=>entry.count);
 if(!present.length){panel.hidden=true;return}
 get('nh-scope').textContent='Listed on '+present.length+' of '+dates.length+' snapshots across '+
  rows.length+' exchange'+(rows.length===1?'':'s')+' in all cities. Each row follows one exchange ID through renames and combines the selected ASNs.';
 const slider=get('nh-index'),prev=get('nh-prev'),next=get('nh-next'),action=get('nh-compare');
 slider.max=last;
 get('nh-scale').replaceChildren(node('span',dates[0].date.slice(0,4)),node('span',dates[last].date.slice(0,4)));
 const lines=rows.map(({name,cells})=>{
  const line=node('div',null,'nh-row'),label=node('span'),marks=node('div',null,'nh-marks'),value=node('strong');
  marks.setAttribute('aria-hidden','true');
  for(const [i,cell] of cells.entries()){
   const mark=node('i');
   mark.dataset.state=cell.state;
   mark.title=(cell.ix?.name||name)+' · '+day(dates[i].date)+' · '+reading(cell);
   mark.onclick=()=>preview(i);
   marks.append(mark);
  }
  line.append(label,marks,value);
  return {line,label,marks,value};
 });
 get('nh-rows').replaceChildren(...lines.map(item=>item.line));
 let cursor;
 function preview(index){
  const {date,count}=dates[index];
  slider.value=index;slider.setAttribute('aria-valuetext',day(date));
  prev.disabled=index===0;next.disabled=index===last;
  get('nh-date').textContent=day(date);
  get('nh-count').textContent=count?count+' exchange'+(count===1?'':'s'):'No listings';
  for(const [i,{marks,label,value}] of lines.entries()){
   const row=rows[i],cell=row.cells[index];
   label.textContent=cell.ix?.name||row.name;
   value.textContent=reading(cell);value.dataset.state=cell.state;
   if(cursor!=null)marks.children[cursor].classList.remove('nh-current');
   marks.children[index].classList.add('nh-current');
  }
  cursor=index;
  // Offer a useful comparison even at the latest date, or when both
  // endpoints have no directory listing for this selection.
  let other=dates[last];
  if(index===last)other=count?dates[0]:present[0];
  else if(!count&&!other.count)other=present.at(-1);
  action.hidden=last===0;
  action.textContent='Compare with '+day(other.date);
  action.onclick=()=>compare(...[date,other.date].sort());
 }
 slider.oninput=()=>preview(slider.valueAsNumber);
 prev.onclick=()=>preview(cursor-1);next.onclick=()=>preview(cursor+1);
 get('nh-export').onclick=()=>csv('ix-network-history',historyColumns,
  historyRows(history,selection,archiveUrl).map(row=>row.map(safe)));
 preview(dates.findIndex(entry=>entry.date===to));
}
