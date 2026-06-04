import type { Component } from "../schemas/component.js";
import type { Project } from "../schemas/project.js";

const MM3_PER_CM3 = 1000;

export function mm3ToCm3(mm3: number): number {
  return mm3 / MM3_PER_CM3;
}

export function componentVolumeMm3(c: Component): number {
  const { width, height, depth } = c.dimensions_mm;
  return width * height * depth * c.quantity;
}

export function enclosureVolumeMm3(project: Project): number {
  const { width_mm, height_mm, depth_mm } = project.enclosure;
  return width_mm * height_mm * depth_mm;
}

export function sumTypicalPowerW(components: Component[]): number {
  return components.reduce(
    (sum, c) => sum + (c.typical_power_w ?? 0) * c.quantity,
    0,
  );
}

export function sumMaxPowerW(components: Component[]): number {
  return components.reduce(
    (sum, c) => sum + (c.max_power_w ?? 0) * c.quantity,
    0,
  );
}

/** Loads the PSU must support — excludes PSU self, battery, enclosure. */
export function sumDownstreamTypicalPowerW(components: Component[]): number {
  return components
    .filter(
      (c) =>
        c.category !== "power_supply" &&
        c.category !== "battery" &&
        c.category !== "enclosure",
    )
    .reduce((sum, c) => sum + (c.typical_power_w ?? 0) * c.quantity, 0);
}

export function sumDownstreamMaxPowerW(components: Component[]): number {
  return components
    .filter(
      (c) =>
        c.category !== "power_supply" &&
        c.category !== "battery" &&
        c.category !== "enclosure",
    )
    .reduce((sum, c) => sum + (c.max_power_w ?? 0) * c.quantity, 0);
}

export function sumPowerSupplyOutputW(components: Component[]): number {
  return components
    .filter((c) => c.category === "power_supply")
    .reduce((sum, c) => sum + (c.output_power_w ?? 0) * c.quantity, 0);
}

export function componentsByCategory(
  project: Project,
  ...categories: Component["category"][]
): Component[] {
  return project.components.filter((c) => categories.includes(c.category));
}

export function isOutdoor(project: Project): boolean {
  return project.environment.location_type === "outdoor";
}

export function hasDirectSun(project: Project): boolean {
  return project.environment.sun_exposure === "direct";
}

export function isSealedOutdoor(project: Project): boolean {
  return isOutdoor(project) && project.enclosure.sealed === true;
}
