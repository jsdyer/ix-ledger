#!/usr/bin/env python3
"""Build a browser tool using Python's standard library; no network required."""
from datetime import date
from html import escape
import json
from pathlib import Path
import re
import shutil
import tempfile
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
SLUG = re.compile(r"[a-z0-9]+(?:-[a-z0-9]+)*")


def metadata(root=ROOT):
    tool = json.loads((root / "tool.json").read_text(encoding="utf-8"))
    required = {"id", "title", "description", "category", "tags", "icon", "url", "source", "hosting", "access", "data_info"}
    if not isinstance(tool, dict) or set(tool) != required:
        raise ValueError("tool.json has missing or unknown fields")
    for key in required - {"tags", "data_info"}:
        if not isinstance(tool[key], str) or not tool[key].strip():
            raise ValueError(f"tool.json: {key} must be a nonempty string")
    if not SLUG.fullmatch(tool["id"]) or tool["url"] != f'/{tool["id"]}/' or tool["hosting"] != "project":
        raise ValueError("Use a lowercase tool ID, matching /id/ URL and project hosting")
    if not isinstance(tool["tags"], list) or not all(isinstance(t, str) and t.strip() for t in tool["tags"]):
        raise ValueError("tags must be an array of nonempty strings")
    if tool["access"] != "browser":
        raise ValueError("This starter produces an immediately usable browser tool; use access: browser")
    info = tool["data_info"]
    if (not isinstance(info, dict) or info.get("mode") not in ("snapshot", "live", "local", "reference", "mixed")
            or not isinstance(info.get("detail"), str) or not info["detail"].strip()):
        raise ValueError("Describe the tool's inputs for its homepage card in data_info")
    guide = (root / "README.md").read_text(encoding="utf-8")
    begin, end = "<!-- coolcode:guide -->", "<!-- /coolcode:guide -->"
    if guide.count(begin) != 1 or guide.count(end) != 1 or not guide.partition(begin)[2].partition(end)[0].strip() or guide.index(begin) > guide.index(end):
        raise ValueError("Include a practical README note between the coolcode:guide markers")
    source = urlsplit(tool["source"])
    if source.scheme != "https" or not source.hostname or source.username is not None or any(c.isspace() for c in tool["source"]) or "\\" in tool["source"]:
        raise ValueError("source must be an HTTPS URL without credentials or whitespace")
    return tool


def membership_history(status, editions):
    """One public aggregate per PeeringDB snapshot, without member records."""
    dates = status["dates"]
    if (not dates or dates != sorted(set(editions)) or dates[0] != status["start"]
            or dates[-1] != status["end"] or status["end"] > status["retrieved"]):
        raise ValueError("PeeringDB dates do not match the retained snapshots")
    rows = []
    for day in dates:
        if date.fromisoformat(day).isoformat() != day:
            raise ValueError("Invalid PeeringDB snapshot date")
        exchanges, networks = set(), set()
        memberships = 0
        for exchange in editions[day]:
            ix = exchange["id"]
            if type(ix) is not int or ix <= 0 or ix in exchanges:
                raise ValueError(f"Duplicate or invalid exchange in {day}")
            exchanges.add(ix)
            seen = set()
            for member in exchange["members"]:
                if not isinstance(member, list) or len(member) != 5:
                    raise ValueError(f"Invalid membership row in {day}")
                asn = member[0]
                if (type(asn) is not int or not 0 < asn < 2**32 or asn in seen
                        or type(member[2]) is not int or member[2] < 1):
                    raise ValueError(f"Duplicate or invalid membership in {day}")
                seen.add(asn)
            memberships += len(seen)
            networks.update(seen)
        if len(exchanges) < 10 or memberships < 200:
            raise ValueError(f"Incomplete Canadian exchange snapshot on {day}")
        rows.append(dict(date=day, exchanges=len(exchanges), memberships=memberships,
                         distinct_asns=len(networks)))
    if any(rows[-1][key] != status[key] for key in ("exchanges", "memberships")):
        raise ValueError("Latest PeeringDB totals disagree with the status file")
    return dict(schema=1, retrieved=status["retrieved"], latest=rows[-1]["date"], count=len(rows), rows=rows)


def build(root=ROOT):
    tool = metadata(root)
    output = root / "dist"
    if output.is_symlink():
        raise ValueError("dist must not be a symlink")
    web = root / "web"
    if web.is_symlink() or any(p.is_symlink() for p in web.rglob("*")):
        raise ValueError("web/ must not contain symlinks")
    with tempfile.TemporaryDirectory(prefix="coolcode-tool-") as temporary:
        stage = Path(temporary) / "site"
        shutil.copytree(web, stage)
        index = stage / "index.html"
        page = index.read_text(encoding="utf-8")
        for token, key in {"TITLE": "title", "DESCRIPTION": "description", "TOOL_ID": "id", "SOURCE_URL": "source"}.items():
            placeholder = "{{" + token + "}}"
            if placeholder not in page:
                raise ValueError(f"Missing template placeholder: {placeholder}")
            page = page.replace(placeholder, escape(tool[key], quote=True))
        status = json.loads((stage / "data/status.json").read_text(encoding="utf-8"))
        for key in ("retrieved", "end"):
            day = date.fromisoformat(status[key])
            page = page.replace("{{" + key.upper() + "}}", day.isoformat())
            page = page.replace("{{" + key.upper() + "_LABEL}}", f"{day:%B} {day.day}, {day.year}")
        # Fetch the whole comparison in one request, keeping the dated downloads public.
        editions = {day: json.loads((stage / "data" / f"{date.fromisoformat(day)}.json").read_text(encoding="utf-8"))
                    for day in status["dates"]}
        if sorted(f.stem for f in (stage / "data").glob("????-??-??.json")) != status["dates"]:
            raise ValueError("PeeringDB files do not match the date index")
        (stage / "data/membership-history.json").write_text(
            json.dumps(membership_history(status, editions), separators=(",", ":")) + "\n",
            encoding="utf-8")
        from port_stories import stories
        cases = json.loads((stage / "port-stories.json").read_text(encoding="utf-8"))
        page = page.replace("{{PORT_STORIES}}", stories(cases, editions))
        if re.search(r"\{\{[A-Z_]+\}\}", page):
            raise ValueError("Unresolved template placeholder in web/index.html")
        index.write_text(page, encoding="utf-8")
        (stage / "data/editions.json").write_text(
            json.dumps(dict(status, editions=editions), ensure_ascii=False, separators=(",", ":")),
            encoding="utf-8")
        checks = json.loads((stage / "data/fee-checks.json").read_text())
        pending = [key.upper() for key, value in checks.items() if value["status"] != "matched"]
        warning = ("The latest schedule check needs review for " + ", ".join(pending) +
                   ". Use the dated examples below and confirm prices at the linked sources.") if pending else ""
        from bursts import publish
        publish(stage,status["end"],editions[status["end"]],checks.get("torix",{}))
        guide = stage / "port-fees/index.html"
        guide.write_text(guide.read_text(encoding="utf-8").replace("{{FEE_WARNING}}", escape(warning)), encoding="utf-8")
        (stage / ".nojekyll").touch()
        if output.exists():
            shutil.rmtree(output)
        shutil.copytree(stage, output)
    print(f'Built dist/ for {tool["id"]}')


if __name__ == "__main__":
    try:
        build()
    except (OSError, ValueError) as exc:
        raise SystemExit(f"Build failed: {exc}")
