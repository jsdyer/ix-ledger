// The same columns appear on the network map and in the exchange calculators.
// A missing installation charge cannot be treated as a zero-dollar installation.
export const money=n=>'$'+n.toLocaleString('en-CA',{minimumFractionDigits:Number.isInteger(n)?0:2,maximumFractionDigits:2});
export function feeTable(caption,rows){
 const table=document.createElement('table');
 table.className='fee-table';
 table.createCaption().textContent=caption;
 const header=table.createTHead().insertRow(),body=table.createTBody();
 for(const title of ['Service','Each year','New setup','12 months + setup']){
  const th=document.createElement('th');th.scope='col';th.textContent=title;header.append(th);
 }
 for(const [label,...values] of rows){
  const row=body.insertRow(),th=document.createElement('th');
  th.scope='row';th.append(label);row.append(th);
  values.forEach((value,i)=>{
   const cell=row.insertCell();
   cell.dataset.label=header.cells[i+1].textContent;
   cell.append(typeof value==='number'?money(value):value);
  });
 }
 const wrap=document.createElement('div');wrap.className='fee-table-wrap';wrap.append(table);
 return wrap;
}
export const feeRow=({label,annual,install})=>[label,annual,install??'Unlisted',install==null?'Unknown':annual+install];
