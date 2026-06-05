export { getSupabaseConfig, isSupabaseConfigured } from "./config.js";
export {
  getSupabaseAdmin,
  requireSupabaseAdmin,
  SupabaseNotConfiguredError,
  type Database,
  type ProjectRow,
  type AnalysisSnapshotRow,
  type AIReportRow,
} from "./client.js";
export {
  createProject,
  getProjectById,
  listProjects,
  updateProject,
  deleteProject,
  projectRowToCoreProject,
  type ComponentLink,
  type CreateProjectInput,
  type UpdateProjectInput,
} from "./projects.js";
export {
  saveAnalysisSnapshot,
  getLatestAnalysisSnapshot,
  listAnalysisSnapshots,
} from "./analysis-snapshots.js";
export {
  saveAIReport,
  getLatestAIReport,
  type ReportSource as DbReportSource,
} from "./ai-reports.js";
export {
  runAndPersistProjectWorkflow,
  reanalyzeAndPersist,
  type PersistedWorkflowResult,
} from "./workflow.js";
