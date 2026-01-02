import { NextResponse } from "next/server";
import { v4 as uuidv4 } from "uuid";
import { IncidentSignal } from "@/types";

export async function POST(req: Request) {
    const { scenario } = await req.json();

    let signal: IncidentSignal;

    if (scenario === "critical") {
        signal = {
            id: uuidv4(),
            timestamp: new Date().toISOString(),
            source: "Azure Monitor",
            type: "alert",
            summary: "Database Connection Pool Exhaustion on 'prod-db-01'",
            payload: {
                current_connections: 500,
                max_connections: 500,
                latency_ms: 1200,
                region: "East US"
            }
        };
    } else {
        signal = {
            id: uuidv4(),
            timestamp: new Date().toISOString(),
            source: "Datadog",
            type: "log",
            summary: "High CPU usage on frontend-srv-4 (85%)",
            payload: {
                cpu_usage: 0.85,
                memory_usage: 0.42,
                instances_affected: 1,
                region: "West US"
            }
        };
    }

    // In a real scenario, we would send this to Azure Event Hub here

    return NextResponse.json(signal);
}
