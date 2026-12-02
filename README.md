# Wisconsin Wildfire Preparedness — visual legend update

Extract the ZIP and upload all eight extracted files directly into the root of the existing repository, replacing matching files. Do not upload the ZIP itself or its enclosing folder. Commit and reload after deployment.

The starting HTML, JavaScript and CSS were downloaded from the current GitHub main branch, preserving the statewide title edits. This package includes the previous daily-danger and resource refinements.

New in this update:
- Visual Legend section below map-layer instructions, showing only enabled layers; hidden when all layers are disabled.
- Community circle samples; separate municipal/county stepped count bars; daily-danger category bar and unavailable swatch; highway line samples.
- Renderer and legend share color, count-class and roadway-style definitions.
- Brief designation-specific explanations in the right panel for Very High, High and Concern.
- Documented 2008 DNR classification methodology and source links in Data Sources: hazard 40%, WUI 30%, ignition risk 30%.
- LTSB attribution for municipal boundaries; DOA attribution remains for population.
- Statewide opening/reset extent, matching the statewide project title.
- Removed map footnote that obscured the bottom-left scale bar.
- SVG flame and road icons replace the text-symbol icons.

Data files and summary totals are unchanged. Previously implemented functionality remains: 72-county daily-danger list without row dates, record dates in feature details, historical summaries, independent layers, click-away deselection, statewide preparedness guidance and selected verified local links.

Validation: JavaScript syntax; simulated map/UI checks for all legend combinations, matching renderer colors and line widths, statewide home extent, designation explanations, selection/clearing, daily list, summaries, source pages, and failed rating retrieval. SVG icons parsed successfully. Archive integrity verified. Live browser appearance and map-service behavior still need checking after GitHub Pages deployment.

Layer-order fix: highways are inserted below the selection outline and community points, preserving community points as the top operational layer after delayed loading and repeated toggles.
