"use client";

import { ChangeEvent, ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { demoDestinations, demoLots } from "../lib/demoData";
import { buildAllocationCsv, parseLotsCsv } from "../lib/csv";
import { optimizeAllocation } from "../lib/optimizer";
import {
  adaptLotsToDestinations,
  buildMarketDestinations,
  formatSourceDate,
  formatQuantity,
  getStaticMarketData,
  MarketDataSnapshot,
  provenanceLabel,
  provenanceTone
} from "../lib/marketData";
import { Destination, Lot, OptimizationResult, Provenance } from "../lib/types";

const tabs = ["Overview", "Lots", "Markets", "Optimizer", "Allocation", "Audit"] as const;
type Tab = (typeof tabs)[number];
type Mode = "real" | "demo";

type ViewState = {
  lots: Lot[];
  destinations: Destination[];
  result: OptimizationResult | null;
  inventorySource: Provenance;
};

const initialMarketData = getStaticMarketData();
const initialDestinations = buildMarketDestinations(initialMarketData);
const initialLots = adaptLotsToDestinations(demoLots, initialDestinations);

const demoInventory: Provenance = {
  status: "DEMO_SYNTHETIC",
  source: "Seeded demo lots",
  detail: "Synthetic farmer names, quantities and origins for deterministic testing only."
};

const userInventory: Provenance = {
  status: "USER_PROVIDED",
  source: "CSV upload",
  detail: "Farmer lots supplied by the FPO through farmer_lots.csv."
};

const money = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
const number = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });
const decimals = new Intl.NumberFormat("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const timestamp = new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true });
const formatTimestamp = (date: Date) => timestamp.format(date).replace(/\b(am|pm)\b/i, (value) => value.toUpperCase());

function Icon({ name }: { name: string }) {
  const paths: Record<string, string> = {
    grid: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z",
    box: "M4 6.5 12 3l8 3.5v11L12 21l-8-3.5zM4 6.5 12 10l8-3.5M12 10v11",
    market: "M4 20V8l8-5 8 5v12M7 20v-6h10v6M4 10h16",
    optimize: "M5 18 9 14l3 3 7-9M15 8h4v4",
    allocation: "M4 6h16M4 12h16M4 18h10",
    audit: "M7 3h10v4H7zM5 7h14v14H5zM8 11h8M8 15h6M8 19h4",
    upload: "M12 16V4m0 0 5 5m-5-5L7 9M5 20h14",
    download: "M12 4v12m0 0 5-5m-5 5-5-5M5 20h14",
    chevron: "M8 10l4 4 4-4",
    arrow: "M5 12h14m-6-6 6 6-6 6",
    check: "M5 12l4 4L19 6",
    spark: "M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z",
    filter: "M4 6h16M7 12h10M10 18h4",
    eye: "M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8zM12 12c-2.2 0-4-1.8-4-4s1.8-4 4-4 4 1.8 4 4-1.8 4-4 4z",
    target: "M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10 10-4.5 10-10S17.5 2 12 2zM12 6v6l4 2"
  };
  return (
    <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d={paths[name] ?? paths.grid} />
    </svg>
  );
}

function Badge({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "success" | "warning" | "accent" }) {
  return <span className={`badge ${tone}`}>{children}</span>;
}

function ProvenanceBadge({ provenance }: { provenance: Provenance }) {
  return <Badge tone={provenanceTone[provenance.status]}>{provenanceLabel[provenance.status]}</Badge>;
}

function Metric({ label, value, detail, tone }: { label: string; value: string; detail: string; tone?: "positive" | "neutral" | "accent" }) {
  return (
    <div className="metric-card">
      <div className="metric-label">{label}</div>
      <div className={`metric-value ${tone ?? ""}`}>{value}</div>
      <div className="metric-detail">{detail}</div>
    </div>
  );
}

function SectionHeader({ eyebrow, title, description, action }: { eyebrow: string; title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="section-head">
      <div>
        <div className="eyebrow">{eyebrow}</div>
        <h2>{title}</h2>
        {description && <p>{description}</p>}
      </div>
      {action}
    </div>
  );
}

export default function Home() {
  const [tab, setTab] = useState<Tab>("Overview");
  const [mode, setMode] = useState<Mode>("real");
  const [marketData, setMarketData] = useState<MarketDataSnapshot>(initialMarketData);
  const [state, setState] = useState<ViewState>({ lots: initialLots, destinations: initialDestinations, result: null, inventorySource: demoInventory });
  const [running, setRunning] = useState(false);
  const [selectedLot, setSelectedLot] = useState<string | null>(null);
  const [selectedAllocation, setSelectedAllocation] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [lastOptimizedAt, setLastOptimizedAt] = useState<Date | null>(null);
  const modeRef = useRef<Mode>("real");

  useEffect(() => {
    let cancelled = false;
    fetch("/api/market-data", { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error("Market data unavailable"))))
      .then((data: MarketDataSnapshot) => {
        if (cancelled) return;
        setMarketData(data);
        if (modeRef.current !== "real") return;
        const destinations = buildMarketDestinations(data);
        setState((current) => ({ ...current, destinations, lots: adaptLotsToDestinations(current.lots, destinations), result: null }));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  function changeMode(next: Mode) {
    modeRef.current = next;
    setMode(next);
  }

  const totalInventory = useMemo(() => state.lots.reduce((sum, lot) => sum + lot.quantity_kg, 0), [state.lots]);
  const currentValue = useMemo(() => state.lots.reduce((sum, lot) => {
    const destination = state.destinations.find((item) => item.id === lot.current_destination_id);
    const handling = destination?.handling_per_kg ?? 0;
    return sum + (destination ? lot.quantity_kg * (destination.price_per_kg - destination.transport_per_kg - destination.storage_per_kg - handling) : 0);
  }, 0), [state.lots, state.destinations]);

  async function runOptimization() {
    setRunning(true);
    try {
      const response = await fetch("/api/optimize", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ lots: state.lots, destinations: state.destinations })
      });
      const result = await response.json() as OptimizationResult;
      setState((current) => ({ ...current, result }));
      setLastOptimizedAt(new Date());
      setTab("Optimizer");
      setToast("Optimization complete");
    } catch {
      const result = optimizeAllocation(state.lots, state.destinations);
      setState((current) => ({ ...current, result }));
      setLastOptimizedAt(new Date());
      setTab("Optimizer");
      setToast("Optimization completed locally");
    } finally {
      setRunning(false);
      window.setTimeout(() => setToast(null), 2400);
    }
  }

  function loadDemo() {
    changeMode("demo");
    setState({ lots: demoLots, destinations: demoDestinations, result: null, inventorySource: demoInventory });
    setSelectedLot(null);
    setTab("Overview");
    setToast("Demo scenario loaded");
    window.setTimeout(() => setToast(null), 1800);
  }

  function useRealMarket() {
    changeMode("real");
    const destinations = buildMarketDestinations(marketData);
    setState((current) => ({ ...current, destinations, lots: adaptLotsToDestinations(current.lots, destinations), result: null }));
    setTab("Markets");
    setToast("Real market data active");
    window.setTimeout(() => setToast(null), 1800);
  }

  async function importLots(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      const parsed = parseLotsCsv(await file.text());
      setState((current) => ({ ...current, lots: adaptLotsToDestinations(parsed, current.destinations), result: null, inventorySource: userInventory }));
      setToast(`${parsed.length} lots imported`);
    } catch (error) {
      setToast(error instanceof Error ? error.message : "Import failed");
    }
    window.setTimeout(() => setToast(null), 2800);
  }

  function exportAllocation() {
    if (!state.result) return;
    const csv = buildAllocationCsv(state.result.allocations);
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "mandipilot-optimized-allocation.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark"><img src="/logo.png" alt="MandiPilot" /></div>
          <div>
            <div className="brand-name">MandiPilot</div>
            <div className="brand-sub">Decision engine</div>
          </div>
        </div>

        <div className="workspace">
          <span className="workspace-dot" /> Nashik FPO Demo
          <Icon name="chevron" />
        </div>

        <nav className="nav">
          <div className="nav-group">
            <div className="nav-label">Workspace</div>
            {tabs.map((item) => (
              <button key={item} className={`nav-item ${tab === item ? "active" : ""}`} onClick={() => setTab(item)}>
                <Icon name={item === "Overview" ? "grid" : item === "Lots" ? "box" : item === "Markets" ? "market" : item === "Optimizer" ? "optimize" : item === "Allocation" ? "allocation" : "audit"} />
                <span>{item}</span>
              </button>
            ))}
          </div>
        </nav>

        <div className="sidebar-footer">
          <div className="data-status"><span className={`status-dot ${mode === "demo" ? "warning" : ""}`} /> {mode === "demo" ? "Demo data loaded" : marketData.status === "LIVE" ? "Live government data" : "Verified government snapshot"}</div>
          <div className="source-note">{mode === "demo" ? "Synthetic local inputs for deterministic testing." : `OGD / AGMARKNET · Source date ${formatSourceDate(marketData.sourceDate)}`}</div>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div>
            <div className="topbar-title">Market allocation</div>
            <div className="topbar-meta">Nashik FPO · Onion · {state.lots.length} lots · {mode === "demo" ? "Demo mode" : "Real market mode"}</div>
          </div>
          <div className="topbar-actions">
            <label className="button secondary">
              <Icon name="upload" /> Import lots
              <input hidden type="file" accept=".csv,text/csv" onChange={importLots} />
            </label>
            <button className="button secondary" onClick={loadDemo}>Load demo</button>
            <button className="button primary" onClick={runOptimization} disabled={running}>
              <img src="/truck.png" alt="Optimize" className="button-icon" /> {running ? "Optimizing" : "Optimize"}
            </button>
          </div>
        </header>

        <div className="content">
          <div className="context-row">
            <Badge tone={mode === "demo" ? "warning" : "accent"}>{mode === "demo" ? "DEMO MODE" : "REAL MARKET MODE"}</Badge>
            <span className="muted">{mode === "demo" ? "Synthetic values used for deterministic testing only." : `Government market data loaded from OGD / AGMARKNET · Source date ${formatSourceDate(marketData.sourceDate)}`}</span>
            {mode === "demo" && <button className="button secondary" onClick={useRealMarket}>Use real market data</button>}
          </div>

          {tab === "Overview" && <Overview state={state} totalInventory={totalInventory} currentValue={currentValue} onOptimize={runOptimization} running={running} />}
          {tab === "Lots" && <LotsView lots={state.lots} onSelect={setSelectedLot} selected={selectedLot} inventorySource={state.inventorySource} />}
          {tab === "Markets" && <MarketsView destinations={state.destinations} marketData={marketData} mode={mode} />}
          {tab === "Optimizer" && <OptimizerView result={state.result} lots={state.lots} destinations={state.destinations} running={running} onOptimize={runOptimization} mode={mode} marketData={marketData} />}
          {tab === "Allocation" && <AllocationView result={state.result} destinations={state.destinations} onExport={exportAllocation} onSelect={setSelectedAllocation} selected={selectedAllocation} />}
          {tab === "Audit" && <AuditView result={state.result} lots={state.lots} destinations={state.destinations} lastOptimizedAt={lastOptimizedAt} mode={mode} marketData={marketData} inventorySource={state.inventorySource} />}
        </div>

        {toast && <div className="toast"><span className="toast-dot" /><span>{toast}</span></div>}
      </main>
    </div>
  );
}

function Overview({ state, totalInventory, currentValue, onOptimize, running }: { state: ViewState; totalInventory: number; currentValue: number; onOptimize: () => void; running: boolean }) {
  const result = state.result;
  return (
    <div className="page-stack">
      <SectionHeader eyebrow="Overview" title="Turn market noise into a selling decision." description="MandiPilot compares market prices, lot constraints and destination economics to maximize total net realization." />

      <div className="metric-grid">
        <Metric label="Total inventory" value={`${number.format(totalInventory)} kg`} detail={`${state.lots.length} farmer lots`} />
        <Metric label="Current realization" value={money.format(currentValue)} detail="Current manual allocation" />
        <Metric label="Optimized realization" value={result ? money.format(result.optimized_value) : "Not run"} detail={result ? `+${result.uplift_percent.toFixed(1)}% vs current` : "Run the engine to compare"} tone="accent" />
        <Metric label="Potential uplift" value={result ? `+${money.format(result.uplift_value)}` : "Awaiting run"} detail={result ? `${result.unresolved_quantity_kg.toFixed(0)} kg unresolved` : "No allocation decision yet"} tone="positive" />
      </div>

      <div className="two-col">
        <section className="panel-card">
          <SectionHeader eyebrow="Decision engine" title="What changes when you optimize?" />
          <div className="flow">
            <FlowStep index="01" title="Aggregate lots" body="Treat the FPO inventory as one constrained supply pool instead of isolated farmer decisions." />
            <FlowStep index="02" title="Score destinations" body="Calculate net value after sale price, transport and storage costs." />
            <FlowStep index="03" title="Respect constraints" body="Reject destinations that cannot take a lot because of capacity or grade requirements." />
            <FlowStep index="04" title="Allocate" body="Send each available kilogram to the highest net value feasible destination." />
          </div>
        </section>

        <section className="panel-card">
          <SectionHeader eyebrow="Decision surface" title="Current vs optimized" />
          {result ? <Comparison result={result} /> : <div className="empty-state"><div className="empty-icon"><img src="/truck.png" alt="Optimize" className="empty-icon-img" /></div><h3>Run the optimizer</h3><p>The seeded scenario is ready. Run the optimizer from the topbar to compare the current allocation with the optimized plan.</p></div>}
        </section>
      </div>

      <section className="panel-card">
        <SectionHeader eyebrow="System model" title="Why this is a decision engine, not a price dashboard" />
        <div className="reason-grid">
          <Reason title="Current price is not net price" body="A higher headline price can lose after transport and storage." />
          <Reason title="Capacity changes the answer" body="The best buyer may not have room for every lot." />
          <Reason title="Quality changes feasibility" body="Grade requirements can remove apparently attractive destinations." />
          <Reason title="Explainability is built in" body="Every allocation carries the inputs and reason used by the engine." />
        </div>
      </section>
    </div>
  );
}

function FlowStep({ index, title, body }: { index: string; title: string; body: string }) {
  return <div className="flow-step"><div className="flow-index">{index}</div><div><div className="flow-title">{title}</div><div className="flow-body">{body}</div></div></div>;
}

function Reason({ title, body }: { title: string; body: string }) {
  return <div className="reason"><div className="reason-title">{title}</div><div className="reason-body">{body}</div></div>;
}

function Comparison({ result }: { result: OptimizationResult }) {
  const max = Math.max(result.baseline_value, result.optimized_value);
  const baselineWidth = (result.baseline_value / max) * 100;
  const optimizedWidth = (result.optimized_value / max) * 100;
  return <div className="comparison"><div className="compare-row"><div className="compare-label">Current plan</div><div className="compare-track"><div className="compare-fill baseline" style={{ width: `${baselineWidth}%` }} /></div><div className="compare-value">{money.format(result.baseline_value)}</div></div><div className="compare-row"><div className="compare-label">MandiPilot</div><div className="compare-track"><div className="compare-fill optimized" style={{ width: `${optimizedWidth}%` }} /></div><div className="compare-value strong">{money.format(result.optimized_value)}</div></div><div className="compare-highlight"><span className="big-number">+{money.format(result.uplift_value)}</span><span>additional net realization in this scenario</span></div></div>;
}

function LotsView({ lots, onSelect, selected, inventorySource }: { lots: Lot[]; onSelect: (id: string) => void; selected: string | null; inventorySource: Provenance }) {
  return <div className="page-stack"><SectionHeader eyebrow="Inventory" title="Farmer lots" description={`Every lot becomes a structured decision unit. Inventory source: ${provenanceLabel[inventorySource.status]}. Import a CSV or use the seeded scenario.`} /><section className="panel-card"><div className="table-wrap"><table><thead><tr><th>Lot</th><th>Farmer</th><th>Crop</th><th>Qty</th><th>Grade</th><th>Origin</th><th>Current destination</th></tr></thead><tbody>{lots.map((lot) => <tr key={lot.lot_id} className={selected === lot.lot_id ? "selected-row" : ""} onClick={() => onSelect(lot.lot_id)}><td className="mono">{lot.lot_id}</td><td>{lot.farmer_name}</td><td>{lot.crop}</td><td>{number.format(lot.quantity_kg)} kg</td><td><Badge tone={lot.grade === "A" ? "success" : "neutral"}>Grade {lot.grade}</Badge></td><td>{lot.origin}</td><td>{lot.current_destination_id}</td></tr>)}</tbody></table></div></section>{selected && <SelectedLot lots={lots} id={selected} />}</div>;
}

function SelectedLot({ lots, id }: { lots: Lot[]; id: string }) {
  const lot = lots.find((item) => item.lot_id === id);
  if (!lot) return null;
  return <section className="panel-card detail-card"><SectionHeader eyebrow="Selected lot" title={lot.lot_id} description={`${lot.farmer_name} · ${number.format(lot.quantity_kg)} kg · Grade ${lot.grade}`} /><div className="detail-grid"><Detail label="Crop" value={lot.crop} /><Detail label="Origin" value={lot.origin} /><Detail label="Current plan" value={lot.current_destination_id} /><Detail label="Quality" value={`Grade ${lot.grade}`} /></div></section>;
}

function MarketsView({ destinations, marketData, mode }: { destinations: Destination[]; marketData: MarketDataSnapshot; mode: Mode }) {
  return <div className="page-stack"><SectionHeader eyebrow="Market inputs" title="Markets and buyers" description="Each destination carries the constraints the optimizer must respect." action={mode === "demo" && <button className="button secondary" onClick={() => {}} disabled />} /><section className="panel-card"><div className="table-wrap"><table><thead><tr><th>Destination</th><th>Type</th><th>Price</th><th>Capacity</th><th>Transport</th><th>Storage</th><th>Handling</th><th>Market fee</th><th>Net / kg</th><th>Price status</th><th>Capacity status</th><th>Transport status</th><th>Storage status</th><th>Handling status</th><th>Market fee status</th></tr></thead><tbody>{destinations.map((destination) => <tr key={destination.id}><td><div className="primary-cell">{destination.name}</div><div className="sub-cell">{destination.location}</div></td><td><Badge>{destination.type}</Badge></td><td className="money">₹{destination.price_per_kg.toFixed(2)}</td><td>{number.format(destination.capacity_kg)} kg</td><td>₹{destination.transport_per_kg.toFixed(2)}</td><td>₹{destination.storage_per_kg.toFixed(2)}</td><td>₹{(destination.handling_per_kg ?? 0).toFixed(2)}</td><td>₹{(destination.market_fee_per_kg ?? 0).toFixed(2)}</td><td className="money strong">₹{(destination.net_realization_per_kg ?? (destination.price_per_kg - destination.transport_per_kg - destination.storage_per_kg - (destination.handling_per_kg ?? 0))).toFixed(2)}</td><td><ProvenanceBadge provenance={destination.price_source} /></td><td><ProvenanceBadge provenance={destination.capacity_source} /></td><td><ProvenanceBadge provenance={destination.transport_source} /></td><td><ProvenanceBadge provenance={destination.storage_source} /></td><td><ProvenanceBadge provenance={destination.handling_source ?? {status: "DEMO_SYNTHETIC" as const, source: "N/A", detail: "Not available"}} /></td><td><ProvenanceBadge provenance={destination.market_fee_source ?? {status: "DEMO_SYNTHETIC" as const, source: "N/A", detail: "Not available"}} /></td></tr>)}</tbody></table></div><div className="source-banner"><div><div className="eyebrow">Data source status</div><div className="source-title">{mode === "demo" ? "Seeded demo snapshot" : `${marketData.source} · ${marketData.datasetTitle}`}</div><div className="source-copy">{mode === "demo" ? "These values are synthetic local inputs. Before judging, replace them with a dated Open Government Data export or another verified market source." : `Source date: ${formatSourceDate(marketData.sourceDate)}. Retrieved: ${formatSourceDate(marketData.retrievedAt)}. ${marketData.fallbackReason ?? "Verified government market snapshot from OGD / AGMARKNET."}`}</div></div><Badge tone={marketData.status === "LIVE" ? "success" : "neutral"}>{marketData.status}</Badge></div></section></div>;
}

function OptimizerView({ result, lots, destinations, running, onOptimize, mode, marketData }: { result: OptimizationResult | null; lots: Lot[]; destinations: Destination[]; running: boolean; onOptimize: () => void; mode: Mode; marketData: MarketDataSnapshot }) {
  if (!result) {
    return (
      <div className="page-stack">
        <SectionHeader eyebrow="Optimizer" title="Allocation engine" description="Capacity constrained optimization with deterministic net value scoring." action={<button className="button primary" onClick={onOptimize} disabled={running}><Icon name="spark" /> {running ? "Running" : "Run optimizer"}</button>} />
        <div className="panel-card empty-state tall">
          <div className="empty-icon"><Icon name="optimize" /></div>
          <h3>No decision run yet</h3>
          <p>Run the optimizer to turn {lots.length} lots into an explainable allocation.</p>
        </div>
      </div>
    );
  }

  const totalInventory = lots.reduce((sum, lot) => sum + lot.quantity_kg, 0);
  const allocatedQty = Object.values(result.destination_load).reduce((sum, v) => sum + v, 0);
  const unresolvedQty = result.unresolved_quantity_kg;

  // Destination level summary for compact table
  type DestinationSummary = {
    destination_id: string;
    destination_name: string;
    destination_location: string;
    quantity_kg: number;
    net_per_kg: number;
    net_value: number;
    reason: string;
  };

  const destinationSummary = Object.entries(result.destination_load).map(([destId, qty]): DestinationSummary | null => {
    const dest = destinations.find(d => d.id === destId);
    if (!dest) return null;
    const destAllocations = result.allocations.filter(a => a.destination_id === destId);
    const totalNetValue = destAllocations.reduce((sum, a) => sum + a.net_value, 0);
    const avgNetPerKg = qty > 0 ? totalNetValue / qty : 0;
    const topReason = destAllocations[0]?.reason || "";
    return {
      destination_id: destId,
      destination_name: dest.name,
      destination_location: dest.location,
      quantity_kg: qty,
      net_per_kg: avgNetPerKg,
      net_value: totalNetValue,
      reason: topReason
    };
  }).filter((d): d is DestinationSummary => d !== null).sort((a, b) => (b?.net_value ?? 0) - (a?.net_value ?? 0));

  // Constraints summary
  const constraints = [
    { label: "Destination capacity", detail: `${destinations.length} destinations, ${number.format(destinations.reduce((sum, d) => sum + d.capacity_kg, 0))} kg total` },
    { label: "Lot grade requirements", detail: `Grades A, B, C enforced against destination minimums` },
    { label: "Sale price", detail: `OGD / AGMARKNET modal prices per destination` },
    { label: "Transport cost", detail: `Commercial benchmark (Raaho) x derived road distance` },
    { label: "Storage cost", detail: `CFS Ambad Nashik tariff (₹1.86/kg/month)` },
    { label: "Farmer borne handling", detail: `Research estimate (₹19.84/qtl loading + ₹8.53/qtl weighing + ₹9.50/qtl hamali)` },
    { label: "Market fee treatment", detail: `Buyer-borne (APMC ₹1/₹100 + supervision ₹0.05/₹100)` }
  ];

  // Why these destinations won - top destinations by net value
  const topDestinations = destinationSummary.slice(0, 3);

  return (
    <div className="page-stack">
      <SectionHeader eyebrow="Optimizer" title="Allocation engine" description="Capacity constrained optimization with deterministic net value scoring." action={<button className="button primary" onClick={onOptimize} disabled={running}><Icon name="spark" /> {running ? "Running" : "Run optimizer"}</button>} />

      <div className="metric-grid">
        <Metric label="Optimized value" value={money.format(result.optimized_value)} detail={`${result.uplift_percent.toFixed(1)}% above current`} tone="accent" />
        <Metric label="Uplift" value={`+${money.format(result.uplift_value)}`} detail="Additional net realization" tone="positive" />
        <Metric label="Transport change" value={`${result.transport_saving_percent.toFixed(1)}%`} detail="Relative to current plan" />
        <Metric label="Unresolved" value={`${number.format(result.unresolved_quantity_kg)} kg`} detail="Capacity or quality conflict" />
      </div>

      <section className="panel-card">
        <SectionHeader eyebrow="Decision summary" title="What the engine decided" />
        <p>{number.format(totalInventory)} kg evaluated across {destinations.length} destinations.</p>
        <p>Allocation maximized modeled farmer net realization while respecting destination capacity and grade constraints.</p>
        <p>{number.format(allocatedQty)} kg allocated. {number.format(unresolvedQty)} kg unresolved.</p>
      </section>

      <section className="panel-card">
        <SectionHeader eyebrow="Constraints considered" title="What the engine respected" />
        <div className="constraint-grid">
          {constraints.map((c, i) => (
            <div key={i} className="constraint-item">
              <div className="constraint-label">{c.label}</div>
              <div className="constraint-detail">{c.detail}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="panel-card">
        <SectionHeader eyebrow="Why these destinations won" title="Highest impact allocations" />
        <div className="winner-grid">
          {topDestinations.map((d, i) => (
            <div key={d.destination_id} className="winner-card">
              <div className="winner-rank">{i + 1}</div>
              <div className="winner-name">{d.destination_name}</div>
              <div className="winner-location">{d.destination_location}</div>
              <div className="winner-qty">{number.format(d.quantity_kg)} kg</div>
              <div className="winner-net">₹{decimals.format(d.net_per_kg)} / kg</div>
              <div className="winner-reason">{d.reason}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="panel-card">
        <SectionHeader eyebrow="Destination summary" title="Allocation by destination" />
        <DestinationSummaryTable destinations={destinationSummary} />
      </section>

      <section className="panel-card">
        <SectionHeader eyebrow="Run context" title="Data provenance for this optimization" />
        <div className="detail-grid">
          <Detail label="Mode" value={mode === "demo" ? "DEMO MODE" : "REAL MARKET MODE"} />
          <Detail label="Market source" value={marketData.source} />
          <Detail label="Market source date" value={formatSourceDate(marketData.sourceDate)} />
          <Detail label="Market data status" value={marketData.status} />
          <Detail label="Destinations" value={String(destinations.length)} />
          <Detail label="Total capacity" value={`${number.format(destinations.reduce((sum, d) => sum + d.capacity_kg, 0))} kg`} />
          <Detail label="Cost model" value={mode === "demo" ? "Demo synthetic" : "Verified market data + researched logistics benchmarks + explicit derived assumptions"} />
        </div>
      </section>

      <section className="panel-card">
        <SectionHeader eyebrow="Cost model details" title="Researched logistics benchmarks (real mode)" />
        <div className="detail-grid">
          <Detail label="Transport benchmark" value="WEB BENCHMARK" detail="Raaho platform: observed range Rs.41-51/km for 7-9t trucks, midpoint Rs.46/km used | Source: https://raaho.in/rates | Date: 30 Nov 2026 | Confidence: MEDIUM | Note: Indicative commercial benchmark, not a guaranteed lane quote" />
          <Detail label="Storage benchmark" value="VERIFIED STATIC" detail="Punjab & Sind Bank Warehousing CFS Ambad Nashik: Rs.1.86/kg/month + insurance Rs.0.05/Rs.100/month | Date: Apr 2025 | Confidence: HIGH" />
          <Detail label="Farmer marketing handling" value="RESEARCH ESTIMATE" detail="Loading/unloading Rs.19.84/qtl + weighing Rs.8.53/qtl + hamali Rs.9.50/qtl | Published study: Production and marketing of summer onion in Bhandara district | Source: https://www.scinovex.com/articles/W4413023223 | Date: 2025 | Location: Bhandara, Maharashtra | Confidence: MEDIUM | Note: Research estimate, not an official Nashik tariff" />
          <Detail label="CFS warehouse handling" value="VERIFIED STATIC" detail="CWC CFS Ambad Nashik revised tariff FY 2026-27: Rs.2.39/kg handling (loading/unloading, stacking, weighing, documentation) | Source: https://cewacor.nic.in/Docs/REVISEDstorageTARIFFFY2627.pdf | Date: Apr 2026 | Location: Nashik | Confidence: HIGH | Note: Applies only when CFS/warehouse storage is selected. Does not automatically subtract from farmer realization." />
          <Detail label="Charge treatment" value="VERIFIED STATIC" detail="Farmer bears hamali/weighing; adati not recoverable from farmer | Maharashtra Marketing Directorate FAQ: https://mahapanan.maharashtra.gov.in/1106/FAQ | Date: 2024 | Confidence: HIGH" />
          <Detail label="Market fee" value="VERIFIED STATIC" detail="APMC market fee Rs.1/Rs.100 + supervision Rs.0.05/Rs.100 | Maharashtra Marketing Directorate: https://mahapanan.maharashtra.gov.in/1052/1018/Agricultural-Produce-Market-Committee---Overview | Typically buyer-borne | Confidence: MEDIUM" />
          <Detail label="Road distance" value="DERIVED ESTIMATE" detail="Haversine straight-line distance x 1.28 road factor | Derived road distance estimate | Confidence: MEDIUM" />
        </div>
      </section>
    </div>
  );
}

function AllocationView({ result, destinations, onExport, onSelect, selected }: { result: OptimizationResult | null; destinations: Destination[]; onExport: () => void; onSelect: (id: string) => void; selected: string | null }) {
  if (!result) {
    return (
      <div className="page-stack">
        <SectionHeader eyebrow="Allocation ledger" title="Recommended destinations" description="Row level selling instructions generated from the optimization run." action={<button className="button primary" onClick={onExport} disabled={!result}><Icon name="download" /> Export CSV</button>} />
        <div className="panel-card empty-state tall">
          <div className="empty-icon"><Icon name="allocation" /></div>
          <h3>Allocation appears here after optimization</h3>
          <p>Run the optimizer to generate the recommendation ledger.</p>
        </div>
      </div>
    );
  }

  const totalInventory = result.allocations.reduce((sum, a) => sum + a.quantity_kg, 0);
  const allocatedInventory = Object.values(result.destination_load).reduce((sum, v) => sum + v, 0);
  const destinationCount = Object.keys(result.destination_load).length;
  const unresolvedInventory = result.unresolved_quantity_kg;

  return (
    <div className="page-stack">
      <SectionHeader eyebrow="Allocation ledger" title="Recommended destinations" description="Row level selling instructions generated from the optimization run." action={<button className="button primary" onClick={onExport} disabled={!result}><Icon name="download" /> Export CSV</button>} />

      <div className="metric-grid compact">
        <Metric label="Total inventory" value={`${number.format(totalInventory)} kg`} detail={`${result.allocations.length} farmer lots`} />
        <Metric label="Allocated inventory" value={`${number.format(allocatedInventory)} kg`} detail={`${destinationCount} destinations`} />
        <Metric label="Unresolved inventory" value={`${number.format(result.unresolved_quantity_kg)} kg`} detail="Capacity or quality conflict" />
      </div>

      <section className="panel-card">
        <AllocationTable result={result} destinations={destinations} onSelect={onSelect} selected={selected} />
      </section>

      {selected && <AllocationDetail result={result} destinations={destinations} selectedId={selected} />}
    </div>
  );
}

function DestinationSummaryTable({ destinations }: { destinations: { destination_id: string; destination_name: string; destination_location: string; quantity_kg: number; net_per_kg: number; net_value: number; reason: string }[] }) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Destination</th>
            <th>Location</th>
            <th>Allocated</th>
            <th>Net / kg</th>
            <th>Net value</th>
            <th>Primary reason</th>
          </tr>
        </thead>
        <tbody>
          {destinations.map((d) => (
            <tr key={d.destination_id}>
              <td className="primary-cell">{d.destination_name}</td>
              <td className="sub-cell">{d.destination_location}</td>
              <td>{number.format(d.quantity_kg)} kg</td>
              <td className="money">₹{decimals.format(d.net_per_kg)}</td>
              <td className="money strong">{money.format(d.net_value)}</td>
              <td className="reason-cell">{d.reason}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function AllocationTable({ result, destinations, onSelect, selected }: { result: OptimizationResult; destinations?: Destination[]; onSelect: (id: string) => void; selected: string | null }) {
  const destMap = new Map(destinations?.map((d) => [d.id, d]) ?? []);
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Lot</th>
            <th>Farmer</th>
            <th>Destination</th>
            <th>Qty</th>
            <th>Net / kg</th>
            <th>Net value</th>
            <th>Confidence</th>
            <th>Reason</th>
          </tr>
        </thead>
        <tbody>
          {result.allocations.map((row, index) => {
            const dest = destMap.get(row.destination_id);
            const rowKey = `${row.lot_id}-${row.destination_id}-${index}`;
            const isSelected = selected === rowKey;
            return (
              <tr
                key={rowKey}
                className={isSelected ? "selected-row" : ""}
                onClick={() => onSelect(rowKey)}
              >
                <td className="mono">{row.lot_id}</td>
                <td>{row.farmer_name}</td>
                <td>
                  <div className="primary-cell">{row.destination_name}</div>
                  <div className="sub-cell">{dest?.location}</div>
                </td>
                <td>{number.format(row.quantity_kg)} kg</td>
                <td className="money">₹{decimals.format(row.net_per_kg)}</td>
                <td className="money strong">{money.format(row.net_value)}</td>
                <td><Badge tone="success">{row.confidence}%</Badge></td>
                <td className="reason-cell">{row.reason}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function AllocationDetail({ result, destinations, selectedId }: { result: OptimizationResult; destinations: Destination[]; selectedId: string }) {
  const destMap = new Map(destinations?.map((d) => [d.id, d]) ?? []);
  const allocation = result.allocations.find((a, index) => `${a.lot_id}-${a.destination_id}-${index}` === selectedId);
  if (!allocation) return null;

  const dest = destMap.get(allocation.destination_id);

  return (
    <section className="panel-card detail-panel">
      <SectionHeader eyebrow="Allocation detail" title={allocation.lot_id} description={`${allocation.farmer_name} · ${number.format(allocation.quantity_kg)} kg · Destination: ${allocation.destination_name}`} />
      <div className="detail-grid">
        <Detail label="Lot" value={allocation.lot_id} />
        <Detail label="Farmer" value={allocation.farmer_name} />
        <Detail label="Quantity" value={`${number.format(allocation.quantity_kg)} kg`} />
        <Detail label="Destination" value={allocation.destination_name} />
        <Detail label="Location" value={dest?.location ?? "N/A"} />
        <Detail label="Net / kg" value={`₹${decimals.format(allocation.net_per_kg)}`} />
        <Detail label="Net value" value={money.format(allocation.net_value)} />
        <Detail label="Confidence" value={`${allocation.confidence}%`} />
        <Detail label="Reason" value={allocation.reason} />
        {dest && <Detail label="Price source" value={provenanceLabel[dest.price_source.status]} detail={dest.price_source.detail} />}
        {dest && <Detail label="Capacity source" value={provenanceLabel[dest.capacity_source.status]} detail={dest.capacity_source.detail} />}
        {dest && <Detail label="Transport source" value={provenanceLabel[dest.transport_source.status]} detail={dest.transport_source.detail} />}
        {dest && <Detail label="Storage source" value={provenanceLabel[dest.storage_source.status]} detail={dest.storage_source.detail} />}
        {dest && <Detail label="Handling source" value={provenanceLabel[dest.handling_source?.status ?? "DEMO_SYNTHETIC"]} detail={dest.handling_source?.detail} />}
        {dest && <Detail label="Market fee source" value={provenanceLabel[dest.market_fee_source?.status ?? "DEMO_SYNTHETIC"]} detail={dest.market_fee_source?.detail} />}
        {dest && <Detail label="Road distance" value={`${dest.distance_km} km`} detail={`Derived (Haversine × ${dest.cost_breakdown?.transport?.provenance?.detail?.match(/road factor (\d+)/)?.[1] ?? "1.28"} road factor)`} />}
      </div>
    </section>
  );
}

function AuditView({ result, lots, destinations, lastOptimizedAt, mode, marketData, inventorySource }: { result: OptimizationResult | null; lots: Lot[]; destinations: Destination[]; lastOptimizedAt: Date | null; mode: Mode; marketData: MarketDataSnapshot; inventorySource: Provenance }) {
  const sampleDest = destinations[0];
  const refreshInfo = marketData.refresh_info;
  const lastRefresh = refreshInfo ? refreshInfo.refreshed_at : null;
  const refreshLog = refreshInfo ? refreshInfo.refresh_log : [];

  return <div className="page-stack"><SectionHeader eyebrow="Audit trail" title="Inputs, assumptions and model state" description="This view is designed so a judge can inspect what the engine actually used." /><div className="audit-top-grid"><section className="panel-card"><SectionHeader eyebrow="Run state" title="Scenario evidence" /><div className="audit-run-grid"><Detail label="Mode" value={mode === "demo" ? "DEMO MODE" : "REAL MARKET MODE"} /><Detail label="Lots" value={String(lots.length)} /><Detail label="Destinations" value={String(destinations.length)} /><Detail label="Total inventory" value={number.format(lots.reduce((sum, lot) => sum + lot.quantity_kg, 0)) + " kg"} /><Detail label="Optimization status" value={result ? "Completed" : "Not run"} /><Detail label="Last optimization" value={lastOptimizedAt ? formatTimestamp(lastOptimizedAt) : "Not run"} /></div><div className="source-banner"><div><div className="eyebrow">Market source</div><div className="source-title">{mode === "demo" ? "Seeded demo snapshot" : marketData.source + " · " + marketData.datasetTitle}</div><div className="source-copy">{mode === "demo" ? "The demo intentionally does not present synthetic values as live government data." : "Source date: " + formatSourceDate(marketData.sourceDate) + ". Retrieved: " + formatSourceDate(marketData.retrievedAt) + ". " + (marketData.fallbackReason ?? "Verified government market snapshot from OGD / AGMARKNET.")}</div></div><Badge tone={mode === "demo" ? "warning" : marketData.status === "LIVE" ? "success" : "neutral"}>{mode === "demo" ? "DEMO SYNTHETIC" : marketData.status}</Badge></div></section><section className="panel-card"><SectionHeader eyebrow="Data provenance" title="Source of every input" /><div className="audit-provenance-grid"><Detail label="Inventory source" value={provenanceLabel[inventorySource.status]} detail={inventorySource.detail} /><Detail label="Market source" value={provenanceLabel[marketData.status]} detail={marketData.source} /><Detail label="Market source date" value={formatSourceDate(marketData.sourceDate)} /><Detail label="Market dataset" value={marketData.datasetTitle} /><Detail label="Transport source" value={sampleDest ? provenanceLabel[sampleDest.transport_source.status] : "N/A"} detail={sampleDest?.transport_source.detail} /><Detail label="Storage source" value={sampleDest ? provenanceLabel[sampleDest.storage_source.status] : "N/A"} detail={sampleDest?.storage_source.detail} /><Detail label="Farmer marketing handling source" value={sampleDest ? provenanceLabel[sampleDest.handling_source?.status ?? "DEMO_SYNTHETIC"] : "N/A"} detail={sampleDest?.handling_source?.detail} /><Detail label="CFS warehouse handling source" value={sampleDest ? provenanceLabel[sampleDest.cost_breakdown?.cfs_handling?.provenance?.status ?? "DEMO_SYNTHETIC"] : "N/A"} detail={sampleDest?.cost_breakdown?.cfs_handling?.provenance?.detail} /><Detail label="Charge treatment" value={sampleDest ? provenanceLabel[sampleDest.market_fee_source?.status ?? "DEMO_SYNTHETIC"] : "N/A"} detail={sampleDest?.market_fee_source?.detail} /><Detail label="Market fee source" value={sampleDest ? provenanceLabel[sampleDest.market_fee_source?.status ?? "DEMO_SYNTHETIC"] : "N/A"} detail={sampleDest?.market_fee_source?.detail} /><Detail label="Capacity source" value={sampleDest ? provenanceLabel[sampleDest.capacity_source.status] : "N/A"} detail={sampleDest?.capacity_source.detail} /><Detail label="Destination type" value={destinations.length > 0 ? [...new Set(destinations.map((d) => d.type))].join(", ") : "N/A"} /></div></section></div><section className="panel-card"><SectionHeader eyebrow="Data freshness" title="Data refresh status" /><div className="detail-grid"><Detail label="Last refresh" value={lastRefresh ? new Date(lastRefresh).toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "Not yet run"} /><Detail label="Overall status" value={refreshInfo ? refreshInfo.overall_status : "Not run"} /><Detail label="Transport" value={refreshInfo ? refreshInfo.refresh_log.find(r => r.source === "Raaho freight platform - 7-9t trucks")?.status ?? "Not checked" : "Not checked"} detail={refreshInfo ? refreshInfo.refresh_log.find(r => r.source === "Raaho freight platform - 7-9t trucks")?.checked_at : "Not checked"} /><Detail label="Storage tariff" value={refreshInfo ? refreshInfo.refresh_log.find(r => r.source === "Punjab & Sind Bank Warehousing Corp - CFS Ambad Nashik")?.status ?? "Not checked" : "Not checked"} detail={refreshInfo ? refreshInfo.refresh_log.find(r => r.source === "Punjab & Sind Bank Warehousing Corp - CFS Ambad Nashik")?.checked_at : "Not checked"} /><Detail label="Handling research" value={refreshInfo ? refreshInfo.refresh_log.find(r => r.source === "Maharashtra onion marketing study (Bhandara)")?.status ?? "Not checked" : "Not checked"} detail={refreshInfo ? refreshInfo.refresh_log.find(r => r.source === "Maharashtra onion marketing study (Bhandara)")?.checked_at : "Not checked"} /><Detail label="Market fee" value={refreshInfo ? refreshInfo.refresh_log.find(r => r.source === "Maharashtra APMC overview")?.status ?? "Not checked" : "Not checked"} detail={refreshInfo ? refreshInfo.refresh_log.find(r => r.source === "Maharashtra APMC overview")?.checked_at : "Not checked"} /></div></section><section className="panel-card"><SectionHeader eyebrow="Cost provenance" title="Researched logistics benchmarks and derived assumptions (real mode)" /><div className="audit-cost-grid"><Detail label="Transport benchmark" value="WEB BENCHMARK" detail="Raaho platform: observed range Rs.41-51/km for 7-9t trucks, midpoint Rs.46/km used | Source: https://raaho.in/rates | Date: 30 Nov 2026 | Confidence: MEDIUM | Note: Indicative commercial benchmark, not a guaranteed lane quote" /><Detail label="Storage benchmark" value="VERIFIED STATIC" detail="Punjab & Sind Bank Warehousing CFS Ambad Nashik: Rs.1.86/kg/month + insurance Rs.0.05/Rs.100/month | Date: Apr 2025 | Confidence: HIGH" /><Detail label="Farmer marketing handling" value="RESEARCH ESTIMATE" detail="Loading/unloading Rs.19.84/qtl + weighing Rs.8.53/qtl + hamali Rs.9.50/qtl | Published study: Production and marketing of summer onion in Bhandara district | Source: https://www.scinovex.com/articles/W4413023223 | Date: 2025 | Location: Bhandara, Maharashtra | Confidence: MEDIUM | Note: Research estimate, not an official Nashik tariff" /><Detail label="CFS warehouse handling" value="VERIFIED STATIC" detail="CWC CFS Ambad Nashik revised tariff FY 2026-27: Rs.2.39/kg handling (loading/unloading, stacking, weighing, documentation) | Source: https://cewacor.nic.in/Docs/REVISEDstorageTARIFFFY2627.pdf | Date: Apr 2026 | Location: Nashik | Confidence: HIGH | Note: Applies only when CFS/warehouse storage is selected. Does not automatically subtract from farmer realization." /><Detail label="Charge treatment" value="VERIFIED STATIC" detail="Farmer bears hamali/weighing; adati not recoverable from farmer | Maharashtra Marketing Directorate FAQ: https://mahapanal.maharashtra.gov.in/1106/FAQ | Date: 2024 | Confidence: HIGH" /><Detail label="Market fee" value="VERIFIED STATIC" detail="APMC market fee Rs.1/Rs.100 + supervision Rs.0.05/Rs.100 | Maharashtra Marketing Directorate: https://mahapanal.maharashtra.gov.in/1052/1018/Agricultural-Produce-Market-Committee---Overview | Typically buyer-borne | Confidence: MEDIUM" /><Detail label="Road distance" value="DERIVED ESTIMATE" detail="Haversine straight-line distance x 1.28 road factor | Derived road distance estimate | Confidence: MEDIUM" /></div></section><section className="panel-card"><SectionHeader eyebrow="Model assumptions" title="What the optimizer assumes" />{result ? <div className="audit-assumptions">{result.assumptions.map((item, index) => <div className="audit-assumption" key={index}><span className="audit-check"><Icon name="check" /></span><span className="audit-assumption-text">{item}</span></div>)}</div> : <div className="empty-state compact"><p>Run an optimization to inspect the active assumptions.</p></div>}</section><section className="panel-card"><SectionHeader eyebrow="Provenance" title="Why the result is explainable" /><div className="reason-grid"><Reason title="Input trace" body="Every allocation is linked to a lot and a destination input." /><Reason title="Constraint trace" body="Destination capacity and grade requirements are checked before allocation." /><Reason title="Value trace" body="Net value = sale price minus farmer-borne transport, storage, handling. Market fees typically buyer-borne." /><Reason title="Provenance trace" body="Price, capacity, transport, storage, handling, market fee provenance recorded per destination. Road distance is a derived estimate." /></div></section></div>;}
function Detail({ label, value, detail }: { label: string; value: string; detail?: string }) {
  return <div className="detail"><div className="detail-label">{label}</div><div className="detail-value">{value}{detail && <div className="detail-sub">{detail}</div>}</div></div>;
}