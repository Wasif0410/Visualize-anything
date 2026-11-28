import type { SceneNode } from "../../types";
import { modelFor, type ModelKind } from "../../lib/modelKind";
import { AppBox, Block, Database, Desk, StandIn } from "./templates";
import { DEVICE_MODELS } from "./devices";
import { THING_MODELS } from "./things";

/**
 * Model registry: kind → component. Templates live in ./templates.tsx;
 * devices.tsx and things.tsx hold the rest (see content/MODELS.md).
 */
const REGISTRY: Partial<Record<ModelKind, (p: { n: SceneNode }) => React.JSX.Element>> = {
  ...DEVICE_MODELS,
  ...THING_MODELS,
  desk: Desk,
  module: Block,
  database: Database,
  app: AppBox,
};

export function Model({ n }: { n: SceneNode }) {
  const C = REGISTRY[modelFor(n)] ?? StandIn;
  return <C n={n} />;
}
