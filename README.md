# IX Ledger

[Explore the evolution of Canadian internet exchanges](https://coolcode.ca/ix-ledger/)

Search by network, ASN, exchange or city. Try Microsoft, AS8075, TorIX or Montréal.
Search results distinguish exchange names and cities from individual network numbers. Clear the search to return to the opening chart. Exchange records show the network count on the selected date and the change from the earlier snapshot. A network record lists directory cities on the later date, including multiple exchanges in the same city only once.

Matches show counts from the latest Canadian PeeringDB snapshot or a last-seen
date for an older listing. Older results open on that last date. Press Enter to open the first record or Escape to
clear the search. The home lookup runs locally. Opening a result navigates to
the existing record URL with the selected ASN or exchange ID and, if needed, a snapshot date. The separate
network map and exchange filters still put their selections in shareable URLs.

Choose an exchange and a pair of dated PeeringDB snapshots. See unique member ASNs, reported operational interface capacity, and additions, removals and changes. The table can show networks present at the selected exchange and absent from another one on the later date. Filters have shareable URLs and CSV downloads.

<!-- coolcode:guide -->
How does a school board turn up at an internet exchange? Peel District School Board’s Toronto listing goes from 10 to 20 to 40 Gbps across three dates. Select any bar to see the entry or choose Next to try CBC/Radio-Canada in Montréal. The directory records listed speeds and cannot measure classroom Wi-Fi or actual traffic.
Try New Glasgow and Microsoft on December 21, 2026. They share one exchange listing in Toronto. Switch Microsoft to Eastlink and Halifax also appears. A listing cannot show which route a message took.
Open the national comparison in ASN Canada to see exchange memberships alongside network announcements on shared observation dates. One network can be listed at several exchanges. Compare VANIX before and after the advertised Kelowna launch to see why the Vancouver directory cannot tell you how many networks joined in Kelowna.
Open CANIX history and choose Regina or Winnipeg. Both appear in the November 18 directory before CANIX announced that peers could connect. Try Halifax to trace an earlier name through the Atlantic merger.
Open the exchange map to browse by city. Check the coverage note to see which provinces and territories have no exchange city in the archive. Try FVIXP in Montreal and use its October 30 and November 1, 2023 snapshots. Choose Map a network and try Akamai. Open More networks to find names spanning several cities, including the Town of New Glasgow. Compare earlier maps for Shaw, Sun Life and Twitch. Inspect the matching ASNs, select a city, then follow a listing back to the exchange. Open public fees below Network changes for Toronto, Vancouver, Calgary, Winnipeg or Saskatoon. The examples exclude unpriced listings and cannot reveal a customer’s invoice. In the exchange view, select a band to filter networks or compare TorIX traffic milestones with listed speeds. Look up 1,344 Gbps to see how the public date label maps to March 31, 2021.
Start with 20 readings and add a second spike. Then move a simulated traffic burst by five minutes to see how the 95th percentile can change the TorIX service tier. Compare real interface listings of the same speed without assigning a plan to a network.
Try the second exchange comparison on November 18, 2026. VANIX and TorIX listed 270 distinct network numbers, with 42 shared, 37 only at VANIX and 191 only at TorIX. Select a group to inspect each listing.
Try two 100 Gbps ports at different VANIX locations. In 2027, one multiport service costs $18,000 per year and two separate services cost $24,000. Switch fee years while keeping the same network snapshots, or compare the new 25 Gbps service with two 10 Gbps ports.
Choose Check the dates in between and try Montréal. CANIX listed 60 networks at the start and 80 at the end. Select Both dates, with gaps to see how many of those 12 networks appeared on each intervening list.
Choose VANIX or TorIX and open the non-profit record below the exchange name. Compare the bylaw VANIX publishes with the federal filing record, then check when TorIX first reported soliciting status. Follow the VANIX grant link to see why CIRA’s program expenses cannot give the Okanagan award amount. Compare non-profits opens all three records. Switch CIRA to 2025 to see how the gain on the sale of Fury affected its surplus.
<!-- /coolcode:guide -->

## Listed connections over time

The [opening chart](https://coolcode.ca/ix-ledger/?line=24-35998#port-story) follows the Peel District School Board network (AS35998) at TorIX (exchange 24). In the CAIDA UCSD [PeeringDB Dataset](https://www.caida.org/catalog/datasets/peeringdb/), its single interface was listed at 10 Gbps on November 1, 2018, 20 Gbps on November 1, 2020 and 40 Gbps on May 1, 2023 and December 21, 2026. A listed speed describes the connection at the exchange. These observations cannot establish exact dates of changes, hardware replacements, who exchanges traffic, traffic volume, routes or end-user speeds.

Choose a network to compare four selected dates. Try [CBC/Radio-Canada](https://coolcode.ca/ix-ledger/?line=355-32563#port-story) to follow exchange 355 through a name change. Each bar opens the matching dated network record. Check the figures links each underlying Canadian extract and CAIDA dump. The network map covers the same dates from first to last.

The build reads exchange IDs, network numbers and fixed observation dates from `web/port-stories.json` and looks up the actual labels and rates in the validated archive. The weekly refresh can extend the full directory without shifting these historical examples. For each selection check the exchange and ASN in the corresponding PeeringDB dump, joining ixlan to netixlan as in the collector. The build requires exactly one listed interface with a known positive rate for each date. It converts Mbps to Gbps by dividing by 1,000. Bars start at zero and share a maximum within each chart. The multiplier compares the last rate to the first.

## Non-profit records

[Vancouver member access](https://coolcode.ca/ix-ledger/?exchange=863#operator) · [Toronto governance and pricing](https://coolcode.ca/ix-ledger/?exchange=24#operator) · [Compare the public evidence](https://coolcode.ca/ix-ledger/?books=2025#nonprofits). The reviewed sources as of December 23, 2026 are VANIX bylaw 1.9 and its October 2025 meeting deck, TorIX’s organization and price pages, and [CIRA’s audited 2026 accounts](https://www.cira.ca/uploads/2026/08/Canadian-Internet-Registration-Authority-signed-fs26.pdf#page=6), printed page 4 and note 1. Only the last of these sources provides comparable organization-wide totals. Member rights and publicly posted documents differ. No inference about charity registration, compliance, grant spending or the availability of additional records follows.

Corporations Canada clarified both filing records in correspondence on December 29, 2026. Vancouver Internet Exchange (942382-6) had no bylaws on file, even though it publishes [General By-law 1A](https://vanix.ca/wp-content/uploads/2025/05/VANIX-By-Law-1A-Approved-and-Confirmed-2020-10-01-1.pdf#page=1). Toronto Internet Exchange Community (938891-5) first identified itself as soliciting on its 2026 annual return filed December 17. Its financial statements were not yet due as of the reply. Keep these findings dated and separate from the public document index. An absent entry alone cannot establish a missing filing.

For a new annual report, transcribe both comparative columns into web/books.mjs. Preserve the dated links, labels and accessible summary in web/index.html. Review any restatement or sale separately. Update the year choices, default year, text and arithmetic tests. The bars share a common maximum. The snapshots and pricing workflows never overwrite this reviewed reference.

## Where do two networks turn up together?

[Compare the Town of New Glasgow and Microsoft](https://coolcode.ca/ix-ledger/?pair=400200-8075&on=2026-12-21#together). On this date the town appears at two exchanges, Microsoft at five and both at TorIX. Choose Eastlink (AS11260) instead of Microsoft (AS8075) to find both Halifax and Toronto with the town (AS400200). Select an exchange to read its member list, or a network number to open its map. The pair has its own date and link. The exchange comparison below keeps its separate date range.

The two menus cover every observed network number in the saved editions. Verify by finding the two numbers in the first field of member rows within the same exchange ID on the selected date. Several interfaces count once. The date of the earliest shared listing only describes this archive. A network missing from the Canadian extract could have private or overseas connections. The listed city is the exchange’s directory city. This comparison cannot establish a direct connection, a facility, an agreement or a packet path. To change the one-click examples, review pairs of distinct ASNs in `web/pair.mjs`. The menu and calculations follow future weekly imports automatically.

## Explore the archive

The four exchange shortcuts rank distinct listed ASNs on the later date. The date buttons use the last two available listings or the nearest snapshot within 45 days of the anniversary of the latest listing. The selectors show both exact dates. The comparison link includes the active dates and network filters.

Move the timeline slider or select a bar to inspect networks, operational interfaces or reported Gbps. Each step represents one saved snapshot. Use **Set earlier date** or **Set later date** to compare, or export all dates as CSV. Missing exchange records, known zeros, unreported rates and incomplete sums are distinct.

In **Networks**, use the exchange history matrix to follow the selected ASNs across every snapshot, isolate one network number or export the full series. Broad searches ask for a selection before rendering a large comparison. Existing shared selections and presets still work.

The masthead illustration and typefaces are local. See `web/fonts/` for DM Sans, Space Grotesk and IBM Plex Mono licences.

## VANIX in Kelowna

[Read the Okanagan IX example](https://coolcode.ca/ix-ledger/?exchange=863#kelowna) and [compare December 1 and 7, 2026](https://coolcode.ca/ix-ledger/?exchange=863&from=2026-12-01&to=2026-12-07#title). The two snapshots bracket the December 4 launch event advertised by VANIX. In each dated JSON file, find exchange 863 and compare the first field of every member row. Both sets contain the same 79 ASNs under Vancouver. The archive does not attribute those listings to individual Kelowna sites.

Review the linked VANIX locations, CIRA project, announcement and 2025 funding guide in `web/index.html` when revisiting this example. Keep the programme limit separate from any documented award and projected reach separate from measured outcomes. The weekly directory refresh does not update the example’s fixed dates or source review.

## CANIX history

[Choose a city](https://coolcode.ca/ix-ledger/?view=canix&exchange=5135#canix) to compare CANIX’s own account with the first and latest saved PeeringDB records. On November 18, 2026, Regina and Winnipeg each listed four distinct network numbers. The operator announced that peers could connect in [Winnipeg on November 27](https://blog.canix.ca/canix-winnipeg/) and [Regina on December 10](https://blog.canix.ca/canix-regina/). The nine and 22 days are calendar differences from that archived observation. The lists include exchange services. Neither traffic nor a customer count can be inferred from them.

The September 1, 2026 [Atlantic merger](https://blog.canix.ca/atlantic-ixps-joins-canix/) was reported September 9. Halifax, Moncton and Charlottetown already had exchanges. Saint John has a separate directory record and is outside that announcement. Registry coverage and the set of cities documented by CANIX can differ.

Review [operator posts](https://blog.canix.ca/feed/) manually. In `web/canix-history.mjs` pair the PeeringDB ID with the original article slug and publication date. Use an exact event date only when the source supplies it, or keep a year or period. Use one entry per city and preserve earlier names in the archived records. Only explicit openings support the calendar comparison. Rebuild and test as below. The weekly job refreshes directory data independently of the reviewed accounts.

## What did the two dates miss?

[Follow CANIX Montréal from November 1, 2018 to December 7, 2026](https://coolcode.ca/ix-ledger/?exchange=355&from=2018-11-01&to=2026-12-07&history=gap#continuity). The 31 PeeringDB lists contain 122 different network numbers (ASNs). Of the 60 on the first list, 16 appeared every time, 12 appeared on both dates with gaps, and 32 were missing on the last date. Another 52 appeared on the last list and were absent at the start. The remaining 10 appeared only in between.

Choose any group for its count on each date. Dates link to the archived PeeringDB source files, which can be large. Compare dates opens the full exchange comparison against the previous available list. Link to this history preserves the exchange, dates and group. Download all group counts exports every date and source to CSV. The full exchange history is independent of the network table filters.

The browser uses the same bundled operational listings as the two-date comparison. Count each ASN once per list, even if its name or ports change. The selected dates must both have an exchange entry and at least one available list in between. A missing exchange leaves blank counts in the export. A listed exchange with no members counts as zero. Snapshots are unevenly spaced, and gaps cannot establish a disconnection or a change in actual peering.

## What would a second exchange add?

[Reproduce the VANIX and TorIX example](https://coolcode.ca/ix-ledger/?exchange=863&peer=24&cohort=second&from=2026-11-18&to=2026-11-18#overlap). The first exchange and later date follow the selectors at the top. Select another exchange and use the group link to share its dated membership. All three counts use the complete operational ASN sets at both exchanges for that date. A missing exchange prevents comparison. Repeated interfaces do not increase membership. The union is the sum of the two exclusive groups and the shared group.

Select a network to see all its exchanges or follow the individual listing to its speed, ports and applicable fee example. The dated archive links the underlying PeeringDB file. Match exchange IDs through the LAN records and inspect operational network listings by ASN. This comparison makes no claims about bilateral peering or private costs.

## Follow a network across Canada

[Map Akamai](https://coolcode.ca/ix-ledger/?network=Akamai&from=2018-11-01&to=2026-12-01#network) or enter a name or ASN. The same weekly snapshots power both views. Search matches names across dates and follows the selected ASNs through renames. Check the individual matches before combining them. The exchange cities are approximate. The map uses simplified public-domain Natural Earth 1:50m boundaries for southern Canada. Review city labels in `web/network-map.mjs` when coverage changes. PeeringDB does not identify every private interconnection, facility, traffic path or bilateral agreement. A missing exchange, an absent listing and an undisclosed speed have different meanings. The map, city filter, dated links and CSV let readers inspect the underlying listings.

For selected carriers the network view links ISED’s final 2021 3500 MHz auction results to the related company. These are national spectrum awards. They never enter the exchange price calculation. Review bidder names, ASNs and official links in `web/spectrum.mjs` when revising these historical examples.

The quick picks and common search aliases live in `web/network-presets.mjs`. Keep the main row short. Test new examples against the archived listings and label historical absences. An app alias such as YouTube opens the wider provider network. No individual app traffic can be inferred.

### Which networks span several cities?

[Map the Town of New Glasgow](https://coolcode.ca/ix-ledger/?network=Town+of+New+Glasgow#network), [Yahoo](https://coolcode.ca/ix-ledger/?network=Yahoo#network) or [Sun Life](https://coolcode.ca/ix-ledger/?network=Sun+Life&from=2018-11-01#network). The additional city picks come from a curated candidate list. On each refresh the browser counts distinct exchanges per snapshot after combining matching ASNs. A candidate needs two different known directory cities in one snapshot. Two exchanges in Toronto alone cannot qualify. The ordinary search covers all listings.

The current groups show the latest snapshot’s exchange counts and preserve the chosen dates. Historical buttons explicitly select the snapshot with the most cities (then most exchanges, then latest date) and compare it with the newest one. Absence from a directory cannot establish a disconnection. Review aliases and the dated notes in `web/network-identities.mjs` when names change. Shaw excludes unrelated names such as Shawn by default.

On 6 December 2026 we checked ARIN registrations for [New Glasgow](https://rdap.arin.net/registry/autnum/400200), [Sun Life](https://rdap.arin.net/registry/autnum/46156), [LinkedIn](https://rdap.arin.net/registry/autnum/14413) and [Microsoft](https://rdap.arin.net/registry/autnum/8075). [Microsoft’s annual report](https://www.microsoft.com/investor/reports/ar17/) dates the acquisition. Ownership alone does not combine directory entries.

## Burstable service

[Try the 95th percentile calculator](https://coolcode.ca/ix-ledger/95th-percentile-billing/). The offline build joins the latest Toronto listings to a count of single interfaces at 10 or 100 Gbps. These illustrate speeds only. The example uses two fictional traffic levels in one direction and nearest rank over 8,640 complete intervals. No member traffic is inferred. The two examples display annual rates side by side. The first-year illustration adds installation and assumes that rate all year. Example links contain just a plan index and busy reading count.

Review the [TorIX fee table](https://www.torix.ca/pricing/) and its linked service guide (especially pages 8 and 11–12) together when rates change. The weekly schedule fingerprint checks the price text and PDF link. Review the PDF contents and actual measurement terms manually. Update web/data/pricing.json, scripts/bursts.py, the standalone copy and examples, then run the regular tests. An unverified price page or expired year shows a warning. Existing full-rate subtotals remain unchanged.

## Local connectivity economics

Historical snapshots and cross-city comparisons are educational, not recommendations to choose one exchange over another. Peering in a different city can require long-distance transport, colocation and facility cross-connects, which may cost as much as buying transit locally. Missing listings do not establish that networks should peer elsewhere, or why they do not appear. Geography, costs, policy and incomplete records all matter.

YYCIX's [FAQ](https://www.yycix.ca/faq.html) and [contribution history](https://www.yycix.ca/contributors.html) document an installation-fee and voluntary-support model, including donated fibre, equipment and facility resources. TorIX's 2024 donation of 33 100G optics is an example of cooperation between exchanges. The [port fees guide](https://coolcode.ca/ix-ledger/port-fees/#local-economics) explains this context without treating posted prices as actual bills or total connection costs. See [Boomerang Meter](https://coolcode.ca/boomerang-meter/) for complementary sampled traceroute evidence, and [Andrew Clement's 2018 article](https://www.cigionline.org/articles/canadian-network-sovereignty/) for historical research context.

## Edmonton connection costs

[The YEGIX example](https://coolcode.ca/ix-ledger/port-fees/#edmonton) separates the first port, the facility cross-connect, outside transport and optics. The operator clarified the [FAQ](https://yegix.ca/faq.html) on December 21, 2026. The guide appears beside exchange 1169. It supplies no assumed prices for other services and does not affect the five schedule comparisons.

## Public port fees

[Compare the five schedules and the Meta example](https://coolcode.ca/ix-ledger/port-fees/). Fees are collapsed under Network changes. Direct links to a price example open it. The network view compares annual fees, one-time installation and a full year with setup. Each combined price uses a single configuration. Unknown charges stay unknown. The subtotal names excluded listings and explains why. Try CIRA, OVHcloud, Nutrien or RIPE K-root on the network map. K-root links to measured queries in Anycast Compass.

[YYCIX](https://www.yycix.ca/faq.html) charges installation and offers optional support. Its required recurring charge is zero for supported examples. [MBIX](https://mbix.org/fees/) charges per member, which cannot be counted from ASNs. [YXEIX](https://www.yxeix.ca/faq.html) does not specify currency. Winnipeg and Saskatoon stay outside the CAD subtotal.

[Explore AS20940 at TorIX](https://coolcode.ca/ix-ledger/?exchange=24&from=2018-11-01&to=2026-12-01&priceAsn=20940#pricing). The history shows first and last observations and intervening listing changes. Shares divide known member speed by known exchange speed on each date. Changes between observations can be missed. No upgrade date, actual wiring or bill is inferred.

The [TorIX schedule](https://www.torix.ca/pricing/) and [VANIX schedule](https://vanix.ca/fee-schedule/) give comparable Canadian-dollar examples. Interface counts can differ from physical port counts. Public full-rate packages with the same total speed need not be available at the same site. Historical listings can be priced at the stated schedule for comparison. Actual orders, installation waivers, backup links, taxes, facility cross-connects and equipment can change the bill. Unknown speeds and unsupported packages receive no price. The network subtotal covers all cities in the selection and skips schedules that failed their latest check or changed. VANIX separately shows historical published rates.

### Vancouver fee schedules

[Compare BCNET’s 200 Gbps listing](https://coolcode.ca/ix-ledger/?exchange=863&priceAsn=271&vanixYear=2027&from=2026-11-18&to=2026-12-07#vanix-pricing) at the rates effective January 1, 2027. A pair on one service can use independent addresses across locations. LACP requires the same location. The schedule allows upgrades during the year. It does not say that two separate orders automatically become a bundle. Pricing examples do not identify the service BCNET purchased.

The December 31, 2026 review covers the published physical port tables from 2022–23 through 2027. Select a fee year for both snapshots using the first calendar year of a schedule in `vanixYear`. The cross-exchange subtotal stays on comparable 2026 fees until the other operators have 2027 schedules. In the guide, [25 Gbps](https://coolcode.ca/ix-ledger/port-fees/?service=25+Gbps+port#history) starts in 2027. The former 4 Gbps service ends with the 2024–25 schedule. Null means unlisted, and new installation charges are separate from recurring fees.

When extending `periods` and `services` in `web/vanix-fees.mjs`, include an explicit null for every unlisted year. Update the download in `web/data/vanix-history.json` using the chronological rates exported from `web/fee-history.mjs`. The tests compare all values against that export. Review the examples, effective dates, year selector, cross-exchange comparison year and browser checks.

The ordinary weekly refresh checks the relevant text and PDF links on each HTML fee page against reviewed fingerprints in `scripts/reviewed-fees.json`. A changed page or failed check warns readers and leaves the last reviewed schedule intact. This check detects page changes, including unrelated text edits. It cannot verify a replacement PDF at an unchanged URL or infer new terms. Review changes manually against the official schedule, revise the dated guide in `web/port-fees/index.html` and the affected schedule in `web/data/pricing.json`, `web/vanix-fees.mjs` or `web/extra-fees.mjs`, update the review date, examples and tests, then record the new fingerprint. Run `python -c "from scripts.fee_checks import check; from scripts.refresh import compact, DATA; from datetime import datetime, timezone; compact(DATA/'fee-checks.json', check(datetime.now(timezone.utc).date()))"` to print fingerprints and regenerate the status file. Recheck after updating the baseline. Build and test before publishing. No visitor request contacts the fee pages unless a source link is followed.

## Find an exchange by city

Open the [exchange map](https://coolcode.ca/ix-ledger/#exchange-map), choose a city, then an exchange. The list includes older records. If your dates miss one, use the date range button below its name. A marker gives the approximate directory city. Remote participation, virtual exchanges and multiple facilities make it unsuitable for locating equipment. The separate network map can be folded away while its city filters remain available.

The coverage note checks all exchange IDs across every saved date. It counts Ottawa–Gatineau in both provinces and flags unknown cities for review. When adding a city, update its province or territory in `web/exchange-names.mjs` even if it falls outside the map. The note suppresses absence claims until all cities are classified. As of the December 1, 2026 snapshot, no saved exchange city was in Newfoundland and Labrador, Yukon, the Northwest Territories or Nunavut. Saint John is in New Brunswick.

The note links to the provincial [Atlantic Cable Facility description](https://www.gov.nl.ca/releases/2025/iet/0417n04/), the Yukon government’s [Dempster Fibre Line](https://yukon.ca/dempster-fibre-project) and [CIRA’s 2018 account of an Iqaluit proposal](https://www.cira.ca/en/resources/news/state-of-internet/building-not-just-bringing-internet-iqaluit/). A fibre route, a proposed exchange and a directory listing answer different questions. Recheck the context links when reviewing coverage.

For example, [FVIXP in Montreal](https://coolcode.ca/ix-ledger/?exchange=4196&from=2023-10-30&to=2023-11-01#main) appears in two snapshots. The November 2023 record calls it Free Virtual Internet Exchange and lists zero facilities. An exchange missing from the latest snapshot may have changed names, left the directory or stopped operating. Check the source before drawing conclusions.

The selector uses the most recent name here for each PeeringDB ID. Comparisons use the name from the later selected snapshot when present and show other recorded names. CSV exports keep directory spelling. For new records, check the PeeringDB city, alternate name and long name before extending `web/exchange-names.mjs` and the map anchors in `web/network-map.mjs`. Leave undocumented abbreviations intact. Display names draw on the [November 2018 archive](https://data.caida.org/datasets/peeringdb-v2/2018/11/peeringdb_2_dump_2018_11_01.json), [November 2023 archive](https://data.caida.org/datasets/peeringdb-v2/2023/11/peeringdb_2_dump_2023_11_01.json) (large JSON downloads), [PeeringDB’s Canadian entries](https://www.peeringdb.com/api/ix?country=CA&depth=0) and [CANIX](https://canix.ca/).

Copy the address to share the current view. Changing a network preset updates the query in place. The dates, selected ASN subset when needed and city filter travel with the link. Switching presets clears the city filter. The exchange map uses `#exchange-map` and `mapCity`. Browsing the map leaves the comparison unchanged until you choose an exchange.

## Exchange comparisons

The diagram counts each ASN once per snapshot. Shared bands span both dates. Short bands show listings seen on just one date. The four group totals always describe the whole exchange. Name and second-exchange filters narrow the table and its CSV only. The smaller bars compare reported interface speeds on one scale across the visible rows. Missing rates remain labelled.

Data retrieved gives the UTC date of the latest data refresh. The adjacent snapshot date is the latest archived observation available here. Neither date claims that every listing changed that day.

The archive starts in November 2018. The number of exchanges and the coverage of individual networks vary by date. Dates between the stored editions have no observation here. An exchange missing entirely from one edition receives an unknown baseline. A recorded exchange with zero listed networks can legitimately have zero members.

The collector joins each netixlan record to its exchange LAN and exchange, limiting the result to Canadian exchange records. It ignores deleted records and interfaces explicitly marked nonoperational, groups multiple interfaces by ASN and sums their disclosed positive speeds in decimal Mbps before showing Gbps. Counts describe self-reported directory presence. Unknown interface speeds remain visible. A different ASN can represent a related organization. A listing alone cannot establish bilateral peering, traffic volume or the location of an individual member’s traffic.

Data are derived from PeeringDB, via [CAIDA’s PeeringDB archive](https://www.caida.org/catalog/datasets/peeringdb/) and its [dated downloads](https://data.caida.org/datasets/peeringdb-v2/). Every comparison links its two source files and live exchange record. The weekly workflow records one additional edition. Run `python scripts/refresh.py --date YYYY-MM-DD` to add a specific day. A failed import leaves the existing live site in place.

The site build combines all dated PeeringDB snapshots into `dist/data/editions.json` for a single browser request. The individual dated files remain available for download.

Use `node --test tests/*.test.mjs`, `python -m unittest discover -s tests` and `python scripts/build.py` for local checks and an offline site build.

## Toronto traffic records

[Compare 11 and 18 November 2026](https://coolcode.ca/ix-ledger/?exchange=24&from=2026-11-11&to=2026-11-18#traffic). The standing milestone rose from 2,539 to 2,654 Gbps. All 233 ASNs retained the same listed connection totals. Three interface speeds were missing on both dates. The directory cannot attribute the increase to any network or establish utilization.

Only PeeringDB exchange 24 loads this panel. It uses the [Toronto Internet Exchange traffic statistics](https://www.torix.ca/traffic-statistics/) **View as table** under the year-over-year chart. The chart cache can lag the table. TorIX reports five-minute samples across peer ports. The table lists whole Gbps thresholds. We interpret month numbers 0 through 11 as January through December. [Look up 1,344 Gbps](https://coolcode.ca/ix-ledger/?exchange=24&gbps=1344#milestone). The table label `2021-2-31` means March 31, 2021. All 79 thresholds from 1,266 through 1,344 share that date. A threshold count cannot tell us how many traffic measurements occurred.

TorIX supplied a one-time local-time export on December 23, 2026. Every whole Gbps value from 1 to 2,654 matched the public calendar day after converting the month. The 2,654 rows span 219 dates from March 7, 2004 to November 18, 2026. Both sources put 1,093 on November 10, 2020 and 1,094 on November 9. The lookup preserves that ordering by storing the end of each consecutive run of values on a public date. The chart groups by day and takes the highest Gbps value.

Keep the export outside the repository. To validate a new complete export, run `python3 scripts/torix.py /path/to/export.csv --received YYYY-MM-DD` with the delivery date. Optionally add `--table /path/to/table.html` for a public page saved the day you run the check. The command checks both repeated Gbps fields, validates each local timestamp without timezone conversion and matches every date to the public table. Only a complete match updates the verification summary. No private file or clock times are published.

Weekly checks compare every existing threshold before accepting additions, including changes that would leave the daily maxima unchanged. The export coverage stays fixed until a new check against an export succeeds. More recent milestones are labelled as public table only.

The filled, checked button identifies the active preset. Custom dates leave both buttons outlined. The chart starts at zero by default. Zoom to record range uses the first displayed milestone as the lower bound and preserves the selected day. Flat periods use zero. TorIX summary port totals round to whole Gbps, with an approximation sign when rounded. Expand the exact totals below the cards for the original precision. Network rows and exports keep their source precision.

Both cards use the highest published threshold reached on or before the selected date. A milestone on the same date may have occurred after the directory snapshot. Stepping back shows the last directory observation available by that day. No member count is inferred before the first snapshot. The earlier date is excluded when counting new records. The later date is included. Starting in 2004 extends only the chart. The comparison link keeps the two snapshot dates and omits table filters.

The weekly refresh checks TorIX alongside PeeringDB. Run `python scripts/refresh.py --torix-only` to check the table separately. Historical imports with `--date` or `--file` leave it alone. The checked date in `web/data/torix.json` is independent of the last milestone and PeeringDB dates. A failed TorIX check retains the verified series and date with a warning. Inspect source changes before accepting corrections. Run the normal tests, build and browser smoke check, then publish through the existing Pages workflow. No new credentials are needed.

### Comparing traffic records with listed speeds

[Open the historical chart with the optional scenario](https://coolcode.ca/ix-ledger/?exchange=24&from=2018-11-01&to=2026-12-01&half=1#ratios). The date selectors follow the main comparison. A chart link preserves the selected snapshot, range and options. Each weekly edition adds a point automatically when TorIX is listed and a checked milestone is available.

For each directory date, divide the standing TorIX milestone by the sum of disclosed operational interface speeds in that snapshot, counting each port once. Use unrounded speeds. A point can carry an old record forward, so its ratio can fall even if traffic rises. We show the record date, age and number of missing rates. Missing speeds are excluded. No ratio is computed with zero known capacity, before the first milestone or beyond the last successful TorIX table check. The CSV includes both percentages and leaves unavailable values blank.

A transfer traverses two ports. Full duplex permits simultaneous reverse traffic. The optional scenario assumes equal total speeds on the sending and receiving sides with each side using one direction only. Its denominator is half the listed speed. This is a sensitivity calculation. Neither line measures utilization, congestion, spare capacity or a practical ceiling. Those require aligned traffic samples and active capacity. We do not mix the rolling graph maxima into the milestone series.

On 6 December 2026 we backfilled 20 historical CAIDA editions, verifying their published monthly MD5 checksums and using the same reduction as the weekly collector. The original latest-edition retrieval date is unchanged. The resulting 30 snapshots include May and November coverage and extra dates chosen to coincide with milestones. Nine date labels match. Archives and milestones may use different times. The matching subset favours record days and cannot represent typical demand. The archive lacks a 10 November 2026 edition. To reproduce an edition use the dated import above, check the source checksum, run the tests and publish the rebuilt site. No additional service is required.

## National membership history

[Compare memberships with ASN Canada](https://coolcode.ca/asn-canada/#history). Each offline build publishes [a small JSON summary](https://coolcode.ca/ix-ledger/data/membership-history.json) of every dated PeeringDB snapshot. Each ASN contributes once per listed Canadian exchange, regardless of the number of interfaces. The distinct ASN count deduplicates across exchanges. These totals include foreign registrations at Canadian exchanges and can include route servers. They do not measure traffic or establish that members exchange traffic with one another.

The normal refresh in `scripts/refresh.py` supplies the snapshots. Run `python3 scripts/build.py` to regenerate the summary without another download. The build checks each exchange and its memberships for duplicate identifiers, reconciles the dates with the files and the latest totals with the status record, then writes the summary to the staged site. The link sends no selected exchange or network to ASN Canada.

## Archive citation

The CAIDA UCSD PeeringDB Dataset, 2018-11-01 to 2026-11-18 (launch editions). The application updates this date range as it gains samples. [Dataset record](https://www.caida.org/catalog/datasets/peeringdb/) · [Public data agreement](https://www.caida.org/about/legal/aua/caida_pub_aua.html) · [Report a publication using CAIDA data](https://www.caida.org/catalog/datasets/publications/report-publication/).

<!-- schedule-reliability -->
## Schedule reliability

GitHub Actions schedules refreshes through [pages.yml](.github/workflows/pages.yml). GitHub can disable public schedules after 60 days of inactivity. The weekly [schedule guard](.github/workflows/schedule-guard.yml) asks GitHub to keep the listed workflows and the guard itself enabled. It can restore workflows disabled for inactivity, respects manual disables and never collects data.

The [CoolCode VPS watchdog](https://github.com/jsdyer/jsdyer.github.io/tree/main/services/refresh-watchdog) checks the central registry every five minutes. With GitHub App access, it can request an overdue run through GitHub Actions after a grace period. A dispatch alone does not confirm publication. Compare the [run history](https://github.com/jsdyer/ix-ledger/actions) with the published timestamps in the [target list](https://github.com/jsdyer/jsdyer.github.io/blob/main/services/refresh-watchdog/targets.json).
<!-- /schedule-reliability -->
