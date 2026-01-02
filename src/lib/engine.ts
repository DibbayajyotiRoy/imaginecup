import { AIRecommendation, IncidentSignal, Severity } from "@/types";
import { getOpenAIClient, getSearchClient, isDemoMode, mockDelay } from "./azure";

const SYSTEM_PROMPT = `
You are the "Escalation Ledger AI", a senior operations architect specializing in incident management.
Your goal is to decide if an incident should be escalated and to which team.

INPUTS:
1. Current Incident Signal (Logs, Alerts, Tickets)
2. Historical Context (Past incidents, successful/failed escalations, runbooks)

OUTPUT JSON FORMAT:
{
  "severity": "Low" | "Medium" | "High",
  "escalate": boolean,
  "suggested_owner": "Team Name",
  "confidence": number (0-1),
  "justification": {
    "signals_matched": ["list of specific keys/values from signal that mattered"],
    "historical_patterns": ["list of matching patterns from retrieved context"],
    "reasoning": "natural language explanation for executive-on-call"
  }
}

CONSTRAINTS:
- No hallucinations. Use ONLY the provided signal and context.
- Prioritize human safety and high-revenue service stability.
- Be concise. The user is an executive-on-call under stress.
- Explicitly state WHY escalation is or is not recommended.
`;

export async function generateRecommendation(signal: IncidentSignal): Promise<AIRecommendation> {
    if (isDemoMode) {
        await mockDelay(1500);
        return getMockRecommendation(signal);
    }

    const searchClient = getSearchClient("incidents-index");
    // Retrieve relevant context using vector search (simulated for now or real if index exists)
    const searchResults = await searchClient.search(signal.summary, { top: 3 });
    const context = [];
    for await (const result of searchResults.results) {
        context.push(result.document);
    }

    const openai = getOpenAIClient();
    const response = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [
            { role: "system", content: SYSTEM_PROMPT },
            { role: "user", content: `SIGNAL: ${JSON.stringify(signal)}\n\nCONTEXT: ${JSON.stringify(context)}` }
        ],
        response_format: { type: "json_object" }
    });

    const content = response.choices[0].message.content || "{}";
    const result = JSON.parse(content);

    return {
        incident_id: signal.id,
        ...result
    };
}

function getMockRecommendation(signal: IncidentSignal): AIRecommendation {
    const isCritical = signal.summary.toLowerCase().includes("database") || signal.summary.toLowerCase().includes("latency");

    return {
        incident_id: signal.id,
        severity: isCritical ? "High" : "Medium",
        escalate: isCritical,
        suggested_owner: isCritical ? "DBA-On-Call" : "SRE-General",
        confidence: 0.89,
        justification: {
            signals_matched: [
                `Source: ${signal.source}`,
                `Type: ${signal.type}`,
                `Pattern: ${isCritical ? "Critical Infrastructure" : "Minor Latency"}`
            ],
            historical_patterns: [
                "Matched pattern 'DB Connectivity Drop' from July 2025",
                "Similar alerts previously resolved by immediate SRE escalation"
            ],
            reasoning: isCritical
                ? "The signal indicates a potential database connectivity issue affecting core services. Historical data shows this pattern leads to a 20% revenue drop within 15 minutes if not addressed."
                : "Minor latency detected. While unusual, context suggests it is related to a scheduled backup job. Monitoring is advised, but immediate escalation is not required."
        }
    };
}
