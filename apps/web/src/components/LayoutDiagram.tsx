import type { AnalysisResult, Project, LayoutZone, Component } from "../types";
import { CATEGORY_META } from "../ui";

// LayoutDiagram — a simple, attractive 2D concept layout of what goes inside
// the enclosure. This is NOT real CAD; it communicates a reasonable concept
// using inline SVG. Zone coordinates arrive in a 0–100 normalized space
// (percent of the enclosure interior) and are mapped to the inner pixel rect.

// ----- viewBox + canvas geometry ----------------------------------------
const VB_W = 400;
const VB_H = 560;
const PAD = 24; // outer padding around the enclosure
const TOP_LABEL = 18; // headroom for the dimension label above the box

// A soft, friendly palette cycled per zone (tint / stroke / text).
const ZONE_COLORS: ReadonlyArray<{ fill: string; stroke: string; text: string }> = [
  { fill: "#eef2ff", stroke: "#a5b4fc", text: "#4338ca" }, // indigo
  { fill: "#ecfdf5", stroke: "#6ee7b7", text: "#047857" }, // emerald
  { fill: "#fffbeb", stroke: "#fcd34d", text: "#b45309" }, // amber
  { fill: "#f8fafc", stroke: "#cbd5e1", text: "#334155" }, // slate
  { fill: "#fdf2f8", stroke: "#f9a8d4", text: "#be185d" }, // pink
  { fill: "#f0fdfa", stroke: "#5eead4", text: "#0f766e" }, // teal
];

type Rect = { x: number; y: number; w: number; h: number };

// Fit a rect with the enclosure's width:height aspect ratio inside the
// available drawing area (between padding, below the dimension label).
function fitEnclosure(widthMm: number, heightMm: number): Rect {
  const availW = VB_W - PAD * 2;
  const availH = VB_H - PAD * 2 - TOP_LABEL;
  const safeW = widthMm > 0 ? widthMm : 1;
  const safeH = heightMm > 0 ? heightMm : 1;
  const aspect = safeW / safeH;
  let w = availW;
  let h = w / aspect;
  if (h > availH) {
    h = availH;
    w = h * aspect;
  }
  const x = PAD + (availW - w) / 2;
  const y = PAD + TOP_LABEL + (availH - h) / 2;
  return { x, y, w, h };
}

// Clamp a normalized 0–100 zone into the enclosure inner rect (with a small
// inset so zone borders don't kiss the enclosure wall).
function zoneToRect(zone: LayoutZone, box: Rect): Rect {
  const inset = 6;
  const innerX = box.x + inset;
  const innerY = box.y + inset;
  const innerW = box.w - inset * 2;
  const innerH = box.h - inset * 2;
  const nx = Math.max(0, Math.min(100, zone.x));
  const ny = Math.max(0, Math.min(100, zone.y));
  const nw = Math.max(0, Math.min(100 - nx, zone.width));
  const nh = Math.max(0, Math.min(100 - ny, zone.height));
  return {
    x: innerX + (nx / 100) * innerW,
    y: innerY + (ny / 100) * innerH,
    w: (nw / 100) * innerW,
    h: (nh / 100) * innerH,
  };
}

// Truncate a label so chips stay readable.
function short(name: string, max = 14): string {
  return name.length > max ? `${name.slice(0, max - 1)}…` : name;
}

export default function LayoutDiagram({
  result,
  project,
}: {
  result: AnalysisResult;
  project: Project;
}) {
  const { enclosure } = project;
  const box = fitEnclosure(enclosure.width_mm, enclosure.height_mm);
  const zones = result.layout?.zones ?? [];

  const byId = new Map<string, Component>();
  for (const c of project.components) byId.set(c.id, c);

  const dimsLabel = `${enclosure.width_mm} × ${enclosure.height_mm} × ${enclosure.depth_mm} mm`;

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4">
      <svg
        viewBox={`0 0 ${VB_W} ${VB_H}`}
        preserveAspectRatio="xMidYMid meet"
        role="img"
        aria-label={`Concept layout for ${project.name}`}
        style={{ width: "100%", height: "auto" }}
      >
        <defs>
          <marker
            id="bb-airflow-arrow"
            viewBox="0 0 10 10"
            refX="5"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M0,0 L10,5 L0,10 z" fill="#bae6fd" />
          </marker>
        </defs>

        {/* Enclosure dimension label */}
        <text
          x={VB_W / 2}
          y={PAD + 4}
          textAnchor="middle"
          fontSize={13}
          fontWeight={600}
          fill="#475569"
        >
          {dimsLabel}
        </text>

        {/* Enclosure body */}
        <rect
          x={box.x}
          y={box.y}
          width={box.w}
          height={box.h}
          rx={10}
          fill="#fafafa"
          stroke="#94a3b8"
          strokeWidth={2}
        />

        {/* Airflow cue: bottom-to-top arrows inside the enclosure */}
        {[0.28, 0.72].map((t) => {
          const ax = box.x + box.w * t;
          return (
            <line
              key={`airflow-${t}`}
              x1={ax}
              y1={box.y + box.h - 10}
              x2={ax}
              y2={box.y + 12}
              stroke="#bae6fd"
              strokeWidth={2}
              strokeDasharray="4 5"
              markerEnd="url(#bb-airflow-arrow)"
            />
          );
        })}

        {/* Zones */}
        {zones.map((zone, zi) => {
          const r = zoneToRect(zone, box);
          const color = ZONE_COLORS[zi % ZONE_COLORS.length];
          const note = zone.notes && zone.notes.length > 0 ? zone.notes[0] : undefined;

          // Lay component chips out in a wrapping grid inside the zone.
          const chipH = 16;
          const chipGap = 4;
          const padIn = 6;
          const labelH = 14;
          const innerLeft = r.x + padIn;
          const innerTop = r.y + labelH + 2;
          const innerW = Math.max(0, r.w - padIn * 2);
          const minChipW = 64;
          const cols = Math.max(1, Math.floor((innerW + chipGap) / (minChipW + chipGap)));
          const chipW = cols > 0 ? (innerW - chipGap * (cols - 1)) / cols : innerW;
          const maxRows = Math.max(0, Math.floor((r.h - labelH - 4 + chipGap) / (chipH + chipGap)));
          const maxChips = Math.max(0, cols * maxRows);

          const comps = zone.components
            .map((id) => byId.get(id))
            .filter((c): c is Component => Boolean(c));
          const shown = comps.slice(0, maxChips);
          const overflow = comps.length - shown.length;

          return (
            <g key={`${zone.name}-${zi}`}>
              <rect
                x={r.x}
                y={r.y}
                width={r.w}
                height={r.h}
                rx={8}
                fill={color.fill}
                fillOpacity={0.85}
                stroke={color.stroke}
                strokeWidth={1.5}
              />
              {/* Zone name */}
              <text
                x={r.x + padIn}
                y={r.y + 11}
                fontSize={10}
                fontWeight={700}
                fill={color.text}
              >
                {short(zone.name, Math.max(6, Math.floor(r.w / 6)))}
              </text>

              {/* Component chips */}
              {shown.map((c, ci) => {
                const col = ci % cols;
                const row = Math.floor(ci / cols);
                const cx = innerLeft + col * (chipW + chipGap);
                const cy = innerTop + row * (chipH + chipGap);
                const meta = CATEGORY_META[c.category] ?? CATEGORY_META.other;
                const qty = c.quantity > 1 ? ` ×${c.quantity}` : "";
                const maxChars = Math.max(3, Math.floor((chipW - 16) / 4.4));
                const label = `${short(c.name, maxChars)}${qty}`;
                return (
                  <g key={c.id}>
                    <rect
                      x={cx}
                      y={cy}
                      width={chipW}
                      height={chipH}
                      rx={4}
                      fill="#ffffff"
                      stroke={color.stroke}
                      strokeWidth={1}
                    />
                    <text
                      x={cx + 4}
                      y={cy + chipH / 2 + 3.5}
                      fontSize={8}
                      fill="#334155"
                    >
                      <tspan>{meta.icon} </tspan>
                      <tspan>{label}</tspan>
                    </text>
                  </g>
                );
              })}

              {/* Overflow indicator */}
              {overflow > 0 && (
                <text
                  x={r.x + r.w - padIn}
                  y={r.y + r.h - 5}
                  textAnchor="end"
                  fontSize={8}
                  fontStyle="italic"
                  fill={color.text}
                >
                  +{overflow} more
                </text>
              )}

              {/* Empty-zone hint */}
              {comps.length === 0 && (
                <text
                  x={r.x + r.w / 2}
                  y={r.y + r.h / 2 + 3}
                  textAnchor="middle"
                  fontSize={8}
                  fontStyle="italic"
                  fill={color.text}
                  opacity={0.7}
                >
                  {note ? short(note, Math.max(6, Math.floor(r.w / 5))) : "—"}
                </text>
              )}
            </g>
          );
        })}

        {/* Airflow legend marker */}
        <g transform={`translate(${PAD}, ${VB_H - 14})`}>
          <line
            x1={0}
            y1={0}
            x2={18}
            y2={0}
            stroke="#7dd3fc"
            strokeWidth={2}
            strokeDasharray="4 5"
          />
          <text x={24} y={3.5} fontSize={9} fill="#64748b">
            Airflow
          </text>
        </g>
      </svg>

      <p className="mt-2 text-center text-xs text-slate-500">
        Concept layout — not to scale. For visual planning only.
      </p>
    </div>
  );
}
