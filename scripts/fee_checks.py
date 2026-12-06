"""Flag changes to reviewed fee schedules without guessing new prices."""
from hashlib import sha256
from html.parser import HTMLParser
from http.client import HTTPException
from urllib.request import Request, urlopen
from pathlib import Path
import json
import re

SOURCES = {"torix": "https://www.torix.ca/pricing/", "vanix": "https://vanix.ca/fee-schedule/",
           "yycix": "https://www.yycix.ca/faq.html", "mbix": "https://mbix.org/fees/",
           "yxeix": "https://www.yxeix.ca/faq.html"}
BASE = Path(__file__).with_name("reviewed-fees.json")


class Schedule(HTMLParser):
    def __init__(self):
        super().__init__()
        self.main = self.ignore = self.tables = 0
        self.parts = []

    def handle_starttag(self, tag, attrs):
        if tag == "main":
            self.main += 1
        if self.main:
            if tag in ("script", "style", "svg"):
                self.ignore += 1
            if tag == "table":
                self.tables += 1
            href = dict(attrs).get("href") or ""
            if tag == "a" and ".pdf" in href.lower():
                self.parts.append(href)

    def handle_endtag(self, tag):
        if self.main and tag in ("script", "style", "svg"):
            self.ignore -= 1
        if tag == "main":
            self.main -= 1

    def handle_data(self, data):
        if self.main and not self.ignore:
            self.parts.append(data)


def fingerprint(html, key=None):
    # The prairie exchanges publish prose schedules outside a main/table.
    prose = key in ("yycix", "yxeix", "mbix")
    if prose:
        pattern = (r"<section\b[^>]*>(.*?Membership fee.*?</section>)" if key == "mbix"
                   else r"<h4>How much do ports cost[?]</h4>(.*?)(?=<h4>)")
        section = re.search(pattern, html, re.I | re.S)
        if not section:
            raise ValueError("Missing fee section")
        html = "<main>" + section.group(1) + "</main>"
    parser = Schedule()
    parser.feed(html)
    text = " ".join(" ".join(parser.parts).split())
    if (not prose and not parser.tables) or "$" not in text or parser.main:
        raise ValueError("No complete fee schedule")
    return sha256(text.encode()).hexdigest()


def download(url):
    with urlopen(Request(url, headers={"User-Agent": "CoolCode IX Ledger (+https://coolcode.ca/ix-ledger/)"}), timeout=30) as response:
        return response.read().decode()


def check(day, fetch=download):
    reviewed = json.loads(BASE.read_text())
    results = {}
    for key, url in SOURCES.items():
        try:
            digest = fingerprint(fetch(url), key)
            status = "matched" if digest == reviewed[key] else "changed"
            print(key, digest)
        except (OSError, ValueError, HTTPException, EOFError) as error:
            print(key, str(error))
            status = "unavailable"
        if status != "matched":
            print(f"::warning::{key} fee schedule {status}. Review {url} before changing published examples.")
        results[key] = {"checked": str(day), "status": status}
    return results
