import type { Component, Project } from "@boxbrain/core";
import type { AnalysisResult } from "@boxbrain/core";
import type { AIReport } from "boxbrain/src/types/ai-report";

export type { Component, Project, AnalysisResult };
export type { AIReport };

export type LinkRow = {
  id: string;
  url: string;
  quantity: number;
};

export type ExtractState = {
  loading: boolean;
  error?: string;
  extractions?: Array<{
    url: string;
    ok: boolean;
    error?: string;
    confidence?: string;
    fields_missing?: string[];
    product_image_url?: string;
  }>;
};

export type ComponentPlacement3D = {
  id: string;
  name: string;
  x: number;
  y: number;
  z: number;
  width: number;
  height: number;
  depth: number;
  product_image_url?: string;
  mesh_url?: string;
  category: Component["category"];
};
