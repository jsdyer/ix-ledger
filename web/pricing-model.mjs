// Match the *total* listed speed. A PeeringDB interface may represent a bundle.
// Never infer a member's equipment, subscription or invoice from its interface count.
export function examples(card,member){
 if(!member || member[4]!==0 || !(member[3]>0))return [];
 const speed=member[3]/1000;
 // Prefer published packages. For totals between tiers, illustrate repeated
 // orders of the largest evenly dividing package in each optics family.
 // Keep the comparison small and avoid exotic assemblies of tiny ports.
 const matches=new Map();
 for(const plan of card.plans){
  const orders=speed/(plan.gbps*plan.ports);
  if(!Number.isInteger(orders)||orders<1||orders>4)continue;
  const family=plan.gbps+plan.optics;
  if((matches.get(family)?.orders??Infinity)<=orders)continue;
  matches.set(family,{plan,orders,speed});
 }
 const values=[...matches.values()];
 return (values.some(x=>x.orders===1)?values.filter(x=>x.orders===1):values)
  .sort((a,b)=>a.orders*a.plan.annual-b.orders*b.plan.annual);
}

export function quote({plan,orders,speed},backup=false){
 const base=orders*plan.annual;
 const extra=backup?orders*plan.backup:0;
 // The matching secondary package has the same published setup charge.
 const setup=orders*plan.setup*(backup?2:1);
 const annual=base+extra;
 return {base,extra,annual,setup,first:annual+setup,unit:annual/speed};
}

export function packageName({plan,orders}){
 const label=plan.ports+' × '+plan.gbps+'G'+(plan.optics?' '+plan.optics:'');
 return orders===1?label:orders+' orders of '+label;
}

// Find the range of each column separately. A cheap annual service can cost
// more to install. Only combine amounts that belong to the same order.
export function bounds(options){
 const range=key=>[Math.min(...options.map(o=>o[key])),Math.max(...options.map(o=>o[key]))];
 const [low,high]=range('annual'),[setupLow,setupHigh]=range('install'),[firstLow,firstHigh]=range('first');
 return {low,high,setupLow,setupHigh,firstLow,firstHigh};
}

// Only combine checked schedules from the same comparison year.
export function subtotal(rows,card,checks,vanixExamples,extraSchedules={},extraExamples=()=>[]){
 const priced=[],skipped=[];
 for(const {id,name,city,b} of rows){
  const extra=extraSchedules[id];
  const key=id===24?'torix':id===863?'vanix':extra?.key;
  const check=checks?.[key];
  for(const member of b.members){
   const item={id,name,city,asn:member[0]};
   const reasons=[];
   if(member[4])reasons.push('missing speed');
   if(!key)reasons.push('no fee schedule here');
   else if(extra&&!extra.subtotal)reasons.push(extra.reason);
   else if(extra&&extra.year!==2026)reasons.push('different fee year');
   else if(check?.status==='changed')reasons.push('schedule changed');
   else if(check?.status!=='matched'||!/^\d{4}-\d{2}-\d{2}$/.test(check.checked??''))reasons.push('schedule unverified');
   else if(key==='torix'&&card.year!==2026)reasons.push('different fee year');
   if(reasons.length){skipped.push({...item,reason:reasons.join(' and ')});continue}
   const plans=key==='torix'?examples(card,member).map(o=>{
    const q=quote(o);
    return {label:packageName(o),annual:q.annual,install:q.setup};
   }):extra?extraExamples(id,member):vanixExamples(member,2026);
   if(!plans.length||!plans.every(p=>Number.isFinite(p.annual)&&(p.annual>0||(key==='yycix'&&p.annual===0))&&Number.isFinite(p.install)&&p.install>=0)){
    skipped.push({...item,reason:'no matching service example'});
    continue;
   }
   const options=plans.map(p=>({...p,first:p.annual+p.install}));
   priced.push({...item,checked:check.checked,options,...bounds(options)});
  }
 }
 const sum=field=>priced.length?priced.reduce((s,p)=>s+p[field],0):null;
 return {priced,skipped,...Object.fromEntries(['low','high','setupLow','setupHigh','firstLow','firstHigh'].map(k=>[k,sum(k)]))};
}
