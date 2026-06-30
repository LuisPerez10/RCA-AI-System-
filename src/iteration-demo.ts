/**
 * ITERATION DEMO — Evidence of testing, finding flaws, and improving.
 *
 * This script runs 3 scenarios that reveal the impact of our prompt improvements:
 *
 * Scenario A: Empty input → validator blocks before reaching the LLM
 * Scenario B: Unknown incident (not in KB) → LLM returns empty similarIncidents + low confidence
 *             (demonstrates the "do not invent" rule added in prompt v2)
 * Scenario C: Known incident (in KB) → full RCA with high confidence
 */
import "dotenv/config";
import { initVectorStore } from "./ingestion/vectorstore";
import { runRCAChain } from "./chain/rca-chain";
import { CostTracker } from "./monitoring/cost-tracker";

async function runScenario(
  label: string,
  input: string,
  vectorStore: Awaited<ReturnType<typeof initVectorStore>>,
  tracker: CostTracker
) {
  console.log(`\n${"═".repeat(60)}`);
  console.log(`SCENARIO: ${label}`);
  console.log(`${"═".repeat(60)}`);
  console.log(`INPUT:\n${input.trim().substring(0, 200)}...\n`);

  const result = await runRCAChain(vectorStore, input, [], tracker);

  console.log(`Severity:         ${result.severity.toUpperCase()}`);
  console.log(`Confidence:       ${Math.round(result.confidence * 100)}%`);
  console.log(`Probable Cause:   ${result.probableCause}`);
  console.log(`Similar Found:    ${result.similarIncidents.length} incident(s)`);
  if (result.similarIncidents.length > 0) {
    result.similarIncidents.forEach((inc: { title: string; resolution: string }) =>
      console.log(`  → ${inc.title}`)
    );
  }
  console.log(`Actions:          ${result.recommendedActions.length} recommended`);
}

async function main() {
  console.log("Initializing vector store...");
  const vectorStore = await initVectorStore();
  const tracker = new CostTracker();

  // ─── Scenario A: Empty input ───────────────────────────────────────────
  await runScenario(
    "A — Empty Input (Validator blocks, 0 LLM calls)",
    "   ",
    vectorStore,
    tracker
  );

  // ─── Scenario B: Unknown incident — not in knowledge base ──────────────
  await runScenario(
    "B — Unknown Incident (Not in KB → low confidence, no invented incidents)",
    `
    ERROR: Kubernetes pod scheduling failure
    Service: ml-training-job
    Time: 2024-05-10 11:30 UTC
    Error: 0/12 nodes are available: 8 Insufficient cpu, 4 node(s) had taint
    that the pod didn't tolerate.
    Scheduler: default-scheduler
    `,
    vectorStore,
    tracker
  );

  // ─── Scenario C: Known incident — in knowledge base ────────────────────
  await runScenario(
    "C — Known Incident (In KB → high confidence, similar incident found)",
    `
    ERROR: Connection pool exhausted
    Service: payment-service
    Stack trace:
      at ConnectionPool.acquire (/app/db/pool.js:142)
      at PaymentService.processTransaction (/app/services/payment.js:89)
    Logs:
      [03:41] DB connections: 100/100 - CRITICAL
      [03:42] FATAL: Cannot acquire connection - pool exhausted
    `,
    vectorStore,
    tracker
  );

  tracker.printSummary();
}

main().catch(console.error);
