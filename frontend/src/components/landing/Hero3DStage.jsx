import { useState } from "react";
import {
  Activity,
  ArrowDown,
  Bot,
  Database,
  GitBranch,
  Layers,
  ShieldCheck,
} from "lucide-react";

const ARCHITECTURE_STEPS = [
  {
    icon: Layers,
    label: "1. Data Sources",
    detail: "BambooHR · Slack · Fireflies · Calendar",
    accent: "bg-blue-500/10 text-blue-600 border-blue-500/20",
  },
  {
    icon: ShieldCheck,
    label: "2. Guardrails & PII",
    detail: "Injection Block · PII Scrub · Sensitivity Filter",
    accent: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20",
  },
  {
    icon: GitBranch,
    label: "3. LangGraph Agent",
    detail: "classify → gather → deterministic score → respond",
    accent: "bg-violet-500/10 text-violet-600 border-violet-500/20",
  },
  {
    icon: Database,
    label: "4. ChromaDB + MCP",
    detail: "HNSW Vector Search · HITL Calendar Writes",
    accent: "bg-amber-500/10 text-amber-600 border-amber-500/20",
  },
  {
    icon: Bot,
    label: "5. Groq + Local ONNX",
    detail: "gpt-oss-20b · DistilBERT · Zero-Shot NLI",
    accent: "bg-indigo-500/10 text-indigo-600 border-indigo-500/20",
  },
  {
    icon: Activity,
    label: "6. Langfuse v4 OTel",
    detail: "Tokens · Cost · Latency · Privacy-First Traces",
    accent: "bg-rose-500/10 text-rose-600 border-rose-500/20",
  },
];

/**
 * Interactive Sahay AI Architecture Flow replacing the legacy 3D sphere.
 * Shows the live end-to-end pipeline inside the landing page glass stage.
 */
export function SignalConstellation3D() {
  return (
    <div
      aria-label="Sahay AI Architecture Flow"
      className="w-full h-full flex flex-col justify-center gap-2 px-4 py-3 select-none"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {ARCHITECTURE_STEPS.map((step, idx) => {
          const Icon = step.icon;
          return (
            <div
              key={step.label}
              className="group relative flex items-center gap-3 rounded-xl border border-slate-200 bg-white/95 px-3 py-2.5 shadow-sm transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md"
            >
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${step.accent}`}
              >
                <Icon className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1 text-left">
                <div className="text-[12.5px] font-semibold text-slate-900 leading-tight">
                  {step.label}
                </div>
                <div className="text-[11px] text-slate-600 leading-snug mt-0.5">
                  {step.detail}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/**
 * 3D perspective tilt glassmorphic container staying strictly on GPU transform.
 */
export function Tilt3DGlassStage({ children, className = "" }) {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  function handleMove(e) {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
    const py = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
    setTilt({
      rx: Number((-py * 5.5).toFixed(2)),
      ry: Number((px * 6.5).toFixed(2)),
    });
  }

  return (
    <div
      className={`sahay-3d-stage ${className}`}
      onPointerMove={handleMove}
      onPointerLeave={() => setTilt({ rx: 0, ry: 0 })}
    >
      <div
        className="sahay-3d-layer"
        style={{
          transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
        }}
      >
        {children}
      </div>
    </div>
  );
}
