export type Grade = "A" | "B" | "C";

export type ProvenanceStatus = 
  | "LIVE" 
  | "USER_PROVIDED" 
  | "VERIFIED_STATIC" 
  | "WEB_BENCHMARK" 
  | "RESEARCH_ESTIMATE" 
  | "DERIVED_ESTIMATE"
  | "DEMO_SYNTHETIC";

export type Provenance = {
  status: ProvenanceStatus;
  source: string;
  sourceUrl?: string;
  sourceDate?: string;
  detail: string;
  value?: number;
  unit?: string;
  commodity?: string;
  location?: string;
  confidence?: "HIGH" | "MEDIUM" | "LOW";
  method?: string;
};

export type CostBreakdown = {
  transport_per_kg: number;
  storage_per_kg: number;
  handling_per_kg: number;
  market_fee_per_kg: number;
  transport: CostComponent;
  storage: CostComponent;
  handling: CostComponent;
  market_fee: CostComponent;
  cfs_handling?: CostComponent;
};

export type CostComponent = {
  value_per_kg: number;
  total: number;
  provenance: Provenance;
  calculation: string;
  borne_by: "FARMER" | "BUYER" | "MARKET" | "SHARED";
};

export type TransportInputs = {
  origin: string;
  originLat: number;
  originLon: number;
  destination: string;
  destinationLat: number;
  destinationLon: number;
  road_distance_km: number;
  vehicle_class: string;
  payload_kg: number;
  benchmark_rate_per_km: number;
  benchmark_range: { min: number; max: number };
  road_factor: number;
};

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
  handling_per_kg: number;
  market_fee_per_kg: number;
  payment_days: number;
  minimum_grade: Grade;
  price_source: Provenance;
  capacity_source: Provenance;
  transport_source: Provenance;
  storage_source: Provenance;
  handling_source: Provenance;
  market_fee_source: Provenance;
  source_date: string;
  distance_km: number;
  cost_breakdown?: CostBreakdown;
  net_realization_per_kg?: number;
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
