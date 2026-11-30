import type { AppModel, FixStatus } from "./model/types";
import mockModel from "./model/data/app-model.json";

/**
 * Where the dashboard gets its data. Today: the bundled sample analysis (mock).
 * Set VITE_API_URL to the backend (docs/blueprint/contract.md, "HTTP API") to use real data.
 */
export interface ApplyResult { status: FixStatus; prUrl?: string }

export interface CodeApi {
  /** "mock" shows a "sample data" badge in the UI, so nobody mistakes it for a real analysis. */
  readonly source: "mock" | "live";
  loadModel(signal?: AbortSignal): Promise<AppModel>;
  applyFix(fixId: string): Promise<ApplyResult>;
}

const MOCK_APPLY_MS = 1600;

export const mockApi: CodeApi = {
  source: "mock",
  async loadModel() {
    return structuredClone(mockModel as AppModel);
  },
  async applyFix() {
    await new Promise((r) => setTimeout(r, MOCK_APPLY_MS));
    // No real pull request in mock mode, so no link: the UI says "PR opened (sample)".
    return { status: "pr_open" };
  },
};

async function json<T>(res: Response): Promise<T> {
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} from ${res.url}`);
  return (await res.json()) as T;
}

export function httpApi(baseUrl: string): CodeApi {
  const base = baseUrl.replace(/\/+$/, "");
  return {
    source: "live",
    loadModel: (signal) => fetch(`${base}/api/analysis/latest`, { signal }).then((r) => json<AppModel>(r)),
    applyFix: (fixId) =>
      fetch(`${base}/api/fixes/${encodeURIComponent(fixId)}/apply`, { method: "POST" }).then((r) => json<ApplyResult>(r)),
  };
}

export function createApi(): CodeApi {
  const url = import.meta.env.VITE_API_URL as string | undefined;
  return url ? httpApi(url) : mockApi;
}
