import type { Component } from "../src/types";
import type { ComponentDraft } from "../src/forms/formTypes";

/** Map server Component rows into editable form drafts. */
export function componentToDraft(c: Component): ComponentDraft {
  return {
    id: c.id,
    name: c.name,
    category: c.category,
    quantity: c.quantity,
    dimensions_mm: { ...c.dimensions_mm },
    weight_kg: c.weight_kg,
    input_voltage: c.input_voltage
      ? {
          min_v: c.input_voltage.min_v,
          max_v: c.input_voltage.max_v,
          nominal_v: c.input_voltage.nominal_v,
          type: c.input_voltage.type,
        }
      : undefined,
    output_voltage: c.output_voltage
      ? { nominal_v: c.output_voltage.nominal_v, type: c.output_voltage.type }
      : undefined,
    max_power_w: c.max_power_w,
    output_power_w: c.output_power_w,
    typical_power_w: c.typical_power_w,
    poe_required: c.poe_required,
    poe_class: c.poe_class,
    poe_power_w: c.poe_power_w,
    poe_budget_w: c.poe_budget_w,
    port_count: c.port_count,
    battery_capacity_wh: c.battery_capacity_wh,
    operating_temp_c: c.operating_temp_c
      ? { min: c.operating_temp_c.min, max: c.operating_temp_c.max }
      : undefined,
    ip_rating: c.ip_rating,
    nema_rating: c.nema_rating,
    mounting: c.mounting,
    ports: c.ports,
    notes: c.notes,
    source_url: c.source_url,
    product_image_url: c.product_image_url,
    mesh_url: c.mesh_url,
    extraction_confidence: c.extraction_confidence,
    extraction_fields_missing: c.extraction_fields_missing,
  };
}
