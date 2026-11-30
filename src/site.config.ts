/**
 * Which kind of tour this is, and its branding. The top bar, browser tab and
 * search box follow these. (Also update <title> and the description in index.html.)
 */

/**
 * - "general": a story tour of anything (a process, a product, a business). Learn lessons only.
 * - "code": a tour of a codebase. Learn, plus Errors (a health check with file:line) and
 *   Improve (a load lab and what a production app still needs), drawn from src/code/model/data/app-model.json.
 */
export type Profile = "general" | "code";

export const site = {
  /** Set VITE_PROFILE ("general" or "code") and VITE_DEPTH ("overview" or "technical") in .env; `npm run dev:code` previews the code profile. */
  profile: __PROFILE__ as Profile,
  /** Brand in the top bar: name, then an emphasised word. */
  name: "Visualize",
  accent: "anything",
  /** Shown in the browser tab after the lesson title. */
  title: "Visualize Anything",
  /** "built by" credit on the right of the top bar. Set to "" to hide it. */
  credit: "your team",
  /** One letter in the credit badge. */
  creditMark: "V",
  /** Placeholder in the Ctrl K search box. */
  searchHint: "Search lessons…",
};
