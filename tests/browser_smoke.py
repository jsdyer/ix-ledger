"""Exercise IX Ledger at a project subpath in Chromium."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import csv
import json
import os
import shutil
import tempfile
import threading
from playwright.sync_api import sync_playwright
from atlas_browser import check_atlas

ROOT = Path(__file__).resolve().parents[1]


def check_city_picks(page,base):
    page.goto(base+'?network=Microsoft&from=2026-11-30&to=2026-12-01#network')
    page.wait_for_selector('#net-asns input:checked')
    assert 'December 2016' in page.inner_text('#net-identity')
    page.fill('#net-search','LinkedIn')
    assert page.is_hidden('#net-body')
    page.click('#net-recover')
    assert 'TorIX' in page.inner_text('#net-results')
    assert page.locator('#net-asns input:checked').input_value()=='14413'
    page.select_option('#net-from','2026-11-30')
    page.select_option('#net-to','2026-12-01')
    page.click('#net-more summary')
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    assert page.locator('#net-more [data-name="Zoom"]').count()==0
    page.click('#net-more [data-name="Town of New Glasgow"]')
    assert page.input_value('#net-from')=='2026-11-30'
    assert 'Nova Scotia' in page.inner_text('#net-identity')
    assert sorted(page.locator('#net-map button[data-city]').evaluate_all('bs=>bs.map(b=>b.dataset.city).filter(Boolean)'))==['Halifax','Toronto']
    page.click('#net-more summary')
    page.click('#net-more [data-name="Sun Life"]')
    assert page.input_value('#net-from')=='2018-11-01'
    assert 'AS46156' in page.inner_text('#net-identity')
    assert 'QIX' in page.inner_text('#net-results')
    page.reload()
    page.wait_for_selector('#net-map')
    assert page.input_value('#net-search')=='Sun Life'
    assert page.locator('#net-more [data-name="Sun Life"]').get_attribute('aria-pressed')=='true'
    page.fill('#net-search','Shaw')
    assert page.locator('#net-asns input:checked').count()==1
    assert page.locator('#net-asns input:checked').input_value()=='6327'
    page.click('#net-more summary')
    page.click('#net-more [data-name="Yahoo"]')
    assert 'VANIX' in page.inner_text('#net-results')
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def check_kelowna(page, base):
    for width in (320, 1200):
        page.set_viewport_size(dict(width=width, height=900))
        page.goto(base + '?exchange=863#kelowna')
        page.wait_for_selector('#kelowna-jump')
        assert page.url.endswith('#kelowna')
        assert page.is_visible('#kelowna')
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        page.click('#kelowna-compare')
        page.wait_for_selector('#stats strong')
        assert (page.input_value('#from'), page.input_value('#to')) == ('2026-12-01', '2026-12-07')
        assert page.locator('#stats strong').all_inner_texts() == ['79 networks', '79 networks']
        page.click('#kelowna-jump')
        assert page.url.endswith('#kelowna')
        page.select_option('#exchange', '24')
        assert page.is_hidden('#kelowna') and page.is_hidden('#kelowna-jump')
        assert '#kelowna' not in page.url


def check_continuity(page,base):
    for width in [320,1200]:
        page.set_viewport_size(dict(width=width,height=940))
        page.goto(base+'?exchange=355&from=2018-11-01&to=2026-12-07&history=gap#continuity')
        page.wait_for_selector('#continuity-series li')
        assert page.locator('#continuity-groups strong').all_inner_texts()==['16','12','32','52','10']
        assert '31 available lists' in page.inner_text('#continuity-status')
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        counts=page.locator('#continuity-series li b').all_inner_texts()
        assert len(counts)==31 and counts[:2]==['12','1'] and counts[-1]=='12'
        links=page.locator('#continuity-series li').nth(1).locator('a')
        assert '2019_05_01' in links.first.get_attribute('href')
        assert 'from=2018-11-01&to=2019-05-01#title' in links.last.get_attribute('href')
        page.locator('#continuity-groups [data-kind=middle]').press('Enter')
        assert 'history=middle' in page.locator('#continuity-link').get_attribute('href')
        page.reload()
        page.wait_for_selector('#continuity-series li')
        counts=page.locator('#continuity-series li b').all_inner_texts()
        assert counts[0]==counts[-1]=='0' and max(map(int,counts))>0
        with page.expect_download() as download:
            page.click('#continuity-csv')
        with download.value.path().open(encoding='utf-8') as source:
            data=list(csv.reader(source))
        assert len(data)==32 and data[1][3:10]==['2018-11-01','60','16','12','32','0','0']
        assert data[-1][3:10]==['2026-12-07','80','16','12','0','52','0']
        page.select_option('#from','2026-12-01')
        assert page.is_hidden('#continuity-body')
        assert 'at least one saved list' in page.inner_text('#continuity-status')
        page.click('#continuity-status a')
        page.wait_for_selector('#continuity-body')
        page.click('#continuity-groups [data-kind=every]')
        page.locator('#continuity-series li').nth(1).locator('a').last.click()
        page.wait_for_selector('#continuity-status a')
        assert '#title' in page.url and page.input_value('#to')=='2019-05-01'


def check_lookup(page, base):
    for width in (320, 390, 1280):
        page.set_viewport_size(dict(width=width, height=844))
        page.goto(base)
        page.wait_for_selector('#ix-find')
        for selector in ('#ix-find', '#pair-answer', '#pair-b'):
            box = page.locator(selector).bounding_box()
            assert box['y'] + box['height'] <= 844
        saved_url = page.url
        page.fill('#ix-find', 'no-such-name-<strong>')
        assert page.is_visible('#ix-try') and 'No match' in page.inner_text('#ix-count')
        page.fill('#ix-find', 'montréal')
        assert page.locator('#ix-hits a').count() > 1
        assert page.url == saved_url
        page.press('#ix-find', 'ArrowDown')
        assert page.locator('#ix-hits a').first.evaluate('a=>a===document.activeElement')
        page.keyboard.press('Escape')
        assert page.input_value('#ix-find') == '' and page.is_hidden('#ix-hits a')
        page.fill('#ix-find', 'VANIX')
        first = page.locator('#ix-hits a').first
        assert 'Vancouver' in first.locator('strong').inner_text()
        assert 'Exchange' in first.locator('.hit-kind').inner_text()
        assert first.bounding_box()['y'] + first.bounding_box()['height'] < 500
        if width < 960:
            assert page.is_hidden('#port-story')
        page.click('#ix-clear')
        assert page.is_visible('#port-story')
        page.fill('#ix-find', 'FVIXP')
        assert '&to=2023-11-01#main' in page.locator('#ix-hits a').first.get_attribute('href')
        page.fill('#ix-find', 'Microsoft')
        assert 'AS8075' in page.locator('#ix-hits a').first.inner_text()
        page.press('#ix-find', 'Enter')
        page.wait_for_selector('#net-answer')
        assert 'Microsoft' in page.inner_text('#net-answer')
        assert page.locator('#net-answer').bounding_box()['y'] < page.locator('#net-from').bounding_box()['y']
        assert page.locator('#net-answer small').inner_text()
        assert 'network=AS8075' in page.url and 'Microsoft' not in page.url
        page.goto(base)
        page.fill('#ix-find', 'TorIX')
        page.click('#ix-form button')
        page.wait_for_selector('#exchange-answer')
        assert 'TorIX' in page.inner_text('#exchange-answer')
        assert page.locator('#exchange-answer').bounding_box()['y'] < page.locator('#exchange').bounding_box()['y']
        assert page.input_value('#exchange') == '24'
        page.select_option('#exchange', '863')
        assert 'VANIX' in page.inner_text('#exchange-answer')
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')


def check_canix(page, base):
    for width in (390, 1280):
        page.set_viewport_size(dict(width=width, height=900))
        page.goto(base+'?view=canix&exchange=5135#canix')
        page.wait_for_selector('#cx-story .cx-gap')
        assert '22 days' in page.inner_text('#cx-story')
        assert page.is_hidden('#exchange-view')
        if width == 390:
            page.select_option('#cx-select', '5137')
            assert 'Winnipeg' in page.inner_text('#cx-story')
            page.select_option('#cx-select', '5135')
        page.click('#cx-cities button[value="5137"]')
        assert page.input_value('#cx-select') == '5137'
        assert '9 days' in page.inner_text('#cx-story')
        assert 'exchange=5137' in page.url
        page.click('#cx-cities button[value="906"]')
        assert 'HFXIX' in page.inner_text('#cx-story')
        assert page.locator('#cx-story .cx-gap').count()==0
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        page.click('#cx-story .cx-actions a:first-child')
        page.wait_for_selector('#canix-jump')
        assert page.input_value('#exchange')=='906'
        page.select_option('#exchange','24')
        assert page.is_hidden('#canix-jump')
        page.select_option('#exchange','355')
        page.click('#canix-jump')
        page.wait_for_selector('#cx-story h3')
        assert 'Montréal' in page.inner_text('#cx-story h3')


def check_snapshots(page, base):
    for width in (320, 1280):
        page.set_viewport_size(dict(width=width,height=940))
        page.goto(base+'?exchange=863&from=2018-11-01&to=2026-11-18')
        page.wait_for_selector('#leaders button')
        assert page.locator('#leaders button').count()==4
        assert '79 networks' in page.inner_text('#reading')
        page.select_option('#unit','ports')
        assert 'interfaces' in page.inner_text('#reading')
        page.locator('#snapshot-day').press('Home')
        page.locator('#snapshot-day').press('ArrowRight')
        assert '2019-05-01' in page.inner_text('#reading')
        assert '2019_05_01' in page.locator('#archive-file').get_attribute('href')
        page.click('#as-start')
        assert page.input_value('#from')=='2019-05-01'
        page.select_option('#unit','speed')
        assert 'Gbps' in page.inner_text('#reading')
        page.click('#recent')
        with page.expect_download() as dl:
            page.click('#series-csv')
        with dl.value.path().open() as f:
            rows=list(csv.DictReader(f))
        seen=[r['Snapshot'] for r in rows if r['Exchange listed']=='Yes']
        assert [page.input_value('#from'),page.input_value('#to')]==seen[-2:]
        assert len(rows)==page.locator('#strip span').count()
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')


def check_port_stories(page, base):
    current = page.locator('#line-cases article:visible')
    for width in (320, 390, 1280):
        page.set_viewport_size(dict(width=width, height=844))
        page.goto(base)
        page.wait_for_selector('#records tbody tr')
        assert current.locator('h2').inner_text() == 'Peel District School Board'
        assert current.locator('.jack b').all_inner_texts() == ['10 Gbps','20 Gbps','40 Gbps','40 Gbps']
        assert page.locator('#line-next').bounding_box()['y'] + 44 <= 800
        assert page.locator('#ix-find').bounding_box()['y'] < page.locator('#port-story').bounding_box()['y'] or width > 850
        if width < 850:
            assert len(set(current.locator('.jack i').evaluate_all('els=>els.map(el=>el.getBoundingClientRect().bottom)'))) == 1
        page.focus('#line-next')
        page.keyboard.press('Enter')
        assert 'CBC/Radio-Canada' in current.inner_text()
        assert page.url.endswith('?line=355-32563#port-story')
        page.select_option('#line-choice','639-16569')
        page.reload()
        page.wait_for_selector('#records tbody tr')
        assert current.locator('h2').inner_text() == 'City of Calgary'
        assert page.url.endswith('?line=639-16569#port-story')
        current.locator('summary').click()
        assert 'AS16569' in current.inner_text()
        assert current.locator('li a').count() == 8
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        page.select_option('#line-choice','24-35998')
        current.locator('.jack').nth(1).click()
        page.wait_for_selector('#records tbody tr')
        assert page.is_hidden('#port-story')
        assert 'TorIX' in page.inner_text('#network-context')
        assert '2020-11-01' in page.inner_text('#network-context')
        assert page.locator('#records tbody tr').count() == 1
        assert 'AS35998' in page.inner_text('#records')
        assert page.locator('#records .speed strong').all_inner_texts() == ['20 Gbps']
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        page.wait_for_function('''() => {
            const r = document.querySelector('#records .speed').getBoundingClientRect();
            return r.top > 0 && r.bottom < 800;
        }''')
        page.select_option('#from','2018-11-01')
        assert page.locator('#records .speed strong').all_inner_texts() == ['10 Gbps','20 Gbps']
        assert page.is_visible('#change')


def main():
    screenshots = ROOT / "browser-checks"
    screenshots.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory() as temporary:
        shutil.copytree(ROOT / "dist", Path(temporary) / "example-tool")
        server = ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=temporary))
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as p:
                browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'))
                page = browser.new_page(viewport={"width": 1280, "height": 1000})
                errors = []
                page.on("pageerror", lambda error: errors.append(str(error)))
                requests = []
                page.on("request", lambda request: requests.append(request.url))
                page.goto(f"http://127.0.0.1:{server.server_port}/example-tool/")
                page.wait_for_function("document.querySelector('#title').textContent.includes('VANIX')")
                assert [url.split('/data/')[-1] for url in requests if '/data/' in url and ('editions.json' in url or url.split('/')[-1][:4].isdigit())] == ['editions.json']
                assert page.get_attribute('#asn-history','href')=='/asn-canada/#history'
                assert page.is_hidden('#nonprofits')
                page.locator('#operator summary').click()
                assert 'Section 1.9' in page.inner_text('#op-body')
                vanix_record = page.inner_text('#op-body')
                assert all(s in vanix_record for s in ('October 1, 2020', 'December 29, 2026', 'no bylaws on file', '942382-6'))
                assert page.locator('#op-body a[href*="By-Law-1A"][href$="#page=1"]').count() == 1
                assert page.locator('#op-body a[href="#cira"]').count()==1
                page.select_option('#exchange','24')
                assert 'two-year terms' in page.text_content('#op-body')
                torix_record = page.text_content('#op-body')
                assert all(s in torix_record for s in ('938891-5', 'soliciting', 'filed December 17', 'December 29, 2026', 'not yet due'))
                assert 'VANIX' not in page.text_content('#op-body')
                assert 'CIRA' not in page.text_content('#op-body')
                page.select_option('#exchange','1169')
                assert page.is_hidden('#operator') and not page.text_content('#op-body')
                page.select_option('#exchange','863')
                page.locator('.guide-menu > summary').click()
                page.locator('#op-nav').click()
                page.locator('#np-years').wait_for()
                assert "876,607" in page.inner_text("#np-ledger")
                assert 'no bylaws on file' in page.inner_text('#nonprofits article[data-exchange="863"]')
                assert 'not yet due' in page.inner_text('#nonprofits article[data-exchange="24"]')
                page.locator("#np-years button").first.click()
                assert "10,743,393" in page.inner_text("#np-ledger")
                assert page.get_attribute("#np-link","href")=="?books=2025#nonprofits"
                page.locator("#np-years button").last.click()
                page.evaluate("location.hash='title'")
                page.locator('#nonprofits').wait_for(state="hidden")
                page.select_option('#from','2018-11-01')
                page.select_option('#to','2026-11-18')
                assert page.locator('#stats strong').all_inner_texts() == ['48 networks','79 networks']
                page.select_option('#peer','24')
                assert page.locator('#overlap-groups strong').all_inner_texts()==['37','42','191']
                assert '270 distinct' in page.inner_text('#overlap-total')
                assert page.locator('#overlap-list li').count()==191
                assert 'priceAsn=' in page.locator('#overlap-list li').first.locator('a').last.get_attribute('href')
                page.locator('#overlap-groups [data-group=shared]').focus()
                page.keyboard.press('Enter')
                assert page.locator('#overlap-list li').count()==42
                assert page.is_visible('#overlap-list')
                assert page.is_visible('#overlap-members summary')
                assert 'cohort=shared' in page.get_attribute('#overlap-link','href')
                assert page.locator('#overlap-list li').first.locator('a').count()==5
                assert 'not which city has the best exchange' in page.inner_text('#regional-context')
                assert 'colocation costs' in page.inner_text('#absence-context')
                assert page.locator('#flow path').count()==4
                changed=page.locator('#groups [data-kind=changed]')
                changed.focus()
                page.keyboard.press('Enter')
                assert changed.get_attribute('aria-pressed')=='true'
                assert page.locator('#records tbody tr').count()==int(changed.locator('b').inner_text())
                assert page.locator('.speed .fill').count()>0
                page.reload()
                page.wait_for_selector('#records tbody tr')
                assert changed.get_attribute('aria-pressed')=='true'
                changed.click()
                assert page.input_value('#change')=='all'
                page.locator('#flow path[data-kind=added]').dispatch_event('click')
                assert page.input_value('#change')=='added'
                page.select_option('#change','added')
                assert page.locator('#records tbody tr').count() > 0
                page.fill('#query','unmatched-string')
                assert page.locator('#records tbody tr').count() == 0
                assert page.is_disabled('#export')
                page.click('#reset')
                assert not page.input_value('#query')
                assert page.input_value('#change')=='all'
                assert page.is_hidden('#reset')
                with page.expect_download() as out:
                    page.click('#export')
                assert out.value.suggested_filename.endswith('.csv')
                page.screenshot(path=str(screenshots / "desktop.png"), full_page=True)
                page.set_viewport_size({"width": 390, "height": 844})
                assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
                page.screenshot(path=str(screenshots / "mobile.png"), full_page=True)
                page.set_viewport_size({"width":320,"height":800})
                assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
                assert page.evaluate("document.querySelector('.scroll').scrollWidth<=document.querySelector('.scroll').clientWidth")
                page.select_option('#to','2018-11-01')
                assert page.is_hidden('#flow')
                assert '2018-11-01' in page.inner_text('#rank-date')
                leaders = page.locator('#leaders button')
                assert leaders.count() == 4
                totals = [int(t.replace(',', '')) for t in page.locator('#leaders strong').all_inner_texts()]
                assert totals == sorted(totals, reverse=True)
                leaders.first.click()
                assert page.input_value('#exchange') == leaders.first.get_attribute('data-exchange')
                assert leaders.first.get_attribute('aria-pressed') == 'true'
                page.select_option('#exchange','5088')
                assert page.is_hidden('#groups')
                assert page.is_disabled('#change')
                page.click('#range')
                assert page.locator('#stats strong').last.inner_text()!='No record'
                assert page.is_hidden('#traffic')
                page.select_option('#exchange','24')
                page.click('#tx-examples button:last-child')
                active=page.locator('#tx-examples [aria-pressed=true]')
                assert '✓ First to latest' in active.inner_text()
                assert page.is_hidden('#tx-custom')
                assert page.inner_text('#tx-low')=='0 Gbps'
                assert '≈ 3,479 Gbps' in page.inner_text('#capacity')
                assert '≈ 3,479 Gbps' in page.inner_text('#tx-facts')
                page.click('#tx-precision summary')
                assert '3,479.024 Gbps' in page.inner_text('#tx-exact')
                page.click('#tx-prev')
                selected=page.inner_text('#tx-when')
                page.check('#tx-zoom')
                assert page.inner_text('#tx-low')=='559 Gbps'
                assert page.inner_text('#tx-when')==selected
                page.click('#tx-examples button:first-child')
                assert '✓ One week' in active.inner_text()
                assert page.is_hidden('#tx-precision')
                assert page.inner_text('#tx-low')=='0 Gbps'
                page.check('#tx-zoom')
                assert page.inner_text('#tx-low')=='2,539 Gbps'
                assert page.inner_text('#tx-high')=='2,654 Gbps'
                assert page.locator('#tx-facts strong').all_inner_texts()==['2,539 Gbps','2,654 Gbps']
                assert '115 Gbps' in page.inner_text('#tx-story')
                assert '233 networks' in page.inner_text('#tx-story')
                assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
                direct=page.locator('#tx-share').get_attribute('href')
                page.click('#tx-prev')
                assert '2,539' in page.inner_text('#tx-record')
                page.check('#tx-full')
                page.locator('#tx-day').press('Home')
                assert 'No earlier snapshot' in page.inner_text('#tx-listing')
                page.uncheck('#tx-full')
                page.select_option('#from','2018-11-01')
                assert '559 Gbps' in page.inner_text('#tx-facts')
                assert active.count()==0 and page.is_visible('#tx-custom')
                page.click('#tx-biggest')
                assert page.is_enabled('#tx-around')
                page.click('#tx-around')
                dates=json.loads((ROOT/'dist/data/status.json').read_text())['dates']
                assert page.input_value('#from')==max(d for d in dates if d<'2024-09-12')
                assert page.input_value('#to')=='2024-09-12'
                page.select_option('#from','2025-11-01')
                assert page.locator('#tx-facts strong').count()==1
                assert page.is_disabled('#tx-zoom')
                assert page.inner_text('#tx-low')=='0 Gbps'
                assert '17 Sept 2024' in page.inner_text('#tx-facts') or '17 Sep 2024' in page.inner_text('#tx-facts')
                page.select_option('#exchange','863')
                assert page.is_hidden('#traffic') and page.is_hidden('#traffic-jump')
                page.goto(direct)
                page.wait_for_selector('#tx-facts strong')
                assert '115 Gbps' in page.inner_text('#tx-story')
                assert page.url.endswith('#traffic')
                assert 'matched the public table' in page.inner_text('#tx-audit')
                assert page.locator('#tx-picks button').evaluate_all('items=>items.every(el=>el.scrollWidth<=el.clientWidth)')
                assert '2021-2-31' in page.inner_text('#tx-row')
                page.fill('#tx-gbps','1093')
                assert '10 Nov 2020' in page.inner_text('#tx-found')
                assert '1,094' in page.inner_text('#tx-note')
                page.fill('#tx-gbps','0')
                assert page.is_hidden('#tx-permalink')
                page.click('#tx-picks [value="2000"]')
                assert '309' in page.inner_text('#tx-range')
                page.click('#tx-locate')
                assert '2,278 Gbps' in page.inner_text('#tx-record')
                milestone=page.get_attribute('#tx-permalink','href')
                page.goto(milestone)
                page.wait_for_selector('#tx-found')
                assert page.input_value('#tx-gbps')=='2000'
                assert page.url.endswith('#milestone')
                assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
                page.goto(direct)
                page.wait_for_selector('#tx-facts strong')
                page.fill('#query','unmatched-string')
                assert '233 networks' in page.inner_text('#tx-story')
                # A newer directory denominator can change the ratio even when
                # the published milestone is unchanged. Pin dates for future runs.
                page.select_option('#ratio-from','2018-11-01')
                page.select_option('#ratio-to','2026-12-01')
                assert '16.5%' in page.inner_text('#ratio-reading')
                assert '13 days earlier' in page.inner_text('#ratio-reading')
                page.check('#ratio-half')
                assert '33.0%' in page.inner_text('#ratio-reading')
                assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
                page.check('#ratio-same')
                page.select_option('#ratio-date','2026-11-18')
                assert '16.6%' in page.inner_text('#ratio-reading')
                with page.expect_download() as out:
                    page.click('#ratio-export')
                with open(out.value.path(),encoding='utf-8-sig') as f:
                    rows=list(csv.reader(f))[1:]
                assert rows and all(r[0]==r[1] and r[2]=='0' for r in rows)
                assert rows[-1][3:5]==['2654','15986']
                chart=page.locator('#ratio-share').get_attribute('href')
                page.goto(chart)
                page.reload()
                page.wait_for_selector('#ratio-reading strong')
                assert page.is_checked('#ratio-half') and page.is_checked('#ratio-same')
                assert page.input_value('#ratio-date')=='2026-11-18'
                page.click('#ratio-example')
                assert '15.9%' in page.inner_text('#ratio-reading')
                assert 'grew faster' in page.inner_text('#ratio-change')
                page.check('#ratio-same')
                assert page.is_visible('#ratio-empty') and page.is_disabled('#ratio-export')
                page.uncheck('#ratio-same')
                page.click('#ratio-prev')
                assert page.input_value('#ratio-date')=='2026-10-04'
                page.select_option('#exchange','863')
                assert page.is_hidden('#ratios') and page.is_hidden('#ratio-jump')
                base=f"http://127.0.0.1:{server.server_port}/example-tool/"
                span='&from=2018-11-01&to=2026-12-01'
                assert not page.locator('#exchange-map').evaluate('e=>e.open')
                page.goto(base+'#exchange-map')
                page.wait_for_selector('#exchange-plot svg')
                page.click('.region-note summary')
                assert 'Saint John is in New Brunswick' in page.inner_text('.region-note')
                assert 'Dempster Fibre Line' in page.inner_text('.region-note')
                assert page.locator('.region-note li a').count()==3
                page.click('.region-note summary')
                assert 'FVIXP · Montreal, QC — Free Virtual Internet Exchange' in page.inner_text('#exchange')
                page.click('#exchange-plot button[data-city="Montreal"]')
                assert 'mapCity=Montreal' in page.url
                page.reload()
                page.wait_for_selector('#exchange-plot .exchange-choices button')
                assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
                page.locator('#exchange-plot .exchange-choices button').filter(has_text='FVIXP').click()
                assert 'exchange=4196' in page.url and 'mapCity=' not in page.url
                assert 'Free Virtual Internet Exchange' in page.inner_text('#title')
                assert 'recorded no facilities' in page.inner_text('#exchange-note')
                page.click('#range')
                assert page.input_value('#from')=='2023-10-30' and page.input_value('#to')=='2023-11-01'
                assert 'Montreal' in page.inner_text('#outside')
                assert page.locator('#records tbody tr').count()>0
                page.goto(base+'?network=Akamai'+span+'#network')
                page.wait_for_selector('#net-map')
                assert page.is_hidden('#exchange-view')
                page.click('#network .region-note summary')
                assert 'only shows matching listings' in page.inner_text('#network .region-note')
                assert page.locator('#network .region-note a[href="./#exchange-map"]').count()==1
                page.click('#network .region-note summary')
                assert page.locator('#net-asns input:checked').count()==2
                assert '800 Gbps' in page.inner_text('#net-stats')
                assert '90 Gbps' in page.inner_text('#net-stats')
                assert not page.locator('#net-costs').evaluate('el=>el.open')
                page.click('#net-jumps button[data-target=net-fees]')
                checks=json.loads((ROOT/'dist/data/fee-checks.json').read_text())
                if all(checks[k]['status']=='matched' for k in ['torix','vanix']):
                    assert '$54,500–$71,000' in page.inner_text('#net-fees .fee-number')
                    assert '2 of 5' in page.inner_text('#net-fees')
                page.click('#net-jumps button[data-target=net-map]')
                page.click('#net-map button[data-city="Toronto"]')
                assert 'city=Toronto' in page.url
                page.reload()
                page.wait_for_selector('#net-results')
                assert 'TorIX' in page.inner_text('#net-results')
                page.click('#net-picks button:text-is("Rogers")')
                assert '$3,325,600,269' in page.inner_text('.net-spectrum')
                assert 'network=Rogers' in page.url and 'city=' not in page.url
                page.goto(base+'?network=Rogers'+span+'#network')
                page.wait_for_selector('.net-spectrum')
                page.evaluate('window.sameDocument=true')
                page.click('#net-map summary')
                assert page.is_hidden('#net-map svg')
                page.click('#net-picks button:text-is("Microsoft")')
                assert page.url.endswith('?network=Microsoft'+span+'#network')
                assert page.evaluate('window.sameDocument')
                assert page.locator('#net-share').evaluate('a=>a.href')==page.url
                assert page.is_hidden('#net-map svg')
                assert 'Toronto Internet Exchange' in page.inner_text('#net-results')
                page.click('#net-jumps button[data-target=net-map]')
                assert page.is_visible('#net-map svg')
                page.reload()
                page.wait_for_selector('#net-map')
                assert page.input_value('#net-search')=='Microsoft'
                for preset in ['Meta','Amazon','Apple','Akamai','Cloudflare','TELUS']:
                    page.click('#net-picks button:text-is("'+preset+'")')
                    assert page.is_visible('#net-map') and page.locator('#net-results a').count()
                    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
                page.click('#net-more summary')
                page.click('#net-more [data-name="RBC"]')
                assert page.locator('#net-asns input:checked').count()==2
                page.fill('#net-search','AS20940')
                assert page.locator('#net-asns input:checked').count()==1
                with page.expect_download() as out:
                    page.click('#net-export')
                assert out.value.suggested_filename.endswith('.csv')
                # Replay this archive cutoff so a future Zoom expansion or Sun Life
                # return cannot invalidate the historical map regression.
                pinned=json.loads((ROOT/'dist/data/editions.json').read_text())
                pinned['dates']=[d for d in pinned['dates'] if d<='2026-12-01']
                pinned['end']=pinned['dates'][-1]
                pinned['editions']={d:pinned['editions'][d] for d in pinned['dates']}
                page.route('**/data/editions.json',lambda route:route.fulfill(json=pinned))
                check_city_picks(page,base)
                page.unroute('**/data/editions.json')
                page.goto(base+'?exchange=24'+span)
                page.wait_for_selector('#networks')
                assert page.is_hidden('#price-asn')
                assert page.evaluate("document.querySelector('#networks').getBoundingClientRect().top < document.querySelector('#fee-label').getBoundingClientRect().top")
                page.goto(base+'port-fees/')
                assert page.locator('#local-economics').inner_text() == 'Why port fees are not the cost of reaching an exchange'
                assert page.locator('a[href="https://www.yycix.ca/contributors.html"]').count() == 1
                assert '$106,500' in page.locator('.fee-table').first.inner_text()
                assert 'Unknown' in page.locator('.fee-table').last.inner_text()
                assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
                page.locator('a[href*="priceAsn=32934"]').click()
                page.wait_for_selector('#price-asn')
                assert page.input_value('#price-asn')=='32934' and '$105,000' in page.inner_text('#pricing')
                for key,phrase in [('639','Calgary'),('703','Manitoba'),('1829','Saskatoon')]:
                    page.goto(base+'?exchange='+key+span+'#extra-pricing')
                    page.wait_for_selector('#extra-asn')
                    assert phrase in page.inner_text('#extra-pricing')
                    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
                page.goto(base+'?exchange=24'+span+'&priceAsn=20940#pricing')
                page.wait_for_selector('#price-asn')
                assert '8×' in page.inner_text('#pricing .member-history')
                assert '$35,500' in page.inner_text('#pricing')
                page.check('#price-backup')
                assert '$47,250' in page.inner_text('#pricing')
                page.select_option('#price-asn','32787')
                page.reload()
                page.wait_for_selector('#price-asn')
                assert page.input_value('#price-asn')=='32787'
                assert 'Speed unknown' in page.inner_text('#pricing .member-history')
                page.select_option('#exchange','863')
                assert page.is_hidden('#pricing') and page.is_visible('#vanix-pricing')
                assert '$18,000' in page.inner_text('#vanix-pricing')
                page.locator('#records a[aria-label="Map AS20940 across Canada"]').click()
                page.wait_for_selector('#net-search')
                assert page.input_value('#net-search')=='AS20940'
                bursts(page,base)
                check_kelowna(page,base)
                check_continuity(page,base)
                check_lookup(page,base)
                check_canix(page,base)
                check_snapshots(page,base)
                check_atlas(page,base)
                for width in (320, 1280):
                    page.set_viewport_size(dict(width=width, height=940))
                    page.goto(base+'?pair=400200-8075&on=2026-12-21#together')
                    page.wait_for_selector('#pair-grid .twin')
                    assert 'TorIX' in page.inner_text('#pair-answer')
                    assert page.locator('#pair-grid .twin').count() == 1
                    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
                    assert page.locator('#pair-b option[value="400200"]').evaluate('o=>o.disabled')
                    page.select_option('#pair-b','11260')
                    assert page.locator('#pair-grid .twin').count()==2
                    page.select_option('#pair-day','2018-11-01')
                    page.reload()
                    page.wait_for_selector('#pair-a')
                    assert page.input_value('#pair-day') == '2018-11-01'
                    assert page.input_value('#pair-b') == '11260'
                    assert 'No Canadian listing' in page.inner_text('#pair-answer')
                    page.click('#pair-first button')
                    assert page.locator('#pair-grid .twin').count()>=1
                    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
                check_vanix_rates(page,base)
                check_port_stories(page,base)
                assert not errors, errors
                browser.close()
            print("Browser checks passed: source-backed interaction, CSV and mobile layout")
        finally:
            server.shutdown()


def check_vanix_rates(page,base):
    for width in (320,390,1280):
        page.set_viewport_size(dict(width=width,height=844))
        page.goto(base+'?exchange=863&priceAsn=271&from=2026-11-18&to=2026-12-07#vanix-pricing')
        page.wait_for_selector('#vanix-year')
        assert page.input_value('#vanix-year')=='2027'
        assert page.input_value('#vanix-asn')=='271'
        assert 'same location' in page.inner_text('#vanix-pricing')
        assert all(v in page.inner_text('#vanix-comparison') for v in ('$18,000','$24,000','$6,000','$22,000'))
        page.select_option('#vanix-year','2026')
        assert '$19,500' in page.inner_text('#vanix-comparison')
        assert 'vanixYear=2026' in page.url
        page.reload()
        assert page.input_value('#vanix-year')=='2026'
        page.select_option('#vanix-service',label='25 Gbps port')
        trend=page.inner_text('#vanix-trend')
        assert trend.count('Unlisted')==3 and '$3,000' in trend and '$500' in trend
        assert 'NaN' not in trend and 'Infinity' not in trend
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        page.goto(base+'port-fees/#history')
        page.wait_for_selector('#service option',state='attached')
        assert '$19,500' in page.inner_text('#bars') and '$18,000' in page.inner_text('#bars')
        page.select_option('#service',label='25 Gbps port')
        page.reload()
        assert page.input_value('#service')=='25 Gbps port'
        assert page.inner_text('#bars').count('Unlisted')==3
        assert '$500' in page.inner_text('#bars')
        page.select_option('#service',label='4 Gbps on a 10 Gbps port')
        assert 'Last listed in 2024–25' in page.inner_text('#bars')
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')


def bursts(page,base):
    for width in [320,1200]:
        page.set_viewport_size(dict(width=width,height=940))
        page.goto(base+'95th-percentile-billing/')
        page.wait_for_selector('#more')
        assert page.locator('#mini span').count()==20
        page.click('[data-spikes="2"]')
        assert 'second survives' in page.inner_text('#lesson')
        page.click('[data-spikes="1"]')
        assert '0.6 Gbps' in page.inner_text('#lesson')
        assert page.inner_text('#p95')=='0.6 Gbps'
        assert '$1,250' in page.inner_text('#compare')
        page.click('#pair [data-n="433"]')
        assert '$2,250' in page.inner_text('#compare')
        assert 'above' in page.inner_text('#why')
        page.click('#pair [data-n="432"]')
        page.click('#more')
        assert page.inner_text('#price')=='$1,750 CAD'
        page.select_option('#plan','2')
        assert page.inner_text('#price')=='$15,000 CAD'
        page.goto(page.locator('#share').evaluate('e=>e.href'))
        page.click('#less')
        assert page.inner_text('#price')=='$9,000 CAD'
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        page.locator('#listings a[href*="priceAsn"]').first.click()
        page.locator('#pricing a[href*="95th-percentile"]').first.click()
        assert '95th-percentile' in page.url


if __name__ == "__main__":
    main()
