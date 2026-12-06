import * as maplibregl from "https://unpkg.com/maplibre-gl@^6.16.0/dist/maplibre-gl.mjs";

const protocol = new pmtiles.Protocol();

maplibregl.addProtocol('pmtiles', protocol.tile);


const trappaData = fetch(
  "https://ebjkcnxggyaiututphip.supabase.co/storage/v1/object/public/ceqr_data/traffic_no_pdf.json"
)
  .then(response => response.ok ? response.json() : [])
  .then(records => Array.isArray(records) ? records : [])
  .catch(() => []);

const projectStatsData = fetch("./Data/project_stats.json")
  .then(response => response.ok ? response.json() : {})
  .catch(() => ({}));

const pm25PredictionKey = "predicted_pm25_ug_m3";
const projectStatFields = [
  [pm25PredictionKey, "PM2.5 prediction (µg/m³)"],
  ["tree_count", "Tree Count"],
  ["building_permit_count", "Active building permits"],
  ["daily_traffic", "Recorded daily traffic (vehicles/day)"],
  ["boiler_count", "Boilers"],
  ["heating_oil_no_2_kbtu", "Annual Heating Oil Use, No. 2 (kBtu)"],
  ["heating_oil_no_4_kbtu", "Annual Heating Oil Use, No. 4 (kBtu)",
    "No. 2 and No. 4 are two different grades of heating oil used in boilers, No. 2 is more typically used in residential building"],
  ["natural_gas_kbtu", "Total Annual Natural Gas Use (kBtu)"],
  ["onsite_ghg_mt_co2e", "Total Annual On-Site Greenhouse Gas Emissions (metric tons CO₂e)",
    "CO2e is all greenhouse gas emissions converted to the equivalent amount of CO2"],
  ["building_floor_area_sq_ft", "Total Building Floor Area (sq ft)"],
  ["energy_use_kbtu_per_sq_ft", "Average Annual Energy Use per Square Foot (kBtu/sq ft)"],
];

const projectStatNumber = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });
const projectStatDate = new Intl.DateTimeFormat("en-US", {
  month: "long", year: "numeric", timeZone: "UTC",
});

function formatProjectStat(value) {
  return value == null ? "—" : projectStatNumber.format(value);
}
// Filters

const trappa = document.getElementById("trappa");
const eas = document.getElementById("eas");
const beforeAfter = document.getElementById("before-after");
const reset = document.getElementById("Reset");
const year = document.getElementById("year");
const selectedDataFilters = new Map();

function applyProjectFilters() {
  const allYears = year.value === year.min;
  const filters = [...selectedDataFilters.values()];
  if (!allYears) filters.unshift([">=", ["get", "year"], Number(year.value)]);
  const filter = filters.length > 1 ? ["all", ...filters] : filters[0] ?? null;

  if (map.getLayer("ceqr")) {
    map.setFilter("ceqr", filter);
    map.setFilter("ceqr_shapes", filter);
  }

  for (const button of [trappa, eas, beforeAfter]) {
    button.setAttribute("aria-pressed", String(selectedDataFilters.has(button)));
  }

  const yearLabel = allYears ? "All years" : year.value;
  document.getElementById("curr-year").textContent = yearLabel;
  year.setAttribute("aria-valuetext", yearLabel);
}

function toggleDataFilter(button, filter) {
  if (selectedDataFilters.has(button)) {
    selectedDataFilters.delete(button);
  } else {
    selectedDataFilters.set(button, filter);
  }

  applyProjectFilters();
}

trappa.addEventListener("click", () => {
  toggleDataFilter(trappa, ["==", ["get", "has_trappa"], true]);
});

eas.addEventListener("click", () => {
  toggleDataFilter(eas, ["==", ["get", "has_eas"], true]);
});

year.addEventListener("change", applyProjectFilters);
reset.addEventListener("click", () => {
  selectedDataFilters.clear();
  year.value = year.defaultValue;
  applyProjectFilters();
});

// Toggle Layers
function toggleLayer(layer) {
  const checkbox = document.getElementById(layer);

  const v = map.getLayoutProperty(layer, "visibility");
  checkbox.checked = v == "visible" ? false : true;

  map.setLayoutProperty(
    layer,
    "visibility",
    v == "visible" ? "none" : "visible",
  );
}

const tree_toggle = document.getElementById("trees");
tree_toggle.addEventListener("change", () => toggleLayer("trees"));

const tax_lots = document.getElementById("ceqr_shapes");
tax_lots.addEventListener("change", () => {
  toggleLayer("ceqr_shapes");
});
const cats = document.getElementById("cats");
cats.addEventListener("change", () => toggleLayer("cats"));

const x = document.getElementById("x");
const data = document.getElementById("data");
x.addEventListener("click", function() {
  data.style.display = "none";
})

const data_details = document.getElementById("data-details");

const zoom = 10;
const map_center = [-73.9, 40.65];

// Map instances
const map = new maplibregl.Map({
  container: "map", // container id
  style: "https://maps.gishub.org/styles/openstreetmap.json", // style URL
  center: map_center, // starting position [lng, lat]
  zoom: zoom, // starting zoom
  maxZoom: 16,
  minZoom: 10
});

map.on("load", async () => {
  // Tax lots
  map.addSource("ceqr_shapes", {
    type: "vector",
    url: "pmtiles://https://ebjkcnxggyaiututphip.supabase.co/storage/v1/object/public/ceqr_data/ceqr_shapes.pmtiles"
  });

  // Trees
   map.addSource("trees", {
    type: "vector",
    url: "pmtiles://https://ebjkcnxggyaiututphip.supabase.co/storage/v1/object/public/ceqr_data/trees.pmtiles",
  });

  // Boiler permits
  map.addSource("cats", {
    type: "vector",
    url: "pmtiles://https://ebjkcnxggyaiututphip.supabase.co/storage/v1/object/public/ceqr_data/cats.pmtiles",
  });

  // CEQR projects
  map.addSource("ceqr", {
    type: "geojson",
    data: "web_map/data_cleaning/ceqr_project_points.geojson",
    maxzoom: 16,
  });

  // Plot the taxlots
  map.addLayer({
    id: "ceqr_shapes",
    type: "fill",
    source: "ceqr_shapes",
    "source-layer": "polygons",
    layout: { visibility: "none" },
    paint: {
      "fill-color": "#d38b5d",
      "fill-opacity": 0.7,
    },
  });

  map.addLayer({
    id: "trees",
    type: "circle",
    source: "trees",
    'source-layer': 'trees',
    layout: { visibility: "none" },
    paint: {
      "circle-color": "#2c5530",
      "circle-opacity": 0.5,
    },
  });

  map.addLayer({
    id: "cats",
    type: "circle",
    source: "cats",
    "source-layer": "cats",
    layout: { visibility: "none" },
    paint: {
      "circle-color": "purple",
      "circle-radius": 3
    },
  });

  map.addLayer({
    id: "ceqr",
    type: "circle",
    source: "ceqr",
    paint: {
      "circle-radius": 5,
      "circle-color": "#739E82",
      "circle-stroke-width": 2,
      "circle-stroke-color": "#F3FFB6",
    },
  });


  applyProjectFilters();
  projectStatsData.then(projects => {
    const ceqrNumbers = Object.entries(projects)
      .filter(([, project]) => projectStatFields.some(([key]) =>
        project[`before_${key}`] != null && project[`after_${key}`] != null
      ))
      .map(([ceqr]) => ceqr);

    if (!ceqrNumbers.length) return;

    const filter = ["match", ["get", "CEQR"], ceqrNumbers, true, false];
    beforeAfter.addEventListener("click", () => toggleDataFilter(beforeAfter, filter));
    beforeAfter.disabled = false;
  });

  map.addControl(
    new maplibregl.NavigationControl({
      visualizePitch: true,
      visualizeRoll: true,
      showZoom: true,
    }),
  );

  const trafficUrls = [
    "web_map/data_cleaning/traffic.geojson",
    "https://ebjkcnxggyaiututphip.supabase.co/storage/v1/object/public/ceqr_data/traffic.geojson",
  ];
  for (const trafficUrl of trafficUrls) {
    const response = await fetch(trafficUrl, { method: "HEAD" }).catch(() => null);
    if (!response?.ok || response.headers.get("content-type")?.includes("text/html")) continue;
    map.addSource("traffic", {
      type: "geojson",
      data: trafficUrl,
    });

    map.addLayer({
      id: "traffic",
      type: "line",
      source: "traffic",
      layout: { visibility: "none" },
      paint: {
        "line-width": 3,
        "line-color": [
          "interpolate",
          ["linear"],
          ["get", "Vol"],
          50, "#1e00ff",
          100, "#7300ff",
          600, "#ee00ff",
          1000, "#d7191c",
        ],
      },
    }, "ceqr");
    document.getElementById("traffic").addEventListener("change", () => toggleLayer("traffic"));
    document.getElementById("traffic-option").hidden = false;
    break;
  }
});

let projectPopup;

map.on("click", "ceqr", (e) => {
  const projects = new Map(e.features.map(feature => [feature.properties.CEQR, feature]));
  const features = [...projects.values()];
  projectPopup?.remove();
  if (features.length === 1) {
    return showProject(features[0]);
  }

  const choices = document.createElement("div");
  choices.className = "project-choices";
  const heading = document.createElement("h3");
  heading.textContent = "Choose a project";
  choices.append(heading);
  for (const feature of features) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = `${feature.properties.project_name} (${feature.properties.CEQR})`;
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      projectPopup.remove();
      showProject(feature);
    });
    choices.append(button);
  }
  projectPopup = new maplibregl.Popup().setLngLat(e.lngLat).setDOMContent(choices).addTo(map);
});

function escapeProjectText(value) {
  const entities = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  return String(value ?? "").replace(/[&<>"']/g, character => entities[character]);
}

async function showProject(feature) {
  const coordinates = feature.geometry.coordinates;
  const properties = feature.properties;
  const projectName = escapeProjectText(properties.project_name);

  // Go to the point
   map.flyTo({
      center: coordinates,
      zoom: 16,
      speed: 1.2,
      curve: 1.4,
      essential: true,
  });

  // On click: make taxlots visible
  map.setLayoutProperty("ceqr_shapes", "visibility", "visible");
  document.getElementById("ceqr_shapes").checked = true;

  // Show name
  const HTML = `
    <div class="popup">
      <h3 class="name">${projectName}</h3>
    </div>
    `;

  // Display information
  projectPopup = new maplibregl.Popup().setLngLat(coordinates).setHTML(HTML).addTo(map);

  function showDesc() {
    const heading = document.getElementById("description-heading");
    const description = document.getElementById("description");

    if (description.style.display == "none") {
      description.style.display = "block"
      heading.innerHTML = `<b>Hide Description</b>`
    } else {
      description.style.display = "none"
      heading.innerHTML = `<b>Show Description</b>`
    }
  }

  document.getElementById("info").innerHTML = `
    <h1>${projectName}</h1>
    ${properties.URL ? `<p><a href="${escapeProjectText(properties.URL)}">Link</a></p>` : ""}
    ${properties.milestone_name ? `<p><b>Milestone Name: </b>${escapeProjectText(properties.milestone_name)}</p>` : ""}
    ${properties.date ? `<p><b>Date: </b>${escapeProjectText(properties.date)}</p>` : ""}
    ${properties.project_description ? `
      <p id="description-heading" style="display:block"><b>Show Description</b></p>
      <p id="description" style="display:none">${escapeProjectText(properties.project_description)}</p>
    ` : ""}
  `;

  data.style.display = "block";
  data_details.innerHTML = `
  <h4>${projectName} Data</h4>
    <div id="pm25"></div>
  `;

  const panel = document.getElementById("pm25");
  const ceqr = properties.CEQR;
  projectStatsData.then(projects => {
    const project = projects[ceqr];
    if (!panel.isConnected || !project) return;

    const hasAfter = projectStatFields.some(([key]) => project[`after_${key}`] != null);
    const baselineDate = Number.isInteger(project.baseline_year) && Number.isInteger(project.baseline_month)
      ? projectStatDate.format(new Date(Date.UTC(project.baseline_year, project.baseline_month - 1)))
      : "";
    const periodLabel = project.baseline_is_reference ? "Reference period" : "Estimate period";
    const rows = projectStatFields.map(([key, label, note]) => `
      <tr${key === pm25PredictionKey ? ' class="pm25-prediction-row"' : ""}>
        <th scope="row">${label}${note ? `<br><small>${note}</small>` : ""}</th>
        <td>${formatProjectStat(project[`before_${key}`])}</td>
        <td>${formatProjectStat(project[`before_${key}_percentile`])}</td>
        ${hasAfter ? `
          <td>${formatProjectStat(project[`after_${key}`])}</td>
          <td>${formatProjectStat(project[`after_${key}_percentile`])}</td>
        ` : ""}
      </tr>
    `).join("");

    panel.insertAdjacentHTML("afterend", `
      <h5>Air quality factors within one mile</h5>
      ${baselineDate ? `<p>${periodLabel} around ${baselineDate}</p>` : ""}
      <table>
        <thead>
          <tr>
            <th scope="col">Air Quality Factor</th>
            <th scope="col">Before</th>
            <th scope="col">Before percentile</th>
            ${hasAfter ? `
              <th scope="col">After</th>
              <th scope="col">After percentile</th>
            ` : ""}
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    `);
  });

   fetch("https://ebjkcnxggyaiututphip.supabase.co/storage/v1/object/public/ceqr_data/pm25_concentrations.json")
    .then(response => response.ok ? response.json() : [])
    .then(projects => {
      const project = projects.find(item => item[ceqr])?.[ceqr] ?? {};
      const readings = Object.values(project).filter(row => row.with_action != null);
      const locationsWith24Hour = new Set(
        readings.filter(row => !row.is_annual && row.n_hours === 24).map(row => row.location_name),
      );
      const locations = new Map();
      const scenarios = [["existing", "Existing"], ["no_action", "No Action"], ["with_action", "With Action"]];

      for (const row of readings) {
        if (row.is_annual && locationsWith24Hour.has(row.location_name)) continue;

        const period = row.averaging_period ?? (row.is_annual ? "Annual" : `${row.n_hours}-hour`);
        const year = row.analysis_year ? `${row.analysis_year} · ` : "";
        const increment = row.is_increment ? " (increment)" : "";
        const values = scenarios.filter(([key]) => row[key] != null)
          .map(([key, label]) => `${label}${increment}: ${row[key]} µg/m³`);

        if (!locations.has(row.location_name)) locations.set(row.location_name, []);
        locations.get(row.location_name).push(`${year}${period}`, ...values);
      }
      if (!panel.isConnected || !locations.size) return;
      const easHeading = document.createElement("h5");
      easHeading.textContent = "Estimated impacts directly from EAS";
      panel.append(easHeading);
      for (const [location, lines] of locations) {
        const p = document.createElement("p");
        const heading = document.createElement("strong");
        heading.textContent = `Location: ${location}`;
        p.append(heading, " · PM2.5");
        for (const line of lines) p.append(document.createElement("br"), line);
        panel.append(p);
      }
    })
    .catch(console.error);

  document.getElementById("description-heading")?.addEventListener("click", showDesc);

  // Show TRAPPA instructions only when the selected project has matching data.
  // Match its CEQR file ID first; use its project name if no file ID is available.

  const trappaButton = document.getElementById("show-trappa");
  const trappaBox = document.getElementById("trappa-instructions");
  trappaButton.style.display = "none";
  trappaButton.innerHTML = `<b>Show TRAPPA Instructions</b>`;
  trappaButton.onclick = null;
  trappaBox.hidden = true;

  const trappaRecords = await trappaData;
  if (!panel.isConnected) return;

  const projectFile = String(
    properties.CEQR || properties.project_name || properties.URL || ""
  ).match(/\d{2}[A-Z]{3}\d{3}[A-Z]/i)?.[0]?.toUpperCase();

  const trappaRecord = trappaRecords.find(row => row.file === projectFile) ||
    trappaRecords.find(row =>
      String(row["\uFEFFproject_name"] || row.project_name || "").trim().toLowerCase() ===
      String(properties.project_name || "").trim().toLowerCase()
    );

  if (!trappaRecord) return;

  trappaButton.style.display = "block";
  document.getElementById("trappa-project-name").textContent = properties.project_name;
  document.getElementById("trappa-tract").textContent =
    trappaRecord.tract_2020 || "not provided (look it up online)";

  const pollutants = {
    "trappa-nh3": "NH3_annual_emissions_change_tons_per_year",
    "trappa-nox": "NOx_annual_emissions_change_tons_per_year",
    "trappa-pm25": "PM2.5_annual_emissions_change_tons_per_year",
    "trappa-so2": "SO2_annual_emissions_change_tons_per_year",
    "trappa-voc": "VOC_annual_emissions_change_tons_per_year"
  };

  for (const [elementId, fieldName] of Object.entries(pollutants)) {
    document.getElementById(elementId).textContent = trappaRecord[fieldName] ?? "N/A";
  }

  trappaButton.onclick = () => {
    trappaBox.hidden = !trappaBox.hidden;
    trappaButton.innerHTML = trappaBox.hidden
      ? `<b>Show TRAPPA Instructions</b>`
      : `<b>Hide TRAPPA Instructions</b>`;
  };
}

// TODO:
/*
Filter by TRAPPA data
Filter by EAS data
Add model data
*/
