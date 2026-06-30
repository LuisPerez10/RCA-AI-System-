import "dotenv/config";
import { initVectorStore } from "./ingestion/vectorstore";
import { runRCAChain } from "./chain/rca-chain";
import { startInteractiveSession } from "./chat/memory";

async function main() {
  console.log("Initializing RCA AI System...");
  const vectorStore = await initVectorStore();

  const mode = process.argv[2];

  if (mode === "--chat") {
    await startInteractiveSession(vectorStore);
    return;
  }

  // Demo mode: run a single analysis
  const sampleIncident = `
    ERROR: Connection pool exhausted
    Service: payment-service
    Time: 2024-01-15 03:42:11 UTC
    Stack trace:
      at ConnectionPool.acquire (/app/db/pool.js:142)
      at PaymentService.processTransaction (/app/services/payment.js:89)
      at POST /api/payments (router.js:34)
    Recent logs:
      [03:40] DB connections: 98/100
      [03:41] DB connections: 100/100 - WARNING
      [03:42] FATAL: Cannot acquire connection - pool exhausted
  `;

  console.log("\nRunning RCA on sample incident...\n");
  const result = await runRCAChain(vectorStore, sampleIncident);

  console.log("=== RCA REPORT ===");
  console.log(JSON.stringify(result, null, 2));
}

main().catch(console.error);
