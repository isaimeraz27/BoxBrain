import { describe, expect, it } from "vitest";

import type { Project } from "../schemas/project.js";
import { getDemoProject } from "../seed/demo-project.js";
import { WarningCodes } from "../warnings/codes.js";
import { analyzePower } from "./power.js";

describe("analyzePower supply sizing", () => {
  it("does not compare load to PSU self-consumption (max_power_w)", () => {
    const { warnings } = analyzePower(getDemoProject());
    expect(warnings.map((w) => w.code)).not.toContain(
      WarningCodes.POWER_SUPPLY_UNDERSIZED,
    );
  });

  it("flags undersized when output_power_w is below downstream max load", () => {
    const project: Project = {
      ...getDemoProject(),
      components: getDemoProject().components.map((c) =>
        c.id === "power-supply"
          ? { ...c, output_power_w: 50, max_power_w: 10 }
          : c,
      ),
    };
    const { warnings } = analyzePower(project);
    expect(warnings.map((w) => w.code)).toContain(
      WarningCodes.POWER_SUPPLY_UNDERSIZED,
    );
  });
});
