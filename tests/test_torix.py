import json
import sys
import tempfile
import unittest
from datetime import date
from pathlib import Path
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
import refresh
import torix


TODAY = date(2026, 12, 6)
DAYS = ["2004-2-07", "2007-0-31", "2007-11-15", "2007-0-31", "2007-11-15"]


def table(days=DAYS):
    body = "".join(f"<tr><td>{d}</td><td> {v}</td></tr>" for v, d in enumerate(days, 1))
    return ('<table><tr><td>Unrelated</td></tr></table><table id="tablepress-6">'
            '<thead><tr><th>Date</th><th>Gbps</th></tr></thead>'
            '<tbody><tr><td>date</td><td>number</td></tr>' + body + '</tbody></table>')


class TorixTests(unittest.TestCase):
    def test_calendar_and_highest_threshold_per_date(self):
        self.assertEqual(torix.parse(table(), TODAY),
                         [["2004-03-07", 1], ["2007-01-31", 4], ["2007-12-15", 5]])

    def test_bad_responses(self):
        for html in ("<html>blocked</html>", table()[:-8], table() + table(),
                     table().replace("Gbps", "Mbps"), table().replace("> 3<", "> 4<"),
                     table([]), table(DAYS + ["2008-12-01"]), table(DAYS + ["2009-1-29"]),
                     table(DAYS + ["2026-11-07"]), table(DAYS + ["2007-1-05"])):
            with self.subTest(html=html), self.assertRaises(ValueError):
                torix.parse(html, TODAY)

    def test_failures_keep_date_and_history_until_recovery(self):
        with tempfile.TemporaryDirectory() as temp, patch.object(torix, "download") as fetch, patch("builtins.print"):
            path = Path(temp) / "torix.json"
            fetch.return_value = table()
            self.assertTrue(torix.refresh(path, date(2026, 12, 1)))
            saved = json.loads(path.read_text())
            for response in (TimeoutError("offline"), table(DAYS[:2]), table().replace("0-31", "0-30")):
                fetch.side_effect = [response]
                self.assertFalse(torix.refresh(path, TODAY))
                stale = json.loads(path.read_text())
                self.assertEqual(stale["checked"], saved["checked"])
                self.assertEqual(stale["records"], saved["records"])
                self.assertIn(str(TODAY), stale["warning"])
            fetch.side_effect = None
            fetch.return_value = table(DAYS + ["2007-11-15", "2008-1-29"])
            self.assertTrue(torix.refresh(path, TODAY))
            fresh = json.loads(path.read_text())
            self.assertIsNone(fresh["warning"])
            self.assertEqual(fresh["checked"], str(TODAY))
            self.assertEqual(fresh["records"][-2:], [["2007-12-15", 6], ["2008-02-29", 7]])

    def test_weekly_torix_failure_allows_peeringdb_refresh(self):
        with tempfile.TemporaryDirectory() as temp, patch.object(refresh, "DATA", Path(temp)), \
                patch.object(torix, "download") as fetch, patch.object(refresh, "urlopen"), patch.object(refresh.fee_checks, "check", return_value={}), \
                patch.object(refresh, "reduce_edition", return_value=[{"members": []}]), \
                patch.object(sys, "argv", ["refresh.py"]), patch("builtins.print"):
            path = Path(temp) / "torix.json"
            fetch.return_value = table()
            torix.refresh(path, TODAY)
            fetch.side_effect = TimeoutError("offline")
            with patch.object(refresh.json, "load", return_value={}):
                refresh.main()
            self.assertTrue(json.loads(path.read_text())["warning"])
            self.assertEqual(json.loads(path.with_name("status.json").read_text())["exchanges"], 1)

    def test_published_table_includes_reviewed_milestones(self):
        series = json.loads((ROOT / "web/data/torix.json").read_text())
        self.assertEqual(series["source"], torix.SOURCE)
        rows = dict(series["records"])
        self.assertEqual(rows["2020-11-09"], 1097)
        self.assertEqual(rows["2026-09-15"], 2377)
        self.assertEqual(rows["2026-11-10"], 2539)
        self.assertGreaterEqual(rows["2026-11-18"], 2654)
        self.assertGreaterEqual(date.fromisoformat(series["checked"]), date.fromisoformat(max(rows)))
