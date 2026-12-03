# Wisconsin Wildfire Preparedness — native Home control fix

Extract this ZIP and upload all eight files directly into the existing repository root, replacing matching files. Commit, wait for Pages deployment, and reload the website.

This update starts from the current GitHub app.js, index.html and styles.css. It removes the custom blue home button and its CSS. The native ArcGIS Home widget is added above Zoom using the same SDK theme and a captured statewide Viewpoint. Home changes the map extent; it does not reset layer toggles or selected details.

All data files and existing application features are preserved. Syntax, mock interaction and archive checks are performed. Appearance and navigation must still be checked on the deployed website: zoom/pan away, press Home, and verify the statewide view returns.
