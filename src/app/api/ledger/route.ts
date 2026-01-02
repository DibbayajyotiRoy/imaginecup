import { NextResponse } from "next/server";
import { saveToLedger, getLedgerEntries, logCalibration } from "@/lib/ledger";
import { LedgerEntry, CalibrationSignal } from "@/types";
import { v4 as uuidv4 } from "uuid";

export async function GET() {
    const entries = await getLedgerEntries();
    return NextResponse.json(entries);
}

export async function POST(req: Request) {
    try {
        const entry: LedgerEntry = await req.json();
        entry.id = uuidv4();
        entry.createdAt = new Date().toISOString();

        await saveToLedger(entry);

        // If human action was an override, log calibration signal
        if (entry.human_action?.action === "Override") {
            const calibration: CalibrationSignal = {
                ledger_id: entry.id,
                override_severity_delta: 1, // Simplified
                confidence_adjustment: -0.1,
                timestamp: new Date().toISOString()
            };
            await logCalibration(calibration);
        }

        return NextResponse.json({ success: true, id: entry.id });
    } catch (error: any) {
        console.error("Ledger Error:", error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
