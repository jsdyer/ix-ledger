import unittest
from unittest.mock import patch
from scripts import fee_checks as fees


class Checks(unittest.TestCase):
    def test_only_schedule_changes_need_review(self):
        page = '<main><table><tr><td>$500</td></tr></table><a href="guide.pdf">Guide</a></main>'
        self.assertEqual(fees.fingerprint(page), fees.fingerprint('<header>Today</header>'+page+'<footer>Tomorrow</footer>'))
        self.assertNotEqual(fees.fingerprint(page), fees.fingerprint(page.replace('500','501')))
        self.assertNotEqual(fees.fingerprint(page), fees.fingerprint(page.replace('guide.pdf','next.pdf')))
        with patch.object(fees, 'BASE') as base:
            import json
            base.read_text.return_value = json.dumps(dict.fromkeys(fees.SOURCES,fees.fingerprint(page)))
            self.assertEqual(fees.check('2026-12-06',lambda _:page)['torix']['status'],'matched')
            result=fees.check('2026-12-06',lambda url:page.replace('500','501') if 'torix' in url else 'Verify your browser')
            self.assertEqual(result['torix']['status'],'changed')
            self.assertEqual(result['vanix']['status'],'unavailable')

    def test_prose_fee_sections_ignore_unrelated_faq_edits(self):
        page = '<h4>How much do ports cost?</h4><p>$500</p><h4>Support</h4>'
        for key in ('yycix', 'yxeix'):
            self.assertEqual(fees.fingerprint(page, key), fees.fingerprint(page + 'News', key))
            self.assertNotEqual(fees.fingerprint(page, key), fees.fingerprint(page.replace('500','600'), key))
            with self.assertRaises(ValueError):
                fees.fingerprint('Unrelated page', key)
        fees.fingerprint('<section>Membership fee $1200</section>', 'mbix')
