export type Severity = "Low" | "Medium" | "High";

export interface IncidentSignal {
    id: string;
    timestamp: string;
    source: string;
    type: "log" | "alert" | "ticket";
    summary: string;
    payload: Record<string, any>;
}

export interface AIJustification {
    signals_matched: string[];
    historical_patterns: string[];
    reasoning: string;
}

export interface AIRecommendation {
    incident_id: string;
    severity: Severity;
    escalate: boolean;
    suggested_owner: string;
    justification: AIJustification;
    confidence: number;
}

export type HumanActionType = "Accept" | "Override";

export interface HumanAction {
    action: HumanActionType;
    override_severity?: Severity;
    override_escalate?: boolean;
    override_details?: string;
    timestamp: string;
    executive_name: string;
}

export interface Outcome {
    resolved: boolean;
    resolution_time_delta?: number; // in seconds
    escalation_regret: boolean;
}

export interface LedgerEntry {
    id: string;
    incident: IncidentSignal;
    recommendation: AIRecommendation;
    human_action?: HumanAction;
    outcome?: Outcome;
    createdAt: string;
}

export interface CalibrationSignal {
    ledger_id: string;
    override_severity_delta: number;
    confidence_adjustment: number;
    timestamp: string;
}
