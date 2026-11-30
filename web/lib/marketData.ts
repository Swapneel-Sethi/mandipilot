import rawSnapshot from "../data/ogd-agmarknet-onion-maharashtra.json";
import { Destination, Lot, Provenance, ProvenanceStatus } from "./types";

export type MarketRecord = {
  state: string;
  district: string;
  market: string;
  commodity: string;
  variety: string;
  grade: string;
  arrival_date: string;
  min_price: number;
  max_price: number;
  modal_price: number;
};

export type MarketQuote = {
  id: string;
  market: string;
  district: string;
  variety: string;
  grade: string;
  modal_price_quintal: number;
  modal_price_kg: number;
  min_price_kg: number;
  max_price_kg: number;
  source_date: string;
};

export type ExcludedQuote = {
  market: string;
  variety: string;
  modal_price_quintal: number;
  reason: string;
};

export type MarketDataSnapshot = {
  status: "LIVE" | "VERIFIED_STATIC";
  source: string;
  datasetTitle: string;
  sourceUrl: string;
  sourceDate: string;
  retrievedAt: string;
  datasetUpdatedAt: string;
  records: MarketQuote[];
  excluded: ExcludedQuote[];
  fallbackReason?: string;
};

export const realModeAssumptions = {
  origin: "Nashik FPO",
  originLat: 19.9975,
  originLon: 73.7898,
  capacityKg: 6000,
  transportRatePerKm: 42,
  truckCapacityKg: 9000,
  storagePerKg: 0,
  minimumGrade: "C" as const,
  roadFactor: 1.28
};

const marketCoordinates: Record<string, { lat: number; lon: number }> = {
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

const districtCoordinates: Record<string, { lat: number; lon: number }> = {
  Ahilyanagar: { lat: 19.0952, lon: 74.7496 },
  "Chattrapati Sambhajinagar": { lat: 19.8762, lon: 75.3433 },
  Pune: { lat: 18.5204, lon: 73.8567 },
  Jalgaon: { lat: 21.0077, lon: 75.5626 },
  Satara: { lat: 17.6805, lon: 74.0183 },
  Solapur: { lat: 17.6599, lon: 75.9064 }
};

const sourceDateFormatter = new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short", year: "numeric" });
const sab = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });

export function formatSourceDate(isoDate: string): string {
  if (!isoDate) return "Not available";
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return sourceDateFormatter.format(parsed);
}

export function formatQuantity(value: number): string {
  return sab.format(value);
}

function round(value: number, digits: number): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

function slug(value: string): string {
  return value.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function toIsoDate(value: string): string {
  const parts = value.split("/");
  if (parts.length !== 3) return value;
  return `${parts[2]}-${parts[1]}-${parts[0]}`;
}

export function normalizeMarketData(records: MarketRecord[]): { records: MarketQuote[]; excluded: ExcludedQuote[] } {
  const excluded: ExcludedQuote[] = [];
  const quotes: MarketQuote[] = [];

  for (const record of records) {
    const plausible = Number.isFinite(record.modal_price) && record.modal_price >= 500 && record.modal_price <= 20000;
    if (!plausible) {
      excluded.push({
        market: record.market.trim(),
        variety: record.variety,
        modal_price_quintal: record.modal_price,
        reason: "Modal price is outside the plausible onion range of ₹5 to ₹200 per kg. Kept in the raw source snapshot for audit but excluded from optimization."
      });
      continue;
    }
    quotes.push({
      id: `ogd-${slug(record.market)}`,
      market: record.market.trim(),
      district: record.district,
      variety: record.variety,
      grade: record.grade,
      modal_price_quintal: record.modal_price,
      modal_price_kg: round(record.modal_price / 100, 2),
      min_price_kg: round(record.min_price / 100, 2),
      max_price_kg: round(record.max_price / 100, 2),
      source_date: toIsoDate(record.arrival_date)
    });
  }

  quotes.sort((a, b) => b.modal_price_kg - a.modal_price_kg);
  const seen = new Set<string>();
  const unique = quotes.filter((quote) => {
    if (seen.has(quote.id)) return false;
    seen.add(quote.id);
    return true;
  });

  return { records: unique, excluded };
}

export function getStaticMarketData(): MarketDataSnapshot {
  const normalized = normalizeMarketData(rawSnapshot.records as MarketRecord[]);
  const sourceDate = normalized.records.reduce((latest, quote) => (quote.source_date > latest ? quote.source_date : latest), "");
  return {
    status: "VERIFIED_STATIC",
    source: rawSnapshot.source,
    datasetTitle: rawSnapshot.datasetTitle,
    sourceUrl: rawSnapshot.sourceUrl,
    sourceDate,
    retrievedAt: rawSnapshot.retrievedAt,
    datasetUpdatedAt: rawSnapshot.datasetUpdatedAt,
    records: normalized.records,
    excluded: normalized.excluded
  };
}

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (value: number) => (value * Math.PI) / 180;
  const radius = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * radius * Math.asin(Math.sqrt(a));
}

function roadDistanceKm(quote: MarketQuote): number {
  const point = marketCoordinates[quote.market.toLowerCase()] ?? districtCoordinates[quote.district];
  if (!point) return 0;
  const direct = haversineKm(realModeAssumptions.originLat, realModeAssumptions.originLon, point.lat, point.lon);
  return Math.max(5, Math.round((direct * realModeAssumptions.roadFactor) / 5) * 5);
}

export function buildMarketDestinations(snapshot: MarketDataSnapshot): Destination[] {
  const priceStatus: ProvenanceStatus = snapshot.status;
  const priceSource: Provenance = {
    status: priceStatus,
    source: "OGD / AGMARKNET",
    detail: `${snapshot.datasetTitle}. Latest available modal price for the listed variety and grade.`
  };
  const capacitySource: Provenance = {
    status: "USER_PROVIDED",
    source: "FPO planning capacity",
    detail: "Planning assumption entered for this run. Not a published mandi capacity."
  };
  const transportSource: Provenance = {
    status: "USER_PROVIDED",
    source: "FPO transport assumption",
    detail: `₹${realModeAssumptions.transportRatePerKm} per km for a ${sab.format(realModeAssumptions.truckCapacityKg)} kg truck. Distance is a road estimate from Nashik FPO.`
  };
  const storageSource: Provenance = {
    status: "USER_PROVIDED",
    source: "FPO storage assumption",
    detail: "Storage is set to zero unless the FPO enters a charge. The optimizer works with zero storage."
  };

  return snapshot.records.map((quote) => {
    const distance = roadDistanceKm(quote);
    const transport = distance > 0
      ? round((distance * realModeAssumptions.transportRatePerKm) / realModeAssumptions.truckCapacityKg, 2)
      : 0;
    return {
      id: quote.id,
      name: quote.market,
      type: "Mandi" as const,
      location: `${quote.district} mandi`,
      price_per_kg: quote.modal_price_kg,
      capacity_kg: realModeAssumptions.capacityKg,
      transport_per_kg: transport,
      storage_per_kg: realModeAssumptions.storagePerKg,
      payment_days: 0,
      minimum_grade: realModeAssumptions.minimumGrade,
      price_source: priceSource,
      capacity_source: capacitySource,
      transport_source: transportSource,
      storage_source: storageSource,
      source_date: quote.source_date,
      distance_km: distance
    };
  });
}

export function adaptLotsToDestinations(lots: Lot[], destinations: Destination[]): Lot[] {
  if (destinations.length === 0) return lots;
  const known = new Set(destinations.map((destination) => destination.id));
  const nearest = [...destinations].sort((a, b) => a.distance_km - b.distance_km)[0];
  return lots.map((lot) => (known.has(lot.current_destination_id) ? lot : { ...lot, current_destination_id: nearest.id }));
}

export const provenanceLabel: Record<ProvenanceStatus, string> = {
  LIVE: "LIVE",
  USER_PROVIDED: "USER PROVIDED",
  VERIFIED_STATIC: "VERIFIED STATIC",
  DEMO_SYNTHETIC: "DEMO SYNTHETIC"
};

export const provenanceTone: Record<ProvenanceStatus, "success" | "neutral" | "accent" | "warning"> = {
  LIVE: "success",
  USER_PROVIDED: "accent",
  VERIFIED_STATIC: "neutral",
  DEMO_SYNTHETIC: "warning"
};
