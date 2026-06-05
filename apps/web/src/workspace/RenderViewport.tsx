import dynamic from "next/dynamic";
import type { CSSProperties } from "react";
import type { WorkspaceProject } from "./types";
import { MODE_META } from "./types";

const AssemblyScene3D = dynamic(() => import("@/components/AssemblyScene3D"), {
  ssr: false,
});

// Single module-level keyframes injection — Tailwind can't express 3D @keyframes.
const VIEWPORT_KEYFRAMES = `
@keyframes bb-spin3d {
  from { transform: rotateX(-18deg) rotateY(0deg); }
  to   { transform: rotateX(-18deg) rotateY(360deg); }
}
@keyframes bb-spin3d-slow {
  from { transform: rotateX(-18deg) rotateY(0deg); }
  to   { transform: rotateX(-18deg) rotateY(360deg); }
}
@keyframes bb-float {
  0%, 100% { transform: translateY(0px); }
  50%      { transform: translateY(-10px); }
}
@keyframes bb-scan {
  0%   { transform: translateY(-110%); opacity: 0; }
  10%  { opacity: 1; }
  90%  { opacity: 1; }
  100% { transform: translateY(110%); opacity: 0; }
}
@keyframes bb-pulse-ring {
  0%   { transform: scale(0.85); opacity: 0.6; }
  70%  { transform: scale(1.4); opacity: 0; }
  100% { transform: scale(1.4); opacity: 0; }
}
`;

let keyframesInjected = false;
function StyleOnce() {
  if (typeof document !== "undefined" && !keyframesInjected) {
    const existing = document.getElementById("bb-render-viewport-styles");
    if (!existing) {
      const tag = document.createElement("style");
      tag.id = "bb-render-viewport-styles";
      tag.textContent = VIEWPORT_KEYFRAMES;
      document.head.appendChild(tag);
    }
    keyframesInjected = true;
  }
  return null;
}

// Box dimensions (px) for the CSS-3D enclosure (tall pedestal proportions).
const BOX_W = 130;
const BOX_H = 220;
const BOX_D = 100;

type FaceSpec = {
  className: string;
  style: CSSProperties;
};

function buildFaces(): FaceSpec[] {
  const halfD = BOX_D / 2;
  const faceBase =
    "absolute border backdrop-blur-sm transition-colors";
  return [
    // Front
    {
      className: `${faceBase} border-indigo-300/30 bg-indigo-400/[0.06]`,
      style: {
        width: BOX_W,
        height: BOX_H,
        left: 0,
        top: 0,
        transform: `translateZ(${halfD}px)`,
      },
    },
    // Back
    {
      className: `${faceBase} border-violet-300/25 bg-violet-400/[0.05]`,
      style: {
        width: BOX_W,
        height: BOX_H,
        left: 0,
        top: 0,
        transform: `translateZ(-${halfD}px) rotateY(180deg)`,
      },
    },
    // Right
    {
      className: `${faceBase} border-cyan-300/25 bg-cyan-400/[0.05]`,
      style: {
        width: BOX_D,
        height: BOX_H,
        left: BOX_W / 2 - BOX_D / 2,
        top: 0,
        transform: `rotateY(90deg) translateZ(${BOX_W / 2}px)`,
      },
    },
    // Left
    {
      className: `${faceBase} border-cyan-300/25 bg-cyan-400/[0.05]`,
      style: {
        width: BOX_D,
        height: BOX_H,
        left: BOX_W / 2 - BOX_D / 2,
        top: 0,
        transform: `rotateY(-90deg) translateZ(${BOX_W / 2}px)`,
      },
    },
    // Top
    {
      className: `${faceBase} border-indigo-200/40 bg-indigo-300/[0.10]`,
      style: {
        width: BOX_W,
        height: BOX_D,
        left: 0,
        top: BOX_H / 2 - BOX_D / 2,
        transform: `rotateX(90deg) translateZ(${BOX_H / 2}px)`,
      },
    },
    // Bottom
    {
      className: `${faceBase} border-violet-200/30 bg-violet-300/[0.07]`,
      style: {
        width: BOX_W,
        height: BOX_D,
        left: 0,
        top: BOX_H / 2 - BOX_D / 2,
        transform: `rotateX(-90deg) translateZ(${BOX_H / 2}px)`,
      },
    },
  ];
}

type ComponentBlock = {
  w: number;
  h: number;
  d: number;
  x: number;
  y: number;
  z: number;
  className: string;
};

const INNER_BLOCKS: ComponentBlock[] = [
  {
    w: 80,
    h: 34,
    d: 60,
    x: 0,
    y: 64,
    z: 0,
    className: "border-cyan-300/40 bg-cyan-400/15",
  },
  {
    w: 70,
    h: 26,
    d: 50,
    x: 0,
    y: 14,
    z: 6,
    className: "border-indigo-300/40 bg-indigo-400/15",
  },
  {
    w: 60,
    h: 20,
    d: 44,
    x: 0,
    y: -28,
    z: -4,
    className: "border-violet-300/45 bg-violet-400/15",
  },
  {
    w: 50,
    h: 14,
    d: 38,
    x: 0,
    y: -62,
    z: 2,
    className: "border-fuchsia-300/40 bg-fuchsia-400/15",
  },
];

function InnerBlock({ block }: { block: ComponentBlock }) {
  const halfD = block.d / 2;
  const faceBase = "absolute border backdrop-blur-[1px]";
  return (
    <div
      className="absolute"
      style={{
        width: block.w,
        height: block.h,
        left: BOX_W / 2 - block.w / 2 + block.x,
        top: BOX_H / 2 - block.h / 2 + block.y,
        transformStyle: "preserve-3d",
        transform: `translateZ(${block.z}px)`,
      }}
    >
      <div
        className={`${faceBase} ${block.className}`}
        style={{
          width: block.w,
          height: block.h,
          transform: `translateZ(${halfD}px)`,
        }}
      />
      <div
        className={`${faceBase} ${block.className}`}
        style={{
          width: block.w,
          height: block.h,
          transform: `translateZ(-${halfD}px) rotateY(180deg)`,
        }}
      />
      <div
        className={`${faceBase} ${block.className}`}
        style={{
          width: block.d,
          height: block.h,
          left: block.w / 2 - block.d / 2,
          transform: `rotateY(90deg) translateZ(${block.w / 2}px)`,
        }}
      />
      <div
        className={`${faceBase} ${block.className}`}
        style={{
          width: block.d,
          height: block.h,
          left: block.w / 2 - block.d / 2,
          transform: `rotateY(-90deg) translateZ(${block.w / 2}px)`,
        }}
      />
      <div
        className={`${faceBase} ${block.className}`}
        style={{
          width: block.w,
          height: block.d,
          top: block.h / 2 - block.d / 2,
          transform: `rotateX(90deg) translateZ(${block.h / 2}px)`,
        }}
      />
    </div>
  );
}

function Enclosure({ status }: { status: "idle" | "rendering" | "ready" | "error" }) {
  const faces = buildFaces();
  const spinning = status === "rendering" || status === "ready";
  const duration = status === "rendering" ? "14s" : "26s";
  const boxStyle: CSSProperties = {
    width: BOX_W,
    height: BOX_H,
    transformStyle: "preserve-3d",
    transform: "rotateX(-18deg) rotateY(0deg)",
    animation: spinning
      ? `bb-spin3d ${duration} linear infinite`
      : undefined,
  };

  return (
    <div
      className="relative"
      style={{
        perspective: 900,
        animation: "bb-float 6s ease-in-out infinite",
      }}
    >
      <div className="relative" style={boxStyle}>
        {faces.map((face, i) => (
          <div key={i} className={face.className} style={face.style} />
        ))}
        {INNER_BLOCKS.map((block, i) => (
          <InnerBlock key={i} block={block} />
        ))}
      </div>
      {/* Soft reflection beneath the box */}
      <div
        className="pointer-events-none absolute left-1/2 top-full h-10 w-40 -translate-x-1/2 rounded-[50%] bg-indigo-500/20 blur-2xl"
        aria-hidden
      />
    </div>
  );
}

function ToolbarButton({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className="grid h-8 w-8 place-items-center rounded-full border border-white/10 bg-white/5 text-slate-300 backdrop-blur-md transition-colors hover:border-white/20 hover:bg-white/10 hover:text-white"
    >
      {children}
    </button>
  );
}

const ICON_STROKE =
  "h-4 w-4" as const;

function RotateIcon() {
  return (
    <svg
      className={ICON_STROKE}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M21 12a9 9 0 1 1-3-6.7" />
      <path d="M21 4v4h-4" />
    </svg>
  );
}

function ZoomInIcon() {
  return (
    <svg
      className={ICON_STROKE}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <circle cx="11" cy="11" r="7" />
      <path d="m21 21-4.3-4.3M11 8v6M8 11h6" />
    </svg>
  );
}

function ZoomOutIcon() {
  return (
    <svg
      className={ICON_STROKE}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <circle cx="11" cy="11" r="7" />
      <path d="m21 21-4.3-4.3M8 11h6" />
    </svg>
  );
}

function ResetIcon() {
  return (
    <svg
      className={ICON_STROKE}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M3 12a9 9 0 1 0 9-9 9 9 0 0 0-7 3.3" />
      <path d="M3 4v3h3" />
    </svg>
  );
}

export default function RenderViewport({
  project,
}: {
  project: WorkspaceProject | null;
}) {
  const status = project?.status ?? "idle";
  const modeLabel = project ? MODE_META[project.mode].label : null;
  const headerName = project ? project.name : "No build selected";
  const assemblyProject = project?.project;
  const showAssembly3D =
    assemblyProject != null && assemblyProject.components.length > 0;

  return (
    <div className="relative flex h-full flex-col overflow-hidden bg-zinc-950 text-slate-100">
      <StyleOnce />

      {/* Header strip */}
      <div className="relative z-20 flex items-center gap-3 border-b border-white/10 bg-zinc-950/70 px-4 py-3 backdrop-blur-md">
        <div className="flex min-w-0 items-center gap-2">
          <span
            className={`h-2 w-2 shrink-0 rounded-full ${
              status === "ready"
                ? "bg-emerald-400"
                : status === "rendering"
                  ? "animate-pulse bg-amber-400"
                  : "bg-slate-600"
            }`}
            aria-hidden
          />
          <span className="truncate text-sm font-medium text-slate-200">
            {headerName}
          </span>
        </div>
        {modeLabel && (
          <span className="shrink-0 rounded-full border border-indigo-400/30 bg-indigo-500/10 px-2.5 py-0.5 text-xs font-medium text-indigo-200">
            {modeLabel}
          </span>
        )}
        <span className="ml-auto hidden shrink-0 rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[11px] font-medium uppercase tracking-wide text-slate-400 sm:inline">
          {showAssembly3D ? "3D assembly · isometric" : "Concept render · preview"}
        </span>
      </div>

      {/* Scene */}
      <div className="relative flex-1 overflow-hidden">
        {/* Gradient lighting glows */}
        <div
          className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-indigo-600/20 blur-3xl"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute -right-20 top-10 h-72 w-72 rounded-full bg-violet-600/20 blur-3xl"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute bottom-0 left-1/3 h-72 w-72 rounded-full bg-cyan-500/10 blur-3xl"
          aria-hidden
        />

        {/* Perspective grid floor */}
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 opacity-[0.35]"
          style={{
            transform: "perspective(600px) rotateX(62deg)",
            transformOrigin: "bottom center",
            backgroundImage:
              "linear-gradient(to right, rgba(129,140,248,0.18) 1px, transparent 1px), linear-gradient(to bottom, rgba(129,140,248,0.18) 1px, transparent 1px)",
            backgroundSize: "44px 44px",
            maskImage:
              "linear-gradient(to top, black 10%, transparent 85%)",
            WebkitMaskImage:
              "linear-gradient(to top, black 10%, transparent 85%)",
          }}
          aria-hidden
        />

        {/* Vignette */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse at center, transparent 40%, rgba(0,0,0,0.55) 100%)",
          }}
          aria-hidden
        />

        {/* Floating toolbar */}
        <div className="absolute right-4 top-4 z-20 flex flex-col gap-2 rounded-full border border-white/10 bg-white/[0.04] p-1.5 backdrop-blur-md">
          <ToolbarButton label="Orbit">
            <RotateIcon />
          </ToolbarButton>
          <ToolbarButton label="Zoom in">
            <ZoomInIcon />
          </ToolbarButton>
          <ToolbarButton label="Zoom out">
            <ZoomOutIcon />
          </ToolbarButton>
          <ToolbarButton label="Reset view">
            <ResetIcon />
          </ToolbarButton>
        </div>

        {showAssembly3D && assemblyProject ? (
          <div className="absolute inset-0 z-[5] p-3 pt-2">
            <AssemblyScene3D project={assemblyProject} />
          </div>
        ) : (
          <div className="absolute inset-0 grid place-items-center">
            <div className="relative">
              <Enclosure status={status} />

              {status === "rendering" && (
                <div
                  className="pointer-events-none absolute left-1/2 top-1/2 -z-0 h-[260px] w-[220px] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-lg"
                  aria-hidden
                >
                  <div
                    className="absolute inset-x-0 h-16 bg-gradient-to-b from-transparent via-cyan-400/30 to-transparent"
                    style={{ animation: "bb-scan 2.4s ease-in-out infinite" }}
                  />
                </div>
              )}
            </div>
          </div>
        )}

        {/* Empty state overlay */}
        {status === "idle" && (
          <div className="absolute inset-0 z-10 grid place-items-center px-6">
            <div className="max-w-xs rounded-2xl border border-white/10 bg-zinc-950/40 px-6 py-5 text-center backdrop-blur-sm">
              <div className="mb-2 text-2xl">🧊</div>
              <p className="text-sm font-medium text-slate-300">
                Fill in the brief to generate a concept render.
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Your enclosure preview appears here.
              </p>
            </div>
          </div>
        )}

        {/* Rendering overlay */}
        {status === "rendering" && (
          <div className="absolute inset-x-0 bottom-0 z-10 flex justify-center px-6 pb-8">
            <div className="flex items-center gap-3 rounded-full border border-white/10 bg-zinc-950/60 px-4 py-2 backdrop-blur-md">
              <span className="relative grid h-4 w-4 place-items-center">
                <span
                  className="absolute h-4 w-4 rounded-full bg-cyan-400/40"
                  style={{
                    animation: "bb-pulse-ring 1.6s ease-out infinite",
                  }}
                />
                <span className="h-2 w-2 rounded-full bg-cyan-300" />
              </span>
              <span className="text-sm font-medium text-slate-200">
                Generating concept…
              </span>
            </div>
          </div>
        )}

        {/* Ready caption */}
        {status === "ready" && (
          <div className="absolute inset-x-0 bottom-0 z-10 flex justify-center px-6 pb-6">
            <p className="rounded-full border border-white/10 bg-zinc-950/50 px-4 py-1.5 text-center text-xs text-slate-400 backdrop-blur-md">
              Concept render — not to scale. Preliminary visualization only.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
