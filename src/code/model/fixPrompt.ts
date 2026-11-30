import type { AppModel, Finding, Fix } from "./types";
import { formatMs, formatUsers } from "./simulate";

/**
 * Turns a finding into a prompt the user pastes into their own AI coding agent
 * (Claude Code, Codex, Cursor...). Nothing is changed or opened for them: the
 * agent makes the fix in their repo, and they review it.
 *
 * Built only from the finding's own data, so every finding gets a prompt in the
 * same shape. The more specific `lesson.howToFix` and `evidence` are, the better
 * the prompt works.
 */
export function buildFixPrompt(model: AppModel, finding: Finding, fix?: Fix): string {
  const where = finding.evidence ? `\`${finding.evidence.file}:${finding.evidence.line}\`` : undefined;
  const node = model.nodes.find((n) => n.id === finding.nodeId);
  const files = fix?.filesChanged.length ? fix.filesChanged : finding.evidence ? [finding.evidence.file] : node?.files ?? [];
  const kind = finding.type === "improvement" ? "improvement" : finding.type;

  const lines: string[] = [
    `Fix this ${kind} in ${model.repo.url}${model.repo.branch ? ` (branch \`${model.repo.branch}\`)` : ""}.`,
    "",
    `## The problem: ${finding.title}`,
    finding.lesson.whatItIs,
  ];
  if (where) lines.push("", `Where: ${where}`);
  if (finding.evidence) lines.push("", "```", finding.evidence.snippet, "```");
  lines.push("", "## Why it matters", finding.lesson.whyItMatters);
  if (finding.impact) {
    lines.push(`Estimated page load at ${formatUsers(finding.impact.atUsers)} users: ${formatMs(finding.impact.before)} now, about ${formatMs(finding.impact.after)} after the fix.`);
  }
  lines.push("", "## What to change", finding.lesson.howToFix);
  if (fix && fix.summary !== finding.lesson.howToFix) lines.push("", `Expected change (${fix.title.toLowerCase()}): ${fix.summary}`);
  if (files.length) lines.push("", `Files you will most likely touch: ${files.map((f) => `\`${f}\``).join(", ")}.`);
  lines.push(
    "",
    "## Rules",
    "- Read the files above first and confirm the problem is really there before you change anything. If it isn't, stop and tell me.",
    "- Keep the change as small as possible. Don't refactor or reformat unrelated code.",
    "- Never put secrets, keys or passwords in code. Use environment variables, and add any new variable to `.env.example` with a placeholder value.",
    "- Match the project's existing style, libraries and patterns.",
    "",
    "## Check it worked",
    "- Run the project's tests, type check and linter, and fix anything you broke.",
    `- Show me that the problem is gone${where ? ` at ${where}` : ""}: explain what changed and why it fixes "${finding.title}".`,
    "",
    "## When you're done",
    "Give me a short summary I can use as a pull request description: what was wrong, what you changed, and how you checked it. Don't push or open the pull request until I say so.",
  );
  return lines.join("\n");
}
