"""Render a few complete single-interface listings from the validated archive."""
from datetime import date
from html import escape
from urllib.parse import urlencode


def line_rows(spec, editions):
    ix, asn, dates = spec['exchange'], spec['asn'], spec['dates']
    if (type(ix) is not int or type(asn) is not int or len(dates) != 4
            or dates != sorted(set(dates))):
        raise ValueError("Choose one exchange, one ASN and four ordered, distinct dates")
    result = []
    for day in dates:
        exchange = next((x for x in editions.get(day, []) if x['id'] == ix), None)
        row = next((m for m in exchange['members'] if m[0] == asn), None) if exchange else None
        # Never substitute zero, add multiple ports or compare a partial total.
        if (not row or row[2] != 1 or row[4] != 0 or type(row[3]) is not int or row[3] <= 0):
            raise ValueError(f"Check the single interface for AS{asn} at {ix} on {day}")
        result.append(dict(day=day, network=row[1], ix=exchange['name'],
                           city=exchange['city'], mbps=row[3]))
    return result


def chart(spec, rows, key, hidden):
    ix, asn = spec['exchange'], spec['asn']
    first, last = rows[0], rows[-1]
    peak = max(r['mbps'] for r in rows)
    bars, sources = [], []
    for row in rows:
        day, speed = row['day'], row['mbps']
        d = date.fromisoformat(day)
        query = urlencode(dict(exchange=ix, query='AS'+str(asn), **{'from': day, 'to': day}))
        href = '?' + escape(query) + '#networks'
        parent = f'https://data.caida.org/datasets/peeringdb-v2/{d:%Y/%m}/peeringdb_2_dump_{d:%Y_%m_%d}.json'
        date_text = f'{d.day} {d:%b %Y}'
        bars.append(
            f'<a href="{href}" class="jack" aria-label="Open the listing for {date_text}, {speed/1000:g} Gbps">'
            f'<time datetime="{day}"><span>{d.day} {d:%b}</span> {d.year}</time>'
            f'<i aria-hidden="true" style="--span:{100*speed/peak:.4f}%"></i>'
            f'<b>{speed/1000:g} <span>Gbps</span></b></a>')
        sources.append(
            f'<li>{date_text} · {escape(row["ix"])} · {escape(row["network"])} · {speed:,} Mbps '
            f'<a href="./data/{day}.json">Canadian extract</a> · '
            f'<a href="{parent}">CAIDA file</a></li>')
    change = last['mbps']/first['mbps']
    ratio = f'{change:.2f}'.rstrip('0').rstrip('.')
    mark = '' if change == float(ratio) else '≈'
    year = first['day'][:4]
    phrase = (f'{mark}{ratio}× the speed listed in {year}' if change >= .01
              else f'Under 1% of the speed listed in {year}')
    limit = "classroom Wi-Fi speeds" if asn == 35998 else "speeds at individual sites"
    cities = ' → '.join(escape(name) for name in dict.fromkeys(r['ix'] for r in rows))
    return f'''<article data-line="{key}"{hidden}>
      <div class="line-place">PeeringDB · {cities}{" · "+escape(last["city"]) if last["city"] not in cities else ""}</div>
      <h2>{escape(last['network'])}</h2>
      <p class="line-change">{phrase}</p>
      <div class="line-bars">{"".join(bars)}</div>
      <p class="line-caveat"><span>Select a bar for its exchange listing. </span>These figures don’t measure traffic or {limit}.</p>
      <div class="line-actions"><a href="?line={key}#port-story">Link<span> to chart</span></a>
      <a href="?network=AS{asn}&amp;from={first['day']}&amp;to={last['day']}#network">Map<span> this network</span> →</a></div>
      <details><summary>Check the figures</summary>
        <p>Exchange {ix} · Network AS{asn}. PeeringDB lists one interface for this network at this exchange on each of these dates. Bars start at zero and use the largest speed shown here. Divide megabits per second (Mbps) by 1,000 for gigabits per second (Gbps). The ratio compares the last and first dates.</p>
        <p>These are snapshots. A different speed can reflect a directory correction, and the date need not be an upgrade date. A listing alone cannot identify the route your data takes or who exchanges traffic.</p>
        <ol>{"".join(sources)}</ol>
        <p>The CAIDA UCSD <a href="https://www.caida.org/catalog/datasets/peeringdb/">PeeringDB Dataset</a>. In each large JSON file, match the exchange ID to ixlan. Check netixlan records for this network number and LAN, with status “ok” and operational other than false. The speed field is in Mbps.</p>
      </details>
    </article>'''


def stories(config, editions):
    if not config:
        raise ValueError('Choose at least one port story')
    choices, panels, seen = [], [], set()
    for item in config:
        rows = line_rows(item, editions)
        key = f'{item["exchange"]}-{item["asn"]}'
        if key in seen:
            raise ValueError("Duplicate port story")
        seen.add(key)
        choices.append(f'<option value="{key}">{escape(rows[-1]["network"])}</option>')
        panels.append(chart(item, rows, key, ' hidden' if panels else ''))
    return f'''<section id="port-story" aria-label="Listed connection speeds over time">
    <div id="line-cases" aria-live="polite">{"".join(panels)}</div>
    <div class="line-picker" hidden>
      <label for="line-choice">Choose a network</label>
      <select id="line-choice">{"".join(choices)}</select>
      <button type="button" id="line-next" aria-label="Next network"><span>Next </span>→</button>
    </div>
    </section>'''
