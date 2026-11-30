from __future__ import annotations

from typing import Literal
from fastapi import FastAPI
from pydantic import BaseModel, Field

app = FastAPI(title="MandiPilot Optimization Engine", version="0.1.0")

Grade = Literal["A", "B", "C"]

GRADE_RANK = {"A": 3, "B": 2, "C": 1}


class Lot(BaseModel):
    lot_id: str
    farmer_name: str
    crop: str
    quantity_kg: float = Field(gt=0)
    grade: Grade
    origin: str
    current_destination_id: str


class Destination(BaseModel):
    id: str
    name: str
    type: Literal["Mandi", "Buyer"]
    location: str
    price_per_kg: float
    capacity_kg: float = Field(gt=0)
    transport_per_kg: float = Field(ge=0)
    storage_per_kg: float = Field(ge=0)
    payment_days: int = Field(ge=0)
    minimum_grade: Grade


class OptimizationRequest(BaseModel):
    lots: list[Lot]
    destinations: list[Destination]


def net_per_kg(destination: Destination) -> float:
    return destination.price_per_kg - destination.transport_per_kg - destination.storage_per_kg


def can_take(lot: Lot, destination: Destination) -> bool:
    return GRADE_RANK[lot.grade] >= GRADE_RANK[destination.minimum_grade]


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/optimize")
def optimize(payload: OptimizationRequest) -> dict:
    destinations = {item.id: item for item in payload.destinations}
    remaining_lot = {lot.lot_id: lot.quantity_kg for lot in payload.lots}
    remaining_destination = {item.id: item.capacity_kg for item in payload.destinations}

    baseline_value = 0.0
    baseline_transport = 0.0
    for lot in payload.lots:
        destination = destinations.get(lot.current_destination_id)
        if destination:
            baseline_value += lot.quantity_kg * net_per_kg(destination)
            baseline_transport += lot.quantity_kg * destination.transport_per_kg

    edges: list[tuple[float, Lot, Destination]] = []
    for lot in payload.lots:
        for destination in payload.destinations:
            if can_take(lot, destination):
                edges.append((net_per_kg(destination), lot, destination))
    edges.sort(key=lambda item: item[0], reverse=True)

    allocations: list[dict] = []
    destination_load: dict[str, float] = {}
    optimized_value = 0.0
    optimized_transport = 0.0

    for score, lot, destination in edges:
        lot_left = remaining_lot[lot.lot_id]
        capacity_left = remaining_destination[destination.id]
        if lot_left <= 0 or capacity_left <= 0:
            continue

        quantity = min(lot_left, capacity_left)
        remaining_lot[lot.lot_id] -= quantity
        remaining_destination[destination.id] -= quantity
        destination_load[destination.id] = destination_load.get(destination.id, 0) + quantity

        gross = quantity * destination.price_per_kg
        transport = quantity * destination.transport_per_kg
        storage = quantity * destination.storage_per_kg
        net = gross - transport - storage

        allocations.append(
            {
                "lot_id": lot.lot_id,
                "farmer_name": lot.farmer_name,
                "quantity_kg": quantity,
                "destination_id": destination.id,
                "destination_name": destination.name,
                "gross_value": gross,
                "transport_cost": transport,
                "storage_cost": storage,
                "net_value": net,
                "net_per_kg": score,
                "confidence": min(99, 91 + round(GRADE_RANK[lot.grade] / 3 * 7)),
                "reason": "Best feasible net value after transport and storage within destination capacity and quality requirements.",
            }
        )

        optimized_value += net
        optimized_transport += transport

    unresolved = sum(remaining_lot.values())
    uplift = optimized_value - baseline_value
    uplift_percent = uplift / baseline_value * 100 if baseline_value else 0
    transport_saving = ((baseline_transport - optimized_transport) / baseline_transport * 100) if baseline_transport else 0

    return {
        "total_quantity_kg": sum(lot.quantity_kg for lot in payload.lots),
        "baseline_value": baseline_value,
        "optimized_value": optimized_value,
        "uplift_value": uplift,
        "uplift_percent": uplift_percent,
        "baseline_transport": baseline_transport,
        "optimized_transport": optimized_transport,
        "transport_saving_percent": transport_saving,
        "unresolved_quantity_kg": unresolved,
        "allocations": allocations,
        "destination_load": destination_load,
        "assumptions": [
            "Lots are divisible for the prototype allocation model.",
            "Market and buyer values are treated as a snapshot for one decision run.",
            "Transport and storage costs are supplied as per kilogram demo inputs.",
            "Quality is enforced through the minimum grade requirement.",
            "Payment reliability and delivery time are displayed but not monetized yet.",
        ],
    }
