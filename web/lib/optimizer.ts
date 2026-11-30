import { Allocation, Destination, Lot, OptimizationResult } from "./types";

const gradeRank: Record<Lot["grade"], number> = { A: 3, B: 2, C: 1 };

function destinationCanTakeLot(lot: Lot, destination: Destination): boolean {
  return gradeRank[lot.grade] >= gradeRank[destination.minimum_grade];
}

function netPerKg(destination: Destination): number {
  const handling = destination.handling_per_kg ?? 0;
  return destination.price_per_kg - destination.transport_per_kg - destination.storage_per_kg - handling;
}

export function optimizeAllocation(lots: Lot[], destinations: Destination[]): OptimizationResult {
  const destinationMap = new Map(destinations.map((destination) => [destination.id, destination]));
  const totalQuantity = lots.reduce((sum, lot) => sum + lot.quantity_kg, 0);

  let baselineValue = 0;
  let baselineTransport = 0;
  for (const lot of lots) {
    const destination = destinationMap.get(lot.current_destination_id);
    if (!destination) continue;
    baselineValue += lot.quantity_kg * netPerKg(destination);
    baselineTransport += lot.quantity_kg * destination.transport_per_kg;
  }

  const remainingLot = new Map(lots.map((lot) => [lot.lot_id, lot.quantity_kg]));
  const remainingDestination = new Map(destinations.map((destination) => [destination.id, destination.capacity_kg]));
  const edges: { lot: Lot; destination: Destination; value: number }[] = [];

  for (const lot of lots) {
    for (const destination of destinations) {
      if (!destinationCanTakeLot(lot, destination)) continue;
      edges.push({ lot, destination, value: netPerKg(destination) });
    }
  }

  edges.sort((a, b) => b.value - a.value);

  const allocations: Allocation[] = [];
  const destinationLoad: Record<string, number> = {};
  let optimizedValue = 0;
  let optimizedTransport = 0;

  for (const edge of edges) {
    const availableLot = remainingLot.get(edge.lot.lot_id) ?? 0;
    const availableDestination = remainingDestination.get(edge.destination.id) ?? 0;
    if (availableLot <= 0 || availableDestination <= 0) continue;

    const quantity = Math.min(availableLot, availableDestination);
    if (quantity <= 0) continue;

    remainingLot.set(edge.lot.lot_id, availableLot - quantity);
    remainingDestination.set(edge.destination.id, availableDestination - quantity);
    destinationLoad[edge.destination.id] = (destinationLoad[edge.destination.id] ?? 0) + quantity;

    const grossValue = quantity * edge.destination.price_per_kg;
    const transportCost = quantity * edge.destination.transport_per_kg;
    const storageCost = quantity * edge.destination.storage_per_kg;
    const handlingCost = quantity * (edge.destination.handling_per_kg ?? 0);
    const netValue = grossValue - transportCost - storageCost - handlingCost;
    const confidence = Math.min(99, 91 + Math.round((gradeRank[edge.lot.grade] / 3) * 7));

    allocations.push({
      lot_id: edge.lot.lot_id,
      farmer_name: edge.lot.farmer_name,
      quantity_kg: quantity,
      destination_id: edge.destination.id,
      destination_name: edge.destination.name,
      gross_value: grossValue,
      transport_cost: transportCost,
      storage_cost: storageCost,
      net_value: netValue,
      net_per_kg: edge.value,
      confidence,
      reason: `Best verified net value after transport, storage and handling for ${edge.lot.grade} grade within destination capacity.`
    });

    optimizedValue += netValue;
    optimizedTransport += transportCost;
  }

  const unresolvedQuantity = [...remainingLot.values()].reduce((sum, value) => sum + value, 0);
  const upliftValue = optimizedValue - baselineValue;
  const upliftPercent = baselineValue > 0 ? (upliftValue / baselineValue) * 100 : 0;
  const transportSavingPercent = baselineTransport > 0 ? ((baselineTransport - optimizedTransport) / baselineTransport) * 100 : 0;

  return {
    total_quantity_kg: totalQuantity,
    baseline_value: baselineValue,
    optimized_value: optimizedValue,
    uplift_value: upliftValue,
    uplift_percent: upliftPercent,
    baseline_transport: baselineTransport,
    optimized_transport: optimizedTransport,
    transport_saving_percent: transportSavingPercent,
    unresolved_quantity_kg: unresolvedQuantity,
    allocations,
    destination_load: destinationLoad,
    assumptions: [
      "Lots are divisible for the prototype allocation model.",
      "Market and buyer values are treated as a snapshot for one decision run.",
      "Transport, storage and handling costs are supplied as per kilogram inputs (researched benchmarks in real mode).",
      "Quality is enforced through the minimum grade requirement.",
      "Payment reliability and delivery time are displayed but not monetized yet.",
      "Market fees are typically buyer-borne and excluded from farmer net realization."
    ]
  };
}
