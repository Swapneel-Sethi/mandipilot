import { Destination, Lot, Provenance } from "./types";

const demoPrice: Provenance = { status: "DEMO_SYNTHETIC", source: "Seeded demo scenario", detail: "Synthetic buyer price for deterministic testing only." };
const demoCapacity: Provenance = { status: "DEMO_SYNTHETIC", source: "Seeded demo scenario", detail: "Synthetic capacity for deterministic testing only." };
const demoTransport: Provenance = { status: "DEMO_SYNTHETIC", source: "Seeded demo scenario", detail: "Synthetic transport cost for deterministic testing only." };
const demoStorage: Provenance = { status: "DEMO_SYNTHETIC", source: "Seeded demo scenario", detail: "Synthetic storage cost for deterministic testing only." };

export const demoDestinations: Destination[] = [
  {
    id: "nashik-mandi",
    name: "Nashik Central Mandi",
    type: "Mandi",
    location: "Nashik",
    price_per_kg: 28.5,
    capacity_kg: 60000,
    transport_per_kg: 1.8,
    storage_per_kg: 0,
    payment_days: 1,
    minimum_grade: "C",
    price_source: demoPrice,
    capacity_source: demoCapacity,
    transport_source: demoTransport,
    storage_source: demoStorage,
    source_date: "",
    distance_km: 0
  },
  {
    id: "pune-apmc",
    name: "Pune APMC Buyer",
    type: "Buyer",
    location: "Pune",
    price_per_kg: 31.2,
    capacity_kg: 7000,
    transport_per_kg: 3.6,
    storage_per_kg: 0.3,
    payment_days: 4,
    minimum_grade: "B",
    price_source: demoPrice,
    capacity_source: demoCapacity,
    transport_source: demoTransport,
    storage_source: demoStorage,
    source_date: "",
    distance_km: 0
  },
  {
    id: "mumbai-institutional",
    name: "Mumbai Institutional Buyer",
    type: "Buyer",
    location: "Mumbai",
    price_per_kg: 34.1,
    capacity_kg: 8000,
    transport_per_kg: 5.2,
    storage_per_kg: 0.2,
    payment_days: 7,
    minimum_grade: "A",
    price_source: demoPrice,
    capacity_source: demoCapacity,
    transport_source: demoTransport,
    storage_source: demoStorage,
    source_date: "",
    distance_km: 0
  },
  {
    id: "ahmednagar-processor",
    name: "Ahmednagar Processor",
    type: "Buyer",
    location: "Ahmednagar",
    price_per_kg: 29.8,
    capacity_kg: 9000,
    transport_per_kg: 2.4,
    storage_per_kg: 0,
    payment_days: 2,
    minimum_grade: "B",
    price_source: demoPrice,
    capacity_source: demoCapacity,
    transport_source: demoTransport,
    storage_source: demoStorage,
    source_date: "",
    distance_km: 0
  },
  {
    id: "sangli-buyer",
    name: "Sangli Wholesale Buyer",
    type: "Buyer",
    location: "Sangli",
    price_per_kg: 30.6,
    capacity_kg: 7000,
    transport_per_kg: 3.9,
    storage_per_kg: 0,
    payment_days: 3,
    minimum_grade: "C",
    price_source: demoPrice,
    capacity_source: demoCapacity,
    transport_source: demoTransport,
    storage_source: demoStorage,
    source_date: "",
    distance_km: 0
  }
];

export const demoLots: Lot[] = [
  { lot_id: "LOT-001", farmer_name: "Shinde Agro Group", crop: "Onion", quantity_kg: 4200, grade: "A", origin: "Nashik", current_destination_id: "nashik-mandi" },
  { lot_id: "LOT-002", farmer_name: "Patil Farmers FPO", crop: "Onion", quantity_kg: 6100, grade: "B", origin: "Nashik", current_destination_id: "nashik-mandi" },
  { lot_id: "LOT-003", farmer_name: "Jadhav Farms", crop: "Onion", quantity_kg: 3700, grade: "A", origin: "Nashik", current_destination_id: "nashik-mandi" },
  { lot_id: "LOT-004", farmer_name: "Kale FPO", crop: "Onion", quantity_kg: 5200, grade: "C", origin: "Nashik", current_destination_id: "nashik-mandi" },
  { lot_id: "LOT-005", farmer_name: "More Agro", crop: "Onion", quantity_kg: 4600, grade: "A", origin: "Nashik", current_destination_id: "nashik-mandi" },
  { lot_id: "LOT-006", farmer_name: "Gaikwad Collective", crop: "Onion", quantity_kg: 5800, grade: "B", origin: "Nashik", current_destination_id: "nashik-mandi" },
  { lot_id: "LOT-007", farmer_name: "Pawar Farms", crop: "Onion", quantity_kg: 3300, grade: "A", origin: "Nashik", current_destination_id: "nashik-mandi" },
  { lot_id: "LOT-008", farmer_name: "Deshmukh Agro", crop: "Onion", quantity_kg: 4900, grade: "B", origin: "Nashik", current_destination_id: "nashik-mandi" },
  { lot_id: "LOT-009", farmer_name: "Waghmare FPO", crop: "Onion", quantity_kg: 4100, grade: "C", origin: "Nashik", current_destination_id: "nashik-mandi" },
  { lot_id: "LOT-010", farmer_name: "Bhosale Farms", crop: "Onion", quantity_kg: 2900, grade: "A", origin: "Nashik", current_destination_id: "nashik-mandi" },
  { lot_id: "LOT-011", farmer_name: "Suryawanshi Group", crop: "Onion", quantity_kg: 3600, grade: "B", origin: "Nashik", current_destination_id: "nashik-mandi" },
  { lot_id: "LOT-012", farmer_name: "Thorat Agro", crop: "Onion", quantity_kg: 2800, grade: "C", origin: "Nashik", current_destination_id: "nashik-mandi" }
];
