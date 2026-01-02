import { LedgerEntry, CalibrationSignal } from "@/types";
import fs from "fs/promises";
import path from "path";
import { getCosmosClient, isDemoMode } from "./azure";

const LEDGER_FILE = path.join(process.cwd(), "data", "ledger.json");

async function ensureDir() {
    const dir = path.dirname(LEDGER_FILE);
    try {
        await fs.access(dir);
    } catch {
        await fs.mkdir(dir, { recursive: true });
    }
}

export async function saveToLedger(entry: LedgerEntry): Promise<void> {
    if (!isDemoMode) {
        const client = getCosmosClient();
        const container = client.database("escalation-db").container("ledger");
        await container.items.create(entry);
        return;
    }

    await ensureDir();
    let entries: LedgerEntry[] = [];
    try {
        const data = await fs.readFile(LEDGER_FILE, "utf-8");
        entries = JSON.parse(data);
    } catch (e) {
        // File doesn't exist yet
    }

    entries.push(entry);
    await fs.writeFile(LEDGER_FILE, JSON.stringify(entries, null, 2));
}

export async function getLedgerEntries(): Promise<LedgerEntry[]> {
    if (!isDemoMode) {
        const client = getCosmosClient();
        const container = client.database("escalation-db").container("ledger");
        const { resources } = await container.items.query("SELECT * from c ORDER BY c.createdAt DESC").fetchAll();
        return resources as LedgerEntry[];
    }

    try {
        const data = await fs.readFile(LEDGER_FILE, "utf-8");
        return JSON.parse(data).reverse();
    } catch {
        return [];
    }
}

export async function logCalibration(signal: CalibrationSignal): Promise<void> {
    // Logic for Azure ML calibration logging
    console.log("CALIBRATION SIGNAL:", signal);
    // In a real scenario, this would post to an Azure ML endpoint
}
