import { RunnableSequence } from "@langchain/core/runnables";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { Document } from "@langchain/core/documents";
import { BaseMessage } from "@langchain/core/messages";
import { MemoryVectorStore } from "langchain/vectorstores/memory";
import { buildCompressionRetriever } from "../retrieval/retriever";
import { rcaPrompt } from "./prompt";
import { rcaSchema, RCAReport } from "./parser";
import { validateInput } from "./validator";
import { CostTracker } from "../monitoring/cost-tracker";

interface ChainInput {
  question: string;
  chat_history: BaseMessage[];
}

function formatDocs(docs: Document[]): string {
  if (docs.length === 0) {
    return "No relevant incidents or runbooks found in the knowledge base.";
  }
  return docs
    .map(
      (doc, i) =>
        `[Source ${i + 1}: ${doc.metadata.source}]\n${doc.pageContent}`
    )
    .join("\n\n---\n\n");
}

export async function buildRCAChain(vectorStore: MemoryVectorStore) {
  const retriever = buildCompressionRetriever(vectorStore);

  // withStructuredOutput: modern LangChain v0.3 approach — replaces StructuredOutputParser
  // Uses function-calling under the hood, guarantees valid JSON matching the Zod schema
  const llm = new ChatGoogleGenerativeAI({
    model: "gemini-2.5-flash-lite",
    temperature: 0.1,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  }).withStructuredOutput(rcaSchema as any);

  const chain = RunnableSequence.from([
    {
      context: async (input: ChainInput) => {
        const docs = await retriever.invoke(input.question);
        return formatDocs(docs);
      },
      question: (input: ChainInput) => input.question,
      chat_history: (input: ChainInput) => input.chat_history,
    },
    rcaPrompt,
    llm,
  ]);

  return chain;
}

export async function runRCAChain(
  vectorStore: MemoryVectorStore,
  errorLog: string,
  chatHistory: BaseMessage[] = [],
  costTracker?: CostTracker
): Promise<RCAReport> {
  const validation = validateInput(errorLog);
  if (!validation.valid) {
    return {
      probableCause: `Analysis not performed: ${validation.reason}`,
      affectedSystems: [],
      recommendedActions: ["Provide a valid incident log or error description."],
      similarIncidents: [],
      confidence: 0,
      severity: "low",
    };
  }

  const chain = await buildRCAChain(vectorStore);
  const config = costTracker ? { callbacks: [costTracker] } : {};
  return chain.invoke(
    { question: errorLog, chat_history: chatHistory },
    config
  ) as Promise<RCAReport>;
}
