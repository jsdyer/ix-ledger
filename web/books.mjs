// CIRA FY26 financial statements, printed page 4. Amounts in dollars.
export const filings={
  2025:{revenue:42642113,registration:33812301,expenses:44556600,netGood:4352047,other:12657880,sale:9940000,surplus:10743393},
  2026:{revenue:44877136,registration:35097504,expenses:47205336,netGood:4126431,other:3204807,sale:0,surplus:876607},
};
export function bridge(yr){
  const r=filings[yr],first=r.revenue-r.expenses;
  if(first+r.other!==r.surplus)throw Error('CIRA totals do not reconcile');
  return {...r,first};
}
