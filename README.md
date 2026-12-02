# Northern Wisconsin Wildfire Preparedness

## Install this complete update
Extract the ZIP first. Open your existing repository, select Add file > Upload files, and upload the eight extracted files directly into its root. Do not upload the ZIP itself or a containing folder. Commit the replacements. Reload the website after Pages deployment finishes.

## Included changes
- Five independent geographic layers: DNR community points, municipal history polygons, county history polygons, DNR daily county danger, and highways.
- DNR Daily County Fire Danger title in both sidebar and right panel.
- Brief sidebar note: Ties listed alphabetically.
- View all counties panel includes all 72 county names and danger levels; dates are omitted from table rows.
- Record last-changed dates remain in the selected-feature panel. Removed warnings based solely on older timestamps.
- Daily-danger methodology note in Data Sources and expanded county list, without unverified winter explanations.
- Click empty map space to clear a selection; click another feature to switch; X remains available.
- Uniform community symbol sizes: Concern yellow, High orange, Very High red. Legend and designation colors match.
- Ready, Set, Go! replaces WisBURN in Preparedness resources. The general DNR planning link remains.
- Additional verified links appear for Town of Washington in Vilas County, the six towns covered by Clam Lake Area planning materials, and Oneida County Emergency Management for Oneida selections. This is selective coverage; older plan materials are labeled.
- Revised About, Help, and Data Sources, including named WisBURN and historical DNR dashboard links and expandable technical methods.
- Historical summary controls remain available. Application code and CSS are formatted for readability.

## Data and limitations
Historical fire period: 2012–2025. All 12,929 incidents enter reported-county summaries; municipal location assignment includes 12,922, with seven records awaiting spatial review. Reporting coverage is incomplete statewide; zero records does not prove no fires. Acres are whole incident totals, not area burned within boundaries. Municipalities crossing counties are county portions. Population is DOA January 2026; French Island has no matched estimate. Community designations do not form a calculated vulnerability score. Highway lines do not measure evacuation routes or capacity.

## Verification
JavaScript syntax and simulated interaction tests passed. All 569 mapped DNR points join to the 1,912 municipal records; 72 county records are included. All four prepared data files are unchanged from the previous full package. Archive integrity is checked. Live browser rendering and deployment still require checking on GitHub Pages. GitHub upload processing is separate from code validation.
