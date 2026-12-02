import { NextResponse } from "next/server";
import {
  getStaticMarketData,
  MarketRecord,
  normalizeMarketData
} from "../../../lib/marketData";
import { MarketDataSnapshot } from "../../../lib/marketData";
import { loadSnapshotFromBlob } from "../../../lib/data-refresh";

export const dynamic = "force-dynamic";

const resourceId = "9ef84268-d588-465a-a308-a864a43d0070";

async function fetchLiveSnapshot(apiKey: string): Promise<MarketDataSnapshot> {
  const collected: MarketRecord[] = [];
  let datasetUpdatedAt = "";
  let offset = 0;

  for (let page = 0; page < 5; page += 1) {
    const url = new URL(`https://api.data.gov.in/resource/${resourceId}`);
    url.searchParams.set("api-key", apiKey);
    url.searchParams.set("format", "json");
    url.searchParams.set("limit", "100");
    url.searchParams.set("offset", String(offset));
    url.searchParams.set("filters[state]", "Maharashtra");
    url.searchParams.set("filters[commodity]", "Onion");

    const response = await fetch(url, { cache: "no-store", headers: { accept: "application/json" } });
    if (!response.ok) throw new Error(`OGD responded with ${response.status}.`);
    const payload = (await response.json()) as { records?: MarketRecord[]; total?: number; updated_date?: string };
    const records = payload.records ?? [];
    collected.push(...records);
    datasetUpdatedAt = payload.updated_date ?? datasetUpdatedAt;
    if (records.length === 0 || collected.length >= (payload.total ?? 0)) break;
    offset += records.length;
  }

  const normalized = normalizeMarketData(collected);
  if (normalized.records.length === 0) throw new Error("OGD returned no usable onion records.");

  const sourceDate = normalized.records.reduce((latest, quote) => (quote.source_date > latest ? quote.source_date : latest), "");
  return {
    status: "LIVE",
    source: "Government of India OGD / AGMARKNET",
    datasetTitle: "Current Daily Price of Various Commodities from Various Markets (Mandi)",
    sourceUrl: "https://www.data.gov.in/resource/variety-wise-daily-market-prices-data-commodity",
    sourceDate,
    retrievedAt: new Date().toISOString().slice(0, 10),
    datasetUpdatedAt,
    records: normalized.records,
    excluded: normalized.excluded
  };
}

export async function GET() {
  const apiKey = process.env.DATA_GOV_IN_API_KEY;

  // First, try to serve from the refreshed snapshot
  const snapshot = await loadSnapshotFromBlob();
  if (snapshot) {
    return NextResponse.json({
      status: snapshot.market_data.status,
      source: snapshot.market_data.source,
      source_date: snapshot.market_data.source_date,
      retrieved_at: snapshot.market_data.retrieved_at,
      dataset_updated_at: snapshot.market_data.dataset_updated_at,
      datasetTitle: snapshot.market_data.source,
      sourceUrl: snapshot.market_data.source,
      records: snapshot.market_data.records,
      excluded: snapshot.market_data.excluded,
      refresh_info: {
        overall_status: snapshot.overall_status,
        refreshed_at: snapshot.refreshed_at,
        refresh_log: snapshot.refresh_log
      }
    });
  }

  // Fall back to live fetch if no snapshot exists
  if (!apiKey) {
    const staticSnapshot = getStaticMarketData();
    return NextResponse.json({ ...staticSnapshot, fallbackReason: "DATA_GOV_IN_API_KEY is not configured, so the verified downloaded government snapshot is used." });
  }

  try {
    return NextResponse.json(await fetchLiveSnapshot(apiKey));
  } catch (error) {
    const staticSnapshot = getStaticMarketData();
    const message = error instanceof Error ? error.message : "Live OGD request failed.";
    return NextResponse.json({ ...staticSnapshot, fallbackReason: `${message} The verified downloaded government snapshot is used instead.` });
  }
}