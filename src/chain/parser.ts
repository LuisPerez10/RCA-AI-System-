import { z } from "zod";

export const rcaSchema = z.object({
  probableCause: z
    .string()
    .describe("The most likely root cause of the incident"),
  affectedSystems: z
    .array(z.string())
    .describe("List of affected systems or services"),
  recommendedActions: z
    .array(z.string())
    .describe("Ordered list of immediate actions to resolve the incident"),
  similarIncidents: z
    .array(
      z.object({
        title: z.string().describe("Title or ID of the similar incident"),
        resolution: z.string().describe("How that incident was resolved"),
      })
    )
    .describe("Similar past incidents found in the knowledge base"),
  confidence: z
    .number()
    .min(0)
    .max(1)
    .describe("Confidence level of this analysis (0.0 to 1.0)"),
  severity: z
    .enum(["low", "medium", "high", "critical"])
    .describe("Estimated severity of the incident"),
});

export type RCAReport = z.infer<typeof rcaSchema>;
