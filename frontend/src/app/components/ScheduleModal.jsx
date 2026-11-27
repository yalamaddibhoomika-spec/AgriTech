import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Calendar, Download, CheckCircle2, Clock, Droplets, Sprout, ShieldAlert, FileText, MapPin } from "lucide-react";
import { generateCropSchedule } from "../../services/scheduleGenerator";
import { downloadCropSchedulePDF } from "../../services/pdfExporter";

export function ScheduleModal({ isOpen, onClose, cropData, farmerProfile }) {
  if (!isOpen) return null;

  const cropName = cropData?.crop || cropData?.name || "Paddy";
  const landSize = farmerProfile?.land_size || 1;
  const state = farmerProfile?.state || "Telangana";
  const district = farmerProfile?.district || "Hyderabad";
  const soilType = farmerProfile?.soil_type || "Alluvial";
  const season = farmerProfile?.season || "Kharif";
  const farmerName = farmerProfile?.identity || farmerProfile?.name || "Valued Farmer";
  const mobile = farmerProfile?.phone || farmerProfile?.mobile || "N/A";

  const schedule = generateCropSchedule(cropName, new Date(), landSize, state);
  const [completedPhases, setCompletedPhases] = useState({});

  const togglePhaseComplete = (idx) => {
    setCompletedPhases((prev) => ({
      ...prev,
      [idx]: !prev[idx]
    }));
  };

  const handleDownloadPDF = () => {
    downloadCropSchedulePDF({
      farmerName,
      mobile,
      cropName,
      soilType,
      season,
      state,
      district,
      landSize,
      startDate: new Date()
    });
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md overflow-y-auto">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="relative w-full max-w-4xl bg-white rounded-3xl shadow-2xl overflow-hidden my-8 border border-slate-100"
        >
          {/* Header Banner */}
          <div className="relative bg-gradient-to-r from-emerald-800 via-emerald-700 to-teal-800 p-6 md:p-8 text-white">
            <button
              onClick={onClose}
              className="absolute top-5 right-5 p-2 bg-white/10 hover:bg-white/20 rounded-full text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 text-emerald-300 text-xs font-semibold uppercase tracking-wider mb-2">
              <Calendar className="w-4 h-4" />
              <span>Precision Farming Schedule & Action Plan</span>
            </div>

            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <h2 className="text-2xl md:text-3xl font-extrabold flex items-center gap-3">
                  <span>{cropName} Cultivation Schedule</span>
                  <span className="text-xs bg-emerald-500/30 text-emerald-200 border border-emerald-400/30 px-3 py-1 rounded-full font-normal">
                    {schedule.durationDays} Days Duration
                  </span>
                </h2>
                <p className="text-xs md:text-sm text-emerald-100/90 mt-1 flex items-center gap-2">
                  <MapPin className="w-3.5 h-3.5 text-emerald-300" />
                  <span>{district}, {state}  •  {landSize} Acre(s)  •  {season} Season</span>
                </p>
              </div>

              <button
                onClick={handleDownloadPDF}
                className="flex items-center justify-center gap-2 px-5 py-3 bg-white hover:bg-emerald-50 text-emerald-800 font-bold rounded-xl text-sm shadow-lg shadow-black/10 transition-all hover:scale-[1.02] active:scale-[0.98]"
              >
                <Download className="w-4 h-4 text-emerald-600" />
                <span>Download PDF Schedule</span>
              </button>
            </div>
          </div>

          {/* Timeline Overview Bar */}
          <div className="bg-emerald-50/80 border-b border-emerald-100 px-6 py-4 flex flex-wrap items-center justify-between gap-4 text-xs">
            <div className="flex items-center gap-2 text-slate-700 font-medium">
              <Clock className="w-4 h-4 text-emerald-600" />
              <span>Start Date: <strong className="text-emerald-900">{schedule.startDateFormatted}</strong></span>
            </div>
            <div className="flex items-center gap-2 text-slate-700 font-medium">
              <Sprout className="w-4 h-4 text-emerald-600" />
              <span>Est. Harvest: <strong className="text-emerald-900">{schedule.harvestDateFormatted}</strong></span>
            </div>
            <div className="flex items-center gap-2 text-slate-700 font-medium">
              <FileText className="w-4 h-4 text-emerald-600" />
              <span>Farmer: <strong className="text-emerald-900">{farmerName} ({mobile})</strong></span>
            </div>
          </div>

          {/* Phase-by-Phase Timeline List */}
          <div className="p-6 md:p-8 max-h-[60vh] overflow-y-auto space-y-6">
            {schedule.phases.map((phase, idx) => {
              const isDone = !!completedPhases[idx];
              return (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  className={`relative p-5 rounded-2xl border transition-all ${
                    isDone
                      ? "bg-emerald-50/40 border-emerald-200"
                      : "bg-white border-slate-200/80 hover:border-emerald-300 shadow-sm"
                  }`}
                >
                  <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 mb-3">
                    <div className="flex items-start gap-3">
                      <button
                        onClick={() => togglePhaseComplete(idx)}
                        className={`mt-0.5 p-1 rounded-lg transition-colors ${
                          isDone ? "text-emerald-600 bg-emerald-100" : "text-slate-300 hover:text-emerald-500 hover:bg-slate-100"
                        }`}
                      >
                        <CheckCircle2 className="w-6 h-6" />
                      </button>

                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-bold text-emerald-700 bg-emerald-100 px-2.5 py-0.5 rounded-md">
                            Phase {idx + 1} • Days {phase.dayStart}–{phase.dayEnd}
                          </span>
                          <span className="text-xs text-slate-500 font-medium">
                            📅 {phase.dateRangeLabel}
                          </span>
                        </div>
                        <h3 className={`text-base font-bold mt-1 ${isDone ? "line-through text-slate-400" : "text-slate-800"}`}>
                          {phase.title}
                        </h3>
                      </div>
                    </div>

                    <div className="text-xs font-semibold text-slate-500 bg-slate-100 px-3 py-1 rounded-full self-start">
                      Duration: {phase.daysDuration} Days
                    </div>
                  </div>

                  <p className="text-xs md:text-sm text-slate-600 pl-9 mb-4 leading-relaxed">
                    {phase.description}
                  </p>

                  {/* Advisory Cards Grid */}
                  <div className="pl-9 grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 text-xs">
                    <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-100 text-blue-900">
                      <div className="font-bold flex items-center gap-1.5 mb-1 text-blue-700">
                        <Droplets className="w-3.5 h-3.5" />
                        <span>Irrigation Schedule</span>
                      </div>
                      <p className="leading-snug">{phase.irrigation}</p>
                    </div>

                    <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-100 text-emerald-900">
                      <div className="font-bold flex items-center gap-1.5 mb-1 text-emerald-700">
                        <Sprout className="w-3.5 h-3.5" />
                        <span>Fertilizer Advisory</span>
                      </div>
                      <p className="leading-snug">{phase.fertilizer}</p>
                    </div>

                    <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-100 text-amber-900">
                      <div className="font-bold flex items-center gap-1.5 mb-1 text-amber-700">
                        <ShieldAlert className="w-3.5 h-3.5" />
                        <span>Pest & Disease Control</span>
                      </div>
                      <p className="leading-snug">{phase.pestControl}</p>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>

          {/* Footer Action Bar */}
          <div className="p-5 border-t border-slate-100 bg-slate-50 flex items-center justify-between">
            <p className="text-xs text-slate-500">
              Dates auto-calculated starting from today ({new Date().toLocaleDateString("en-IN")})
            </p>

            <div className="flex items-center gap-3">
              <button
                onClick={onClose}
                className="px-5 py-2.5 text-xs font-semibold text-slate-600 hover:text-slate-800 transition-colors"
              >
                Close
              </button>
              <button
                onClick={handleDownloadPDF}
                className="flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl text-xs shadow-md transition-all"
              >
                <Download className="w-4 h-4" />
                <span>Export PDF Schedule</span>
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
