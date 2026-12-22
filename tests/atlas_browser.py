"""Interactive network history and fast lookup at a project subpath."""
import csv


def check_atlas(page, base):
    original = page.viewport_size
    for width in (320, 1280):
        page.set_viewport_size({"width": width, "height": 940})
        page.goto(base + "?network=Akamai&from=2018-11-01&to=2026-12-01#network")
        page.wait_for_selector("#net-history")
        page.click("#net-jumps [data-target=net-history]")
        assert page.inner_text("#nh-count") == "3 exchanges"
        assert "400 Gbps known" in page.inner_text("#nh-rows")
        original_url = page.url
        page.locator("#nh-index").press("Home")
        assert page.inner_text("#nh-count") == "5 exchanges"
        assert page.get_attribute("#nh-index", "aria-valuetext") == "1 Nov 2018"
        page.click("#nh-next")
        assert page.inner_text("#nh-date") == "1 May 2019"
        page.locator(".nh-marks").first.locator("i").nth(2).click()
        assert page.inner_text("#nh-date") == "15 Oct 2019"
        assert page.url == original_url
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.click("#nh-compare")
        assert page.input_value("#net-from") == "2019-10-15"
        assert page.input_value("#net-to") == page.locator("#net-to option").last.get_attribute("value")
        assert "from=2019-10-15" in page.url
        page.click('#net-asns button[aria-label="Select only AS20940"]')
        assert "asns=20940" in page.url
        page.reload()
        page.wait_for_selector("#net-history")
        assert page.locator("#net-asns input:checked").input_value() == "20940"
        with page.expect_download() as download:
            page.click("#nh-export")
        with download.value.path().open(encoding="utf-8") as source:
            rows = list(csv.DictReader(source))
        assert len(rows) == page.locator("#net-to option").count() * page.locator("#nh-rows .nh-row").count()
        assert all(r["Selected ASNs"] == "AS20940" for r in rows)
        assert any(r["Exchange"] == "TorIX" and r["Snapshot"] == "2018-11-01" and
                   r["Known Mbps"] == "50000" for r in rows)
        page.fill("#net-search", "a")
        assert page.locator("#net-asns input").count() == 20
        assert page.is_hidden("#net-history")
        page.click("#net-expand")
        assert page.locator("#net-asns input").count() == 40
        page.locator("#net-asns button").nth(25).click()
        assert page.locator("#net-asns input:checked").count() == 1
        assert page.is_visible("#net-history")
        page.fill("#net-search", "")
        assert page.is_hidden("#net-history")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    if original:
        page.set_viewport_size(original)
