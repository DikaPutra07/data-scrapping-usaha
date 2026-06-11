const axios = require("axios");
const XLSX = require("xlsx");

// =========================
// AREA BSD SUPER WIDE
// =========================
const START_LAT = -6.40;
const END_LAT   = -6.15;

const START_LNG = 106.55;
const END_LNG   = 106.75;

// Grid step
const STEP = 0.015;

// Radius
const RADIUS = 1000;

// Delay
const DELAY = 1000;

// =========================
// QUERY BUSINESS ONLY
// =========================
const QUERY = (lat, lng) => `
[out:json][timeout:25];

(
  // ======================
  // SHOP
  // ======================
  node["shop"](around:${RADIUS},${lat},${lng});
  way["shop"](around:${RADIUS},${lat},${lng});

  // ======================
  // RESTAURANT / CAFE
  // ======================
  node["amenity"~"restaurant|cafe|fast_food|food_court"](around:${RADIUS},${lat},${lng});
  way["amenity"~"restaurant|cafe|fast_food|food_court"](around:${RADIUS},${lat},${lng});

  // ======================
  // HEALTHCARE
  // ======================
  node["amenity"~"hospital|clinic|pharmacy"](around:${RADIUS},${lat},${lng});
  way["amenity"~"hospital|clinic|pharmacy"](around:${RADIUS},${lat},${lng});

  // ======================
  // OFFICE
  // ======================
  node["office"](around:${RADIUS},${lat},${lng});
  way["office"](around:${RADIUS},${lat},${lng});

  // ======================
  // LAUNDRY
  // ======================
  node["shop"="laundry"](around:${RADIUS},${lat},${lng});
  way["shop"="laundry"](around:${RADIUS},${lat},${lng});

  // ======================
  // CAR REPAIR
  // ======================
  node["shop"="car_repair"](around:${RADIUS},${lat},${lng});
  way["shop"="car_repair"](around:${RADIUS},${lat},${lng});

  // ======================
  // COMMERCIAL BUILDING
  // ======================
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

  let requestCount = 0;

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

      requestCount++;

      console.log(`
==================================
🚀 REQUEST #${requestCount}
📍 ${lat.toFixed(4)}, ${lng.toFixed(4)}
==================================
`);

      try {

        const response = await axios.post(
          "https://overpass-api.de/api/interpreter",

          QUERY(lat, lng),

          {
            headers: {
              "Content-Type": "text/plain",
              "User-Agent":
                "BusinessMapping/1.0"
            },
            timeout: 60000
          }
        );

        const elements =
          response.data.elements;

        console.log(
          `✅ ${elements.length} data ditemukan`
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

          // ======================
          // CATEGORY
          // ======================
          const category =
            el.tags?.shop ||
            el.tags?.amenity ||
            el.tags?.office ||
            el.tags?.building ||
            "other";

          // ======================
          // DEDUP
          // ======================
          const roundedLat =
            Number(lat).toFixed(4);

          const roundedLng =
            Number(lng).toFixed(4);

          const key =
            `${nama.toLowerCase().trim()}_${roundedLat}_${roundedLng}`;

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

      await sleep(DELAY);

    }

  }

  // =========================
  // EXPORT XLSX
  // =========================
  const finalData =
    Array.from(allData.values());

  console.log(`
==================================
🔥 TOTAL UNIQUE DATA:
${finalData.length}
==================================
`);

  const ws =
    XLSX.utils.json_to_sheet(finalData);

  const wb =
    XLSX.utils.book_new();

  XLSX.utils.book_append_sheet(
    wb,
    ws,
    "Business Mapping"
  );

  XLSX.writeFile(
    wb,
    "business_mapping_bsd.xlsx"
  );

  console.log(
    "✅ XLSX SUCCESS EXPORTED"
  );

}

scrapeBSD();