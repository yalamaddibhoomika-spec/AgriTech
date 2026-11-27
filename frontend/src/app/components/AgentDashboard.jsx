import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Bot, 
  Play, 
  CheckCircle2, 
  Sparkles, 
  Activity, 
  Wheat, 
  CloudSun, 
  Droplets, 
  Bug, 
  TrendingUp, 
  DollarSign, 
  Brain, 
  ShieldCheck,
  ChevronRight,
  Layers,
  Clock
} from 'lucide-react';
import { runAgents } from '../../services/apiService';

const AGENTS_LIST = [
  { name: "Farm Manager Agent", icon: "👨‍🌾", role: "Coordinator & Planner", desc: "Orchestrates multi-agent analysis and builds unified farm plan" },
  { name: "Weather Agent", icon: "🌦️", role: "Climate & Forecast Analyst", desc: "Analyzes current weather, temperature, humidity & rainfall risks" },
  { name: "Soil Agent", icon: "🌱", role: "NPK & Soil Health Expert", desc: "Evaluates soil type, NPK balance, pH, and nutrient remediation" },
  { name: "Crop Agent", icon: "🌾", role: "Agronomist & Suitability Expert", desc: "Selects optimal crop species and crop rotation strategies" },
  { name: "Pest Agent", icon: "🐛", role: "Plant Protection Specialist", desc: "Identifies disease vulnerabilities and IPM bio-control methods" },
  { name: "Irrigation Agent", icon: "💧", role: "Water Resource Optimizer", desc: "Schedules drip watering cycles and water retention metrics" },
  { name: "Yield Agent", icon: "📈", role: "Yield Forecaster & Analyst", desc: "Projects yield output boosts and growth cycle benchmarks" },
  { name: "Market Agent", icon: "💰", role: "Agricultural Economist", desc: "Monitors mandi prices, demand curves, and selling windows" },
  { name: "Recommendation Agent", icon: "🧠", role: "Holistic Synthesizer", desc: "Fuses all sub-agent insights into a 5-step precision blueprint" },
  { name: "Monitoring Agent", icon: "📊", role: "Continuous Feedback Planner", desc: "Establishes telemetry tracking rules and climate risk triggers" }
];

export function AgentDashboard({ defaultInputs = {} }) {
  const [inputs, setInputs] = useState({
    state: defaultInputs.state || "Delhi",
    district: defaultInputs.district || "North Delhi",
    soil_type: defaultInputs.soil_type || "Alluvial",
    previous_crop: defaultInputs.previous_crop || "Fallow",
    season: defaultInputs.season || "Kharif",
  });

  const [isRunning, setIsRunning] = useState(false);
  const [logs, setLogs] = useState([]);
  const [summary, setSummary] = useState("");
  const [activeStepIndex, setActiveStepIndex] = useState(-1);

  const handleRun = async () => {
    setIsRunning(true);
    setLogs([]);
    setSummary("");
    setActiveStepIndex(-1);

    try {
      const res = await runAgents(inputs);
      const fetchedLogs = res.logs || [];
      const fetchedSummary = res.summary || "";

      // Animate logs sequentially for realistic agent dialogue experience
      for (let i = 0; i < fetchedLogs.length; i++) {
        await new Promise((resolve) => setTimeout(resolve, 350));
        setLogs((prev) => [...prev, fetchedLogs[i]]);
        setActiveStepIndex(i);
      }

      setSummary(fetchedSummary);
    } catch (err) {
      console.error("Agent execution failed", err);
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <div className="w-full max-w-7xl mx-auto p-4 md:p-6 space-y-8">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-emerald-800 via-teal-900 to-slate-900 p-6 md:p-10 text-white shadow-2xl">
        <div className="absolute top-0 right-0 -mt-10 -mr-10 w-96 h-96 rounded-full bg-emerald-500/10 blur-3xl pointer-events-none" />
        <div className="relative z-10 space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-xs font-semibold uppercase tracking-wider">
            <Sparkles className="w-4 h-4 text-emerald-400 animate-pulse" />
            Autonomous Multi-Agent Intelligence System
          </div>
          <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight">
            10-Agent Precision Agriculture Crew
          </h1>
          <p className="text-slate-300 text-sm md:text-base max-w-3xl leading-relaxed">
            Collaborative AI swarm consisting of 10 specialized autonomous agents—working together to analyze climate, soil NPK, crop suitability, pest threats, irrigation schedules, and market pricing.
          </p>
        </div>
      </div>

      {/* Agents Roster Grid */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
            <Layers className="w-5 h-5 text-emerald-600" />
            Active Agent Roster (10 Swarm Agents)
          </h2>
          <span className="text-xs font-medium text-slate-500 bg-slate-100 px-3 py-1 rounded-full border border-slate-200">
            Powered by CrewAI Orchestrator
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
          {AGENTS_LIST.map((agent, i) => (
            <div
              key={i}
              className={`p-3 rounded-xl border transition-all duration-200 bg-white hover:shadow-md ${
                activeStepIndex === i
                  ? 'border-emerald-500 ring-2 ring-emerald-400/30 bg-emerald-50/50 scale-[1.02]'
                  : 'border-slate-200/80 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center gap-2 mb-1.5">
                <span className="text-2xl">{agent.icon}</span>
                <span className="text-xs font-semibold text-slate-800 truncate">
                  {agent.name.replace(" Agent", "")}
                </span>
              </div>
              <p className="text-[11px] font-medium text-emerald-700 truncate">{agent.role}</p>
              <p className="text-[10px] text-slate-500 line-clamp-2 mt-1 leading-tight">{agent.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Control Panel & Input Parameters */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-6">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div>
            <h3 className="text-lg font-bold text-slate-800">Farm Input Parameters</h3>
            <p className="text-xs text-slate-500">Provide field characteristics for the agents to analyze</p>
          </div>
          <button
            onClick={handleRun}
            disabled={isRunning}
            className={`inline-flex items-center gap-2 px-6 py-3 rounded-xl font-semibold text-white shadow-lg transition-all ${
              isRunning
                ? 'bg-slate-400 cursor-not-allowed'
                : 'bg-emerald-600 hover:bg-emerald-700 active:scale-95 shadow-emerald-600/30'
            }`}
          >
            {isRunning ? (
              <>
                <Activity className="w-5 h-5 animate-spin" />
                Agents Collaborating...
              </>
            ) : (
              <>
                <Play className="w-5 h-5 fill-current" />
                Run 10-Agent Analysis Swarm
              </>
            )}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">State</label>
            <input
              type="text"
              value={inputs.state}
              onChange={(e) => setInputs({ ...inputs, state: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">District</label>
            <input
              type="text"
              value={inputs.district}
              onChange={(e) => setInputs({ ...inputs, district: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Soil Type</label>
            <select
              value={inputs.soil_type}
              onChange={(e) => setInputs({ ...inputs, soil_type: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none bg-white"
            >
              <option value="Alluvial">Alluvial</option>
              <option value="Black">Black Soil</option>
              <option value="Red">Red Soil</option>
              <option value="Loamy">Loamy Soil</option>
              <option value="Sandy">Sandy Soil</option>
              <option value="Clay">Clay Soil</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Previous Crop</label>
            <input
              type="text"
              value={inputs.previous_crop}
              onChange={(e) => setInputs({ ...inputs, previous_crop: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Season</label>
            <select
              value={inputs.season}
              onChange={(e) => setInputs({ ...inputs, season: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none bg-white"
            >
              <option value="Kharif">Kharif (Monsoon)</option>
              <option value="Rabi">Rabi (Winter)</option>
              <option value="Zaid">Zaid (Summer)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Live Dynamic Agent Communication Feed */}
      {(logs.length > 0 || isRunning) && (
        <div className="bg-slate-900 rounded-2xl p-6 shadow-xl border border-slate-800 text-slate-100 space-y-6">
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <div className="flex items-center gap-3">
              <div className="w-3 h-3 rounded-full bg-emerald-500 animate-ping" />
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Bot className="w-5 h-5 text-emerald-400" />
                Live Agentic Thought & Communication Trace
              </h3>
            </div>
            <span className="text-xs text-slate-400 font-mono">
              {logs.length} / 10 Messages Executed
            </span>
          </div>

          <div className="space-y-4 max-h-[550px] overflow-y-auto pr-2">
            {logs.map((log, idx) => (
              <div
                key={idx}
                className="bg-slate-800/80 border border-slate-700/60 rounded-xl p-4 transition-all duration-300 hover:border-emerald-500/50"
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-2xl">{log.icon}</span>
                    <div>
                      <h4 className="text-sm font-bold text-emerald-300">{log.agent}</h4>
                      <p className="text-[11px] text-slate-400">{log.role}</p>
                    </div>
                  </div>
                  <span className="text-[10px] font-mono text-emerald-400/80 px-2 py-0.5 bg-emerald-950/60 border border-emerald-800/50 rounded-md">
                    Agent Step #{idx + 1}
                  </span>
                </div>

                <div className="space-y-2 text-xs">
                  <div className="bg-slate-900/60 p-2.5 rounded-lg border border-slate-700/40 text-slate-300 italic flex items-start gap-2">
                    <Brain className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <div>
                      <span className="text-emerald-400 font-semibold not-italic">Internal Thought: </span>
                      {log.thought}
                    </div>
                  </div>
                  <div className="text-slate-200 leading-relaxed font-sans pl-1">
                    {log.message}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Final Synthesized Report */}
      {summary && (
        <div className="bg-gradient-to-br from-emerald-50 via-teal-50 to-white rounded-2xl p-6 md:p-8 border border-emerald-200 shadow-xl space-y-4">
          <div className="flex items-center gap-3 text-emerald-900 border-b border-emerald-200 pb-4">
            <ShieldCheck className="w-7 h-7 text-emerald-600" />
            <div>
              <h3 className="text-xl font-extrabold">Final Swarm Synthesized Strategy</h3>
              <p className="text-xs text-emerald-700">Consolidated recommendation from all 10 specialized agents</p>
            </div>
          </div>

          <div className="prose prose-emerald max-w-none text-sm text-slate-800 leading-relaxed whitespace-pre-line">
            {summary}
          </div>
        </div>
      )}
    </div>
  );
}
