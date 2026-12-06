import {cities,outlines} from './network-map.mjs';

function svg(tag,attrs,text){
 const el=document.createElementNS('http://www.w3.org/2000/svg',tag);
 for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);
 if(text!=null)el.textContent=text;
 return el;
}

// Both views pair these clickable marks with equivalent HTML city buttons.
export function cityPlot(){
 const plot=svg('svg',{viewBox:'0 0 1068 400','aria-hidden':'true'});
 for(const d of outlines)plot.append(svg('path',{d,class:'net-land','fill-rule':'evenodd'}));
 const lines=svg('g',{}),pins=svg('g',{});plot.append(lines,pins);
 function add(city,i,selected,category,label,description,toggle){
  const [x,y,lx,ly]=cities.get(city);
  const mark=svg('g',{'data-period':category,class:'net-pin'+(city===selected?' chosen':'')});
  mark.dataset.city=city;
  mark.append(svg('title',{},description));
  lines.append(svg('line',{x1:x,y1:y,x2:lx,y2:ly,class:'net-leader'}));
  mark.append(svg('circle',{cx:x,cy:y,r:7,class:'net-dot'}),
   svg('rect',{x:lx-64,y:ly-24,width:128,height:48,rx:8,class:'net-label'}),
   svg('text',{x:lx,y:ly-3,class:'net-place'},city),
   svg('text',{x:lx,y:ly+15,class:'net-value',...(label.length>13?{textLength:109,lengthAdjust:'spacingAndGlyphs'}:{})},label),
   svg('circle',{cx:lx,cy:ly,r:23,class:'net-number'}),
   svg('text',{x:lx,y:ly+11,class:'net-number'},i+1));
  mark.onclick=toggle;
  pins.append(mark);
 }
 return {plot,add};
}
