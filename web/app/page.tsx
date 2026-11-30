"use client";

import { ChangeEvent, ReactNode, useMemo, useState } from "react";
import { demoDestinations, demoLots } from "../lib/demoData";
import { buildAllocationCsv, parseLotsCsv } from "../lib/csv";
import { optimizeAllocation } from "../lib/optimizer";
import { Destination, Lot, OptimizationResult } from "../lib/types";

const tabs = ["Overview", "Lots", "Markets", "Optimizer", "Allocation", "Audit"] as const;
type Tab = (typeof tabs)[number];

type ViewState = {
  lots: Lot[];
  destinations: Destination[];
  result: OptimizationResult | null;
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
    filter: "M4 6h16M7 12h10M10 18h4"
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
  const [state, setState] = useState<ViewState>({ lots: demoLots, destinations: demoDestinations, result: null });
  const [running, setRunning] = useState(false);
  const [selectedLot, setSelectedLot] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [lastOptimizedAt, setLastOptimizedAt] = useState<Date | null>(null);

  const totalInventory = useMemo(() => state.lots.reduce((sum, lot) => sum + lot.quantity_kg, 0), [state.lots]);
  const currentValue = useMemo(() => state.lots.reduce((sum, lot) => {
    const destination = state.destinations.find((item) => item.id === lot.current_destination_id);
    return sum + (destination ? lot.quantity_kg * (destination.price_per_kg - destination.transport_per_kg - destination.storage_per_kg) : 0);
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
    setState({ lots: demoLots, destinations: demoDestinations, result: null });
    setSelectedLot(null);
    setTab("Overview");
    setToast("Demo scenario loaded");
    window.setTimeout(() => setToast(null), 1800);
  }

  async function importLots(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      const parsed = parseLotsCsv(await file.text());
      setState((current) => ({ ...current, lots: parsed, result: null }));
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
          <div className="brand-mark"><Icon name="spark" /></div>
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
          <div className="data-status"><span className="status-dot" /> Demo data loaded</div>
          <div className="source-note">Market values are synthetic local demo inputs.</div>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div>
            <div className="topbar-title">Market allocation</div>
            <div className="topbar-meta">Nashik FPO · Onion · 12 lots</div>
          </div>
          <div className="topbar-actions">
            <label className="button secondary">
              <Icon name="upload" /> Import lots
              <input hidden type="file" accept=".csv,text/csv" onChange={importLots} />
            </label>
            <button className="button secondary" onClick={loadDemo}>Load demo</button>
            <button className="button primary" onClick={runOptimization} disabled={running}>
              <Icon name="spark" /> {running ? "Optimizing" : "Optimize"}
            </button>
          </div>
        </header>

        <div className="content">
          <div className="context-row">
            <Badge tone="accent">Optimization workspace</Badge>
            <span className="muted">Capacity constrained allocation with explainable decisions</span>
          </div>

          {tab === "Overview" && <Overview state={state} totalInventory={totalInventory} currentValue={currentValue} onOptimize={runOptimization} running={running} />}
          {tab === "Lots" && <LotsView lots={state.lots} onSelect={setSelectedLot} selected={selectedLot} />}
          {tab === "Markets" && <MarketsView destinations={state.destinations} />}
          {tab === "Optimizer" && <OptimizerView result={state.result} lots={state.lots} running={running} onOptimize={runOptimization} />}
          {tab === "Allocation" && <AllocationView result={state.result} onExport={exportAllocation} />}
          {tab === "Audit" && <AuditView result={state.result} lots={state.lots} destinations={state.destinations} lastOptimizedAt={lastOptimizedAt} />}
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
      <SectionHeader eyebrow="Overview" title="Turn market noise into a selling decision." description="MandiPilot compares live style market inputs, lot constraints and destination economics to maximize total net realization." action={<button className="button primary" onClick={onOptimize} disabled={running}><Icon name="optimize" /> {running ? "Running" : "Run optimizer"}</button>} />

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
          {result ? <Comparison result={result} /> : <div className="empty-state"><div className="empty-icon"><Icon name="optimize" /></div><h3>Run the optimizer</h3><p>The seeded scenario is ready. The first run creates a full allocation ledger and explanation trail.</p><button className="button primary" onClick={onOptimize} disabled={running}><Icon name="spark" /> Optimize now</button></div>}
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

function LotsView({ lots, onSelect, selected }: { lots: Lot[]; onSelect: (id: string) => void; selected: string | null }) {
  return <div className="page-stack"><SectionHeader eyebrow="Inventory" title="Farmer lots" description="Every lot becomes a structured decision unit. Import a CSV or use the seeded scenario." /><section className="panel-card"><div className="table-wrap"><table><thead><tr><th>Lot</th><th>Farmer</th><th>Crop</th><th>Qty</th><th>Grade</th><th>Origin</th><th>Current destination</th></tr></thead><tbody>{lots.map((lot) => <tr key={lot.lot_id} className={selected === lot.lot_id ? "selected-row" : ""} onClick={() => onSelect(lot.lot_id)}><td className="mono">{lot.lot_id}</td><td>{lot.farmer_name}</td><td>{lot.crop}</td><td>{number.format(lot.quantity_kg)} kg</td><td><Badge tone={lot.grade === "A" ? "success" : "neutral"}>Grade {lot.grade}</Badge></td><td>{lot.origin}</td><td>{lot.current_destination_id}</td></tr>)}</tbody></table></div></section>{selected && <SelectedLot lots={lots} id={selected} />}</div>;
}

function SelectedLot({ lots, id }: { lots: Lot[]; id: string }) {
  const lot = lots.find((item) => item.lot_id === id);
  if (!lot) return null;
  return <section className="panel-card detail-card"><SectionHeader eyebrow="Selected lot" title={lot.lot_id} description={`${lot.farmer_name} · ${number.format(lot.quantity_kg)} kg · Grade ${lot.grade}`} /><div className="detail-grid"><Detail label="Crop" value={lot.crop} /><Detail label="Origin" value={lot.origin} /><Detail label="Current plan" value={lot.current_destination_id} /><Detail label="Quality" value={`Grade ${lot.grade}`} /></div></section>;
}

function MarketsView({ destinations }: { destinations: Destination[] }) {
  return <div className="page-stack"><SectionHeader eyebrow="Market inputs" title="Markets and buyers" description="Each destination carries the constraints the optimizer must respect." /><section className="panel-card"><div className="table-wrap"><table><thead><tr><th>Destination</th><th>Type</th><th>Price</th><th>Capacity</th><th>Transport</th><th>Storage</th><th>Min grade</th><th>Net / kg</th></tr></thead><tbody>{destinations.map((destination) => <tr key={destination.id}><td><div className="primary-cell">{destination.name}</div><div className="sub-cell">{destination.location}</div></td><td><Badge>{destination.type}</Badge></td><td className="money">₹{destination.price_per_kg.toFixed(2)}</td><td>{number.format(destination.capacity_kg)} kg</td><td>₹{destination.transport_per_kg.toFixed(2)}</td><td>₹{destination.storage_per_kg.toFixed(2)}</td><td><Badge tone={destination.minimum_grade === "A" ? "warning" : "neutral"}>Grade {destination.minimum_grade}+</Badge></td><td className="money strong">₹{(destination.price_per_kg - destination.transport_per_kg - destination.storage_per_kg).toFixed(2)}</td></tr>)}</tbody></table></div><div className="source-banner"><div><div className="eyebrow">Data source status</div><div className="source-title">Seeded demo snapshot</div><div className="source-copy">These values are synthetic local inputs. Before judging, replace them with a dated Open Government Data export or another verified market source.</div></div><Badge tone="warning">Not live</Badge></div></section></div>;
}

function OptimizerView({ result, lots, running, onOptimize }: { result: OptimizationResult | null; lots: Lot[]; running: boolean; onOptimize: () => void }) {
  return <div className="page-stack"><SectionHeader eyebrow="Optimizer" title="Allocation engine" description="Capacity constrained optimization with deterministic net value scoring." action={<button className="button primary" onClick={onOptimize} disabled={running}><Icon name="spark" /> {running ? "Running" : "Run optimizer"}</button>} />{!result ? <div className="panel-card empty-state tall"><div className="empty-icon"><Icon name="optimize" /></div><h3>No decision run yet</h3><p>Run the demo to turn {lots.length} lots into an explainable allocation.</p></div> : <><div className="metric-grid"><Metric label="Optimized value" value={money.format(result.optimized_value)} detail={`${result.uplift_percent.toFixed(1)}% above current`} tone="accent" /><Metric label="Uplift" value={`+${money.format(result.uplift_value)}`} detail="Additional net realization" tone="positive" /><Metric label="Transport change" value={`${result.transport_saving_percent.toFixed(1)}%`} detail="Relative to current plan" /><Metric label="Unresolved" value={`${number.format(result.unresolved_quantity_kg)} kg`} detail="Capacity or quality conflict" /></div><section className="panel-card"><SectionHeader eyebrow="Allocation result" title="What the engine decided" /><AllocationTable result={result} /></section></>}</div>;
}

function AllocationView({ result, onExport }: { result: OptimizationResult | null; onExport: () => void }) {
  return <div className="page-stack"><SectionHeader eyebrow="Allocation ledger" title="Recommended destinations" description="A row level output that the FPO can review, export and act on." action={<button className="button secondary" onClick={onExport} disabled={!result}><Icon name="download" /> Export CSV</button>} />{result ? <section className="panel-card"><AllocationTable result={result} detailed /></section> : <div className="panel-card empty-state tall"><div className="empty-icon"><Icon name="allocation" /></div><h3>Allocation appears here after optimization</h3><p>Run the optimizer to generate the recommendation ledger.</p></div>}</div>;
}

function AllocationTable({ result, detailed = false }: { result: OptimizationResult; detailed?: boolean }) {
  return <div className="table-wrap"><table><thead><tr><th>Lot</th><th>Farmer</th><th>Destination</th><th>Qty</th><th>Net / kg</th><th>Net value</th>{detailed && <th>Confidence</th>}</tr></thead><tbody>{result.allocations.map((row, index) => <tr key={`${row.lot_id}-${row.destination_id}-${index}`}><td className="mono">{row.lot_id}</td><td>{row.farmer_name}</td><td><div className="primary-cell">{row.destination_name}</div><div className="sub-cell">{row.reason}</div></td><td>{number.format(row.quantity_kg)} kg</td><td className="money">₹{decimals.format(row.net_per_kg)}</td><td className="money strong">{money.format(row.net_value)}</td>{detailed && <td><Badge tone="success">{row.confidence}%</Badge></td>}</tr>)}</tbody></table></div>;
}

function AuditView({ result, lots, destinations, lastOptimizedAt }: { result: OptimizationResult | null; lots: Lot[]; destinations: Destination[]; lastOptimizedAt: Date | null }) {
  return <div className="page-stack"><SectionHeader eyebrow="Audit trail" title="Inputs, assumptions and model state" description="This view is designed so a judge can inspect what the engine actually used." /><div className="two-col"><section className="panel-card"><SectionHeader eyebrow="Run state" title="Scenario evidence" /><div className="detail-grid"><Detail label="Lots" value={String(lots.length)} /><Detail label="Destinations" value={String(destinations.length)} /><Detail label="Total inventory" value={`${number.format(lots.reduce((sum, lot) => sum + lot.quantity_kg, 0))} kg`} /><Detail label="Optimization status" value={result ? "Completed" : "Not run"} /><Detail label="Last optimization" value={lastOptimizedAt ? formatTimestamp(lastOptimizedAt) : "Not run"} /></div><div className="source-banner"><div><div className="eyebrow">Market source</div><div className="source-title">Synthetic demo inputs</div><div className="source-copy">The demo intentionally does not present synthetic values as live government data.</div></div><Badge tone="warning">Needs live source before judging</Badge></div></section><section className="panel-card"><SectionHeader eyebrow="Model assumptions" title="What the optimizer assumes" />{result ? <div className="assumptions">{result.assumptions.map((item, index) => <div className="assumption" key={index}><span className="check"><Icon name="check" /></span><span>{item}</span></div>)}</div> : <div className="empty-state compact"><p>Run an optimization to inspect the active assumptions.</p></div>}</section></div><section className="panel-card"><SectionHeader eyebrow="Provenance" title="Why the result is explainable" /><div className="reason-grid"><Reason title="Input trace" body="Every allocation is linked to a lot and a destination input." /><Reason title="Constraint trace" body="Destination capacity and grade requirements are checked before allocation." /><Reason title="Value trace" body="Net value is sale price minus transport and storage inputs." /><Reason title="Decision trace" body="The engine records a plain language reason with every allocation row." /></div></section></div>;
}

function Detail({ label, value }: { label: string; value: string }) {
  return <div className="detail"><div className="detail-label">{label}</div><div className="detail-value">{value}</div></div>;
}
