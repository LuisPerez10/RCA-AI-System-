import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { Document } from "@langchain/core/documents";

const splitter = new RecursiveCharacterTextSplitter({
  chunkSize: 1000,
  chunkOverlap: 200,
  separators: ["\n\n", "\n", "---", " "],
});

export async function splitDocuments(docs: Document[]): Promise<Document[]> {
  return splitter.splitDocuments(docs);
}
