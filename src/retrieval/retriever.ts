import { ContextualCompressionRetriever } from "langchain/retrievers/contextual_compression";
import { LLMChainExtractor } from "langchain/retrievers/document_compressors/chain_extract";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { MemoryVectorStore } from "langchain/vectorstores/memory";

export function buildCompressionRetriever(vectorStore: MemoryVectorStore) {
  const llm = new ChatGoogleGenerativeAI({
    model: "gemini-2.5-flash-lite",
    temperature: 0,
  });

  const compressor = LLMChainExtractor.fromLLM(llm);
  const baseRetriever = vectorStore.asRetriever({ k: 3 });

  return new ContextualCompressionRetriever({
    baseCompressor: compressor,
    baseRetriever,
  });
}
