// The chart and its evidence load before the separate exchange directory.
const params = new URLSearchParams(location.search);
const panel = document.getElementById('port-story');
const picker = document.getElementById('line-choice');
const next = document.getElementById('line-next');
const charts = [...panel.querySelectorAll('[data-line]')];
const linkedRecord = ['network','view','exchange','pair','books','query','from','to'].some(k=>params.has(k))
  || (location.hash && location.hash!=='#port-story');
if (linkedRecord && !params.has('line')) {
  panel.hidden = true;
  document.querySelector('.rack').classList.add('short-rack');
  document.getElementById('line-home').hidden = false;
} else {
  const active = charts.findIndex(el => el.dataset.line===params.get('line'));
  picker.selectedIndex = Math.max(active, 0);
  function show(write) {
    for (const chart of charts) chart.hidden = chart.dataset.line!==picker.value;
    if (write) history.replaceState(null,'','?line='+picker.value+'#port-story');
  }
  picker.onchange = () => show(true);
  next.onclick = () => {
    picker.selectedIndex = (picker.selectedIndex+1)%charts.length;
    show(true);
  };
  show(false);
  const controls = panel.querySelector('.line-picker');
  controls.hidden = charts.length<2;
  // Keep the tab sequence and the compact heading in the same order.
  if(!controls.hidden){
    const size = matchMedia('(max-width:850px)');
    function place() {
      if(size.matches) panel.prepend(controls);
      else panel.append(controls);
    }
    size.addEventListener('change',place);
    place();
  }
}
