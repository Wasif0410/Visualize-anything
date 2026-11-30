/**
 * The analysis data the dashboard draws: the shared contract with the backend.
 * The code profile writes one of these per analysed repo: src/code/model/data/app-model.json.
 */

export type NodeKind =
  | "client" | "server" | "database" | "cache" | "queue"
  | "external" | "storage" | "cdn" | "ci" | "staging" | "monitoring";

/** "missing" = a production piece the app doesn't have yet (drawn as a ghost box). */
export type Health = "ok" | "warning" | "critical" | "missing";

export interface AppNode {
  id: string;
  kind: NodeKind;
  label: string;
  tech?: string;
  /** Evidence: where in the repo this lives ([] for ghosts). */
  files: string[];
  health: Health;
  /** Requests per second this node handles before it slows down. */
  capacityRps: number;
  /** What this part does in this app, plain English, 1–3 sentences. */
  description?: string;
  conceptId?: string;
}

export interface AppEdge {
  id: string;
  from: string;
  to: string;
  label: string;
  /** Cost of one call along this edge. */
  latencyMs: number;
  /** An N+1 query shows up here, e.g. 50. */
  callsPerRequest: number;
  /** Counted in the page-load latency (p50). */
  mainPath: boolean;
}

export type Category = "scale" | "security" | "reliability" | "prod-readiness";

/** Which dashboard mode a finding belongs to. */
export type FindingType = "error" | "warning" | "improvement";

export interface Evidence {
  file: string;
  line: number;
  snippet: string;
}

export interface Finding {
  id: string;
  type: FindingType;
  title: string;
  category: Category;
  severity: "low" | "medium" | "high";
  nodeId: string;
  evidence?: Evidence;
  lesson: { whatItIs: string; whyItMatters: string; howToFix: string };
  impact?: { metric: "p50LatencyMs"; atUsers: number; before: number; after: number };
  fixId?: string;
  conceptId?: string;
}

/** "previewing": the map shows the app as it would be with this fix in (a simulation; nothing is changed). */
export type FixStatus = "available" | "previewing";

export interface FixPatch {
  nodes?: (Partial<AppNode> & { id: string })[];
  edges?: (Partial<AppEdge> & { id: string })[];
  addNodes?: AppNode[];
  addEdges?: AppEdge[];
}

export interface Fix {
  id: string;
  findingId: string;
  title: string;
  summary: string;
  filesChanged: string[];
  /** What the model looks like once the fix is in, so the map can show before/after. */
  after: FixPatch;
}

export interface Score {
  overall: number;
  scale: number;
  security: number;
  reliability: number;
  prodReadiness: number;
}

export interface AppModel {
  analysisId: string;
  /** `sample`: bundled demo data, not an analysis of a real repo (the top bar says so). */
  repo: { url: string; name: string; branch: string; analyzedAt: string; sample?: boolean };
  overview?: string;
  nodes: AppNode[];
  edges: AppEdge[];
  findings: Finding[];
  fixes: Fix[];
  score: Score;
}
