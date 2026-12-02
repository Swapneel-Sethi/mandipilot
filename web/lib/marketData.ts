import rawSnapshot from "../data/ogd-agmarknet-onion-maharashtra.json";
import {
  Destination,
  Lot,
  Provenance,
  ProvenanceStatus,
  CostBreakdown
} from "./types";
import {
  buildCostBreakdown,
  DEFAULT_ORIGIN
} from "./logistics";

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
  refresh_info?: {
    overall_status: "SUCCESS" | "PARTIAL" | "FAILED";
    refreshed_at: string;
    refresh_log: Array<{
      source: string;
      status: "UPDATED" | "UNCHANGED" | "FAILED";
      source_date?: string;
      checked_at: string;
      message?: string;
    }>;
  };
};

const sab = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });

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

const CAPACITY_SOURCE: Provenance = {
  status: "USER_PROVIDED",
  source: "FPO planning capacity",
  detail: "Planning assumption entered for this run. Not a published mandi capacity."
};

export function buildMarketDestinations(snapshot: MarketDataSnapshot): Destination[] {
  const priceStatus: ProvenanceStatus = snapshot.status;
  const priceSource: Provenance = {
    status: priceStatus,
    source: "OGD / AGMARKNET",
    sourceUrl: snapshot.sourceUrl,
    sourceDate: snapshot.sourceDate,
    detail: `${snapshot.datasetTitle}. Latest available modal price for the listed variety and grade.`
  };

  const defaultCapacity = 6000;

  return snapshot.records.map((quote) => {
    const costBreakdown = buildCostBreakdown(
      DEFAULT_ORIGIN,
      quote.market,
      quote.district,
      quote.modal_price_kg,
      defaultCapacity
    );

    const farmer_net_per_kg = quote.modal_price_kg - costBreakdown.transport_per_kg - costBreakdown.storage_per_kg - costBreakdown.handling_per_kg;

    return {
      id: quote.id,
      name: quote.market,
      type: "Mandi" as const,
      location: `${quote.district} mandi`,
      price_per_kg: quote.modal_price_kg,
      capacity_kg: defaultCapacity,
      transport_per_kg: costBreakdown.transport_per_kg,
      storage_per_kg: costBreakdown.storage_per_kg,
      handling_per_kg: costBreakdown.handling_per_kg,
      market_fee_per_kg: costBreakdown.market_fee_per_kg,
      payment_days: 0,
      minimum_grade: "C",
      price_source: priceSource,
      capacity_source: CAPACITY_SOURCE,
      transport_source: costBreakdown.transport.provenance,
      storage_source: costBreakdown.storage.provenance,
      handling_source: costBreakdown.handling.provenance,
      market_fee_source: costBreakdown.market_fee.provenance,
      source_date: quote.source_date,
      distance_km: costBreakdown.transport.provenance.detail?.match(/Road distance (\d+) km/)?.[1] ? parseInt(costBreakdown.transport.provenance.detail.match(/Road distance (\d+) km/)?.[1] ?? "0") : 0,
      cost_breakdown: costBreakdown,
      net_realization_per_kg: farmer_net_per_kg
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
  WEB_BENCHMARK: "WEB BENCHMARK",
  RESEARCH_ESTIMATE: "RESEARCH ESTIMATE",
  DERIVED_ESTIMATE: "DERIVED ESTIMATE",
  DEMO_SYNTHETIC: "DEMO SYNTHETIC"
};

export const provenanceTone: Record<ProvenanceStatus, "success" | "neutral" | "accent" | "warning"> = {
  LIVE: "success",
  USER_PROVIDED: "accent",
  VERIFIED_STATIC: "neutral",
  WEB_BENCHMARK: "accent",
  RESEARCH_ESTIMATE: "warning",
  DERIVED_ESTIMATE: "accent",
  DEMO_SYNTHETIC: "warning"
};

export { formatSourceDate, formatQuantity } from "./logistics";