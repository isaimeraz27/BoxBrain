// Convert blank-friendly form drafts into a schema-valid @boxbrain/core Project
// (the body for POST /api/analyze). Missing required numbers coerce to 0;
// optional sub-objects are only included when the user actually entered data,
// so we never send a half-empty input_voltage that fails ComponentSchema.

import type { Component, Project } from "../types";
import type { ProjectConstraintsDraft, ComponentDraft } from "./formTypes";

const num = (v: number | undefined): number =>
  typeof v === "number" && !Number.isNaN(v) ? v : 0;

const has = (v: number | undefined): boolean =>
  typeof v === "number" && !Number.isNaN(v);

function toComponent(d: ComponentDraft): Component {
  const c: Component = {
    id: d.id,
    name: d.name.trim() || "Untitled component",
    category: d.category,
    quantity: d.quantity && d.quantity > 0 ? d.quantity : 1,
    dimensions_mm: {
      width: num(d.dimensions_mm.width),
      height: num(d.dimensions_mm.height),
      depth: num(d.dimensions_mm.depth),
    },
  };

  if (has(d.weight_kg)) c.weight_kg = d.weight_kg;
  if (has(d.max_power_w)) c.max_power_w = d.max_power_w;
  if (has(d.output_power_w)) c.output_power_w = d.output_power_w;
  if (has(d.typical_power_w)) c.typical_power_w = d.typical_power_w;
  if (has(d.poe_power_w)) c.poe_power_w = d.poe_power_w;
  if (has(d.poe_budget_w)) c.poe_budget_w = d.poe_budget_w;
  if (has(d.port_count)) c.port_count = d.port_count;
  if (has(d.battery_capacity_wh)) c.battery_capacity_wh = d.battery_capacity_wh;

  if (typeof d.poe_required === "boolean") c.poe_required = d.poe_required;
  if (d.poe_class?.trim()) c.poe_class = d.poe_class.trim();
  if (d.ip_rating?.trim()) c.ip_rating = d.ip_rating.trim();
  if (d.nema_rating?.trim()) c.nema_rating = d.nema_rating.trim();
  if (d.mounting) c.mounting = d.mounting;
  if (d.source_url?.trim()) c.source_url = d.source_url.trim();
  if (d.product_image_url?.trim()) c.product_image_url = d.product_image_url.trim();
  if (d.mesh_url?.trim()) c.mesh_url = d.mesh_url.trim();
  if (d.extraction_confidence) c.extraction_confidence = d.extraction_confidence;
  if (d.extraction_fields_missing?.length)
    c.extraction_fields_missing = d.extraction_fields_missing;
  if (d.ports?.length) c.ports = d.ports;
  if (d.notes?.length) c.notes = d.notes;

  const iv = d.input_voltage;
  if (iv && (has(iv.min_v) || has(iv.max_v) || has(iv.nominal_v))) {
    c.input_voltage = {
      min_v: num(iv.min_v),
      max_v: num(iv.max_v),
      type: iv.type,
      ...(has(iv.nominal_v) ? { nominal_v: iv.nominal_v } : {}),
    };
  }

  const ov = d.output_voltage;
  if (ov && has(ov.nominal_v)) {
    c.output_voltage = { nominal_v: num(ov.nominal_v), type: ov.type };
  }

  const t = d.operating_temp_c;
  if (t && (has(t.min) || has(t.max))) {
    c.operating_temp_c = { min: num(t.min), max: num(t.max) };
  }

  return c;
}

export function buildProject(
  id: string,
  fallbackName: string,
  constraints: ProjectConstraintsDraft,
  components: ComponentDraft[]
): Project {
  const e = constraints.enclosure;
  const env = constraints.environment;
  const req = constraints.requirements;

  return {
    id,
    name: constraints.name.trim() || fallbackName,
    enclosure: {
      width_mm: num(e.width_mm),
      height_mm: num(e.height_mm),
      depth_mm: num(e.depth_mm),
      ...(e.material?.trim() ? { material: e.material.trim() } : {}),
      ...(typeof e.sealed === "boolean" ? { sealed: e.sealed } : {}),
      ...(typeof e.has_fan === "boolean" ? { has_fan: e.has_fan } : {}),
      ...(typeof e.has_vents === "boolean" ? { has_vents: e.has_vents } : {}),
    },
    environment: {
      location_type: env.location_type,
      min_temp_c: num(env.min_temp_c),
      max_temp_c: num(env.max_temp_c),
      ...(env.sun_exposure ? { sun_exposure: env.sun_exposure } : {}),
      ...(env.humidity ? { humidity: env.humidity } : {}),
    },
    requirements: {
      ...(has(req.desired_backup_runtime_hours)
        ? { desired_backup_runtime_hours: req.desired_backup_runtime_hours }
        : {}),
      ...(has(req.service_clearance_mm)
        ? { service_clearance_mm: req.service_clearance_mm }
        : {}),
      ...(req.preferred_mounting?.length
        ? { preferred_mounting: req.preferred_mounting }
        : {}),
    },
    components: components.map(toComponent),
  };
}
