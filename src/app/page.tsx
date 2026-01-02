"use client";

import { useState, useEffect } from "react";
import {
  IncidentSignal,
  AIRecommendation,
  LedgerEntry,
  HumanAction,
  Severity
} from "@/types";
import {
  ShieldAlert,
  Activity,
  History,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ChevronRight,
  RefreshCw,
  Clock
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function Dashboard() {
  const [signal, setSignal] = useState<IncidentSignal | null>(null);
  const [recommendation, setRecommendation] = useState<AIRecommendation | null>(null);
  const [ledger, setLedger] = useState<LedgerEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [scenario, setScenario] = useState<"critical" | "warning">("critical");

  useEffect(() => {
    fetchLedger();
  }, []);

  const fetchLedger = async () => {
    const res = await fetch("/api/ledger");
    const data = await res.json();
    setLedger(data);
  };

  const simulateSignal = async () => {
    setLoading(true);
    setRecommendation(null);
    try {
      const res = await fetch("/api/signals/ingest", {
        method: "POST",
        body: JSON.stringify({ scenario }),
      });
      const data = await res.json();
      setSignal(data);

      // Immediately get recommendation
      const recRes = await fetch("/api/recommendations", {
        method: "POST",
        body: JSON.stringify(data),
      });
      const recData = await recRes.json();
      setRecommendation(recData);
    } finally {
      setLoading(false);
    }
  };

  const handleDecision = async (action: "Accept" | "Override", overrides?: Partial<HumanAction>) => {
    if (!signal || !recommendation) return;

    const humanAction: HumanAction = {
      action,
      timestamp: new Date().toISOString(),
      executive_name: "Executive-on-Call",
      ...overrides
    };

    const entry: Partial<LedgerEntry> = {
      incident: signal,
      recommendation,
      human_action: humanAction,
    };

    await fetch("/api/ledger", {
      method: "POST",
      body: JSON.stringify(entry),
    });

    setSignal(null);
    setRecommendation(null);
    fetchLedger();
  };

  return (
    <div className="min-h-screen bg-[#050507] text-slate-100 font-sans p-6 md:p-10">
      {/* Header */}
      <header className="max-w-7xl mx-auto mb-12 flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white mb-2">
            Escalation Ledger
          </h1>
          <p className="text-slate-400 text-sm">
            Operational Resilience AI / Real-time Decision Support
          </p>
        </div>
        <div className="flex bg-slate-900/50 p-1 rounded-lg border border-slate-800">
          <button
            onClick={() => setScenario("critical")}
            className={cn(
              "px-4 py-1.5 text-xs font-semibold rounded-md transition-all",
              scenario === "critical" ? "bg-red-500/10 text-red-500 border border-red-500/20" : "text-slate-500 hover:text-slate-300"
            )}
          >
            Critical Path
          </button>
          <button
            onClick={() => setScenario("warning")}
            className={cn(
              "px-4 py-1.5 text-xs font-semibold rounded-md transition-all",
              scenario === "warning" ? "bg-yellow-500/10 text-yellow-500 border border-yellow-500/20" : "text-slate-500 hover:text-slate-300"
            )}
          >
            Warning Path
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8">

        {/* Left Column: Input & Reasoning */}
        <div className="lg:col-span-7 space-y-6">

          {/* Signal Simulation Control */}
          {!signal && !loading && (
            <motion.div
              initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
              className="glass-card rounded-2xl p-12 flex flex-col items-center justify-center text-center border-dashed border-2 border-slate-800"
            >
              <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mb-6 glow-primary">
                <Activity className="w-8 h-8 text-primary" />
              </div>
              <h2 className="text-xl font-semibold mb-2">Awaiting Inbound Signals</h2>
              <p className="text-slate-400 max-w-sm mb-8">
                The Ledger is monitoring Azure Event Hub for production anomalies. Press below to simulate an active incident.
              </p>
              <button
                onClick={simulateSignal}
                className="bg-primary hover:bg-primary/90 text-white px-8 py-3 rounded-full font-bold transition-all transform hover:scale-105 active:scale-95 flex items-center gap-2"
              >
                Injest Live Signal <ChevronRight className="w-4 h-4" />
              </button>
            </motion.div>
          )}

          {loading && (
            <div className="glass-card rounded-2xl p-12 flex flex-col items-center justify-center text-center">
              <RefreshCw className="w-10 h-10 text-primary animate-spin mb-4" />
              <p className="text-slate-400 animate-pulse">Contextualizing Signal & Running Reasoning Engine...</p>
            </div>
          )}

          {/* Active Decision Screen */}
          <AnimatePresence>
            {signal && recommendation && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="space-y-6"
              >
                <div className="grid grid-cols-2 gap-4">
                  <div className="glass-card rounded-xl p-5 border-l-4 border-l-primary">
                    <span className="text-[10px] uppercase tracking-widest text-slate-500 font-bold">Inbound Signal</span>
                    <h3 className="text-lg font-bold mt-1 leading-tight">{signal.summary}</h3>
                    <div className="flex gap-4 mt-4 text-xs text-slate-400">
                      <span className="flex items-center gap-1"><ShieldAlert className="w-3 h-3" /> {signal.source}</span>
                      <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {new Date(signal.timestamp).toLocaleTimeString()}</span>
                    </div>
                  </div>
                  <div className={cn(
                    "glass-card rounded-xl p-5 border-l-4",
                    recommendation.severity === "High" ? "border-l-red-500" : "border-l-yellow-500"
                  )}>
                    <span className="text-[10px] uppercase tracking-widest text-slate-500 font-bold">AI Rec Severity</span>
                    <h3 className={cn(
                      "text-2xl font-black mt-1",
                      recommendation.severity === "High" ? "text-red-500" : "text-yellow-500"
                    )}>{recommendation.severity}</h3>
                    <div className="mt-2 inline-flex items-center px-2 py-0.5 rounded bg-slate-800 text-[10px] font-bold">
                      {Math.round(recommendation.confidence * 100)}% Confidence
                    </div>
                  </div>
                </div>

                <div className="glass-card rounded-2xl p-8">
                  <div className="flex items-center gap-4 mb-8">
                    <div className="w-10 h-10 bg-primary/20 rounded-lg flex items-center justify-center">
                      <ShieldAlert className="w-6 h-6 text-primary" />
                    </div>
                    <div>
                      <h4 className="font-bold text-lg">AI Decision: {recommendation.escalate ? "ESCALATE NOW" : "MONITOR ONLY"}</h4>
                      <p className="text-slate-400 text-xs">Target Team: <span className="text-slate-200 font-mono">{recommendation.suggested_owner}</span></p>
                    </div>
                  </div>

                  <div className="space-y-6">
                    <div>
                      <h5 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-3">Justification Reasoning</h5>
                      <p className="text-slate-200 leading-relaxed bg-white/5 p-4 rounded-lg border border-white/10 italic">
                        "{recommendation.justification.reasoning}"
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-6">
                      <div>
                        <h5 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-3">Signals Weighted</h5>
                        <ul className="space-y-2">
                          {recommendation.justification.signals_matched.map((s, i) => (
                            <li key={i} className="text-xs flex items-start gap-2 text-slate-300">
                              <CheckCircle2 className="w-3.5 h-3.5 text-primary shrink-0 mt-0.5" />
                              {s}
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <h5 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-3">Historical Patterns</h5>
                        <ul className="space-y-2">
                          {recommendation.justification.historical_patterns.map((p, i) => (
                            <li key={i} className="text-xs flex items-start gap-2 text-slate-300">
                              <History className="w-3.5 h-3.5 text-primary shrink-0 mt-0.5" />
                              {p}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>

                  {/* Decision Actions */}
                  <div className="mt-10 pt-8 border-t border-slate-800 grid grid-cols-2 gap-4">
                    <button
                      onClick={() => handleDecision("Accept")}
                      className="bg-green-600 hover:bg-green-500 text-white py-4 rounded-xl font-bold transition-all glow-success"
                    >
                      Trust & Escalate
                    </button>
                    <button
                      onClick={() => handleDecision("Override")}
                      className="bg-slate-800 hover:bg-slate-700 text-white py-4 rounded-xl font-bold border border-slate-700 transition-all"
                    >
                      Override AI
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Right Column: Ledger Audit Trail */}
        <div className="lg:col-span-5">
          <div className="glass-card rounded-2xl h-full flex flex-col">
            <div className="p-6 border-b border-slate-800 flex justify-between items-center">
              <h2 className="font-bold flex items-center gap-2">
                <History className="w-4 h-4 text-slate-400" />
                The Escalation Ledger
              </h2>
              <span className="text-[10px] font-bold bg-slate-800 px-2 py-0.5 rounded text-slate-400">IMMUTABLE</span>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-4 max-h-[800px]">
              {ledger.map((entry) => (
                <div key={entry.id} className="p-4 rounded-xl bg-white/5 border border-white/5 hover:border-white/10 transition-all group">
                  <div className="flex justify-between items-start mb-2">
                    <span className="text-[10px] font-mono text-slate-500 uppercase shrink-0">#{entry.id.slice(0, 8)}</span>
                    <span className={cn(
                      "text-[10px] px-2 py-0.5 rounded font-bold uppercase",
                      entry.human_action?.action === "Accept" ? "bg-green-500/10 text-green-500" : "bg-orange-500/10 text-orange-500"
                    )}>
                      {entry.human_action?.action}ed
                    </span>
                  </div>
                  <h4 className="text-sm font-bold truncate mb-1">{entry.incident.summary}</h4>
                  <p className="text-[10px] text-slate-400 line-clamp-2 italic mb-3">"{entry.recommendation.justification.reasoning}"</p>
                  <div className="flex justify-between items-center border-t border-white/5 pt-3">
                    <span className="text-[10px] text-slate-500">{new Date(entry.createdAt).toLocaleString()}</span>
                    <div className="flex gap-2">
                      <span className="text-[10px] uppercase font-bold text-slate-400">{entry.recommendation.severity}</span>
                      <span className="text-[10px] uppercase font-bold text-slate-200">→ {entry.recommendation.suggested_owner}</span>
                    </div>
                  </div>
                </div>
              ))}
              {ledger.length === 0 && (
                <div className="text-center py-20 opacity-20">
                  <History className="w-12 h-12 mx-auto mb-4" />
                  <p>Audit trail is empty</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
