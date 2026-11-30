/**
 * Number checks for lesson text, run by scripts/numbers.ts (npm run numbers, part of verify).
 * - checkArithmetic: finds written sums like "50 queries × 4 ms = 200 ms" or "1 / (1 − 0.5) = 2×"
 *   and recomputes them. Words between the numbers are ignored; anything it can't read is skipped,
 *   so it only reports sums that are clearly wrong.
 * - numbersIn: the numbers a text states, to compare with FACTS.md, app-model.json and the plan.
 * Pure, so it is unit-tested (test/numbers.test.ts).
 */

type Tok = { t: "num"; v: number; raw: string } | { t: "op"; v: string } | { t: "(" } | { t: ")" };

const NUM = /^(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d+))?(%?)/;

/** Inline `code` is never checked: it holds quotes, file:line references and versions. */
const stripCode = (s: string) => s.replace(/`[^`]*`/g, " ");

function tokenize(clause: string): Tok[] {
  const out: Tok[] = [];
  let i = 0;
  while (i < clause.length) {
    const c = clause[i];
    const rest = clause.slice(i);
    const prev = clause[i - 1] ?? " ";
    // A word, including one with digits in it ("p99", "v2", "S3"): skipped.
    const word = /^[A-Za-z_][A-Za-z0-9_'’-]*/.exec(rest);
    if (word) { i += word[0].length; continue; }
    const m = NUM.exec(rest);
    if (m) {
      const whole = m[1].replace(/,/g, "") + (m[2] ? `.${m[2]}` : "");
      let v = Number(whole);
      if (m[3]) v /= 100;
      const tail = rest.slice(m[0].length);
      // Units glued on ("200ms", "2x") are fine. Any other letters ("3rd", "4xx", "10k") make it a
      // word, which stops the check for this clause rather than guess what it means.
      if (/^[A-Za-z_]/.test(tail) && !/^(ms|s|x)(?![A-Za-z0-9_])/i.test(tail)) {
        out.push({ t: "op", v: "word" });
        i += m[0].length + (/^[A-Za-z0-9_]+/.exec(tail)?.[0].length ?? 0);
        continue;
      }
      out.push({ t: "num", v, raw: m[0] });
      i += m[0].length;
      continue;
    }
    // "2× slower": a × glued to a number and followed by a word is a multiplier, not a sign.
    if (c === "×" && /\d/.test(prev) && !/^×\s*[\d(]/.test(rest)) { i++; continue; }
    if (c === "×" || c === "*" || c === "÷" || c === "/" || c === "+" || c === "−") { out.push({ t: "op", v: c }); i++; continue; }
    // A hyphen is a minus only with spaces on both sides ("1 - 0.5"), never inside a word.
    if (c === "-" && prev === " " && clause[i + 1] === " ") { out.push({ t: "op", v: "−" }); i++; continue; }
    if (c === "(") { out.push({ t: "(" }); i++; continue; }
    if (c === ")") { out.push({ t: ")" }); i++; continue; }
    i++;
  }
  // Words between numbers and operators are dropped ("10,000 users × 10% active"), but a word
  // marker (a number glued to letters) breaks the expression so nothing is guessed.
  return out;
}

/** Evaluate tokens as an expression; null if they don't form one. */
function evaluate(toks: Tok[]): number | null {
  let p = 0;
  const peek = () => toks[p];
  function primary(): number | null {
    const t = peek();
    if (!t) return null;
    if (t.t === "num") { p++; return t.v; }
    if (t.t === "(") {
      p++;
      const v = sum();
      if (v === null || peek()?.t !== ")") return null;
      p++;
      return v;
    }
    return null;
  }
  function product(): number | null {
    let v = primary();
    while (v !== null) {
      const t = peek();
      if (t?.t !== "op" || !"×*÷/".includes(t.v)) break;
      p++;
      const r = primary();
      if (r === null) return null;
      v = t.v === "×" || t.v === "*" ? v * r : r === 0 ? null : v / r;
    }
    return v;
  }
  function sum(): number | null {
    let v = product();
    while (v !== null) {
      const t = peek();
      if (t?.t !== "op" || (t.v !== "+" && t.v !== "−")) break;
      p++;
      const r = product();
      if (r === null) return null;
      v = t.v === "+" ? v + r : v - r;
    }
    return v;
  }
  const v = sum();
  return v !== null && p === toks.length ? v : null;
}

export interface SumProblem { text: string; got: number; expected: number }

/** Allowed slack: the rounding of the written result (its last digit), or 1.5%, whichever is larger. */
function close(computed: number, written: number, raw: string): boolean {
  const decimals = (raw.replace(/%$/, "").split(".")[1] ?? "").length;
  let unit = 10 ** -decimals;
  if (raw.endsWith("%")) unit /= 100;
  // "about 7×" for 6.67: a written whole number may be rounded to that whole number.
  return Math.abs(computed - written) <= Math.max(unit / 2 + 1e-9, Math.abs(written) * 0.015);
}

/** Written sums in `text` whose result doesn't match the numbers before the "=". */
export function checkArithmetic(text: string): SumProblem[] {
  const problems: SumProblem[] = [];
  // Clauses end at sentence breaks; a comma or colon also ends one, so "step 3: 4 × 5 = 20" reads cleanly.
  for (const clause of stripCode(text).split(/(?<=[.!?;:])\s+|,\s+(?![\d])|\n/)) {
    const parts = clause.split(/\s(=|≈)\s/);
    for (let k = 2; k < parts.length; k += 2) {
      const lhs = tokenize(parts[k - 2]);
      const rhs = tokenize(parts[k]);
      // The written result: a number, or a sum itself ("= 80 + 80 + 4,000"), read as far as it goes.
      let first: { v: number; raw: string } | null = null;
      for (let e = rhs.length; e > 0 && !first; e--) {
        if (rhs[0].t !== "num" && rhs[0].t !== "(") break;
        const v = evaluate(rhs.slice(0, e));
        if (v !== null) first = e === 1 && rhs[0].t === "num" ? rhs[0] : { v, raw: String(v) };
      }
      if (!first) continue;
      // "≈ 10,000", "about 10,000": a rounded result, so allow 10%.
      const rough = parts[k - 1] === "≈" || /^\s*(about|around|roughly|nearly|almost|over|under|some|~)/i.test(parts[k]);
      if (lhs.some((t) => t.t === "op" && t.v === "word")) continue;
      // The longest run of tokens ending at the "=" that forms an expression with an operator.
      for (let s = 0; s < lhs.length; s++) {
        const tail = lhs.slice(s);
        if (!tail.some((t) => t.t === "op")) break;
        const v = evaluate(tail);
        if (v === null) continue;
        // A result written in other units (4 ms × 50 = 0.2 s) is fine too.
        const w = first;
        const slack = rough ? 0.1 : 0.015;
        const ok = [1, 1000, 0.001].some((f) => close(v, w.v * f, w.raw) || Math.abs(v - w.v * f) <= Math.abs(w.v * f) * slack);
        if (!ok) problems.push({ text: `${parts[k - 2].trim()} ${parts[k - 1]} ${parts[k].trim()}`, got: v, expected: w.v });
        break;
      }
    }
  }
  return problems;
}

/** The quantities a text states (inline code skipped), as numbers; percentages as fractions. */
export function numbersIn(text: string): { v: number; raw: string }[] {
  const out: { v: number; raw: string }[] = [];
  // "line 27", "lines 14–18" point at code (the file:line test checks those), not quantities.
  const prose = stripCode(text).replace(/\blines?\s+\d+(?:\s*[–-]\s*\d+)?/gi, " ");
  for (const t of tokenize(prose)) if (t.t === "num") out.push({ v: t.v, raw: t.raw });
  return out;
}
