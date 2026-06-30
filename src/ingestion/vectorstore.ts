import { MemoryVectorStore } from "langchain/vectorstores/memory";
import { GoogleGenerativeAIEmbeddings } from "@langchain/google-genai";
import { loadKnowledgeBase } from "./loader";
import { splitDocuments } from "./splitter";

const embeddings = new GoogleGenerativeAIEmbeddings({
  model: "models/gemini-embedding-001",
});

export async function initVectorStore(): Promise<MemoryVectorStore> {
  console.log("Loading knowledge base...");
  const rawDocs = await loadKnowledgeBase();
  console.log(`Loaded ${rawDocs.length} documents`);

  const chunks = await splitDocuments(rawDocs);
  console.log(`Split into ${chunks.length} chunks`);

  console.log("Embedding and storing...");
  const vectorStore = await MemoryVectorStore.fromDocuments(chunks, embeddings);
  console.log("Vector store ready.");

  return vectorStore;
}
