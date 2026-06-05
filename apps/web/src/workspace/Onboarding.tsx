import { useState } from "react";
import type { BuildMode } from "./types";
import { MODE_META } from "./types";
const lockupUrl = "/boxbrain-lockup.svg";
const markUrl = "/boxbrain-mark.svg";

type ModeAccent = {
  ring: string;
  glow: string;
  badge: string;
  iconRing: string;
  selectedBorder: string;
};

const ACCENTS: Record<BuildMode, ModeAccent> = {
  links: {
    ring: "ring-indigo-400/80",
    glow: "shadow-[0_0_60px_-15px_rgba(99,102,241,0.55)]",
    badge: "from-indigo-500/20 to-indigo-400/5 text-indigo-200 ring-indigo-400/30",
    iconRing: "ring-indigo-400/40 bg-indigo-500/10",
    selectedBorder: "border-indigo-400/60",
  },
  concept: {
    ring: "ring-fuchsia-400/80",
    glow: "shadow-[0_0_60px_-15px_rgba(217,70,239,0.55)]",
    badge: "from-fuchsia-500/20 to-violet-400/5 text-fuchsia-200 ring-fuchsia-400/30",
    iconRing: "ring-fuchsia-400/40 bg-fuchsia-500/10",
    selectedBorder: "border-fuchsia-400/60",
  },
};

const MODES: BuildMode[] = ["links", "concept"];

export default function Onboarding({
  onChoose,
}: {
  onChoose: (mode: BuildMode) => void;
}) {
  const [selected, setSelected] = useState<BuildMode | null>(null);

  const handleRender = () => {
    if (selected) onChoose(selected);
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-slate-950 text-slate-100">
      {/* Background glows */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 left-1/4 h-[40rem] w-[40rem] -translate-x-1/2 rounded-full bg-indigo-600/25 blur-[120px]" />
        <div className="absolute -bottom-48 right-1/4 h-[36rem] w-[36rem] translate-x-1/2 rounded-full bg-fuchsia-600/20 blur-[120px]" />
        <div className="absolute top-1/3 left-1/2 h-[28rem] w-[28rem] -translate-x-1/2 rounded-full bg-violet-600/15 blur-[120px]" />
      </div>

      {/* Faint grid */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.18]"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.06) 1px, transparent 1px)",
          backgroundSize: "44px 44px",
          maskImage:
            "radial-gradient(ellipse 80% 60% at 50% 30%, black 40%, transparent 100%)",
          WebkitMaskImage:
            "radial-gradient(ellipse 80% 60% at 50% 30%, black 40%, transparent 100%)",
        }}
      />

      {/* Content */}
      <div className="relative mx-auto flex min-h-screen w-full max-w-5xl flex-col items-center justify-center px-6 py-16">
        {/* Logo lockup */}
        <div className="mb-10 flex items-center gap-3">
          <img
            src={markUrl}
            alt=""
            aria-hidden="true"
            className="h-9 w-9 drop-shadow-[0_0_20px_rgba(99,102,241,0.5)]"
          />
          <img src={lockupUrl} alt="BoxBrain" className="h-7" />
        </div>

        {/* Headline */}
        <div className="mb-12 text-center">
          <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-xs font-medium uppercase tracking-[0.2em] text-slate-300 backdrop-blur">
            Pre-CAD design review
          </p>
          <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl md:text-6xl">
            <span className="font-light text-slate-200">What goes </span>
            <span className="bg-gradient-to-r from-indigo-400 via-violet-400 to-fuchsia-400 bg-clip-text font-bold text-transparent">
              inside the box?
            </span>
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-lg text-slate-400">
            Two ways to start your build. Pick a path and we&apos;ll render a
            concept you can pressure-test.
          </p>
        </div>

        {/* Split cards */}
        <div className="grid w-full grid-cols-1 gap-5 md:grid-cols-2">
          {MODES.map((mode) => {
            const meta = MODE_META[mode];
            const accent = ACCENTS[mode];
            const isSelected = selected === mode;
            return (
              <button
                key={mode}
                type="button"
                onClick={() => setSelected(mode)}
                aria-pressed={isSelected}
                className={[
                  "group relative flex flex-col items-start rounded-2xl border p-7 text-left backdrop-blur transition duration-200",
                  isSelected
                    ? `${accent.selectedBorder} bg-white/[0.07] ring-2 ${accent.ring} ${accent.glow} scale-[1.02]`
                    : "border-white/10 bg-white/5 hover:-translate-y-1 hover:border-white/20 hover:bg-white/[0.07]",
                ].join(" ")}
              >
                {/* Selected inner glow */}
                {isSelected && (
                  <div className="pointer-events-none absolute inset-0 rounded-2xl bg-gradient-to-b from-white/5 to-transparent" />
                )}

                <div className="relative flex w-full items-start justify-between">
                  <div
                    className={[
                      "flex h-16 w-16 items-center justify-center rounded-2xl text-3xl ring-1 transition",
                      accent.iconRing,
                    ].join(" ")}
                  >
                    <span aria-hidden="true">{meta.icon}</span>
                  </div>
                  <span
                    className={[
                      "rounded-full bg-gradient-to-r px-3 py-1 text-xs font-medium ring-1",
                      accent.badge,
                    ].join(" ")}
                  >
                    {meta.short}
                  </span>
                </div>

                <h2 className="relative mt-6 text-2xl font-semibold tracking-tight text-slate-50">
                  {meta.label}
                </h2>
                <p className="relative mt-1.5 text-sm font-medium text-slate-300">
                  {meta.tagline}
                </p>
                <p className="relative mt-4 text-sm leading-relaxed text-slate-400">
                  {meta.blurb}
                </p>

                {/* Selection indicator */}
                <div className="relative mt-6 flex items-center gap-2 text-sm font-medium">
                  <span
                    className={[
                      "flex h-5 w-5 items-center justify-center rounded-full border transition",
                      isSelected
                        ? "border-transparent bg-gradient-to-r from-indigo-400 to-fuchsia-400 text-slate-950"
                        : "border-white/20 text-transparent group-hover:border-white/40",
                    ].join(" ")}
                  >
                    <svg
                      viewBox="0 0 20 20"
                      fill="currentColor"
                      className="h-3 w-3"
                      aria-hidden="true"
                    >
                      <path
                        fillRule="evenodd"
                        d="M16.7 5.3a1 1 0 0 1 0 1.4l-7.5 7.5a1 1 0 0 1-1.4 0L3.3 9.7a1 1 0 1 1 1.4-1.4l3.3 3.29 6.8-6.8a1 1 0 0 1 1.4 0Z"
                        clipRule="evenodd"
                      />
                    </svg>
                  </span>
                  <span
                    className={
                      isSelected ? "text-slate-200" : "text-slate-500"
                    }
                  >
                    {isSelected ? "Selected" : "Select this path"}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Render button */}
        <div className="mt-12 flex flex-col items-center">
          <button
            type="button"
            onClick={handleRender}
            disabled={!selected}
            className={[
              "group relative inline-flex items-center justify-center gap-2 rounded-xl px-10 py-4 text-base font-semibold transition duration-200",
              selected
                ? "bg-gradient-to-r from-indigo-500 to-violet-500 text-white shadow-[0_10px_40px_-10px_rgba(124,58,237,0.8)] hover:from-indigo-400 hover:to-violet-400 hover:shadow-[0_12px_50px_-8px_rgba(124,58,237,0.9)] active:scale-[0.98]"
                : "cursor-not-allowed bg-white/5 text-slate-500 ring-1 ring-white/10",
            ].join(" ")}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-5 w-5"
              aria-hidden="true"
            >
              <path d="m5 12 5 5L20 7" className="opacity-0" />
              <path d="M13 2 3 14h7l-1 8 10-12h-7l1-8z" />
            </svg>
            Render
          </button>
          <p className="mt-3 text-sm text-slate-500">
            {selected ? "Press Render to enter the workspace." : "Choose a path to continue."}
          </p>
        </div>
      </div>
    </div>
  );
}
