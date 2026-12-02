# Northern Wisconsin Wildfire Preparedness — layer dashboard update

Upload all eight files from this folder into the existing GitHub repository root, replacing matching files, and commit. Keep highways.geojson beside index.html. No build step or desktop Git is required. Reload the Pages website after its deployment completes.

## What is included
- 569 DNR community reference points.
- 1,912 municipal county-portion polygons, with population, recorded fires, incident acreage and leading reported cause (including ties).
- 72 county polygons with historical fire summaries.
- A separate DNR county daily-danger service, refreshed every five minutes while the page is open. Record dates and retrieval times are distinct; older dates are not labeled as confirmed conditions today.
- 59,603 identified Interstate, U.S., state and county highway segments, loaded only when enabled.

One search selects municipalities or counties without changing layer visibility. Five independent checkboxes control actual geographic layers. The daily-danger list shows five available counties; equal categories are tied and ordered alphabetically. Explore summaries switches between county and municipal historical fire-count and incident-acreage lists.

## Interpretation
There is no calculated vulnerability score. Missing DNR designations are not low-risk classifications. Community designations, recorded fire activity, and changing county danger are different measures.
County fire counts use reported county (12,929 incidents); municipal counts use unambiguous point/boundary assignment (12,922 incidents). Seven incidents remain excluded from municipal summaries pending spatial review. Acreage refers to whole reported incidents, not polygon-intersected burned area. DNR reporting is incomplete statewide. Multi-county municipalities appear as county portions. Population is Wisconsin DOA January 2026; one portion (French Island) is unmatched. DNR community reference points may not be settlement centers. The five unmapped Menominee TRS source entries are not shown.

Roads are simplified OpenStreetMap route/name-based highway segments; no evacuation routes, drive times, or independent-road counts are calculated. Polygon geometry is simplified for web display. Full analysis datasets are separate from these web files.

## Validation and dependencies
Data checks: 72 county polygons, 1,912 municipal polygons, 569 points; all points join to a municipal record. Fire totals reconcile to 12,929 county / 12,922 municipal incidents. JavaScript syntax and simulated UI checks passed for search, selection, clearing, summaries and daily-rating parsing. The DNR query returned 72 records during preparation. Browser rendering and cross-origin behavior must still be checked on the deployed Pages website.

Requires an internet connection to the ArcGIS JavaScript SDK 4.34, Esri basemap services and the Wisconsin DNR service. Historical summaries/search remain usable if the map SDK is unavailable. No account credentials or API keys are embedded.
