import { useMemo } from "react";
import type { WorkspaceProject } from "./types";
import { MODE_META } from "./types";
const markUrl = "/boxbrain-mark.svg";

function relativeTime(ts: number): string {
  const diff = Date.now() - ts;
  if (diff < 0) return "just now";
  const sec = Math.floor(diff / 1000);
  if (sec < 45) return "just now";
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ago`;
  const day = Math.floor(hr / 24);
  return `${day}d ago`;
}

export default function ProjectsSidebar({
  projects,
  activeId,
  onSelect,
  onNew,
}: {
  projects: WorkspaceProject[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onNew: () => void;
}) {
  const sorted = useMemo(
    () => [...projects].sort((a, b) => b.createdAt - a.createdAt),
    [projects],
  );

  return (
    <aside className="flex h-full w-[272px] shrink-0 flex-col border-r border-white/10 bg-zinc-950 text-slate-200">
      {/* Brand + New build (pinned top) */}
      <div className="flex flex-col gap-4 px-4 pb-3 pt-5">
        <div className="flex items-center gap-2.5">
          <img
            src={markUrl}
            alt=""
            className="h-7 w-7 shrink-0 select-none"
            draggable={false}
          />
          <span className="text-[15px] font-semibold tracking-tight text-white">
            BoxBrain
          </span>
        </div>

        <button
          type="button"
          onClick={onNew}
          className="group flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-indigo-500 to-violet-500 px-3 py-2.5 text-sm font-medium text-white shadow-lg shadow-indigo-500/20 transition-all hover:from-indigo-400 hover:to-violet-400 hover:shadow-indigo-500/30 active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300/70"
        >
          <span className="text-base leading-none">+</span>
          New build
        </button>
      </div>

      {/* Projects label */}
      <div className="px-4 pb-1.5 pt-1">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          Projects
        </span>
      </div>

      {/* Scrollable list */}
      <nav className="min-h-0 flex-1 overflow-y-auto px-2 pb-2">
        {sorted.length === 0 ? (
          <p className="px-2 py-4 text-xs leading-relaxed text-slate-500">
            No builds yet — start one above.
          </p>
        ) : (
          <ul className="flex flex-col gap-0.5">
            {sorted.map((project) => {
              const meta = MODE_META[project.mode];
              const isActive = project.id === activeId;
              return (
                <li key={project.id}>
                  <button
                    type="button"
                    onClick={() => onSelect(project.id)}
                    aria-current={isActive ? "true" : undefined}
                    className={[
                      "group relative flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/60",
                      isActive
                        ? "bg-white/10"
                        : "hover:bg-white/5",
                    ].join(" ")}
                  >
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-y-1.5 left-0 w-0.5 rounded-full bg-gradient-to-b from-indigo-400 to-violet-400"
                      />
                    )}
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-md bg-white/5 text-sm">
                      {meta.icon}
                    </span>
                    <span className="flex min-w-0 flex-col">
                      <span
                        className={[
                          "truncate text-sm leading-tight",
                          isActive
                            ? "font-medium text-white"
                            : "text-slate-200",
                        ].join(" ")}
                      >
                        {project.name}
                      </span>
                      <span className="truncate text-[11px] leading-tight text-slate-500">
                        {meta.short} · {relativeTime(project.createdAt)}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </nav>

      {/* Footer (pinned bottom) */}
      <div className="border-t border-white/10 px-4 py-3">
        <div className="flex items-center gap-2.5">
          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-gradient-to-br from-indigo-500/80 to-violet-500/80 text-xs font-semibold text-white">
            HW
          </span>
          <span className="flex min-w-0 flex-col leading-tight">
            <span className="truncate text-xs font-medium text-slate-300">
              Hardware review
            </span>
            <span className="truncate text-[11px] text-slate-500">
              preview · pre-CAD
            </span>
          </span>
        </div>
      </div>
    </aside>
  );
}
