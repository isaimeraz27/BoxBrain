"use client";

import dynamic from "next/dynamic";
import { useMemo } from "react";
import type { Project } from "@/types";
import {
  computeComponentPlacements,
  enclosureSizeM,
} from "@/lib/layout-3d";

const Scene3D = dynamic(
  () => import("./Scene3D").then((m) => m.Scene3D),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full min-h-[320px] items-center justify-center rounded-lg bg-zinc-950 text-sm text-slate-500">
        Loading 3D assembly…
      </div>
    ),
  },
);

export default function AssemblyScene3D({ project }: { project: Project }) {
  const placements = useMemo(
    () => computeComponentPlacements(project),
    [project],
  );
  const enclosureSize = useMemo(() => enclosureSizeM(project), [project]);

  if (project.components.length === 0) {
    return (
      <div className="flex h-full min-h-[320px] items-center justify-center text-sm text-slate-500">
        Add components to preview the assembly.
      </div>
    );
  }

  return (
    <div className="h-full min-h-[320px] w-full">
      <Scene3D enclosureSize={enclosureSize} placements={placements} />
    </div>
  );
}
