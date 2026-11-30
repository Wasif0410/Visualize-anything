import { Dashboard, type DashboardExtras } from "../components/Dashboard";
import { CodeProvider, useCode } from "./store";
import { openCounts } from "./model/derive";
import { FindingCard } from "./components/FindingCard";
import { ErrorsHome } from "./modes/errors/ErrorsHome";
import { ImproveHome } from "./modes/improve/ImproveHome";

/**
 * The code profile: the shared tour shell plus the analysis layer. Loads the app
 * model (src/code/model/data/app-model.json), adds the Errors and Improve tabs with
 * their overview pages, and shows the finding a lesson step is about beside it.
 */
export default function CodeApp() {
  return (
    <CodeProvider>
      <CodeDashboard />
    </CodeProvider>
  );
}

function CodeDashboard() {
  const { model, fixStatus } = useCode();
  const counts = openCounts(model, fixStatus);

  const extras: DashboardExtras = {
    tabCount: (mode) =>
      mode === "errors" ? { count: counts.errors + counts.warnings, tone: counts.errors ? "error" : "warning" }
      : mode === "improve" ? { count: counts.improvements, tone: "improvement" }
      : undefined,
    overview: (mode) => (mode === "errors" ? <ErrorsHome /> : mode === "improve" ? <ImproveHome /> : undefined),
    aside: (lesson, step) => {
      const id = lesson.steps[step]?.findingId ?? lesson.findingId;
      const finding = id ? model.findings.find((f) => f.id === id) : undefined;
      return finding ? <FindingCard finding={finding} compact /> : undefined;
    },
    repo: { name: model.repo.name, url: model.repo.url },
    sample: model.repo.sample === true,
  };
  return <Dashboard extras={extras} />;
}
