export async function extractLinks(
  links: Array<{ url: string; quantity?: number; page_text?: string }>,
) {
  const res = await fetch("/api/extract", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ links }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error ?? "Extract failed");
  return data as {
    components: import("@boxbrain/core").Component[];
    extractions: Array<{ url: string; ok: boolean; error?: string }>;
  };
}

export async function analyzeProject(project: import("@boxbrain/core").Project) {
  const res = await fetch("/api/analyze", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ project }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error ?? "Analyze failed");
  return (data.analysis ?? data.result) as import("@boxbrain/core").AnalysisResult;
}

export async function generateReport(
  project: import("@boxbrain/core").Project,
  analysis: import("@boxbrain/core").AnalysisResult,
) {
  const res = await fetch("/api/report", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ project, analysis }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error ?? "Report failed");
  return data as { report: unknown; markdown_export?: string };
}
