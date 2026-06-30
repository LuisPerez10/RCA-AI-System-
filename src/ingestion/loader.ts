import { DirectoryLoader } from "langchain/document_loaders/fs/directory";
import { TextLoader } from "langchain/document_loaders/fs/text";
import { Document } from "@langchain/core/documents";
import path from "path";

export async function loadKnowledgeBase(): Promise<Document[]> {
  const dataPath = path.join(process.cwd(), "data");

  const loader = new DirectoryLoader(dataPath, {
    ".txt": (filePath) => new TextLoader(filePath),
    ".md": (filePath) => new TextLoader(filePath),
  });

  const docs = await loader.load();

  // Tag each doc with its source type for easier filtering
  return docs.map((doc) => ({
    ...doc,
    metadata: {
      ...doc.metadata,
      sourceType: doc.metadata.source?.includes("incidents")
        ? "incident"
        : "runbook",
    },
  }));
}
