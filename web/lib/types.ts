export type Grade = "A" | "B" | "C";

export type Lot = {
  lot_id: string;
  farmer_name: string;
  crop: string;
  quantity_kg: number;
  grade: Grade;
  origin: string;
  current_destination_id: string;
};

export type Destination = {
  id: string;
  name: string;
  type: "Mandi" | "Buyer";
  location: string;
  price_per_kg: number;
  capacity_kg: number;
  transport_per_kg: number;
  storage_per_kg: number;
  payment_days: number;
  minimum_grade: Grade;
};

export type Allocation = {
  lot_id: string;
  farmer_name: string;
  quantity_kg: number;
  destination_id: string;
  destination_name: string;
  gross_value: number;
  transport_cost: number;
  storage_cost: number;
  net_value: number;
  net_per_kg: number;
  reason: string;
  confidence: number;
};

export type OptimizationResult = {
  total_quantity_kg: number;
  baseline_value: number;
  optimized_value: number;
  uplift_value: number;
  uplift_percent: number;
  baseline_transport: number;
  optimized_transport: number;
  transport_saving_percent: number;
  unresolved_quantity_kg: number;
  allocations: Allocation[];
  destination_load: Record<string, number>;
  assumptions: string[];
};
