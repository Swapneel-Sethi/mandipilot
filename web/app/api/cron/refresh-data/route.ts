import { NextResponse } from "next/server";
import { buildRefreshSnapshot, saveSnapshotToBlob } from "../../../../lib/data-refresh";

export const dynamic = "force-dynamic";

export async function GET(request: Request): Promise<Response> {
  const authHeader = request.headers.get("authorization");
  const cronSecret = process.env.CRON_SECRET;

  if (!cronSecret) {
    return NextResponse.json({ error: "CRON_SECRET not configured" }, { status: 500 });
  }

  if (!authHeader || authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const apiKey = process.env.DATA_GOV_IN_API_KEY;

  try {
    const snapshot = await buildRefreshSnapshot(apiKey);
    await saveSnapshotToBlob(snapshot);

    return NextResponse.json({
      status: snapshot.overall_status,
      refreshed_at: snapshot.refreshed_at,
      refresh_log: snapshot.refresh_log,
      market_data: {
        status: snapshot.market_data.status,
        source_date: snapshot.market_data.source_date,
        retrieved_at: snapshot.market_data.retrieved_at,
        record_count: snapshot.market_data.records.length
      },
      logistics: {
        transport: {
          status: snapshot.logistics.transport.status,
          checked_at: snapshot.logistics.transport.checked_at
        },
        storage: {
          status: snapshot.logistics.storage.status,
          checked_at: snapshot.logistics.storage.checked_at
        },
        handling: {
          status: snapshot.logistics.handling.status,
          checked_at: snapshot.logistics.handling.checked_at
        },
        market_fee: {
          status: snapshot.logistics.market_fee.status,
          checked_at: snapshot.logistics.market_fee.checked_at
        }
      }
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Refresh failed" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request): Promise<Response> {
  return GET(request);
}