import json
from pathlib import Path
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
from port_stories import line_rows, stories


class PortStoryTests(unittest.TestCase):
    def setUp(self):
        self.config = json.loads((ROOT / 'web/port-stories.json').read_text())
        days = {d for story in self.config for d in story['dates']}
        self.data = {d: json.loads((ROOT / 'web/data' / (d+'.json')).read_text()) for d in days}

    def test_anchors_match_verified_snapshots(self):
        expected = {
            (24, 35998): [10000, 20000, 40000, 40000],
            (355, 32563): [1000, 4000, 4000, 4000],
            (639, 16569): [1000, 10000, 10000, 10000],
            (906, 394015): [1000, 1000, 10000, 10000],
            (1829, 394366): [1000, 1000, 10000, 10000],
        }
        for spec in self.config:
            rows = line_rows(spec, self.data)
            self.assertEqual([r['mbps'] for r in rows], expected.pop((spec['exchange'], spec['asn'])))
        self.assertFalse(expected)
        panel = stories(self.config, self.data)
        self.assertEqual(panel.count('class="jack"'), 20)
        self.assertIn('QIX → CANIX Montreal', panel)
        self.assertIn('4× the speed listed in 2018', panel)
        self.assertIn('style="--span:25.0000%"', panel)
        self.assertIn('2018/11/peeringdb_2_dump_2018_11_01.json', panel)
        self.assertIn('exchange=24&amp;query=AS35998&amp;from=2020-11-01&amp;to=2020-11-01#networks', panel)

    def test_missing_partial_or_multiple_interfaces_fail_build(self):
        peel = self.config[0]
        ix = next(x for x in self.data[peel['dates'][0]] if x['id']==24)
        row = next(r for r in ix['members'] if r[0]==35998)
        for params in [[1, None, 0], [1, 0, 0], [1, 10000, 1], [2, 10000, 0]]:
            row[2:] = params
            with self.assertRaisesRegex(ValueError, "single interface"):
                stories(self.config, self.data)
        ix['members'].remove(row)
        with self.assertRaisesRegex(ValueError, "single interface"):
            stories(self.config, self.data)

    def test_validated_inputs_and_escaped_labels(self):
        peel = self.config[0]
        ix = next(x for x in self.data[peel['dates'][-1]] if x['id']==24)
        row = next(r for r in ix['members'] if r[0]==35998)
        row[1] = '<unsafe>'
        row[3] = 30000
        panel = stories([peel], self.data)
        self.assertIn('&lt;unsafe&gt;', panel)
        self.assertNotIn('<unsafe>', panel)
        self.assertIn('3× the speed listed', panel)
        for invalid in [[], [peel, peel], [dict(peel, dates=peel['dates'][::-1])]]:
            with self.assertRaises(ValueError):
                stories(invalid, self.data)
