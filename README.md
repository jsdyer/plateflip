# Plate Flip

[Guess the year](https://coolcode.ca/plateflip/) · [Pick a plate](https://coolcode.ca/plateflip/#pick-a-plate) · [Then & now](https://coolcode.ca/plateflip/#compare&a=v108963&b=v109592&start=1985&end=2025) · [Food explorer](https://coolcode.ca/plateflip/#explore) · [The 1984 puzzle](https://coolcode.ca/plateflip/#a=v110302&b=&start=1960&end=2025&year=1984)

Guess when one food pulled ahead and kept its lead. For a different game, choose the plate with the larger supply per person in a randomly selected year. Each reveal shows the figures and links to the annual chart.

<!-- coolcode:guide -->
Open Then & now to see fresh avocado supply climb from 0.25 to 2.70 kg per person between 1985 and 2025. Switch to chicken and beef, change the years or open the source records. For other foods, choose Food explorer and use Compare these years.
<!-- /coolcode:guide -->

## Reading a chart

This reviewed edition uses [Statistics Canada, Food available in Canada, table 32-10-0054-01](https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=3210005401), released May 28, 2026 and checked December 23, 2026. [Original ZIP](https://www150.statcan.gc.ca/n1/tbl/csv/32100054-eng.zip) · [Statistics Canada Open Licence](https://www.statcan.gc.ca/en/reference/licence). The archive includes a metadata CSV with basis and revision notes. Its URL may be reused for later editions. The source manifest pins the checked ZIP by SHA-256. Retain published editions in Git. This is an independent adaptation.

* 35,143 source records, 380 different commodity labels, 576 vectors, 1960–2025. The two measures have different coverage. Each observation in web/food.json keeps the reported number or status, the original CSV record (header is record 1) and any preliminary or termination flags. Match later editions by vector and year. Downloaded selections omit absent rows and preserve the source flags.
* Supply per person differs from dietary intake. Retail weight applies unless indicated. Check population, boneless, carcass, edible, milk solids, fresh equivalent and processing definitions before comparing. Some series include other foods. Never sum overlapping categories. Adjusted estimates are experimental and include allowances for retail, household, cooking and plate losses.
* No interpolation. Missing, withheld, unreliable and rounded-to-zero figures are distinct. All three negative 1984 frozen vegetable entries are preserved with warnings. Their cause is unconfirmed. The first maximum in the selected period is displayed. The quiz uses only complete unflagged intervals. Each answer starts the final uninterrupted lead through 2025.
* Pick a plate draws from the complete quiz intervals, skips ties and avoids the previous year for each pair when possible. Answers, scores and prior draws stay in memory. Links to this game start a fresh set.
* Then & now compares exact years on one scale from zero to the largest displayed amount. The signed difference uses the later value minus the earlier one. Missing or negative amounts keep their source labels and get no bar or difference. With unflagged amounts and a positive baseline, relative change uses the first year as the denominator. Values at least double the baseline show a multiple rounded to one decimal place. Others show whole percentages. Very small baselines can inflate these comparisons.
* For a custom comparison, choose one or two series of the same unit and measure in Food explorer. Set the date range and choose Compare these years. Copy link captures the selected vectors and endpoints. Open the annual chart for intervening years and use Save CSV in the explorer for the full selection.
* Choices and search text stay in the tab. There are no accounts, ads, cookies or saved answers. URLs encode the chosen vectors and years. The shared counter receives the tool ID. Source links lead to the publisher. The drawings are illustrations. DM Sans is self-hosted under the licence in web/body-OFL.txt.

## Expand or customize

1. In web/presets.json, add examples as [label, first vector, second vector or empty string, year]. Use vectors with a common unit and measure. Add quiz pairs using the same fields as the first pair. Use two unadjusted series with a complete common history. Supply two local illustrations under web/art, short names and distinct plausible years including the derived answer. Both games and the Then & now menu use these pairs. The first pair opens by default. Set compareYears to a positive integer for the initial span ending in the latest year. Search works across the entire dataset.
2. To review an annual release, download the original ZIP to /tmp/food.zip. Inspect both CSVs, the release date and correction notes. Compare statuses, units, definitions, vector identity, coverage, duplicate keys and minimum values. Compute the digest with `sha256sum /tmp/food.zip`. Update source.json only after review. For an unchanged edition the collector also downloads it directly when --archive is omitted.
3. Run `python3 scripts/collect.py --archive /tmp/food.zip --out /tmp/food.json`. Inspect changes before copying into web/food.json. Keep the prior published capture accessible in Git. Recheck quiz leads and sample years, metadata, chart labels, page notes, tool.json, examples, guide and tests. Never replace missing values with zeros.
4. Run the checks below. Use `python3 -m http.server 8000 --directory dist` to check the game, chart, table, link and CSV on desktop and mobile. Keep the final shared navigation pass after all page generation. Never commit dist/.
5. Configure GitHub Pages to use Actions. Verify both Git email fields before pushing reviewed source and documentation with `git push origin main`. The workflow tests and builds offline, then deploys main. Verify the live tool and follow the [CoolCode release checklist](https://github.com/jsdyer/jsdyer.github.io/blob/main/docs/tool-lifecycle.md), including guide sync, discovery, operations and registry checks.

## Checks

Use current Python 3 and Node.js. Only browser checks require Playwright.

```sh
node --test tests/*.test.mjs
python3 -m unittest discover -s tests -v
python3 scripts/build.py
python3 -m pip install -r tests/browser-requirements.txt
python3 -m playwright install chromium
python3 tests/browser_smoke.py
```

By Jeffrey Dyer
