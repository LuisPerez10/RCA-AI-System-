import * as readline from "readline";
import { HumanMessage, AIMessage, BaseMessage } from "@langchain/core/messages";
import { MemoryVectorStore } from "langchain/vectorstores/memory";
import { buildRCAChain } from "../chain/rca-chain";
import { RCAReport } from "../chain/parser";

export async function startInteractiveSession(vectorStore: MemoryVectorStore) {
  const chain = await buildRCAChain(vectorStore);
  const chatHistory: BaseMessage[] = [];

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  console.log("\n=== RCA AI System - Interactive Mode ===");
  console.log("Paste your error log or describe the incident. Type 'exit' to quit.\n");

  const ask = () => {
    rl.question("You: ", async (input) => {
      if (input.toLowerCase() === "exit") {
        console.log("Session ended.");
        rl.close();
        return;
      }

      if (!input.trim()) {
        ask();
        return;
      }

      try {
        console.log("\nAnalyzing...\n");
        const result = (await chain.invoke({
          question: input,
          chat_history: chatHistory,
        })) as RCAReport;

        // Save to memory
        chatHistory.push(new HumanMessage(input));
        chatHistory.push(new AIMessage(JSON.stringify(result)));

        // Keep only last 10 messages (5 turns) to control token usage
        if (chatHistory.length > 10) {
          chatHistory.splice(0, 2);
        }

        console.log("=== RCA REPORT ===");
        console.log(`Severity:        ${result.severity.toUpperCase()}`);
        console.log(`Confidence:      ${Math.round(result.confidence * 100)}%`);
        console.log(`\nProbable Cause:\n  ${result.probableCause}`);
        console.log(`\nAffected Systems:\n  - ${result.affectedSystems.join("\n  - ")}`);
        console.log(`\nRecommended Actions:`);
        result.recommendedActions.forEach((a: string, i: number) => console.log(`  ${i + 1}. ${a}`));

        if (result.similarIncidents.length > 0) {
          console.log(`\nSimilar Past Incidents:`);
          result.similarIncidents.forEach((inc: { title: string; resolution: string }) => {
            console.log(`  - ${inc.title}`);
            console.log(`    Resolution: ${inc.resolution}`);
          });
        }

        console.log("\n" + "─".repeat(50) + "\n");
      } catch (err) {
        console.error("Error during analysis:", err);
      }

      ask();
    });
  };

  ask();
}
