import json
from pathlib import Path
import shutil
import sys
import tempfile
import unittest
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from build import ROOT, build, metadata


class BuildTests(unittest.TestCase):
    def setUp(self):
        self.temporary = tempfile.TemporaryDirectory()
        self.addCleanup(self.temporary.cleanup)
        self.root = Path(self.temporary.name)
        shutil.copytree(ROOT / "web", self.root / "web")
        shutil.copyfile(ROOT / "tool.json", self.root / "tool.json")
        shutil.copyfile(ROOT / "README.md", self.root / "README.md")

    def edit(self, **changes):
        tool = json.loads((self.root / "tool.json").read_text())
        tool.update(changes)
        (self.root / "tool.json").write_text(json.dumps(tool))

    def test_build_is_scoped_to_web_and_escapes_metadata(self):
        (self.root / "private.txt").write_text("must not publish")
        self.edit(title='<img src=x onerror="bad()">')
        build(self.root)
        page = (self.root / "dist/index.html").read_text()
        self.assertIn('&lt;img', page)
        self.assertNotIn('<img src=x', page)
        self.assertIn('href="./exchange.svg"', page)
        self.assertTrue((self.root / 'dist/exchange.svg').is_file())
        self.assertNotIn('{{', page)
        self.assertIn('href="./style.css?v=localdates"', page)
        status=json.loads((self.root/'web/data/status.json').read_text())
        self.assertIn('data-coolcode-data-date>Data retrieved',page)
        for field in ('retrieved','end'):
            self.assertIn('datetime="'+status[field]+'"',page)
        self.assertFalse((self.root / "dist/private.txt").exists())
        self.assertTrue((self.root / "dist/.nojekyll").exists())

    def test_bundle_matches_each_public_snapshot(self):
        build(self.root)
        data = self.root / "dist/data"
        bundle = json.loads((data / "editions.json").read_text())
        snapshots = bundle.pop("editions")
        self.assertEqual(bundle, json.loads((data / "status.json").read_text()))
        self.assertEqual(list(snapshots), bundle["dates"])
        for day, rows in snapshots.items():
            self.assertEqual(rows, json.loads((data / f"{day}.json").read_text()))

    def test_kelowna_example_uses_vanix_exchange_wide_memberships(self):
        build(self.root)
        site = self.root / 'dist'
        page = (site / 'index.html').read_text().split('id="kelowna"', 1)[1].split('</section>', 1)[0]
        self.assertIn('?exchange=863&amp;from=2026-12-01&amp;to=2026-12-07#title', page)
        members = []
        for day in ('2026-12-01', '2026-12-07'):
            self.assertIn(f'href="./data/{day}.json"', page)
            rows = json.loads((site / 'data' / f'{day}.json').read_text())
            exchange = next(row for row in rows if row['id'] == 863)
            self.assertEqual(exchange['city'], 'Vancouver')
            members.append({r[0] for r in exchange['members']})
        self.assertEqual(members[0], members[1])
        self.assertIn(f'{len(members[0])} network numbers', page)
        self.assertIn('Up to $100,000', page)
        self.assertIn('Over 235,000 people', page)
        self.assertIn('https://vanix.ca/kelowna/', page)
        self.assertIn('https://www.cira.ca/en/projects/establishing-the-okanagan-internet-exchange-okanagan-ix/', page)

    def test_burst_example_links_and_changed_price_warning(self):
        checks=self.root/'web/data/fee-checks.json'
        data=json.loads(checks.read_text())
        data['torix']['status']='changed'
        checks.write_text(json.dumps(data))
        build(self.root)
        page=(self.root/'dist/95th-percentile-billing/index.html').read_text()
        self.assertIn('flagged the price page',page)
        self.assertIn('priceAsn=',page)
        self.assertNotIn('{{',page)

    def test_national_totals_cover_the_archive_and_count_memberships_once_per_exchange(self):
        build(self.root)
        data = self.root / 'dist/data'
        history = json.loads((data/'membership-history.json').read_text())
        status = json.loads((data/'status.json').read_text())
        self.assertEqual(history['count'],len(status['dates']))
        self.assertEqual(history['latest'],status['end'])
        self.assertEqual(history['retrieved'],status['retrieved'])
        self.assertEqual([row['date'] for row in history['rows']], status['dates'])
        self.assertEqual(history['rows'][-1]['memberships'], status['memberships'])
        for row in history['rows']:
            raw = json.loads((data/(row['date']+'.json')).read_text())
            pairs = {(ix['id'],m[0]) for ix in raw for m in ix['members']}
            self.assertEqual(row, dict(date=row['date'],exchanges=len(raw),memberships=len(pairs),
                                       distinct_asns=len({asn for _,asn in pairs})))

    def test_history_rejects_duplicate_rows_and_mismatched_status(self):
        data = self.root / 'web/data'
        path = data/'2026-12-15.json'
        rows = json.loads(path.read_text())
        for bad in (rows + rows[:1], [dict(rows[0], members=rows[0]['members']*2), *rows[1:]]):
            path.write_text(json.dumps(bad))
            with self.assertRaisesRegex(ValueError,'Duplicate'):
                build(self.root)
        path.write_text(json.dumps(rows))
        path = data/'status.json'
        status = json.loads(path.read_text())
        for updates in (dict(memberships=status['memberships']+1),dict(dates=status['dates'][1:])):
            path.write_text(json.dumps(dict(status,**updates)))
            with self.assertRaisesRegex(ValueError,'PeeringDB'):
                build(self.root)

    def test_url_matches_tool_id(self):
        self.edit(url="/different/")
        with self.assertRaises(ValueError): metadata(self.root)

    def test_requires_a_source_sentence_and_a_guide_note(self):
        (self.root / "README.md").write_text("# A tool")
        with self.assertRaisesRegex(ValueError, "README note"):
            metadata(self.root)
        self.edit(data_info={"mode": "local", "detail": ""})
        with self.assertRaisesRegex(ValueError, "homepage card"):
            metadata(self.root)

    def test_browser_access_is_explicit(self):
        self.edit(access="install")
        with self.assertRaisesRegex(ValueError, "immediately usable"):
            metadata(self.root)

    def test_failed_build_keeps_existing_output(self):
        build(self.root)
        existing = (self.root / "dist/index.html").read_bytes()
        self.edit(source="javascript:bad()")
        with self.assertRaises(ValueError): build(self.root)
        self.assertEqual((self.root / "dist/index.html").read_bytes(), existing)


if __name__ == "__main__": unittest.main()
