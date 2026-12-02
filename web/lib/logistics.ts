import { 
  Provenance, 
  ProvenanceStatus, 
  CostBreakdown, 
  CostComponent, 
  TransportInputs 
} from "./types";

const sab = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });
const dec2 = new Intl.NumberFormat("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const sourceDateFormatter = new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short", year: "numeric" });

export function formatSourceDate(isoDate: string): string {
  if (!isoDate) return "Not available";
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return sourceDateFormatter.format(parsed);
}

export function formatQuantity(value: number): string {
  return sab.format(value);
}

export const TRANSPORT_BENCHMARK = {
  rate_per_km: 46,
  range: { min: 41, max: 51 },
  vehicle_class: "7-9 t",
  payload_kg: 9000,
  source: "Raaho freight platform - commercial freight benchmark for 7-9 tonne trucks",
  sourceUrl: "https://raaho.in/rates",
  sourceDate: "2026-11-30",
  confidence: "MEDIUM" as const,
  method: "Midpoint of observed commercial range ₹41-51/km for 7-9t trucks in Maharashtra",
  note: "Indicative commercial benchmark, not a guaranteed lane quote. DPIIT 2025 study reports average ₹3.78/t-km as secondary sanity check."
};

export const FUEL_SANITY = {
  diesel_price_per_litre: 98.89,
  mileage_kmpl: 5,
  source: "Nashik diesel price (NDTV/India Today) and CEEW truck mileage research",
  sourceUrl: "https://www.ndtv.com/fuel-prices/diesel-price-in-nashik-city",
  sourceDate: "2026-11-30",
  confidence: "LOW" as const,
  method: "Fuel cost per km = diesel_price / mileage. For sanity check only; not double-counted if benchmark is all-in rate."
};

export const STORAGE_BENCHMARK = {
  per_kg_per_month: 1.86,
  insurance_per_100_per_month: 0.05,
  source: "Punjab and Sind Bank Warehousing Corporation tariff for CFS Ambad, Nashik (onion)",
  sourceUrl: "https://pswc.in/circularpdf/letter%20from%20commercial%20br%20reg%20upload%20tariff.pdf",
  sourceDate: "2025-04-01",
  commodity: "Onion",
  location: "Nashik",
  confidence: "HIGH" as const,
  method: "Official warehousing tariff for ambient storage FY 2025-26",
  note: "Insurance calculated on stock value at ₹0.05 per ₹100 per month."
};

export const HANDLING_BENCHMARK = {
  loading_unloading_per_quintal: 19.84,
  weighing_per_quintal: 8.53,
  hamali_per_quintal: 9.50,
  source: "Production and marketing of summer onion in Bhandara district, Maharashtra state",
  sourceUrl: "https://www.scinovex.com/articles/W4413023223",
  sourceDate: "2025",
  commodity: "Onion",
  location: "Bhandara, Maharashtra",
  confidence: "MEDIUM" as const,
  method: "Published study in International Journal of Agriculture and Food Science reporting practical marketing benchmarks for onion",
  note: "Research estimate from published study. Not an official Nashik tariff. Charge treatment rules (farmer bears hamali/weighing; adati not recoverable) are from Maharashtra Marketing Directorate FAQ separately."
};

export const CFS_WAREHOUSE_HANDLING = {
  per_kg: 2.39,
  source: "Central Warehousing Corporation CFS Ambad Nashik revised storage tariff FY 2026-27",
  sourceUrl: "https://cewacor.nic.in/Docs/REVISEDstorageTARIFFFY2627.pdf",
  sourceDate: "2026-04-01",
  commodity: "Onion",
  location: "Nashik",
  confidence: "HIGH" as const,
  method: "Official CWC revised tariff for CFS handling charges including loading/unloading, stacking, weighing and documentation",
  note: "CFS warehouse handling charge covers warehouse-specific services. Only apply when user selects CFS/warehouse storage. Do not automatically subtract from farmer realization."
};

export const CHARGE_TREATMENT = {
  source: "Maharashtra Marketing Directorate FAQ - farmer charge treatment",
  sourceUrl: "https://mahapanan.maharashtra.gov.in/1106/FAQ",
  sourceDate: "2024",
  detail: "Farmer may bear hamali and weighing charges. Adati (commission) cannot be recovered from farmer per Maharashtra APMC rules.",
  confidence: "HIGH" as const,
  method: "Official Maharashtra Marketing Directorate FAQ on charge treatment"
};

export const MARKET_FEE_BENCHMARK = {
  market_fee_per_100: 1.00,
  supervision_fee_per_100: 0.05,
  source: "Maharashtra Agricultural Produce Market Committee overview",
  sourceUrl: "https://mahapanan.maharashtra.gov.in/1052/1018/Agricultural-Produce-Market-Committee---Overview",
  sourceDate: "2024",
  commodity: "Onion",
  location: "Maharashtra",
  confidence: "MEDIUM" as const,
  method: "Official APMC fee structure. Market fee typically buyer-borne; farmer bears only specific charges per FAQ.",
  note: "Maharashtra FAQ states farmer bears hamali, weighing; adati cannot be charged to farmer."
};

export const DEFAULT_ORIGIN = {
  name: "Nashik FPO",
  lat: 19.9975,
  lon: 73.7898
};

export const MARKET_COORDINATES: Record<string, { lat: number; lon: number }> = {
  "apmc newasa": { lat: 19.557, lon: 74.774 },
  "apmc chattrapati sambhajinagar": { lat: 19.8762, lon: 75.3433 },
  "apmc pune": { lat: 18.5204, lon: 73.8567 },
  "pune(khadiki)": { lat: 18.585, lon: 73.925 },
  "pune(moshi)": { lat: 18.6736, lon: 73.851 },
  "pune(pimpri)": { lat: 18.6298, lon: 73.7997 },
  "apmc bhusaval": { lat: 21.045, lon: 75.785 },
  "apmc satara": { lat: 17.6868, lon: 74.0183 },
  "apmc rahata": { lat: 19.607, lon: 74.596 },
  "apmc mangal wedha": { lat: 17.3833, lon: 75.4333 }
};

export const DISTRICT_COORDINATES: Record<string, { lat: number; lon: number }> = {
  Ahilyanagar: { lat: 19.0952, lon: 74.7496 },
  "Chattrapati Sambhajinagar": { lat: 19.8762, lon: 75.3433 },
  Pune: { lat: 18.5204, lon: 73.8567 },
  Jalgaon: { lat: 21.0077, lon: 75.5626 },
  Satara: { lat: 17.6805, lon: 74.0183 },
  Solapur: { lat: 17.6599, lon: 75.9064 }
};

const ROAD_FACTOR = 1.28;

export const ROAD_DISTANCE_FACTOR = {
  factor: 1.28,
  source: "Derived road distance estimate - Haversine geographic distance multiplied by 1.28 road distance factor",
  sourceDate: "2026-11-30",
  confidence: "MEDIUM" as const,
  method: "Straight-line (Haversine) distance scaled by empirical road network factor to approximate actual driving distance"
};

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (value: number) => (value * Math.PI) / 180;
  const radius = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * radius * Math.asin(Math.sqrt(a));
}

function round(value: number, digits: number): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

function slug(value: string): string {
  return value.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function getMarketCoordinates(market: string, district: string): { lat: number; lon: number } | null {
  const m = MARKET_COORDINATES[slug(market)];
  if (m) return m;
  return DISTRICT_COORDINATES[district] ?? null;
}

export function estimateRoadDistance(origin: { lat: number; lon: number }, market: string, district: string): number {
  const point = getMarketCoordinates(market, district);
  if (!point) return 0;
  const direct = haversineKm(origin.lat, origin.lon, point.lat, point.lon);
  return Math.max(5, Math.round((direct * ROAD_FACTOR) / 5) * 5);
}

export function buildTransportInputs(
  origin: { name: string; lat: number; lon: number },
  market: string,
  district: string
): TransportInputs {
  const distance = estimateRoadDistance(origin, market, district);
  const coords = getMarketCoordinates(market, district);
  return {
    origin: origin.name,
    originLat: origin.lat,
    originLon: origin.lon,
    destination: market,
    destinationLat: coords?.lat ?? 0,
    destinationLon: coords?.lon ?? 0,
    road_distance_km: distance,
    vehicle_class: TRANSPORT_BENCHMARK.vehicle_class,
    payload_kg: TRANSPORT_BENCHMARK.payload_kg,
    benchmark_rate_per_km: TRANSPORT_BENCHMARK.rate_per_km,
    benchmark_range: TRANSPORT_BENCHMARK.range,
    road_factor: ROAD_FACTOR
  };
}

export function calculateTransportCost(inputs: TransportInputs): CostComponent {
  const trip_freight = inputs.road_distance_km * inputs.benchmark_rate_per_km;
  const per_kg = round(trip_freight / inputs.payload_kg, 2);
  const total = round(per_kg * inputs.payload_kg, 2);
  
  return {
    value_per_kg: per_kg,
    total: total,
    provenance: {
      status: "WEB_BENCHMARK",
      source: TRANSPORT_BENCHMARK.source,
      sourceUrl: TRANSPORT_BENCHMARK.sourceUrl,
      sourceDate: TRANSPORT_BENCHMARK.sourceDate,
      detail: `Road distance ${inputs.road_distance_km} km (derived: Haversine × ${inputs.road_factor} road factor) x ₹${inputs.benchmark_rate_per_km}/km / ${sab.format(inputs.payload_kg)} kg payload. Commercial benchmark range: ₹${inputs.benchmark_range.min}-${inputs.benchmark_range.max}/km. Note: Indicative commercial benchmark, not a guaranteed lane quote.`,
      value: inputs.benchmark_rate_per_km,
      unit: "₹/km",
      commodity: "Onion",
      location: "Maharashtra",
      confidence: TRANSPORT_BENCHMARK.confidence,
      method: TRANSPORT_BENCHMARK.method
    },
    calculation: `(${inputs.road_distance_km} km x ₹${inputs.benchmark_rate_per_km}/km) / ${sab.format(inputs.payload_kg)} kg = ₹${dec2.format(per_kg)}/kg`,
    borne_by: "FARMER"
  };
}

export function calculateStorageCost(quantity_kg: number, months: number = 1): CostComponent {
  const per_kg = STORAGE_BENCHMARK.per_kg_per_month * months;
  const total = round(per_kg * quantity_kg, 2);
  
  return {
    value_per_kg: round(per_kg, 2),
    total,
    provenance: {
      status: "VERIFIED_STATIC",
      source: STORAGE_BENCHMARK.source,
      sourceUrl: STORAGE_BENCHMARK.sourceUrl,
      sourceDate: STORAGE_BENCHMARK.sourceDate,
      detail: `Punjab & Sind Bank Warehousing Corp tariff CFS Ambad Nashik. ₹${STORAGE_BENCHMARK.per_kg_per_month}/kg/month ambient storage + insurance ₹${STORAGE_BENCHMARK.insurance_per_100_per_month} per ₹100 value/month.`,
      value: STORAGE_BENCHMARK.per_kg_per_month,
      unit: "₹/kg/month",
      commodity: STORAGE_BENCHMARK.commodity,
      location: STORAGE_BENCHMARK.location,
      confidence: STORAGE_BENCHMARK.confidence,
      method: STORAGE_BENCHMARK.method
    },
    calculation: `₹${STORAGE_BENCHMARK.per_kg_per_month}/kg/month x ${months} month(s) = ₹${dec2.format(per_kg)}/kg`,
    borne_by: "FARMER"
  };
}

export function calculateHandlingCost(quantity_kg: number): CostComponent {
  const quintals = quantity_kg / 100;
  const loading_unloading = round(HANDLING_BENCHMARK.loading_unloading_per_quintal * quintals, 2);
  const weighing = round(HANDLING_BENCHMARK.weighing_per_quintal * quintals, 2);
  const hamali = round(HANDLING_BENCHMARK.hamali_per_quintal * quintals, 2);
  const total = loading_unloading + weighing + hamali;
  const per_kg = round(total / quantity_kg, 2);
  
  return {
    value_per_kg: per_kg,
    total,
    provenance: {
      status: "RESEARCH_ESTIMATE",
      source: HANDLING_BENCHMARK.source,
      sourceUrl: HANDLING_BENCHMARK.sourceUrl,
      sourceDate: HANDLING_BENCHMARK.sourceDate,
      detail: `Loading/unloading ₹${HANDLING_BENCHMARK.loading_unloading_per_quintal}/qtl + Weighing ₹${HANDLING_BENCHMARK.weighing_per_quintal}/qtl + Hamali ₹${HANDLING_BENCHMARK.hamali_per_quintal}/qtl. Published study: Production and marketing of summer onion in Bhandara district.`,
      value: per_kg,
      unit: "₹/kg",
      commodity: HANDLING_BENCHMARK.commodity,
      location: HANDLING_BENCHMARK.location,
      confidence: HANDLING_BENCHMARK.confidence,
      method: HANDLING_BENCHMARK.method
    },
    calculation: `(${dec2.format(loading_unloading)} + ${dec2.format(weighing)} + ${dec2.format(hamali)}) ÷ ${sab.format(quantity_kg)} kg = ₹${dec2.format(per_kg)}/kg`,
    borne_by: "FARMER"
  };
}

export function calculateCFSHandlingCost(quantity_kg: number): CostComponent {
  const per_kg = CFS_WAREHOUSE_HANDLING.per_kg;
  const total = round(per_kg * quantity_kg, 2);
  
  return {
    value_per_kg: per_kg,
    total,
    provenance: {
      status: "VERIFIED_STATIC",
      source: CFS_WAREHOUSE_HANDLING.source,
      sourceUrl: CFS_WAREHOUSE_HANDLING.sourceUrl,
      sourceDate: CFS_WAREHOUSE_HANDLING.sourceDate,
      detail: `CWC CFS Ambad Nashik revised tariff FY 2026-27. CFS handling charge ₹${CFS_WAREHOUSE_HANDLING.per_kg}/kg covers loading/unloading, stacking, weighing, documentation. Only applies when CFS/warehouse storage is selected.`,
      value: per_kg,
      unit: "₹/kg",
      commodity: CFS_WAREHOUSE_HANDLING.commodity,
      location: CFS_WAREHOUSE_HANDLING.location,
      confidence: CFS_WAREHOUSE_HANDLING.confidence,
      method: CFS_WAREHOUSE_HANDLING.method
    },
    calculation: `CFS warehouse handling charge: ₹${dec2.format(per_kg)}/kg`,
    borne_by: "FARMER"
  };
}

export function calculateMarketFeeCost(sale_value_per_kg: number): CostComponent {
  const market_fee = round((sale_value_per_kg / 100) * MARKET_FEE_BENCHMARK.market_fee_per_100, 2);
  const supervision_fee = round((sale_value_per_kg / 100) * MARKET_FEE_BENCHMARK.supervision_fee_per_100, 2);
  const total = market_fee + supervision_fee;
  
  return {
    value_per_kg: total,
    total,
    provenance: {
      status: "VERIFIED_STATIC",
      source: MARKET_FEE_BENCHMARK.source,
      sourceUrl: MARKET_FEE_BENCHMARK.sourceUrl,
      sourceDate: MARKET_FEE_BENCHMARK.sourceDate,
      detail: `APMC market fee ₹${MARKET_FEE_BENCHMARK.market_fee_per_100} per ₹100 + supervision ₹${MARKET_FEE_BENCHMARK.supervision_fee_per_100} per ₹100. Maharashtra Marketing Directorate. Typically buyer-borne.`,
      value: total,
      unit: "₹/kg",
      commodity: "Onion",
      location: "Maharashtra",
      confidence: MARKET_FEE_BENCHMARK.confidence,
      method: MARKET_FEE_BENCHMARK.method
    },
    calculation: `Sale value ₹${dec2.format(sale_value_per_kg)}/kg x (${MARKET_FEE_BENCHMARK.market_fee_per_100} + ${MARKET_FEE_BENCHMARK.supervision_fee_per_100}) / 100 = ₹${dec2.format(total)}/kg`,
    borne_by: "BUYER"
  };
}

export function buildCostBreakdown(
  origin: { name: string; lat: number; lon: number },
  market: string,
  district: string,
  sale_price_per_kg: number,
  quantity_kg: number,
  storage_months: number = 1,
  include_cfs_handling: boolean = false
): CostBreakdown {
  const transportInputs = buildTransportInputs(origin, market, district);
  const transport = calculateTransportCost(transportInputs);
  const storage = calculateStorageCost(quantity_kg, storage_months);
  const handling = calculateHandlingCost(quantity_kg);
  const market_fee = calculateMarketFeeCost(sale_price_per_kg);
  
  const farmer_borne_per_kg = transport.value_per_kg + storage.value_per_kg + handling.value_per_kg;
  const buyer_borne_per_kg = market_fee.value_per_kg;
  
  const result: CostBreakdown = {
    transport_per_kg: transport.value_per_kg,
    storage_per_kg: storage.value_per_kg,
    handling_per_kg: handling.value_per_kg,
    market_fee_per_kg: market_fee.value_per_kg,
    transport,
    storage,
    handling,
    market_fee
  };
  
  if (include_cfs_handling) {
    const cfs_handling = calculateCFSHandlingCost(quantity_kg);
    result.cfs_handling = cfs_handling;
    result.handling_per_kg += cfs_handling.value_per_kg;
  }
  
  return result;
}

export function formatCostProvenance(prov: Provenance): string {
  const parts = [];
  parts.push(`Status: ${prov.status}`);
  parts.push(`Source: ${prov.source}`);
  if (prov.sourceUrl) parts.push(`URL: ${prov.sourceUrl}`);
  if (prov.sourceDate) parts.push(`Source date: ${prov.sourceDate}`);
  if (prov.value !== undefined) parts.push(`Value: ${prov.value} ${prov.unit ?? ""}`);
  if (prov.confidence) parts.push(`Confidence: ${prov.confidence}`);
  if (prov.method) parts.push(`Method: ${prov.method}`);
  return parts.join(" | ");
}