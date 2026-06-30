# RCA AI System

AI-Powered Root Cause Analysis for production incidents using LangChain RAG + Gemini.

## Architecture

```
User Input (error log)
  → Input Validator         (prompt injection guard, length check)
  → Contextual Compression Retriever  (RAG over incidents + runbooks, k=3)
  → Prompt Template         (SRE persona + security rule)
  → Gemini 2.5 Flash        (.withStructuredOutput)
  → Zod-validated JSON      (cause, actions, similar incidents, confidence)
```

## Setup

**1. Install dependencies:**
```bash
npm install
```

**2. Copy env file and add your API keys:**
```bash
cp .env.example .env
```

Edit `.env` and set:
- `GOOGLE_API_KEY` — from aistudio.google.com/apikey
- `LANGCHAIN_API_KEY` — from smith.langchain.com (for tracing, optional)

## Running

**Demo mode** — single incident analysis:
```bash
npm run dev
```

**Interactive chat mode** — paste your own logs, supports follow-up questions:
```bash
npm run dev -- --chat
```

**Iteration demo** — runs 3 scenarios showing edge case handling and prompt improvements:
```bash
npm run iteration-demo
```

## Project Structure

```
src/
├── ingestion/
│   ├── loader.ts          # DirectoryLoader for .txt and .md files
│   ├── splitter.ts        # RecursiveCharacterTextSplitter (1000/200)
│   └── vectorstore.ts     # GoogleGenerativeAIEmbeddings → MemoryVectorStore
├── retrieval/
│   └── retriever.ts       # ContextualCompressionRetriever (Pro optimization)
├── chain/
│   ├── parser.ts          # Zod schema defining RCAReport structure
│   ├── prompt.ts          # SRE system prompt with security rule
│   ├── validator.ts       # Input validation + prompt injection detection
│   └── rca-chain.ts       # Main LCEL chain with fallback handling
├── chat/
│   └── memory.ts          # Interactive session (last 5 turns of history)
├── monitoring/
│   └── cost-tracker.ts    # LangChain callback for token + cost tracking
├── iteration-demo.ts      # 3-scenario test showing iteration improvements
└── index.ts               # Entry point

data/
├── incidents/             # Past incident reports (knowledge base)
└── runbooks/              # Troubleshooting runbooks

docs/
├── technical-design-document.md   # Full TDD (convert to PDF for submission)
└── iteration-log.md               # Evidence of testing and prompt improvements
```

## Output Format

```json
{
  "probableCause": "Database connection pool exhausted due to missing finally block",
  "affectedSystems": ["payment-service"],
  "recommendedActions": [
    "Restart pods to flush zombie connections",
    "Rollback recent deployment",
    "Fix missing finally block in processTransaction()"
  ],
  "similarIncidents": [
    {
      "title": "INC-2024-001 Payment Service Connection Pool Exhausted",
      "resolution": "Rolled back deployment, fixed finally block, added monitoring"
    }
  ],
  "confidence": 1.0,
  "severity": "critical"
}
```

## Production Readiness

- **Monitoring:** LangSmith tracing (`LANGCHAIN_TRACING_V2=true`) + `CostTracker` callback
- **Security:** Input validator (5 injection patterns) + prompt-level guard + forced structured output
- **Cost control:** Contextual compression (~65% token reduction), 8000-char input limit, 5-turn chat window
