"""Render the static explanations from the same fee cards and snapshot as IX Ledger."""
from datetime import date
from html import escape
import json


def publish(stage, day, exchanges, check):
    card=json.loads((stage/'data/pricing.json').read_text())
    if card['year']!=2026:
        raise ValueError('Review the 95th percentile examples for the new fee year')
    rates=[]
    for sub in card['subrates']:
        full=next(p for p in card['plans'] if p['ports']==1 and
                  (p['gbps'],p['optics'])==(sub['gbps'],sub['optics']))
        rates.append(dict(sub,full=full['annual']))
    if [(r['gbps'],r['threshold'],r['optics'],r['annual'],r['full'],r['setup']) for r in rates]!=[
        (10,1,'',750,1750,500),(100,30,'LR1',7500,12000,500),(100,30,'LR4',9000,15000,500)]:
        raise ValueError('Review burst calculator examples')
    rows=''.join(f"<tr><th>{r['gbps']}G {r['optics']}</th><td>{r['threshold']}G</td>"
                 f"<td>${r['annual']:,}</td><td>${r['full']:,}</td></tr>" for r in rates)
    tor=next((e for e in exchanges if e['id']==24),None)
    examples=[]
    if tor:
        for speed,picks in [(10,[23419,5664,15348]),(100,[19679,239,57976])]:
            members=[m for m in tor['members'] if m[2:5]==[1,speed*1000,0]]
            members.sort(key=lambda m:picks.index(m[0]) if m[0] in picks else len(picks))
            links=' · '.join(f'<a href="../?exchange=24&amp;to={day}&amp;priceAsn={m[0]}#pricing">{escape(m[1])} (AS{m[0]})</a>' for m in members[:3])
            examples.append(f'<p><strong>{len(members)} networks</strong> listed a single {speed} Gbps interface on {day}.</p><p>{links}</p>')
        examples.append(f'<a href="https://data.caida.org/datasets/peeringdb-v2/{day[:4]}/{day[5:7]}/peeringdb_2_dump_{day.replace("-","_")}.json">CAIDA’s PeeringDB snapshot (large JSON)</a>')
    note='The weekly check flagged the price page. Confirm these saved examples with TorIX.' if check.get('status')!='matched' else 'Price page matched the reviewed copy on '+check['checked']+'.'
    if date.today().year>card['year']:
        note+=' These are historical rates. Check the new schedule.'
    page=stage/'95th-percentile-billing/index.html'
    html=page.read_text()
    for key,value in dict(RATES=escape(json.dumps(rates),quote=True),ROWS=rows,EXAMPLES=''.join(examples) or 'Toronto listings unavailable.',NOTE=note).items():
        html=html.replace('{{'+key+'}}',value)
    page.write_text(html)
