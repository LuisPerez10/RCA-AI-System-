import { BaseCallbackHandler } from "@langchain/core/callbacks/base";
import { LLMResult } from "@langchain/core/outputs";

interface UsageSummary {
  totalInputTokens: number;
  totalOutputTokens: number;
  callCount: number;
}

export class CostTracker extends BaseCallbackHandler {
  name = "CostTracker";

  private usage: UsageSummary = {
    totalInputTokens: 0,
    totalOutputTokens: 0,
    callCount: 0,
  };

  async handleLLMEnd(output: LLMResult): Promise<void> {
    const tokenUsage = output.llmOutput?.tokenUsage ?? output.llmOutput?.usageMetadata;
    if (tokenUsage) {
      this.usage.totalInputTokens +=
        tokenUsage.promptTokenCount ?? tokenUsage.promptTokens ?? 0;
      this.usage.totalOutputTokens +=
        tokenUsage.candidatesTokenCount ?? tokenUsage.completionTokens ?? 0;
      this.usage.callCount += 1;
    }
  }

  getSummary(): UsageSummary {
    return { ...this.usage };
  }

  printSummary(): void {
    const total = this.usage.totalInputTokens + this.usage.totalOutputTokens;
    // Gemini 2.5 Flash: ~$0.075 per 1M input tokens, ~$0.30 per 1M output tokens
    const estimatedCostUSD =
      (this.usage.totalInputTokens / 1_000_000) * 0.075 +
      (this.usage.totalOutputTokens / 1_000_000) * 0.30;

    console.log("\n=== COST TRACKER ===");
    console.log(`LLM calls made:    ${this.usage.callCount}`);
    console.log(`Input tokens:      ${this.usage.totalInputTokens}`);
    console.log(`Output tokens:     ${this.usage.totalOutputTokens}`);
    console.log(`Total tokens:      ${total}`);
    console.log(`Estimated cost:    $${estimatedCostUSD.toFixed(6)} USD`);
    console.log("====================\n");
  }
}
