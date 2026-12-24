"""Read TorIX's public milestone table, independently of the PeeringDB dates."""
import csv
from datetime import date, datetime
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


def milestone_dates(html, today):
    table = Milestones()
    table.feed(html)
    table.close()
    if not table.closed or table.row is not None or table.rows[:2] != [["Date", "Gbps"], ["date", "number"]]:
        raise ValueError("TorIX milestone table or units changed")
    dates = []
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
        dates.append(stamp.isoformat())
    return dates


def daily_records(dates):
    # The 1,093 Gbps row is out of calendar order. Use the maximum per day
    # only for the chart. The lookup must preserve the original row dates.
    daily = {stamp: value for value, stamp in enumerate(dates, 1)}
    records = [[d, daily[d]] for d in sorted(daily)]
    if not records or records[0] != ["2004-03-07", 1]:
        raise ValueError("Missing start of TorIX series")
    if any(a[1] >= b[1] for a, b in zip(records, records[1:])):
        raise ValueError("TorIX daily thresholds do not increase")
    return records


def parse(html, today):
    return daily_records(milestone_dates(html, today))


def bands(dates):
    """Store the last Gbps value of each consecutive run on a public date."""
    return [[i, stamp] for i, stamp in enumerate(dates, 1)
            if i == len(dates) or dates[i] != stamp]


def verify_export(rows, dates, received):
    """Require an exact local calendar match before recording evidence."""
    count = 0
    for count, row in enumerate(rows, 1):
        if len(row) != 3 or row[:2] != [str(count)] * 2 or count > len(dates):
            raise ValueError(f"Unexpected TorIX export row {count}")
        stamp = datetime.strptime(row[2], "%Y-%m-%d %H:%M:%S").date()
        if stamp > received or stamp.isoformat() != dates[count-1]:
            raise ValueError(f"Local date mismatch at {count} Gbps")
    if not count or count != len(dates):
        raise ValueError("Incomplete TorIX export")
    return dict(received=received.isoformat(), through=count, days=len(set(dates)))


def download():
    request = Request(SOURCE, headers={"User-Agent": "CoolCode IX Ledger (+https://coolcode.ca/ix-ledger/)"})
    with urlopen(request, timeout=45) as response:
        content = response.read(LIMIT + 1)
    if len(content) > LIMIT:
        raise ValueError("Unexpected TorIX page size")
    return content.decode("utf-8")


def refresh(path, today, *, export=None, received=None, html=None):
    previous = json.loads(path.read_text(encoding="utf-8")) if path.exists() else None
    try:
        dates = milestone_dates(download() if html is None else html, today)
        records = daily_records(dates)
        if previous:
            old = previous["records"]
            if previous.get("bands"):
                end = previous["bands"][-1][0]
                if bands(dates[:end]) != previous["bands"]:
                    raise ValueError("TorIX milestone dates changed. Review before replacing them")
            if (len(records) < len(old) or records[:len(old)-1] != old[:-1]
                    or records[len(old)-1][0] != old[-1][0]
                    or records[len(old)-1][1] < old[-1][1]):
                raise ValueError("TorIX history changed or shrank. Review before replacing it")
        result = dict(checked=today.isoformat(), source=SOURCE, records=records,
                      bands=bands(dates), warning=None)
        if export is not None:
            result["verification"] = verify_export(csv.reader(export, strict=True), dates, received)
        elif previous and previous.get("verification"):
            result["verification"] = previous["verification"]
    except (OSError, HTTPException, ValueError) as error:
        if not previous or export is not None:
            raise
        print(f"::warning::TorIX check failed on {today}. {error}")
        result = dict(previous, warning=f"The {today} TorIX check failed. Showing the last verified table.")
    temp = path.with_suffix(".tmp")
    temp.write_text(json.dumps(result, separators=(",", ":")) + "\n", encoding="utf-8")
    temp.replace(path)
    return result["warning"] is None


if __name__ == "__main__":
    import argparse
    from pathlib import Path

    parser = argparse.ArgumentParser(description="Check a TorIX export against the public table.")
    parser.add_argument("export", type=Path)
    parser.add_argument("--received", required=True, type=date.fromisoformat)
    parser.add_argument("--table", type=Path, help="Saved public page from the same day")
    args = parser.parse_args()
    today = date.today()
    if args.received > today:
        parser.error("Future export date")
    target = Path(__file__).resolve().parents[1] / "web/data/torix.json"
    with args.export.open(encoding="utf-8-sig", newline="") as stream:
        refresh(target, today, export=stream, received=args.received,
                html=args.table.read_text(encoding="utf-8") if args.table else None)
    print(json.loads(target.read_text())["verification"])
