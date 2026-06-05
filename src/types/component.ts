export type ComponentCategory =
  | "compute"
  | "camera"
  | "router"
  | "switch"
  | "battery"
  | "power_supply"
  | "fan"
  | "sensor"
  | "relay"
  | "enclosure"
  | "other";

export type VoltageType = "DC" | "AC" | "PoE" | "USB" | "unknown";

export type OutputVoltageType = "DC" | "AC" | "PoE" | "unknown";

export type MountingType =
  | "DIN rail"
  | "panel"
  | "wall"
  | "rack"
  | "adhesive"
  | "unknown";

export type Component = {
  id: string;
  name: string;
  category: ComponentCategory;
  quantity: number;
  dimensions_mm: {
    width: number;
    height: number;
    depth: number;
  };
  weight_kg?: number;
  input_voltage?: {
    min_v: number;
    max_v: number;
    nominal_v?: number;
    type: VoltageType;
  };
  output_voltage?: {
    nominal_v: number;
    type: OutputVoltageType;
  };
  max_power_w?: number;
  typical_power_w?: number;
  poe_required?: boolean;
  poe_class?: string;
  poe_power_w?: number;
  poe_budget_w?: number;
  port_count?: number;
  battery_capacity_wh?: number;
  operating_temp_c?: {
    min: number;
    max: number;
  };
  ip_rating?: string;
  nema_rating?: string;
  mounting?: MountingType;
  ports?: string[];
  notes?: string[];
  source_url?: string;
  product_image_url?: string;
  mesh_url?: string;
  extraction_confidence?: "high" | "medium" | "low";
  extraction_fields_missing?: string[];
};
