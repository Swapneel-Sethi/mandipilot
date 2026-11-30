import { NextResponse } from "next/server";
import { optimizeAllocation } from "../../../lib/optimizer";
import { Destination, Lot } from "../../../lib/types";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { lots: Lot[]; destinations: Destination[] };
    if (!Array.isArray(body.lots) || !Array.isArray(body.destinations)) {
      return NextResponse.json({ error: "lots and destinations are required." }, { status: 400 });
    }
    return NextResponse.json(optimizeAllocation(body.lots, body.destinations));
  } catch (error) {
    const message = error instanceof Error ? error.message : "Optimization failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
