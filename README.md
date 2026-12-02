# Northern Wisconsin Wildfire Preparedness — Municipality update

Upload these six files to your existing repository root, replacing same-named files and adding municipalities.js:
- index.html
- styles.css
- app.js
- communities.js
- municipalities.js (NEW)
- README.md (optional documentation)

Upload the extracted files, not the ZIP. Commit, allow GitHub Pages to rebuild, then hard refresh.

## Behavior
Municipal wildfire-history polygons can be toggled independently of DNR points. All 1,912 municipal county portions appear in search; DNR designation filtering can include “Not listed in DNR source.” Clicking a polygon, point or search result shows consistent municipal details. County filter/search/risk filter affect both layers. Historical count classes are 0, 1–9, 10–24, 25–49 and 50+. These are display bins, not hazard/vulnerability categories.

## Source and interpretation
Population: Wisconsin DOA final January 1 2026 estimates, supplied Final_Ests_MCD_2026.xlsx. One unmatched population record, French Island, remains missing. Multi-county municipalities retain county portions; a portion is not the whole municipality.

Fire history: supplied DNR 2012–2025 export, 12,929 records. 12,922 uniquely assigned using intersection with July 2026 municipal polygons. Seven unresolved records (six multiple matches and one outside) remain excluded; counts/causes are provisional. Causes use CAUSE_TYPE_DESC (general cause), preserving “Not Available.” Cause summaries include every assigned incident. Tied leaders are all listed, with the count for EACH tied category; zero-fire municipalities show “No recorded fires.” Limited reporting coverage means absence of records is not absence of risk.

Reported incident acreage is full incident acreage summed by assigned ignition location, not burned acreage inside the municipality. Population and fire history have distinct reference periods. Historic boundaries were not reconstructed.

DNR classifications preserve the supplied list. “Concern” is not an equal interval numerical rung below High. Unlisted municipalities are explicitly labeled, not classified low. Five Menominee TRS entries still lack point locations; their designation is not assigned to municipal polygons. Namekagon/Namakagon and current villages Maine and Rib Mountain use documented matching exceptions.

Web polygons: source EPSG:3071, invalid geometry repaired in the previous analysis, then display-only simplification at 35 meters and reprojection to EPSG:4326. Exact analysis polygons remain in the separate GIS package. Simplified municipal edges may not align perfectly at close zoom; never use web geometry for measurements. No contact/email fields from the source boundaries are included.

No vulnerability score, roadway count, county polygon overlay or live fire-danger integration is introduced in this update. Those are separate decisions/tasks.

## Verification
JavaScript syntax and data checks; population/fire sample; leading-cause ties; zero fires; missing population; search of unlisted communities and layer legend logic verified. ArcGIS rendering and map-click integration require checking on the deployed site; no browser rendering test completed in this environment.
