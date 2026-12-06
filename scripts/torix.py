"""Read TorIX's public milestone table, independently of the PeeringDB dates."""
from datetime import date
from html.parser import HTMLParser
from http.client import HTTPException
import json
import re
from urllib.request import Request, urlopen

SOURCE = "https://www.torix.ca/traffic-statistics/"
LIMIT = 8_000_000


class Milestones(HTMLParser):
    """Read the complete accessible table, ignoring the separate chart cache."""

    def __init__(self):
        super().__init__()
        self.active = self.closed = False
        self.row = self.cell = None
        self.rows = []

    def handle_starttag(self, tag, attrs):
        if tag == "table" and dict(attrs).get("id") == "tablepress-6":
            if self.active or self.closed:
                raise ValueError("Duplicate TorIX table")
            self.active = True
        elif self.active and tag == "tr":
            if self.row is not None:
                raise ValueError("Malformed TorIX row")
            self.row = []
        elif self.active and tag in ("th", "td"):
            if self.row is None or self.cell is not None:
                raise ValueError("Malformed TorIX cell")
            self.cell = []

    def handle_data(self, value):
        if self.cell is not None:
            self.cell.append(value)

    def handle_endtag(self, tag):
        if not self.active:
            return
        if tag in ("th", "td") and self.cell is not None:
            self.row.append("".join(self.cell).strip())
            self.cell = None
        elif tag == "tr" and self.row is not None:
            if self.cell is not None:
                raise ValueError("Unclosed TorIX cell")
            self.rows.append(self.row)
            self.row = None
        elif tag == "table":
            self.active = False
            self.closed = True


def parse(html, today):
    table = Milestones()
    table.feed(html)
    table.close()
    if not table.closed or table.row is not None or table.rows[:2] != [["Date", "Gbps"], ["date", "number"]]:
        raise ValueError("TorIX milestone table or units changed")
    daily = {}
    for expected, row in enumerate(table.rows[2:], 1):
        if len(row) != 2 or row[1] != str(expected):
            raise ValueError(f"Expected TorIX threshold {expected} Gbps")
        if not re.fullmatch(r"[0-9]{4}-[0-9]{1,2}-[0-9]{1,2}", row[0]):
            raise ValueError("Unexpected TorIX date")
        year, month, day = map(int, row[0].split("-"))
        # Source uses 0 through 11. Do not parse as ISO or use the browser timezone.
        stamp = date(year, month + 1, day)
        if stamp > today:
            raise ValueError("Future TorIX milestone")
        # Several thresholds can fall on one date. The 1,093 Gbps row in
        # particular is out of calendar order. Keep the highest on each date.
        daily[stamp.isoformat()] = expected
    records = [[d, daily[d]] for d in sorted(daily)]
    if not records or records[0] != ["2004-03-07", 1]:
        raise ValueError("Missing start of TorIX series")
    if any(a[1] >= b[1] for a, b in zip(records, records[1:])):
        raise ValueError("TorIX daily thresholds do not increase")
    return records


def download():
    request = Request(SOURCE, headers={"User-Agent": "CoolCode IX Ledger (+https://coolcode.ca/ix-ledger/)"})
    with urlopen(request, timeout=45) as response:
        content = response.read(LIMIT + 1)
    if len(content) > LIMIT:
        raise ValueError("Unexpected TorIX page size")
    return content.decode("utf-8")


def refresh(path, today):
    previous = json.loads(path.read_text(encoding="utf-8")) if path.exists() else None
    try:
        records = parse(download(), today)
        if previous:
            old = previous["records"]
            if (len(records) < len(old) or records[:len(old)-1] != old[:-1]
                    or records[len(old)-1][0] != old[-1][0]
                    or records[len(old)-1][1] < old[-1][1]):
                raise ValueError("TorIX history changed or shrank. Review before replacing it")
        result = dict(checked=today.isoformat(), source=SOURCE, records=records, warning=None)
    except (OSError, HTTPException, ValueError) as error:
        if not previous:
            raise
        print(f"::warning::TorIX check failed on {today}. {error}")
        result = dict(previous, warning=f"The {today} TorIX check failed. Showing the last verified table.")
    temp = path.with_suffix(".tmp")
    temp.write_text(json.dumps(result, separators=(",", ":")) + "\n", encoding="utf-8")
    temp.replace(path)
    return result["warning"] is None
