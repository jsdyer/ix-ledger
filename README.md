# IX Ledger

[Compare Canadian exchanges](https://coolcode.ca/ix-ledger/)

Choose an exchange and a pair of dated PeeringDB snapshots. See unique member ASNs, reported operational interface capacity, and additions, removals and changes. The table can show networks present at the selected exchange and absent from another one on the later date. Filters have shareable URLs and CSV downloads.

<!-- coolcode:guide -->
The four exchanges at the top have the most distinct listed ASNs on the later date. Select one to load it with your dates. Clear network filters restores the full list and CSV for the current comparison. VANIX had 48 listed ASNs in the November 1, 2018 snapshot and 79 on November 18, 2026. Choose Connection changed to compare each network’s listed speeds and interface counts. Select the same group again to see everyone.
<!-- /coolcode:guide -->

The diagram counts each ASN once per snapshot. Shared bands span both dates. Short bands show listings seen on just one date. The four group totals always describe the whole exchange. Name and second-exchange filters narrow the table and its CSV only. The smaller bars compare reported interface speeds on one scale across the visible rows. Missing rates remain labelled.

Data retrieved gives the UTC date of the latest data refresh. The adjacent snapshot date is the latest archived observation available here. Neither date claims that every listing changed that day.

The launch has seven archive editions between 2018 and 2026. The November 18 edition has 28 Canadian exchanges and 931 distinct ASN/exchange pairs. Dates between the stored editions have no observation here. An exchange missing entirely from one edition receives an unknown baseline. A recorded exchange with zero listed networks can legitimately have zero members.

The collector joins each netixlan record to its exchange LAN and exchange, limiting the result to Canadian exchange records. It ignores deleted records and interfaces explicitly marked nonoperational, groups multiple interfaces by ASN and sums their disclosed positive speeds in decimal Mbps before showing Gbps. Counts describe self-reported directory presence. Unknown interface speeds remain visible. A different ASN can represent a related organization. A listing alone cannot establish bilateral peering, traffic volume or the location of an individual member’s traffic.

Data are derived from PeeringDB, via [CAIDA’s PeeringDB archive](https://www.caida.org/catalog/datasets/peeringdb/) and its [dated downloads](https://data.caida.org/datasets/peeringdb-v2/). Every comparison links its two source files and live exchange record. The weekly workflow records one additional edition. Run `python scripts/refresh.py --date YYYY-MM-DD` to add a specific day. A failed import leaves the existing live site in place.

Use `node --test tests/*.test.mjs`, `python -m unittest discover -s tests` and `python scripts/build.py` for local checks and an offline site build.

## Archive citation

The CAIDA UCSD PeeringDB Dataset, 2018-11-01 to 2026-11-18 (launch editions). The application updates this date range as it gains samples. [Dataset record](https://www.caida.org/catalog/datasets/peeringdb/) · [Public data agreement](https://www.caida.org/about/legal/aua/caida_pub_aua.html) · [Report a publication using CAIDA data](https://www.caida.org/catalog/datasets/publications/report-publication/).

<!-- schedule-reliability -->
## Schedule reliability

Public GitHub repositories can have scheduled workflows disabled after 60 days of inactivity. A separate weekly [schedule guard](.github/workflows/schedule-guard.yml) calls GitHub's enable-workflow API for an explicit list of refresh workflows and itself. It can restore workflows disabled for inactivity, preserves manually disabled workflows, and runs independently of collection failures.

This is an interim mitigation, not a scheduling guarantee: GitHub does not document active-workflow renewal as a permanent exemption, and scheduled runs can be delayed or dropped. A scheduler on our own Linux server is the planned independent trigger. The guard does not collect data, create dummy commits, or change source/check timestamps; successful collection and published data freshness still need monitoring.
<!-- /schedule-reliability -->
