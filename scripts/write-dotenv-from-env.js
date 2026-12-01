const fs = require("fs");
const path = require("path");

const keys = [
  "BIKEREG_NUMBER_OF_PAGES",
  "FIRESTORE_COLLECTION",
  "GOOGLE_MAPS_API",
  "PREDICTHQ_ACCESS_TOKEN",
  "PREDICTHQ_CATEGORIES",
  "PREDICTHQ_CLIENT_SECRET",
  "PREDICTHQ_LOCATIONS",
  "RUNREG_NUMBER_OF_PAGES",
  "SEATGEEK_CLIENT_ID",
  "SEATGEEK_NUMBER_OF_PAGES",
  "SEATGEEK_PAGE_SIZE",
  "SEATGEEK_SECRET",
  "SKIREG_NUMBER_OF_PAGES",
  "TICKETMASTER_API_KEY",
  "TICKETMASTER_NUMBER_OF_PAGES",
  "TICKETMASTER_SIZE",
];

const destination = path.join(__dirname, "..", ".env");

if (fs.existsSync(destination)) {
  process.exit(0);
}

const missing = keys.filter((key) => !process.env[key]);
if (missing.length > 0) {
  console.error(
    `Cannot create .env. Missing environment variables: ${missing.join(", ")}`
  );
  process.exit(1);
}

const contents = keys.map((key) => `${key}=${process.env[key]}`).join("\n") + "\n";
fs.writeFileSync(destination, contents);
console.log(`Wrote .env with ${keys.length} variables for the release build.`);
