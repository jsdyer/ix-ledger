// Two possible readings. With nearest rank, only their counts matter.
export function simulate(plan,busy){
 if(!Number.isInteger(busy)||busy<0||busy>864)throw new RangeError('Busy intervals outside the slider');
 const total=30*24*12,discard=total-Math.ceil(total*.95);
 const low=plan.gbps===10 ? 0.6 : 20,high=plan.gbps===10?6:60;
 const percentile=busy>discard?high:low;
 const over=percentile>plan.threshold;
 return {total,discard,low,high,percentile,over,price:over?plan.full:plan.annual};
}
