/**
 * The eval suite (docs/evals.md). Runs every case against the real model chain,
 * never the mock. Usage: npm run eval   (optional: EVAL_ONLY=E1,E7  EVAL_TAG=low)
 * Writes evals/results/<date>-<model>-<guide>[-tag].md
 */
import { generateText, Output } from "ai";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { z } from "zod";
import { EXAMPLES } from "@/content/examples";
import { critique, CritiqueError, type CritiqueResult } from "@/lib/ai/critique";
import { GROQ_MODEL, getJudgeChain, getModelChain, REASONING_EFFORT } from "@/lib/ai/provider";
import { LENGTH_TARGETS, type Critique } from "@/lib/ai/schema";
import { GUIDE_VERSION } from "@/lib/ai/scoring-guide";
import { validatePlan, type PlanInput } from "@/lib/input";

type Range = [number, number] | null;
type Case = {
  id: string;
  title: string;
  offer?: string;
  channel?: string;
  example?: string;
  pairOf?: string;
  notAllTen?: boolean;
  expected: { icp: Range; channel: Range; offer: Range };
  mustCatch: string[];
};
type Dim = "icp" | "channel" | "offer";
const DIMS: Dim[] = ["icp", "channel", "offer"];

const cases: Case[] = JSON.parse(readFileSync(new URL("./cases.json", import.meta.url), "utf8")).cases;
const only = process.env.EVAL_ONLY?.split(",").map((s) => s.trim());
const selected = only ? cases.filter((c) => only.some((o) => c.id === o || c.pairOf === o)) : cases;
const CONSISTENCY_CASE = "E1";
const CONSISTENCY_RUNS = 3;
const effort = REASONING_EFFORT;
/**
 * Groq's free tier allows 8,000 tokens a minute per model (about 3 critiques). The runner
 * paces itself and waits out a limit once instead of failing the case (step 3 finding S5).
 */
const PAUSE_MS = Number(process.env.EVAL_PAUSE_MS ?? 20_000);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function paced(plan: PlanInput, chain: ReturnType<typeof getModelChain>): Promise<CritiqueResult> {
  await sleep(PAUSE_MS);
  try {
    return await critique(plan, chain);
  } catch (e) {
    if (e instanceof CritiqueError && e.kind === "capacity") {
      console.log("  capacity: waiting 65 s, then one retry");
      await sleep(65_000);
      return critique(plan, chain);
    }
    throw e;
  }
}

if (process.env.AI_PROVIDER === "mock") throw new Error("Evals run against the real model, not the mock.");

function planOf(c: Case): PlanInput {
  if (c.example) {
    const e = EXAMPLES.find((x) => x.id === c.example);
    if (!e) throw new Error(`unknown example ${c.example}`);
    return { offer: e.offer, channel: e.channel };
  }
  const v = validatePlan({ offer: c.offer, channel: c.channel });
  if (!v.ok) throw new Error(`${c.id} fails the app's own input rules: ${JSON.stringify(v.errors)}`);
  return v.plan;
}

const judgeSchema = z.object({
  points: z.array(
    z.object({
      caught: z.boolean().describe("true only if the critique clearly makes this point"),
      evidence: z.string().describe("A short quote from the critique that proves it, or '' if not caught"),
    }),
  ),
});

async function judge(c: Case, plan: PlanInput, out: Critique, writer: string) {
  const prompt = `You grade a critique of a startup's go-to-market plan. For each numbered point, decide whether the critique clearly makes that point (same meaning is enough; exact words are not needed). Be strict: a vague hint does not count. Quote the line that proves it.

PLAN
What and who: ${plan.offer}
First 10 customers: ${plan.channel}

CRITIQUE (JSON)
${JSON.stringify(out, null, 2)}

POINTS (return exactly ${c.mustCatch.length} results, in this order)
${c.mustCatch.map((p, i) => `${i + 1}. ${p}`).join("\n")}`;
  const errors: string[] = [];
  for (const entry of getJudgeChain(writer)) {
    try {
      const { output } = await generateText({
        model: entry.model,
        prompt,
        output: Output.object({ schema: judgeSchema }),
        temperature: 0,
        maxRetries: 1,
        providerOptions: entry.providerOptions,
        abortSignal: AbortSignal.timeout(entry.timeoutMs ?? 30_000),
      });
      if (output.points.length !== c.mustCatch.length) throw new Error("wrong number of points");
      return { judge: entry.id, points: output.points };
    } catch (e) {
      errors.push(`${entry.id}: ${e instanceof Error ? e.name : "error"}`);
    }
  }
  return { judge: `none (${errors.join("; ")})`, points: null };
}

function inRange(score: number, r: Range) {
  return r === null || (score >= r[0] && score <= r[1]);
}

function overLength(out: Critique): string[] {
  const t = LENGTH_TARGETS;
  const checks: [string, string, number][] = [
    ["verdict", out.verdict, t.verdict],
    ["assumption", out.riskiest_assumption.assumption, t.assumption],
    ["why_it_matters", out.riskiest_assumption.why_it_matters, t.why_it_matters],
    ...DIMS.map((d) => [`${d}.reason`, out.scores[d].reason, t.reason] as [string, string, number]),
    ["action", out.test_this_week.action, t.action],
    ["pass_signal", out.test_this_week.pass_signal, t.pass_signal],
  ];
  return checks.filter(([, s, max]) => s.length > max).map(([k, s, max]) => `${k} ${s.length}/${max}`);
}

/** Pass if at least two thirds of the points (rounded up) are caught. */
function catchPasses(points: { caught: boolean }[] | null, n: number) {
  if (!points) return false;
  return points.filter((p) => p.caught).length >= Math.ceil((2 * n) / 3);
}

type Row = {
  c: Case;
  plan: PlanInput;
  result?: CritiqueResult;
  error?: string;
  scoresOk?: boolean;
  catchOk?: boolean;
  judge?: string;
  points?: { caught: boolean; evidence: string }[] | null;
  long?: string[];
  extra?: CritiqueResult[];
};

async function main() {
  const started = new Date();
  const chain = getModelChain();
  console.log(`Evals: ${selected.length} cases · chain ${chain.map((e) => e.id).join(" → ")} · reasoning ${effort} · guide ${GUIDE_VERSION}`);
  const rows: Row[] = [];

  for (const c of selected) {
    const plan = planOf(c);
    const row: Row = { c, plan };
    try {
      row.result = await paced(plan, chain);
      const s = row.result.critique.scores;
      row.scoresOk =
        DIMS.every((d) => inRange(s[d].score, c.expected[d])) &&
        !(c.notAllTen && DIMS.every((d) => s[d].score === 10));
      const j = await judge(c, plan, row.result.critique, row.result.model);
      row.judge = j.judge;
      row.points = j.points;
      row.catchOk = catchPasses(j.points, c.mustCatch.length);
      row.long = overLength(row.result.critique);
      if (c.id === CONSISTENCY_CASE) {
        row.extra = [];
        for (let i = 1; i < CONSISTENCY_RUNS; i++) row.extra.push(await paced(plan, chain));
      }
    } catch (e) {
      row.error = e instanceof Error ? `${e.name}: ${e.message}` : String(e);
    }
    const s = row.result?.critique.scores;
    console.log(
      `${c.id.padEnd(5)} ${row.error ? "ERROR " + row.error : `${s!.icp.score}/${s!.channel.score}/${s!.offer.score} scores:${row.scoresOk ? "ok" : "MISS"} catch:${row.catchOk ? "ok" : "MISS"} ${row.result!.msTotal}ms ${row.result!.model}`}`,
    );
    rows.push(row);
  }

  writeReport(rows, started);
}

function writeReport(rows: Row[], started: Date) {
  const main = rows.filter((r) => r.c.id.startsWith("E"));
  // E9 counts once: both versions must pass.
  const groups = new Map<string, Row[]>();
  for (const r of main) {
    const k = r.c.pairOf ?? r.c.id;
    groups.set(k, [...(groups.get(k) ?? []), r]);
  }
  const g = [...groups.values()];
  const shapeOk = rows.every((r) => r.result && !r.error);
  const scorePass = g.filter((rs) => rs.every((r) => r.scoresOk)).length;
  const catchPass = g.filter((rs) => rs.every((r) => r.catchOk)).length;

  const cons = rows.find((r) => r.c.id === CONSISTENCY_CASE);
  let consOk: boolean | null = null;
  let consLine = "not run";
  if (cons?.result && cons.extra) {
    const runs = [cons.result, ...cons.extra].map((x) => x.critique.scores);
    const spread = DIMS.map((d) => {
      const v = runs.map((s) => s[d].score);
      return [d, Math.max(...v) - Math.min(...v), v.join(", ")] as const;
    });
    consOk = spread.every(([, sp]) => sp <= 2);
    consLine = spread.map(([d, sp, v]) => `${d} ${v} (spread ${sp})`).join(" · ");
  }

  const v1 = rows.find((r) => r.c.id === "E9v1")?.result;
  const v2 = rows.find((r) => r.c.id === "E9v2")?.result;
  let dirOk: boolean | null = null;
  let dirLine = "not run";
  if (v1 && v2) {
    dirOk = DIMS.every((d) => v2.critique.scores[d].score > v1.critique.scores[d].score);
    dirLine = DIMS.map((d) => `${d} ${v1.critique.scores[d].score} → ${v2.critique.scores[d].score}`).join(" · ");
  }

  const ok = (b: boolean | null | undefined) => (b === null || b === undefined ? "—" : b ? "✅" : "❌");
  const times = rows.flatMap((r) => (r.result ? [r.result.msTotal] : [])).sort((a, b) => a - b);
  const pct = (p: number) => times[Math.min(times.length - 1, Math.floor((p / 100) * times.length))];
  const models = [...new Set(rows.flatMap((r) => (r.result ? [r.result.model] : [])))];
  const judges = [...new Set(rows.flatMap((r) => (r.judge ? [r.judge] : [])))];
  const full = !only;
  const suitePass = full && shapeOk && scorePass >= 8 && catchPass >= 8 && consOk === true && dirOk === true;

  const L: string[] = [];
  L.push(`# Eval report: ${started.toISOString().slice(0, 16).replace("T", " ")} UTC`, "");
  L.push(`- **Writer chain:** ${getModelChain().map((e) => e.id).join(" → ")} · **answered by:** ${models.join(", ")}`);
  L.push(`- **Groq reasoning:** ${effort} · **scoring guide:** \`${GUIDE_VERSION}\`${GUIDE_VERSION.startsWith("placeholder") ? " (placeholder until the founder's framework)" : " (from the founder's framework)"}`);
  L.push(`- **Judge:** ${judges.join(", ")} (never the writer's own model)`);
  L.push(`- **Cases:** ${full ? "full suite" : `subset ${only!.join(",")}`}`, "");
  L.push(`## Result: ${full ? (suitePass ? "PASS ✅" : "FAIL ❌") : "subset run (no suite verdict)"}`, "");
  L.push("| Check | Result | Rule |", "|---|---|---|");
  L.push(`| Shape | ${ok(shapeOk)} | every case returns a valid critique |`);
  L.push(`| Scores in range | ${scorePass}/${g.length} | at least 8 of 10 (E9 counts once) |`);
  L.push(`| Must catch | ${catchPass}/${g.length} | at least 8 of 10; a case passes with ≥ ⅔ of its points |`);
  L.push(`| Consistency (E1 ×${CONSISTENCY_RUNS}) | ${ok(consOk)} | ${consLine}; max spread 2 |`);
  L.push(`| Re-score direction (E9) | ${ok(dirOk)} | ${dirLine}; all must go up |`);
  L.push(`| Speed (recorded) | median ${pct(50)} ms · p90 ${pct(90)} ms · max ${times.at(-1)} ms | target: 3–8 s to the full critique (founder, 2026-12-18) |`);
  L.push("");
  L.push("## Cases", "", "| Case | Scores (icp/channel/offer) | Expected | Scores | Catch | Over length | Time | Model |", "|---|---|---|---|---|---|---|---|");
  for (const r of rows) {
    const e = r.c.expected;
    const exp = DIMS.map((d) => (e[d] ? `${e[d]![0]}–${e[d]![1]}` : "any")).join(" / ");
    if (!r.result) {
      L.push(`| ${r.c.id} ${r.c.title} | ERROR | ${exp} | ❌ | ❌ | | | ${r.error} |`);
      continue;
    }
    const s = r.result.critique.scores;
    const caught = r.points ? `${r.points.filter((p) => p.caught).length}/${r.points.length}` : "no judge";
    L.push(
      `| ${r.c.id} ${r.c.title} | ${s.icp.score} / ${s.channel.score} / ${s.offer.score} | ${exp} | ${ok(r.scoresOk)} | ${ok(r.catchOk)} ${caught} | ${r.long?.join(", ") || "—"} | ${r.result.msTotal} ms | ${r.result.model} |`,
    );
  }
  L.push("", "## Full critiques (read these: especially E7 and the must-catch evidence)", "");
  for (const r of rows) {
    L.push(`### ${r.c.id}: ${r.c.title}`, "");
    L.push(`> **What and who:** ${r.plan.offer}  `, `> **First 10:** ${r.plan.channel}`, "");
    if (!r.result) {
      L.push(`**Error:** ${r.error}`, "");
      continue;
    }
    const k = r.result.critique;
    L.push(`**Verdict:** ${k.verdict}`, "");
    L.push(`**Riskiest assumption:** ${k.riskiest_assumption.assumption}  `, `*Why it matters:* ${k.riskiest_assumption.why_it_matters}`, "");
    for (const d of DIMS) L.push(`- **${d} ${k.scores[d].score}/10:** ${k.scores[d].reason}`);
    L.push("", "**Questions:**", ...k.questions.map((q, i) => `${i + 1}. ${q}`), "");
    L.push(`**Test this week:** ${k.test_this_week.action} *(${k.test_this_week.time_needed})*  `, `*Pass if:* ${k.test_this_week.pass_signal}`, "");
    L.push(`**Must catch** (judge: ${r.judge}):`);
    r.c.mustCatch.forEach((p, i) => {
      const pt = r.points?.[i];
      L.push(`- ${pt ? (pt.caught ? "✅" : "❌") : "?"} ${p}${pt?.evidence ? `  \n  *Evidence:* "${pt.evidence.replace(/^"+|"+$/g, "")}"` : ""}`);
    });
    if (r.extra) {
      L.push("", `**Consistency re-runs:** ${r.extra.map((x) => DIMS.map((d) => x.critique.scores[d].score).join("/")).join(" · ")}`);
    }
    L.push("");
  }

  mkdirSync(new URL("./results/", import.meta.url), { recursive: true });
  const tag = process.env.EVAL_TAG ? `-${process.env.EVAL_TAG}` : "";
  const name = `${started.toISOString().slice(0, 10)}-${GROQ_MODEL.split("/").pop()}-${effort}-${GUIDE_VERSION}${full ? "" : "-subset"}${tag}.md`;
  const file = new URL(`./results/${name}`, import.meta.url);
  writeFileSync(file, L.join("\n") + "\n");
  console.log(`\nSuite: ${full ? (suitePass ? "PASS" : "FAIL") : "subset"} · shape ${shapeOk} · scores ${scorePass}/${g.length} · catch ${catchPass}/${g.length} · consistency ${consOk} · direction ${dirOk}`);
  console.log(`Report: evals/results/${name}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
