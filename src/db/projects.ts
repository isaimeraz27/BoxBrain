import type { Project } from "@boxbrain/core";
import {
  requireSupabaseAdmin,
  type ProjectInsert,
  type ProjectRow,
  type ProjectUpdate,
} from "./client.js";

export type ComponentLink = {
  url: string;
  quantity: number;
};

export type CreateProjectInput = {
  project: Project;
  component_links?: ComponentLink[];
  user_id?: string | null;
};

export type UpdateProjectInput = {
  name?: string;
  payload?: Project | Record<string, unknown>;
  component_links?: ComponentLink[] | null;
};

function rowToSummary(row: ProjectRow) {
  return {
    id: row.id,
    name: row.name,
    user_id: row.user_id,
    payload: row.payload as Project,
    component_links: row.component_links as ComponentLink[] | null,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export async function createProject(input: CreateProjectInput) {
  const supabase = requireSupabaseAdmin();
  const { project, component_links, user_id } = input;

  const insert: ProjectInsert = {
    user_id: user_id ?? null,
    name: project.name,
    payload: project,
    component_links: component_links ?? null,
  };

  const { data, error } = await supabase
    .from("projects")
    .insert(insert)
    .select()
    .single();

  if (error) throw new Error(`Failed to create project: ${error.message}`);
  return rowToSummary(data);
}

export async function getProjectById(projectId: string) {
  const supabase = requireSupabaseAdmin();
  const { data, error } = await supabase
    .from("projects")
    .select()
    .eq("id", projectId)
    .maybeSingle();

  if (error) throw new Error(`Failed to fetch project: ${error.message}`);
  if (!data) return null;
  return rowToSummary(data);
}

export async function listProjects(options?: { userId?: string; limit?: number }) {
  const supabase = requireSupabaseAdmin();
  let query = supabase
    .from("projects")
    .select()
    .order("updated_at", { ascending: false });

  if (options?.userId) {
    query = query.eq("user_id", options.userId);
  }
  if (options?.limit) {
    query = query.limit(options.limit);
  }

  const { data, error } = await query;
  if (error) throw new Error(`Failed to list projects: ${error.message}`);
  return (data ?? []).map(rowToSummary);
}

export async function updateProject(projectId: string, input: UpdateProjectInput) {
  const supabase = requireSupabaseAdmin();
  const patch: ProjectUpdate = {};
  if (input.name !== undefined) patch.name = input.name;
  if (input.payload !== undefined) patch.payload = input.payload;
  if (input.component_links !== undefined) patch.component_links = input.component_links;

  const { data, error } = await supabase
    .from("projects")
    .update(patch)
    .eq("id", projectId)
    .select()
    .single();

  if (error) throw new Error(`Failed to update project: ${error.message}`);
  return rowToSummary(data);
}

export async function deleteProject(projectId: string) {
  const supabase = requireSupabaseAdmin();
  const { error } = await supabase.from("projects").delete().eq("id", projectId);
  if (error) throw new Error(`Failed to delete project: ${error.message}`);
}

/** Reconstruct a @boxbrain/core Project from a stored row (uses DB uuid as id). */
export function projectRowToCoreProject(row: ReturnType<typeof rowToSummary>): Project {
  const stored = row.payload;
  return {
    ...stored,
    id: row.id,
    name: row.name,
  };
}
