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
        self.assertIn('href="./style.css?v=traffic3"', page)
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
