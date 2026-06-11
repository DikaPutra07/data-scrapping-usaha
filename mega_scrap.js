const axios = require("axios");
const fs = require("fs");
const XLSX = require("xlsx");

// =========================
// CONFIG AREA BSD & SEKITAR
// =========================
const START_LAT = -6.35;
const END_LAT = -6.18;

const START_LNG = 106.58;
const END_LNG = 106.72;

// Jarak grid
const STEP = 0.01;

// Radius scan per titik (meter)
const RADIUS = 1000;

// Delay antar request
const DELAY = 1200;

// Output
const OUTPUT_FILE = "hasil_scrape_bsd.xlsx";

// =========================
// CATEGORY YANG DIAMBIL
// =========================
const QUERY = (lat, lng) => `
[out:json][timeout:25];

(
  node["shop"](around:${RADIUS},${lat},${lng});
  way["shop"](around:${RADIUS},${lat},${lng});

  node["amenity"](around:${RADIUS},${lat},${lng});
  way["amenity"](around:${RADIUS},${lat},${lng});

  node["office"](around:${RADIUS},${lat},${lng});
  way["office"](around:${RADIUS},${lat},${lng});

  node["tourism"](around:${RADIUS},${lat},${lng});
  way["tourism"](around:${RADIUS},${lat},${lng});

  node["craft"](around:${RADIUS},${lat},${lng});
  way["craft"](around:${RADIUS},${lat},${lng});

  node["healthcare"](around:${RADIUS},${lat},${lng});
  way["healthcare"](around:${RADIUS},${lat},${lng});

  node["building"="commercial"](around:${RADIUS},${lat},${lng});
  way["building"="commercial"](around:${RADIUS},${lat},${lng});
);

out center;
`;

// =========================
// SLEEP
// =========================
const sleep = (ms) =>
  new Promise(resolve => setTimeout(resolve, ms));

// =========================
// MAIN
// =========================
async function scrapeBSD() {

  const allData = new Map();

  let totalRequest = 0;

  for (
    let lat = START_LAT;
    lat <= END_LAT;
    lat += STEP
  ) {

    for (
      let lng = START_LNG;
      lng <= END_LNG;
      lng += STEP
    ) {

      totalRequest++;

      console.log(
        `\n🚀 Request #${totalRequest}`
      );

      console.log(
        `📍 Lat: ${lat.toFixed(4)} | Lng: ${lng.toFixed(4)}`
      );

      try {

        const query = QUERY(lat, lng);

        const url =
          "https://overpass-api.de/api/interpreter";

        const response = await axios.post(
          url,
          query,
          {
            headers: {
              "Content-Type":
                "text/plain",
              "User-Agent":
                "BSD-Business-Mapping/1.0"
            },
            timeout: 60000
          }
        );

        const elements =
          response.data.elements;

        console.log(
          `✅ Dapat ${elements.length} data`
        );

        elements.forEach(el => {

          const nama =
            el.tags?.name
              ?.replace(/,/g, "")
              ?.trim();

          if (!nama) return;

          const lat =
            el.lat || el.center?.lat;

          const lng =
            el.lon || el.center?.lon;

          if (!lat || !lng) return;

          const category =
            el.tags?.shop ||
            el.tags?.amenity ||
            el.tags?.office ||
            el.tags?.tourism ||
            el.tags?.craft ||
            el.tags?.healthcare ||
            el.tags?.building ||
            "other";

          // UNIQUE KEY
          const key =
            `${nama}_${lat}_${lng}`;

          if (!allData.has(key)) {

            allData.set(key, {

              nama,

              lat,

              lng,

              category,

              status: "belum",

              cabang:
                "KC Bumi Serpong Damai",

              notes: "",

              maps_link:
                `https://www.google.com/maps/search/${lat},${lng}`

            });

          }

        });

      } catch (err) {

        console.log(
          "❌ ERROR:",
          err.response?.status ||
          err.message
        );

      }

      // DELAY
      await sleep(DELAY);

    }

  }

  // =========================
  // EXPORT XLSX
  // =========================
  const finalData =
    Array.from(allData.values());

  console.log(
    `\n🔥 TOTAL UNIQUE DATA: ${finalData.length}`
  );

  const worksheet =
    XLSX.utils.json_to_sheet(finalData);

  const workbook =
    XLSX.utils.book_new();

  XLSX.utils.book_append_sheet(
    workbook,
    worksheet,
    "BSD Business Mapping"
  );

  XLSX.writeFile(
    workbook,
    OUTPUT_FILE
  );

  console.log(
    `\n✅ SUCCESS EXPORT: ${OUTPUT_FILE}`
  );

}

// RUN
scrapeBSD();