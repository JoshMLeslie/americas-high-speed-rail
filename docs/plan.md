# Americas HSR plan

**Status:** reviewed and rechecked, 2026-12-24. All five steps are done. Issue IDs (`hsr-…`) refer to beads (`bd show <id>`).

The map should answer three questions: where the lines go, which to build first, and which are already real. 

## Decided

- The USA is six major zones, each built around a backhaul: Western seaboard, mountains, central north, central south, E-NE (Boston to DC), and SE (below DC).
- Fix what the live map gets wrong before adding to it.
- All of the code moves to TypeScript, with a build step.
- The site stays static on GitHub Pages.

## Terms

- **Stop:** a city on a line. A US stop's home zone follows from its state, except Pittsburgh and Erie, which are central north.
- **Line:** an ordered list of stops.
- **Backhaul (trunk):** the one line through a zone that its other lines feed.
- **Join:** a line whose two ends are in different zones or countries. Its middle stops keep their home zones, and it shows with either zone.
- **Feeder:** any other line in a zone.
- **Segment:** two neighbouring stops on a line.

## The six zones

`src/data/zones.ts` lists the states in each zone, and `src/data/lines.ts` has every line. Trunks also call at the smaller stops between these.

| Zone | Trunk | Main feeders |
|------|----------------|--------------|
| Western seaboard | Seattle, Portland, Eugene, Sacramento, Merced, Fresno, Bakersfield, Los Angeles, San Diego | San Francisco and San Jose to Fresno, Las Vegas to Los Angeles via Rancho Cucamonga, Phoenix to Los Angeles |
| Mountains | Cheyenne, Denver, Colorado Springs, Albuquerque | Salt Lake City to Denver, Boise to Salt Lake City, Billings to Cheyenne |
| Central north | Minneapolis, Milwaukee, Chicago, Toledo, Cleveland, Pittsburgh | Detroit to Toledo, Saint Louis to Chicago, Indianapolis to Chicago, Cincinnati to Cleveland via Columbus, Kansas City to Saint Louis |
| Central south | Oklahoma City, Fort Worth, Dallas, Austin, San Antonio | Houston to Dallas, Houston to San Antonio, New Orleans to Houston, Tulsa to Oklahoma City, Little Rock to Dallas |
| E-NE | Boston, Providence, New Haven, New York, Philadelphia, Baltimore, Washington | Springfield to New Haven, Albany and Buffalo to New York, Harrisburg to Philadelphia, Portland (Maine) to Boston |
| SE | Richmond, Raleigh, Charlotte, Atlanta, Macon, Jacksonville, Orlando, Miami | Nashville to Atlanta, Birmingham to Atlanta, Tampa to Orlando, Norfolk to Richmond, Charleston to Columbia to Charlotte |

### Joins

| From | To | Line |
|------|----|------|
| E-NE | SE | Washington to Richmond |
| E-NE | Central north | Harrisburg to Pittsburgh |
| Central north | SE | Indianapolis to Nashville via Louisville |
| Central north | Central south | Kansas City to Oklahoma City via Wichita |
| Central south | SE | New Orleans to Jacksonville via Mobile |
| Western seaboard | Central south | Phoenix to San Antonio via El Paso |
| Mountains | Western seaboard | Salt Lake City to Las Vegas, Boise to Portland (Oregon) |
| Mountains | Central north | Denver to Kansas City via Omaha |
| Mountains | Central south | Albuquerque to El Paso |
| Western seaboard | Alaska, Canada | Seattle to Anchorage via Vancouver |
| Western seaboard | Mexico | San Diego to Tijuana |
| Central north | Canada | Detroit to Toronto |
| E-NE | Canada | Albany to Montreal, Buffalo to Toronto |
| Central south | Mexico | San Antonio to Monterrey |

Alaska is outside the six zones, but its line is part of a Western seaboard route: Anchorage to Seattle through Whitehorse, Prince George, and Vancouver. It shows with that zone.

Other lines outside the six zones (Canada, Mexico, Central America, and South America) stay on the map under one control of their own.

## Data model

Each fact is stored once. Everything else is worked out from it.

- **Stop:** `id`, `name`, `lat`, `lng`, and `subdivision` (ISO 3166-2).
- **Line:** `id`, an ordered list of stop ids, and `trunk` where it is one.
- **Project:** `name`, `status`, `note`, `source`, `asOf`, and the stops it links, in order. A segment on no project is only proposed.
- **Metro:** population in millions, keyed by Census CSA code (CBSA where there is no CSA) or StatCan CMA code, with the one stop that anchors it. `npm run update-metros` rebuilds the table from the yearly estimates. CMAs are narrower than CSAs, and the page says so.

Worked out, not stored:

- **Country** comes from the subdivision code, so a Peru to Brazil segment is international without a special case.
- **Zone** comes from a stop's state.
- **Join or feeder** comes from the zones of a line's two ends.
- **Segments** come from neighbouring stops. Two lines that share a segment count it once.

### Checks

One script (`hsr-check`) fails when:

- a stop does not resolve, two stops share a place, or a code is invalid
- a project links stops with no segment between them, shares a segment with another, or has no source
- the network is not connected, or a zone is not connected by segments with both stops in that zone
- a zone has no trunk, or more than one
- a metro has more than one anchor stop
- another path follows a segment within 10% of its length, because each hides the other's value in the ranking

## Work, in order

### 1. Correct the live map (`hsr-fix`)

Done 2026-12-24.

These go into the existing JavaScript, so the live site is right before anything moves.

- **Check (`hsr-check`):** first, before any data edit. The zone rules switch on with `hsr-six`.
- **Cost (`hsr-cost`):** remove the figure. It is a passenger fare, not a construction cost. Cost returns with the ranking.
- **Region - Central (`hsr-central`):** guard `drawZone` against a zone with too few points.
- **Home button (`hsr-home`):** use a relative link and a local icon.
- **Borders (`hsr-border`):** give Central and South American stops real countries.
- **Stops (`hsr-dupes`):** merge New York, and move the misfiled cities to their own states.

### 2. Move to TypeScript with a build (`hsr-build`)

Done 2026-12-24. The built site and the live one gave the same results for every control.

1. Switch Pages to a GitHub Actions deploy that uploads today's files unchanged, and confirm the live site.
2. Delete the unused modules (`hsr-dead`).
3. On a branch, convert every script to strict TypeScript and build with Vite, with no change in behaviour:
   - both `index.html` and `map.html` are entries, and `base` is relative
   - files fetched by path go in `public/`
   - Leaflet and its plugins become pinned packages, and the local plugins that expect a global `L` get one
4. Merge once the built site passes a written parity list. The list covers the localhost branch in `init.js`, which starts at a different view and shows extra buttons.

The deploy runs the check, so bad data never reaches the live site.

### 3. Rebuild the US network (`hsr-zones`)

Done 2026-12-24.

- **Data move (`hsr-data`):** done 2026-12-24. The stop and line tables are in `src/data/`, built from the old routes. Every segment draws where it did. Real codes turned 28 segments in Central and South America from local to interstate, and state routes now work for every state with a line. The segment overrides arrive with the first one that needs them.
- **Texas (`hsr-texas`)**, the **Central Valley (`hsr-valley`)**, and the **mountains (`hsr-mountain`):** add the missing stops and lines, including El Paso, Merced, Rancho Cucamonga, and Colorado Springs.
- **Six zones (`hsr-six`):** move every US line to a zone, mark the trunks, and replace the region buttons with six zones plus one control for lines outside them. Trunks run through today's intermediate stops, such as Newark, Trenton, and Wilmington, so no second line runs beside them.
- **Joins (`hsr-join`):** drop a rough intercontinental link when both its ends are in one zone and still have service without it, or when it runs beside another path. Toronto to Buffalo goes through Hamilton instead of across Lake Ontario.

### 4. Rank lines (`hsr-rank`)

Done 2026-12-24. The build works the ranking out once (`src/ranking/`), and the check fails if the model stops matching Levy's published numbers.

**Riders** use Alon Levy's model, with populations in millions and riders in millions a year:

```text
riders = 75000 * popA^0.8 * popB^0.8 / max(500, pathKm)^2
profit per trip = max(0, min(50, 0.135 * fareKm - 0.07 * pathKm))   (USD)
return = annual profit / construction cost
```

- Each pair of metros counts once, between anchor stops, over the shortest path through the network.
- `pathKm` is the distance along that path. `fareKm` is the direct distance between the two metros, never more than the path. Trains cost money over the whole path, but a detour does not raise the fare. Levy charges one distance for both, except from Washington to Harrisburg. Without the split, a more direct line scores as a loss.
- Both distances are the straight line times 1.11, which is Levy's 720 km from Boston to Washington over the map's 647. Levy's other pairs run from 1.05 to 1.14.
- Lines sort by return on the profit the full network loses without them, because that counts through traffic. Beside it is the return on the line alone, labelled as what it earns if nothing else is built.
- The page shows how much of a line's profit comes from trips over 821 km, which is as far as Levy's Japanese data goes.

**Cost** has three classes, in millions of USD per km:

| Class | Levy, 2020 | California, 2025 |
|-------|------------|------------------|
| Upgraded track | 20 | No high estimate |
| Flat new build | 39 | 135 |
| Mountain or tunnel | 50, which Levy calls a pure guess | 245 |

- Lines rank on the Levy column. The California column shows what happens if costs run high.
- **Classes (`hsr-class`):** worked out from measured terrain, not picked by hand. A segment is mountain track when the ground along it climbs and falls 15 m or more per km, which separates the known mountain routes from the known flat ones. Segments under 50 km have too few samples to judge, so they count as flat. Fresno to San Jose is mountain track anyway, because it is mostly valley and then a pass that needs tunnels. Only Boston to Washington counts as upgraded.
- The straight line crosses hills a real route would go around, so this overstates some lines.
- A line that shares track counts only its own when the network loses it, for both profit and cost.
- Nothing is shown outside the USA and Canada.

**Acceptance:** with Levy's own populations and distances, the model gives 22.44 for New York to Washington, 4.82 for Boston to Washington, and 79.4 for the four Northeast metros together. The last one fails if a metro pair is counted twice.

### 5. Show what is real (`hsr-real`)

Done 2026-12-24. `src/data/projects.ts` has nine projects, each with a source and a date.

- A segment counts only if trains reach 200 km/h on part of it, now or once built.
- Planned means a government is paying for the work or has authorized it.
- Left out: Mexico City to Querétaro, where officials give top speeds of 160 to 165 km/h, and Dallas to Houston, with no backing that could be confirmed.

Mark each segment operating, under construction, planned, or proposed. Every status except proposed needs a primary source and a date.

### Alongside

- **Map page (`hsr-ui`):** done 2026-12-24. Three views of the same map, with one switch: **Map** (full window), **List** (sortable lines beside the map), and **Line** (a to-scale strip of stops). They share the zones shown and the line selected, so switching loses nothing. Desktop opens in List and phones in Map, and the page remembers the last view.
- **Controls (`hsr-controls`):** done 2026-12-24. A toolbar above the map holds zones, layers, boundaries, one box for a place or a coordinate, and measuring. The key sits under the map, and its samples are drawn the way the map draws lines. On phones the toolbar moves to the bottom, and each menu opens as a sheet.
- **Counties:** `npm run update-counties` rebuilds the shapes and populations from the Census Bureau, joined by FIPS code. The metro table reads the same file, so run it before `update-metros`.
- **Boundary files (`hsr-geo`):** done 2026-12-24. The old ones came from GADM, which does not allow republishing, so they are replaced with Natural Earth, which is public domain. That took the site from 84 MB to 11 and added Central and South America. The Town level is gone, since Natural Earth has none.

## Out of scope

- The train simulation.
- Real alignments and terrain, until lines are ranked.
- New detail in Central and South America, beyond correct borders.
- Mexican metro populations, until lines into Mexico have a cost.

## Sources

- [Alon Levy, Metcalfe's Law for High-Speed Rail](https://pedestrianobservations.com/2020/02/13/metcalfes-law-for-high-speed-rail/): model, fares, and the Levy cost column.
- [Legislative Analyst's Office, March 2026](https://lao.ca.gov/handouts/transportation/2026/Oversight-of-the-CA-High-Speed-Rail-Project-030226.pdf): Merced to Bakersfield at $37B, and Palmdale at $33B more than Bakersfield, both from the 2025 project update.
- [Census delineation file, 2023](https://www2.census.gov/programs-surveys/metro-micro/geographies/reference-files/2023/delineation-files/list1_2023.xlsx): CSA and CBSA codes.
