import type { Warning } from "../types";
import { SEVERITY_META } from "../ui";

export default function WarningCard({ warning }: { warning: Warning }) {
  const meta = SEVERITY_META[warning.severity];

  return (
    <div
      className={`flex gap-3 rounded-lg border ${meta.border} ${meta.bg} p-3`}
    >
      {/* Left severity color bar */}
      <div className={`w-1 shrink-0 self-stretch rounded-full ${meta.dot}`} />

      <div className="min-w-0 flex-1">
        <div className="flex items-start gap-2">
          <span
            className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs ${meta.text}`}
            aria-hidden="true"
          >
            {meta.icon}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-slate-800">
              {warning.title}
            </p>
            <p className="mt-0.5 text-sm text-slate-500">{warning.message}</p>

            {warning.affected_components &&
              warning.affected_components.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {warning.affected_components.map((component) => (
                    <span
                      key={component}
                      className="rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[11px] text-slate-600"
                    >
                      {component}
                    </span>
                  ))}
                </div>
              )}
          </div>
        </div>
      </div>
    </div>
  );
}
