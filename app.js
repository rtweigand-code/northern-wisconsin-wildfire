(() => {
  'use strict';
  const $ = id => document.getElementById(id),
    fmt = n => Number(n).toLocaleString('en-US', {
      maximumFractionDigits: 2
    });
  const municipalities = window.MUNICIPALITIES || [],
    counties = window.COUNTIES || [],
    communities = window.COMMUNITIES || [];
  const normalize = s => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const byGeoid = new Map(municipalities.map(f => [String(f.attributes.geoid), f]));
  const byCounty = new Map(counties.map(f => [normalize(f.attributes.name), f]));
  const colors = {
    1: '#69d89a',
    2: '#f5d76b',
    3: '#ffa45b',
    4: '#ff7857',
    5: '#ef5470'
  };
  // Community colors are independent of the daily county danger colors.
  const communityColors = {
    'Concern': '#f6d55c',
    'High': '#ff963f',
    'Very High': '#f45b59'
  };
  const dailyDangerNote =
    'Ratings are provided by Wisconsin DNR’s daily fire-danger service. The date shown in county details is the source record’s last-changed date, not necessarily the date of its latest assessment. This app retrieves ratings every five minutes.';
  const ratings = {
    1: 'Low',
    2: 'Moderate',
    3: 'High',
    4: 'Very High',
    5: 'Extreme'
  };
  let selected = null,
    danger = new Map(),
    fetched = null,
    mapApi = null,
    fetching = false;
  const date = value => new Date(value).toLocaleString('en-US', {
    timeZone: 'America/Chicago',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit'
  });

  function button(text, action, cls = '') {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = cls;
    b.textContent = text;
    b.addEventListener('click', action);
    return b;
  }

  function metrics(rows) {
    $('metrics').replaceChildren();
    rows.forEach(([label, value]) => {
      const row = document.createElement('div'),
        dt = document.createElement('dt'),
        dd = document.createElement('dd');
      dt.textContent = label;
      dd.textContent = value;
      row.append(dt, dd);
      $('metrics').append(row);
    });
  }

  function updateDangerDetail(county) {
    const d = danger.get(normalize(county));
    $('dangerRating').textContent = d ? ratings[d.code] : 'Unavailable';
    $('dangerRating').style.color = d ? colors[d.code] : '#a7bbc9';
    $('dangerDate').textContent = d ? (d.changed ? 'DNR record last changed: ' + date(d.changed) +
        '.' : 'Source record date not provided.') :
      'No current rating was retrieved. Check the official DNR website.';
  }

  function select(kind, feature, zoom = true) {
    selected = {
      kind,
      feature
    };
    const a = feature.attributes;
    $('emptyDetails').hidden = true;
    $('selectedDetails').hidden = false;
    $('detailKind').textContent = kind === 'county' ? 'COUNTY INFORMATION' : kind === 'highway' ?
      'ROAD INFORMATION' : 'MUNICIPAL INFORMATION';
    $('detailName').textContent = kind === 'county' ? a.name + ' County' : kind === 'highway' ? (a
      .ROUTE_REF || a.ROAD_NAME || 'Highway') : a.name;
    $('detailLocation').textContent = kind === 'municipality' ? ({
        T: 'Town',
        C: 'City',
        V: 'Village'
      } [a.type] || 'Municipality') + ' · ' + a.county + ' County' : kind === 'county' ?
      'Wisconsin · Recorded fire activity, 2012–2025' : 'OpenStreetMap roadway data';
    $('designationCard').hidden = kind !== 'municipality';
    $('dangerCard').hidden = kind === 'highway';
    if (kind === 'highway') {
      metrics([
        ['Route', a.ROUTE_REF || 'Not recorded'],
        ['Road name', a.ROAD_NAME || 'Not recorded'],
        ['Highway group', a.ROAD_GROUP || 'Not recorded'],
        ['Identification basis', a.CLASS_BASIS || 'Route reference']
      ]);
      $('contextNote').textContent =
        'Road segments show geographic context. They do not measure evacuation capacity, travel time, or independent exits.';
    } else {
      updateDangerDetail(kind === 'county' ? a.name : a.county);
      $('designation').textContent = a.risk || 'Not listed in DNR source';
      $('designation').style.color = communityColors[a.risk] || '#b3c9d6';
      $('designationNote').textContent =
        'From the supplied DNR community list. An unlisted municipality is not classified as low risk.';
      const rows = [];
      if (kind === 'municipality') rows.push(['Resident population · Jan. 2026', a.population ==
        null ? 'Not matched' : fmt(a.population)
      ]);
      rows.push(['Recorded fires · 2012–2025', fmt(a.fireCount)], [
        'Reported incident acres · 2012–2025', fmt(a.reportedAcres)
      ], ['Leading reported cause', a.fireCount ? a.leadingCause : 'No recorded fires']);
      if (a.fireCount) rows.push(['Fires per leading cause' + (a.causeTie || String(a
          .leadingCause).includes('(tied)') ? ' (tie)' : ''), fmt(a.leadingCauseCount) +
        ' of ' + fmt(a.fireCount)
      ]);
      metrics(rows);
      $('contextNote').textContent = (kind === 'county' ?
          'County counts use the incident’s reported county.' :
          'Municipal counts use incident locations; seven statewide records await boundary review. Multi-county municipalities are shown by county portion.'
          ) +
        ' Acres represent whole reported incidents, not burned area within these boundaries. DNR reporting coverage is incomplete statewide; zero records does not establish no fires.';
    }
    $('contextHeading').textContent = kind === 'highway' ? 'Roadway context' : kind === 'county' ?
      'County fire history' : 'Community information';
    renderLocalResources(kind, a);
    if (mapApi) {
      if (kind !== 'highway') mapApi.select(feature, zoom);
      else mapApi.clear();
    }
    $('searchResults').hidden = true;
  }
  // Shared by the close button and an empty-space map click.
  function clearSelection() {
    selected = null;
    $('emptyDetails').hidden = false;
    $('selectedDetails').hidden = true;
    $('detailKind').textContent = 'COMMUNITY INFORMATION';
    $('detailName').textContent = 'Explore your community';
    $('detailLocation').textContent = 'Search for a place or select a feature on the map.';
    if (mapApi) mapApi.clear();
  }
  $('closeDetails').onclick = clearSelection;
  $('search').addEventListener('input', () => {
    const q = normalize($('search').value),
      out = $('searchResults');
    out.replaceChildren();
    out.hidden = !q;
    if (!q) return;
    const found = [...counties.map(f => ({
      kind: 'county',
      f
    })), ...municipalities.map(f => ({
      kind: 'municipality',
      f
    }))].filter(x => normalize(x.f.attributes.name + ' ' + (x.f.attributes.county || ''))
      .includes(q)).sort((a, b) => (normalize(a.f.attributes.name) === q ? -1 : 0) - (
      normalize(b.f.attributes.name) === q ? -1 : 0) || a.f.attributes.name.localeCompare(
      b.f.attributes.name)).slice(0, 12);
    found.forEach(x => out.append(button(x.f.attributes.name + (x.kind === 'county' ?
        ' County' : ' · ' + ({
          T: 'Town',
          C: 'City',
          V: 'Village'
        } [x.f.attributes.type] || '') + ' · ' + x.f.attributes.county + ' County'),
    () => select(x.kind, x.f), 'search-result')));
    if (!found.length) out.textContent = 'No matching places.';
  });

  function renderLegends() {
    const blocks = [];
    if ($('toggle-points').checked) blocks.push(
      'DNR designations: Concern (yellow), High (orange), Very High (red).');
    if ($('toggle-municipalities').checked) blocks.push(
      'Municipal recorded fires: 0 / 1–9 / 10–24 / 25–49 / 50+ (light to dark teal).');
    if ($('toggle-counties').checked) blocks.push(
      'County recorded fires: 0 / 1–99 / 100–299 / 300–599 / 600+ (light to dark amber).');
    if ($('toggle-danger').checked) blocks.push(
      'Danger: Low (green), Moderate (yellow), High (orange), Very High (coral), Extreme (red); unavailable (gray).'
      );
    if ($('toggle-highways').checked) blocks.push(
      'Highways: Interstate / U.S. / State / County. Loading may take a moment.');
    $('legends').textContent = blocks.join(' ');
    $('legends').className = 'caption';
  }
  ['points', 'municipalities', 'counties', 'danger', 'highways'].forEach(k => $('toggle-' + k)
    .addEventListener('change', () => {
      renderLegends();
      if (mapApi) mapApi.visibility(k);
    }));
  renderLegends();
  async function fetchDanger() {
    if (fetching) return;
    fetching = true;
    $('refreshDanger').disabled = true;
    const controller = new AbortController(),
      timeout = setTimeout(() => controller.abort(), 20000);
    try {
      const response = await fetch(
        'https://dnrmaps.wi.gov/arcgis/rest/services/FR_WIS_BURN/FR_WIS_BURN_MAP_EXT/MapServer/13/query?where=1%3D1&outFields=COUNTY_NAME%2CDANGER_RATING_CODE%2CDANGER_RATING_NAME%2CLAST_CHANGED_DATE&returnGeometry=false&f=json', {
          signal: controller.signal,
          cache: 'no-store'
        });
      if (!response.ok) throw Error('HTTP ' + response.status);
      const json = await response.json();
      if (json.error || !Array.isArray(json.features)) throw Error('No features');
      danger = new Map();
      json.features.forEach(f => {
        const a = f.attributes,
          c = Number(a.DANGER_RATING_CODE);
        if (ratings[c] && a.DANGER_RATING_CODE != null) danger.set(normalize(a
        .COUNTY_NAME), {
          name: a.COUNTY_NAME,
          code: c,
          changed: a.LAST_CHANGED_DATE || null
        });
      });
      fetched = Date.now();
      const rows = [...danger.values()].sort((a, b) => b.code - a.code || a.name.localeCompare(b
        .name));
      $('dangerTop').replaceChildren();
      rows.slice(0, 5).forEach(d => {
        const li = document.createElement('li'),
          b = button('', () => {
            const f = byCounty.get(normalize(d.name));
            if (f) select('county', f);
          });
        const label = document.createElement('span'),
          value = document.createElement('strong');
        label.textContent = d.name;
        value.textContent = ratings[d.code];
        value.style.color = colors[d.code];
        b.className = 'rank-item';
        b.append(label, value);
        li.append(b);
        $('dangerTop').append(li);
      });
      $('dangerSummary').textContent = rows.length ? 'Ties listed alphabetically.' :
        'No county ratings available.';
      renderAllDanger();
      $('dangerChecked').textContent = 'Checked ' + date(fetched) + '.';
    } catch (e) {
      danger.clear();
      $('dangerTop').replaceChildren();
      $('dangerSummary').textContent =
        'DNR ratings could not be retrieved. Use the official DNR link for current conditions.';
      $('dangerChecked').textContent = 'Refresh to try again.';
      renderAllDanger();
    } finally {
      clearTimeout(timeout);
      fetching = false;
      $('refreshDanger').disabled = false;
      if (selected && selected.kind !== 'highway') updateDangerDetail(selected.kind ===
        'county' ? selected.feature.attributes.name : selected.feature.attributes.county);
    }
  }

  // Expanded daily-danger list: all 72 counties, using the same ranking as the preview.
  function renderAllDanger() {
    const output = $('allDangerRows');
    output.replaceChildren();
    const ordered = counties.map(feature => ({
        feature,
        rating: danger.get(normalize(feature.attributes.name))
      }))
      .sort((a, b) => (b.rating?.code || 0) - (a.rating?.code || 0) ||
        a.feature.attributes.name.localeCompare(b.feature.attributes.name));
    $('allDangerNote').textContent = dailyDangerNote;
    $('allDangerStatus').textContent = fetched && danger.size ?
      'Retrieved from DNR: ' + date(fetched) +
      '. Ties listed alphabetically. Select a county to explore it.' :
      'Ratings unavailable. Refresh ratings to try again; county information remains available.';
    ordered.forEach(({
      feature,
      rating
    }) => {
      const row = button('', () => {
        $('dangerDialog').close();
        select('county', feature);
      }, 'summary-row danger-row');
      const label = document.createElement('span');
      label.textContent = feature.attributes.name + ' County';
      const value = document.createElement('strong');
      value.textContent = rating ? ratings[rating.code] : 'Unavailable';
      value.style.color = rating ? colors[rating.code] : '#a7bbc9';
      row.append(label, value);
      output.append(row);
    });
  }
  $('viewAllDanger').onclick = () => {
    renderAllDanger();
    $('dangerDialog').showModal();
  };

  $('refreshDanger').onclick = fetchDanger;
  fetchDanger();
  setInterval(fetchDanger, 300000);

  function summaries() {
    const kind = $('summaryArea').value,
      key = $('summaryMetric').value,
      rows = (kind === 'county' ? counties : municipalities).slice().sort((a, b) => b.attributes[
          key] - a.attributes[key] || a.attributes.name.localeCompare(b.attributes.name) ||
        String(a.attributes.county || '').localeCompare(String(b.attributes.county || '')));
    $('summaryRows').replaceChildren();
    $('summaryNote').textContent = 'Top 50 ' + (kind === 'county' ?
        'counties; incident reported county.' :
        'municipal county portions; incident location assignment.') +
      ' Equal values are tied. Coverage is incomplete statewide. Acres are full incident totals, not burned area within boundaries.';
    let rank = 0,
      last = null;
    rows.slice(0, 50).forEach((f, i) => {
      const a = f.attributes;
      if (a[key] !== last) rank = i + 1;
      last = a[key];
      const b = button('', () => {
        $('summaryDialog').close();
        select(kind, f);
      }, 'summary-row');
      const r = document.createElement('span'),
        label = document.createElement('span'),
        value = document.createElement('strong');
      r.textContent = rank;
      label.textContent = a.name + (kind === 'county' ? ' County' : ' · ' + ({
        T: 'Town',
        C: 'City',
        V: 'Village'
      } [a.type] || '') + ' · ' + a.county + ' County');
      value.textContent = fmt(a[key]) + (key === 'reportedAcres' ? ' ac.' : '');
      b.append(r, label, value);
      $('summaryRows').append(b);
    });
  }
  $('explore').onclick = () => {
    summaries();
    $('summaryDialog').showModal();
  };
  $('summaryArea').onchange = summaries;
  $('summaryMetric').onchange = summaries;

  // Verified local resources. Match county, municipality name AND type to avoid
  // linking identically named towns in different counties to the wrong plan.
  const localResources = [{
      county: 'Vilas',
      name: 'Washington',
      type: 'T',
      label: 'Town of Washington wildfire protection plan (2023–2027)',
      url: 'https://town-of-washington.org/property-owners/cwpp/'
    },
    ...[
      ['Sawyer', 'Spider Lake'],
      ['Bayfield', 'Cable'],
      ['Bayfield', 'Namakagon'],
      ['Bayfield', 'Grand View'],
      ['Ashland', 'Gordon'],
      ['Ashland', 'Shanagolden']
    ].map(([county, name]) => ({
      county,
      name,
      type: 'T',
      label: 'Clam Lake Area wildfire plan and maps (2012 planning materials)',
      url: 'https://www.nwrpc.com/934/Clam-Lake-Area-Community-Wildfire-Protec'
    })), {
      county: 'Oneida',
      label: 'Oneida County Emergency Management',
      url: 'https://www.oneidacountywi.gov/departments/em/'
    }
  ];

  function renderLocalResources(kind, attributes) {
    const container = $('localResources');
    container.replaceChildren();
    if (kind === 'highway') return;
    const county = kind === 'county' ? attributes.name : attributes.county;
    localResources.filter(resource => normalize(resource.county) === normalize(county) &&
        (!resource.name || (kind === 'municipality' && normalize(resource.name) === normalize(
          attributes.name) && resource.type === attributes.type)))
      .forEach(resource => {
        const link = document.createElement('a');
        link.textContent = resource.label;
        link.href = resource.url;
        link.target = '_blank';
        link.rel = 'noopener';
        container.append(link);
      });
  }

  // Information pages: headings and short paragraphs are intentionally editable.
  const info = {
    about: {
      title: 'About this project',
      sections: [
        ['Wildfire information in one place',
          'Northern Wisconsin Wildfire Preparedness helps residents, seasonal property owners, and local officials explore wildfire information for Wisconsin communities. Developed by Raymond Weigand for UW–Madison GEOG 778, the map opens in Northern Wisconsin and includes statewide data.'
        ],
        ['Different measures, local context',
          'Explore DNR community designations, daily county fire danger, recorded wildfire activity from 2012–2025, population, and major highways. Municipal boundaries let you explore your area even if it is absent from the DNR community list. These measures provide context; they are not combined into a vulnerability score.'
        ],
        ['From information to preparedness',
          'Use the statewide preparedness guides and verified local resource links to learn more. This project is an independent educational resource, not an official DNR application or an evacuation-routing tool. Follow local authorities during an emergency.'
        ]
      ]
    },
    sources: {
      title: 'Data Sources',
      sections: [
        ['DNR at-risk communities',
          'Source: Wisconsin DNR community risk list supplied as a PDF/text document. Points show the source categories Concern, High, and Very High. They are municipal reference locations, not individual homes or exact settlement boundaries. The assessment is historical; its current review date has not been confirmed. An unlisted municipality is not classified as low risk.'
        ],
        ['Daily county fire danger',
          'Source: Wisconsin DNR WisBURN — official fire conditions and restrictions. The app connects to DNR’s Current Fire Danger county layer. County ratings describe changing conditions and are separate from the community designations.',
          dailyDangerNote, [
            ['WisBURN: official fire conditions and restrictions',
              'https://apps.dnr.wi.gov/wisburn/'
            ]
          ]
        ],
        ['Recorded wildfires, 2012–2025',
          'Source: Wisconsin DNR Fire Management Dashboard, historical wildfire records. County and municipal summaries show recorded incident counts, reported incident acres, and leading reported cause. DNR reporting coverage is incomplete statewide: zero records does not mean no fires occurred. Acres describe whole reported incidents, not the area burned within a selected boundary. Equal leading-cause counts are retained as ties.',
          [
            ['DNR Fire Management Dashboard: historical wildfire viewer',
              'https://dnrmaps.wi.gov/wildfiredashboard/'
            ]
          ]
        ],
        ['Boundaries and population',
          'Municipal boundaries: Wisconsin Department of Administration, July 2026. County boundaries: Wisconsin DNR County Boundaries 24K. Population: DOA final January 2026 municipal estimates. Municipalities crossing county lines are represented by their county portions. Population describes residents, not seasonal visitors or people currently present.'
        ],
        ['Major highways',
          'Source: Geofabrik’s Wisconsin OpenStreetMap extract. The layer identifies Interstate, U.S., state, and county highway segments from route references and road names. It provides geographic context; it does not calculate travel time, evacuation capacity, or independent exits.',
          [
            ['Geofabrik Wisconsin download',
              'https://download.geofabrik.de/north-america/us/wisconsin.html'
            ]
          ]
        ],
        ['Preparedness resources',
          'Statewide guidance comes from Wisconsin DNR’s Planning for Wildfires and Ready, Set, Go! pages. Selected communities also display verified local plans or county emergency-management links. Local resource coverage is selective, not a complete inventory. Older planning materials are labeled with their period.'
        ]
      ],
      methods: [
        ['Community matching',
          '569 of 574 source entries were mapped to municipal reference points and matched to municipal summaries. Five Menominee TRS entries remain unmapped. Reference coordinates are approximate locations for display.'
        ],
        ['Historical fire summaries',
          'All 12,929 incidents are included in county summaries using the county reported in each incident record. Municipal summaries assign 12,922 incidents using their locations. One unmatched record and six ambiguous boundary matches are excluded from municipal totals pending review. Different assignment methods can produce differences between county totals and summed municipal totals. Unknown reported causes remain in the cause counts.'
        ],
        ['Population and display geometry',
          'Population matched 1,911 of 1,912 municipal county portions; French Island has no matched estimate. Invalid municipal geometry was repaired for analysis. Web boundaries and highway lines are simplified for display; calculations used the analysis geometry.'
        ],
        ['Dates and refresh',
          'DNR describes the Current Fire Danger map-service data as updating every five minutes. This app requests ratings on opening and every five minutes while it remains open. Retrieval time and the source record’s last-changed date are different timestamps. The source documentation does not specify the exact trigger for that record date.'
        ]
      ]
    },
    help: {
      title: 'Help',
      sections: [
        ['Find and select a place',
          'Search for a municipality or county, or click a visible feature. Its information appears in the right panel. Click empty map space or the panel’s X to clear the selection. Click another feature to switch directly to it. The home button returns to the opening map view.'
        ],
        ['Turn layers on and off',
          'Each checkbox controls a separate layer: DNR community points, municipal fire-history polygons, county fire-history polygons, daily county danger, or highway lines. Search highlights a place without changing your checkboxes. Highways load when first enabled and may take a moment.'
        ],
        ['Overlapping features',
          'If layers overlap, clicks prioritize community points, then roads, municipal polygons, county fire history, and county danger. Turn off an upper layer to select a feature underneath it. A background basemap label is not a selectable data feature.'
        ],
        ['Daily county fire danger',
          'At a glance shows five counties ordered by DNR danger level. Tied ratings are listed alphabetically; alphabetical position does not imply greater danger. View all counties opens the full county-and-rating list, with unavailable ratings last. Select a county to see its source record date in the right panel.'
        ],
        ['Historical summaries',
          'Explore summaries compares counties or municipal county portions by recorded fires or reported incident acres for 2012–2025. The lists show the top 50 entries; equal values share a rank. Select a row to locate the area and open its details. These are recorded activity summaries, not vulnerability rankings.'
        ],
        ['Find preparedness guidance',
          'Every selected place has statewide DNR preparedness links. Additional verified local resources appear where available. For current burning restrictions use WisBURN, linked under Data Sources. Follow official instructions during an emergency.'
        ]
      ]
    }
  };

  function appendSection(container, section) {
    const heading = document.createElement('h3');
    heading.textContent = section[0];
    container.append(heading);
    section.slice(1).forEach(content => {
      if (typeof content === 'string') {
        const paragraph = document.createElement('p');
        paragraph.textContent = content;
        container.append(paragraph);
      } else content.forEach(([label, url]) => {
        const paragraph = document.createElement('p'),
          link = document.createElement('a');
        link.textContent = label;
        link.href = url;
        link.target = '_blank';
        link.rel = 'noopener';
        paragraph.append(link);
        container.append(paragraph);
      });
    });
  }
  document.querySelectorAll('[data-dialog]').forEach(control => control.onclick = () => {
    const page = info[control.dataset.dialog];
    $('infoTitle').textContent = page.title;
    const body = $('infoBody');
    body.replaceChildren();
    page.sections.forEach(section => appendSection(body, section));
    if (page.methods) {
      const details = document.createElement('details'),
        summary = document.createElement('summary');
      summary.textContent = 'Technical methods and data notes';
      details.append(summary);
      page.methods.forEach(section => appendSection(details, section));
      body.append(details);
    }
    $('infoDialog').showModal();
  });
  document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => $(b.dataset.close)
    .close());
  if (typeof window.require !== 'function') {
    $('mapStatus').textContent =
      'Map library unavailable. Search and historical summaries remain available.';
    return;
  }
  window.require(['esri/Map', 'esri/views/MapView', 'esri/layers/FeatureLayer',
    'esri/layers/GraphicsLayer', 'esri/layers/GeoJSONLayer', 'esri/Graphic',
    'esri/widgets/ScaleBar'
  ], (EsriMap, MapView, FeatureLayer, GraphicsLayer, GeoJSONLayer, Graphic, ScaleBar) => {
    const fields = [{
      name: 'id',
      type: 'oid'
    }, {
      name: 'name',
      type: 'string'
    }, {
      name: 'geoid',
      type: 'string'
    }, {
      name: 'county',
      type: 'string'
    }, {
      name: 'type',
      type: 'string'
    }, {
      name: 'risk',
      type: 'string'
    }, {
      name: 'population',
      type: 'integer'
    }, {
      name: 'fireCount',
      type: 'integer'
    }, {
      name: 'reportedAcres',
      type: 'double'
    }, {
      name: 'leadingCause',
      type: 'string'
    }, {
      name: 'leadingCauseCount',
      type: 'integer'
    }];
    const symbol = (fill, width = 0.6) => ({
      type: 'simple-fill',
      color: fill,
      outline: {
        color: [140, 177, 188, 0.55],
        width
      }
    });

    function history(source, title, breaks, palette) {
      return new FeatureLayer({
        title,
        source: source.map(f => new Graphic(f)),
        objectIdField: 'id',
        fields,
        geometryType: 'polygon',
        spatialReference: {
          wkid: 4326
        },
        outFields: ['*'],
        visible: false,
        renderer: {
          type: 'class-breaks',
          field: 'fireCount',
          defaultSymbol: symbol([100, 110, 115, 0.25]),
          classBreakInfos: breaks.map((b, i) => ({
            minValue: b[0],
            maxValue: b[1],
            symbol: symbol(palette[i])
          }))
        }
      });
    }
    const countyLayer = history(counties, 'County fire history', [
      [0, 0],
      [1, 99],
      [100, 299],
      [300, 599],
      [600, 99999]
    ], [
      [255, 233, 192, .12],
      [255, 209, 135, .25],
      [239, 173, 67, .4],
      [217, 123, 31, .55],
      [177, 71, 20, .7]
    ]);
    const muniLayer = history(municipalities, 'Municipal fire history', [
      [0, 0],
      [1, 9],
      [10, 24],
      [25, 49],
      [50, 99999]
    ], [
      [193, 241, 234, .1],
      [117, 221, 201, .23],
      [57, 191, 172, .4],
      [17, 150, 144, .55],
      [0, 104, 121, .72]
    ]);
    const dangerLayer = new FeatureLayer({
      url: 'https://dnrmaps.wi.gov/arcgis/rest/services/FR_WIS_BURN/FR_WIS_BURN_MAP_EXT/MapServer/13',
      title: 'County fire danger',
      visible: false,
      refreshInterval: 5,
      outFields: ['*'],
      renderer: {
        type: 'unique-value',
        field: 'DANGER_RATING_CODE',
        defaultSymbol: symbol([140, 140, 140, .2]),
        uniqueValueInfos: Object.keys(ratings).map(c => ({
          value: Number(c),
          label: ratings[c],
          symbol: symbol(colors[c] + '70')
        }))
      }
    });
    const points = new GraphicsLayer({
      title: 'DNR at-risk communities'
    });
    communities.forEach(p => points.add(new Graphic({
      geometry: {
        type: 'point',
        longitude: p.longitude,
        latitude: p.latitude
      },
      attributes: p,
      symbol: {
        type: 'simple-marker',
        size: 8,
        color: communityColors[p.risk] || '#b3c9d6',
        outline: {
          color: '#102330',
          width: .8
        }
      }
    })));
    const selection = new GraphicsLayer({
        title: 'Selected boundary',
        listMode: 'hide'
      }),
      map = new EsriMap({
        basemap: 'dark-gray-vector',
        layers: [countyLayer, muniLayer, dangerLayer, selection, points]
      }),
      view = new MapView({
        container: 'viewDiv',
        map,
        center: [-90.1, 45.6],
        zoom: 7,
        popupEnabled: false
      });
    let roads = null;
    view.ui.add(new ScaleBar({
      view,
      unit: 'imperial'
    }), 'bottom-left');
    mapApi = {
      select(f, zoom) {
        selection.removeAll();
        const g = new Graphic({
          geometry: f.geometry,
          symbol: {
            type: 'simple-fill',
            color: [90, 218, 222, .08],
            outline: {
              color: '#67e0e3',
              width: 2.5
            }
          }
        });
        selection.add(g);
        if (zoom) view.goTo({
          target: g.geometry,
          padding: 45
        }).catch(() => {});
      },
      clear() {
        selection.removeAll();
      },
      async visibility(k) {
        if (k !== 'highways') {
          ({
            points,
            municipalities: muniLayer,
            counties: countyLayer,
            danger: dangerLayer
          })[k].visible = $('toggle-' + k).checked;
          return;
        }
        if (!$('toggle-highways').checked) {
          if (roads) roads.visible = false;
          return;
        }
        if (!roads) {
          roads = new GeoJSONLayer({
            url: new URL('highways.geojson', location.href).href,
            title: 'Major highways',
            outFields: ['*'],
            renderer: {
              type: 'unique-value',
              field: 'ROAD_GROUP',
              defaultSymbol: {
                type: 'simple-line',
                color: '#b7c6ce',
                width: 1
              },
              uniqueValueInfos: [
                ['Interstate', '#fff1bd', 2.6],
                ['US highway', '#f9da96', 2.2],
                ['State highway', '#fff4d2', 1.6],
                ['County highway', '#9fbecb', 1]
              ].map(([value, color, width]) => ({
                value,
                symbol: {
                  type: 'simple-line',
                  color,
                  width
                }
              }))
            }
          });
          map.add(roads);
          try {
            await roads.load();
          } catch (e) {
            map.remove(roads);
            roads = null;
            $('toggle-highways').checked = false;
            renderLegends();
            $('mapStatus').hidden = false;
            $('mapStatus').textContent =
              'Highways could not load. Toggle the layer to retry.';
            return;
          }
        }
        if (roads) roads.visible = $('toggle-highways').checked;
      }
    };
    ['points', 'municipalities', 'counties', 'danger', 'highways'].forEach(k => {
      if ($('toggle-' + k).checked) mapApi.visibility(k);
    });
    $('home').onclick = () => view.goTo({
      center: [-90.1, 45.6],
      zoom: 7
    }).catch(() => {});
    view.when(() => {
      $('mapStatus').hidden = true;
      if (selected && selected.kind !== 'highway') mapApi.select(selected.feature, false);
    }).catch(() => {
      $('mapStatus').textContent =
        'Map failed to load. Search and summaries remain available.';
    });
    let mapClickSequence = 0;
    view.on('click', async e => {
      const request = ++mapClickSequence;
      try {
        const hit = await view.hitTest(e);
        if (request !== mapClickSequence) return;
        const order = [points, roads, muniLayer, countyLayer, dangerLayer].filter(
          Boolean);
        for (const layer of order) {
          if (!layer.visible) continue;
          const match = hit.results.find(r => r.graphic && r.graphic.layer === layer);
          if (!match) continue;
          const a = match.graphic.attributes;
          if (layer === points) {
            const f = byGeoid.get(String(a.geoid));
            if (f) select('municipality', f, false);
          } else if (layer === roads) select('highway', {
            attributes: a
          }, false);
          else if (layer === dangerLayer) {
            const f = byCounty.get(normalize(a.COUNTY_NAME));
            if (f) select('county', f, false);
          } else {
            const f = (layer === muniLayer ? municipalities : counties).find(f =>
              Number(f.attributes.id) === Number(a.id));
            if (f) select(layer === muniLayer ? 'municipality' : 'county', f, false);
          }
          return;
        }
        clearSelection();
      } catch (e) {
        console.warn('Selection failed', e);
      }
    });
  });
})();
