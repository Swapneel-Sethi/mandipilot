export type Grade = "A" | "B" | "C";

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

export type RefreshStatus = "LIVE" | "USER_PROVIDED" | "VERIFIED_STATIC" | "WEB_BENCHMARK" | "RESEARCH_ESTIMATE" | "DERIVED_ESTIMATE" | "DEMO_SYNTHETIC";

export type RefreshRecord = {
  source: string;
  status: "UPDATED" | "UNCHANGED" | "FAILED";
  source_date?: string;
  checked_at: string;
  message?: string;
  source_url?: string;
};

export type DataRefreshSnapshot = {
  refreshed_at: string;
  overall_status: "SUCCESS" | "PARTIAL" | "FAILED";
  market_data: {
    status: RefreshStatus;
    source: string;
    source_date: string;
    dataset_updated_at: string;
    retrieved_at: string;
    records: MarketQuote[];
    excluded: ExcludedQuote[];
  };
  logistics: {
    transport: {
      status: RefreshStatus;
      source: string;
      source_url?: string;
      source_date: string;
      checked_at: string;
      values: unknown;
    };
    storage: {
      status: RefreshStatus;
      source: string;
      source_url?: string;
      source_date: string;
      checked_at: string;
      values: unknown;
    };
    handling: {
      status: RefreshStatus;
      source: string;
      source_url?: string;
      source_date: string;
      checked_at: string;
      values: unknown;
    };
    market_fee: {
      status: RefreshStatus;
      source: string;
      source_url?: string;
      source_date: string;
      checked_at: string;
      values: unknown;
    };
  };
  refresh_log: RefreshRecord[];
};
