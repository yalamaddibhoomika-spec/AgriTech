import React, { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Upload,
  Camera,
  CameraOff,
  RefreshCw,
  ShieldAlert,
  CheckCircle2,
  Leaf,
  Sparkles,
  AlertTriangle,
  BookOpen,
  Search,
  MessageSquare,
  Droplet,
  Info,
  ShieldCheck,
  FlaskConical,
  Sprout,
  X,
  ExternalLink
} from "lucide-react";
import { scanLeafImageApi, getDiseaseDirectoryApi, getModelStatusApi } from "../../services/apiService";

// Real Photographic Test Leaf Samples from empirical field benchmark
const SAMPLE_TEST_LEAVES = [
  {
    id: "healthy_leaf",
    title: "Healthy Foliage",
    crop: "General / Rice",
    disease: "Healthy Leaf",
    color: "#16a34a",
    filename: "healthy_foliage.jpg",
    imageUrl: "/sample_leaves/healthy_foliage.jpg",
    badge: "Control"
  },
  {
    id: "tomato_early_blight",
    title: "Tomato Early Blight",
    crop: "Tomato",
    disease: "Alternaria solani",
    color: "#d97706",
    filename: "tomato_early_blight.jpg",
    imageUrl: "/sample_leaves/tomato_early_blight.jpg",
    badge: "Fungal Target Spot"
  },
  {
    id: "corn_rust",
    title: "Corn Common Rust",
    crop: "Corn / Maize",
    disease: "Puccinia sorghi",
    color: "#b45309",
    filename: "corn_common_rust.jpg",
    imageUrl: "/sample_leaves/corn_common_rust.jpg",
    badge: "Pustular Rust"
  },
  {
    id: "potato_late_blight",
    title: "Potato Late Blight",
    crop: "Potato",
    disease: "Phytophthora infestans",
    color: "#dc2626",
    filename: "potato_late_blight.jpg",
    imageUrl: "/sample_leaves/potato_late_blight.jpg",
    badge: "Water Mold"
  },
  {
    id: "rice_bacterial_blight",
    title: "Rice Bacterial Blight",
    crop: "Rice",
    disease: "Xanthomonas oryzae",
    color: "#ea580c",
    filename: "rice_bacterial_blight.jpg",
    imageUrl: "/sample_leaves/rice_bacterial_blight.jpg",
    badge: "Bacterial Streak"
  },
  {
    id: "groundnut_tikka",
    title: "Groundnut Tikka Spot",
    crop: "Groundnut",
    disease: "Cercospora personata",
    color: "#b91c1c",
    filename: "groundnut_tikka.jpg",
    imageUrl: "/sample_leaves/groundnut_tikka.jpg",
    badge: "Halo Lesions"
  }
];

export function LeafDiseaseScanner({ initialCrop = "Rice", onOpenChat = null }) {
  const [activeTab, setActiveTab] = useState("scanner"); // "scanner" | "library"
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  // Camera State
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState(null);
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  // Library state
  const [diseasesList, setDiseasesList] = useState([]);
  const [libraryFilter, setLibraryFilter] = useState("All");
  const [librarySearch, setLibrarySearch] = useState("");
  const [loadingLibrary, setLoadingLibrary] = useState(false);
  const [modelStatus, setModelStatus] = useState(null);

  // Fetch disease encyclopedia & AI model status
  useEffect(() => {
    async function fetchDirectory() {
      setLoadingLibrary(true);
      try {
        const [data, statusData] = await Promise.allSettled([
          getDiseaseDirectoryApi(),
          getModelStatusApi()
        ]);
        if (data.status === "fulfilled" && data.value?.diseases) {
          setDiseasesList(data.value.diseases);
        }
        if (statusData.status === "fulfilled" && statusData.value) {
          setModelStatus(statusData.value);
        }
      } catch (err) {
        console.warn("Failed to load disease directory / model status:", err);
      } finally {
        setLoadingLibrary(false);
      }
    }
    fetchDirectory();
  }, []);

  // Cleanup camera stream on unmount
  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  const startCamera = async () => {
    setCameraError(null);
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error("Camera API is not supported in this browser environment.");
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setIsCameraActive(true);
    } catch (err) {
      console.error("Camera access error:", err);
      setCameraError(err.message || "Camera permission denied or camera unavailable.");
      setIsCameraActive(false);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setIsCameraActive(false);
  };

  const capturePhoto = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    canvas.toBlob((blob) => {
      if (blob) {
        const file = new File([blob], "camera_leaf_scan.jpg", { type: "image/jpeg" });
        setSelectedFile(file);
        setPreviewUrl(URL.createObjectURL(blob));
        setResult(null);
        setError(null);
        stopCamera();
      }
    }, "image/jpeg", 0.95);
  };

  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
      setResult(null);
      setError(null);
      stopCamera();
    }
  };

  const handleSelectSample = async (sample) => {
    stopCamera();
    try {
      const response = await fetch(sample.imageUrl);
      const blob = await response.blob();
      const file = new File([blob], sample.filename, { type: "image/jpeg" });
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(blob));
      setResult(null);
      setError(null);
    } catch (err) {
      console.warn("Could not load sample leaf image:", err);
      // Fallback preview
      setPreviewUrl(sample.imageUrl);
      setError(null);
    }
  };

  const handleScan = async () => {
    if (!selectedFile) return;
    setLoading(true);
    setError(null);

    try {
      const data = await scanLeafImageApi(selectedFile, initialCrop);
      if (!data || !data.success) {
        throw new Error(data?.error || "Unable to diagnose leaf sample");
      }
      setResult(data);
    } catch (err) {
      setError(err.message || "Failed to analyze leaf image. Please check image clarity.");
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    setResult(null);
    setError(null);
    stopCamera();
  };

  const filteredDiseases = diseasesList.filter((d) => {
    const matchesCrop = libraryFilter === "All" || d.crop.toLowerCase().includes(libraryFilter.toLowerCase());
    const matchesSearch =
      !librarySearch ||
      d.name.toLowerCase().includes(librarySearch.toLowerCase()) ||
      d.symptoms.toLowerCase().includes(librarySearch.toLowerCase());
    return matchesCrop && matchesSearch;
  });

  return (
    <div className="w-full bg-white rounded-3xl shadow-xl border border-slate-100 p-6 md:p-8 space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-100">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-gradient-to-br from-emerald-600 to-teal-600 rounded-2xl flex items-center justify-center text-white shadow-md shadow-emerald-500/20">
            <Camera className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-emerald-800 flex flex-wrap items-center gap-2">
              <span>AI Leaf Disease Scanner</span>
              {modelStatus?.model_loaded ? (
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 flex items-center gap-1 shadow-sm">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  MobileNetV2 Vision + Data Model (99.34% Acc)
                </span>
              ) : (
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Data-Driven Pathology Model
                </span>
              )}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Instant crop disease diagnosis, severity scoring, and certified organic bio-pesticide recipes.
            </p>
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="flex bg-slate-100 p-1.5 rounded-xl self-start md:self-auto border border-slate-200/60">
          <button
            type="button"
            onClick={() => setActiveTab("scanner")}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === "scanner"
                ? "bg-white text-emerald-800 shadow-sm"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            <Camera className="w-3.5 h-3.5" />
            <span>Leaf Scanner</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("library")}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === "library"
                ? "bg-white text-emerald-800 shadow-sm"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Disease Library ({diseasesList.length || 11})</span>
          </button>
        </div>
      </div>

      {activeTab === "scanner" ? (
        <div className="space-y-6">
          {/* Top Control Bar: Upload vs Camera */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Capture / Upload Zone (7 Cols) */}
            <div className="lg:col-span-7 flex flex-col">
              <div className="relative border-2 border-dashed border-emerald-300 hover:border-emerald-500 rounded-3xl p-6 bg-emerald-50/20 transition-all flex flex-col items-center justify-center min-h-[300px] overflow-hidden">
                {isCameraActive ? (
                  <div className="relative w-full h-[300px] rounded-2xl overflow-hidden bg-black flex items-center justify-center">
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      className="w-full h-full object-cover"
                    />
                    {/* Viewfinder Target Guide */}
                    <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                      <div className="w-52 h-52 border-2 border-emerald-400/80 rounded-3xl border-dashed animate-pulse" />
                    </div>
                    {/* Floating Capture Overlay */}
                    <div className="absolute bottom-4 flex items-center gap-3 z-10">
                      <button
                        type="button"
                        onClick={capturePhoto}
                        className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs shadow-lg flex items-center gap-2 cursor-pointer"
                      >
                        <Camera className="w-4 h-4" /> Take Snapshot
                      </button>
                      <button
                        type="button"
                        onClick={stopCamera}
                        className="p-2.5 bg-slate-900/80 text-white hover:bg-slate-900 rounded-xl text-xs cursor-pointer"
                        title="Close Camera"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ) : previewUrl ? (
                  <div className="space-y-3 text-center">
                    <div className="relative inline-block">
                      <img
                        src={previewUrl}
                        alt="Leaf preview"
                        className="max-h-56 max-w-full rounded-2xl shadow-md border object-cover mx-auto"
                      />
                      <button
                        type="button"
                        onClick={handleReset}
                        className="absolute -top-2 -right-2 p-1.5 bg-rose-500 text-white rounded-full shadow hover:bg-rose-600 cursor-pointer"
                        title="Remove image"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <p className="text-xs text-slate-500 font-medium truncate max-w-xs mx-auto">
                      {selectedFile?.name || "Leaf Image Sample"}
                    </p>
                  </div>
                ) : (
                  <div className="text-center space-y-4 py-6">
                    <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto text-emerald-600 shadow-inner">
                      <Upload className="w-8 h-8" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-800">
                        Upload leaf photo or start device camera
                      </p>
                      <p className="text-xs text-slate-400 mt-1">
                        Supports JPG, PNG, WEBP high-resolution foliage photos
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                      <label className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold shadow-sm cursor-pointer transition-all flex items-center gap-1.5">
                        <Upload className="w-3.5 h-3.5" />
                        <span>Choose File</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleFileSelect}
                          className="hidden"
                        />
                      </label>

                      <button
                        type="button"
                        onClick={startCamera}
                        className="px-4 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-xl text-xs font-semibold shadow-sm cursor-pointer transition-all flex items-center gap-1.5"
                      >
                        <Camera className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Open Camera</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {cameraError && (
                <div className="mt-3 p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>{cameraError} (You can still upload an image file or test with sample leaves below)</span>
                </div>
              )}
            </div>

            {/* Actions & Instructions (5 Cols) */}
            <div className="lg:col-span-5 flex flex-col justify-between space-y-4">
              <div className="bg-slate-50/80 border border-slate-200/70 rounded-2xl p-4 space-y-2.5">
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                  <Info className="w-4 h-4 text-emerald-600" /> Scanning Best Practices
                </h4>
                <ul className="text-xs text-slate-600 space-y-1.5 list-disc list-inside leading-relaxed">
                  <li>Place leaf flat with visible necrotic spots or mildew.</li>
                  <li>Use bright indirect natural daylight for accurate chlorophyll analysis.</li>
                  <li>Avoid heavy background clutter (hold against soil or plain background).</li>
                </ul>
              </div>

              {/* Instant Test Leaves Presets */}
              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-600 flex items-center justify-between">
                  <span>⚡ Real Photo Benchmark Samples:</span>
                  <span className="text-[10px] text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                    Field Data Photos
                  </span>
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {SAMPLE_TEST_LEAVES.map((sample) => (
                    <button
                      key={sample.id}
                      type="button"
                      onClick={() => handleSelectSample(sample)}
                      className="p-2 bg-white hover:bg-emerald-50 text-left rounded-xl border border-slate-200 hover:border-emerald-300 shadow-sm transition-all cursor-pointer group flex items-center gap-2.5"
                    >
                      <img
                        src={sample.imageUrl}
                        alt={sample.title}
                        className="w-10 h-10 rounded-lg object-cover shrink-0 border border-slate-200 shadow-xs"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1 text-xs font-bold text-slate-800 group-hover:text-emerald-800 truncate">
                          <span className="truncate">{sample.title}</span>
                        </div>
                        <p className="text-[10px] text-slate-400 truncate">{sample.crop}</p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Scan Trigger Button */}
              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleScan}
                  disabled={!selectedFile || loading}
                  className="w-full py-3.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 disabled:from-slate-300 disabled:to-slate-400 text-white font-semibold rounded-xl text-sm shadow-lg shadow-emerald-600/20 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed"
                >
                  {loading ? (
                    <>
                      <Sparkles className="w-4 h-4 animate-spin" />
                      <span>Analyzing Plant Tissue &amp; Lesions...</span>
                    </>
                  ) : (
                    <>
                      <Leaf className="w-4 h-4" />
                      <span>Run AI Disease Diagnosis</span>
                    </>
                  )}
                </button>
              </div>

              {error && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0" />
                  <span>{error}</span>
                </div>
              )}
            </div>
          </div>

          {/* Diagnostic Result Presentation */}
          {result && (
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              className="pt-6 border-t border-slate-100 space-y-6"
            >
              {/* Severity Banner */}
              <div className="p-5 rounded-2xl bg-gradient-to-br from-slate-50 to-emerald-50/40 border border-emerald-200/80 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div
                    className={`p-3.5 rounded-2xl ${
                      result.severity === "NONE"
                        ? "bg-emerald-100 text-emerald-700"
                        : result.severity === "HIGH"
                        ? "bg-rose-100 text-rose-700"
                        : "bg-amber-100 text-amber-700"
                    }`}
                  >
                    {result.severity === "NONE" ? (
                      <CheckCircle2 className="w-7 h-7" />
                    ) : (
                      <ShieldAlert className="w-7 h-7" />
                    )}
                  </div>

                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h3 className="text-xl font-bold text-slate-800">{result.disease_name}</h3>
                      <span
                        className={`px-3 py-0.5 rounded-full text-xs font-bold ${
                          result.severity === "NONE"
                            ? "bg-emerald-100 text-emerald-800"
                            : result.severity === "HIGH"
                            ? "bg-rose-100 text-rose-800"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        Severity: {result.severity}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      Target Crop: <strong className="text-slate-700">{result.crop}</strong> | Pathogen:{" "}
                      <strong className="text-slate-700">{result.pathogen_type || "Fungal/Bacterial"}</strong>
                    </p>
                  </div>
                </div>

                <div className="text-right flex md:flex-col items-center md:items-end justify-between w-full md:w-auto">
                  <div className="text-2xl font-black text-emerald-700">{result.confidence_score}%</div>
                  <span className="text-[11px] font-semibold text-slate-400">Diagnostic Confidence</span>
                </div>
              </div>

              {/* Spectral & Lesion Metrics Bar */}
              {result.metrics && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3.5 bg-white rounded-xl border border-slate-200 shadow-sm">
                    <p className="text-[11px] text-slate-500 font-medium">Chlorophyll Health</p>
                    <p className="text-lg font-bold text-emerald-600 mt-0.5">{result.metrics.chlorophyll_pct}%</p>
                    <div className="w-full bg-slate-100 h-1.5 rounded-full mt-2 overflow-hidden">
                      <div className="bg-emerald-500 h-full rounded-full" style={{ width: `${result.metrics.chlorophyll_pct}%` }} />
                    </div>
                  </div>

                  <div className="p-3.5 bg-white rounded-xl border border-slate-200 shadow-sm">
                    <p className="text-[11px] text-slate-500 font-medium">Necrotic Lesion Area</p>
                    <p className="text-lg font-bold text-rose-600 mt-0.5">{result.metrics.lesion_spot_pct}%</p>
                    <div className="w-full bg-slate-100 h-1.5 rounded-full mt-2 overflow-hidden">
                      <div className="bg-rose-500 h-full rounded-full" style={{ width: `${result.metrics.lesion_spot_pct}%` }} />
                    </div>
                  </div>

                  <div className="p-3.5 bg-white rounded-xl border border-slate-200 shadow-sm">
                    <p className="text-[11px] text-slate-500 font-medium">Chlorosis / Yellowing</p>
                    <p className="text-lg font-bold text-amber-600 mt-0.5">{result.metrics.yellowing_pct}%</p>
                    <div className="w-full bg-slate-100 h-1.5 rounded-full mt-2 overflow-hidden">
                      <div className="bg-amber-500 h-full rounded-full" style={{ width: `${result.metrics.yellowing_pct}%` }} />
                    </div>
                  </div>

                  <div className="p-3.5 bg-white rounded-xl border border-slate-200 shadow-sm">
                    <p className="text-[11px] text-slate-500 font-medium">Resolution Analyzed</p>
                    <p className="text-lg font-bold text-slate-700 mt-0.5">{result.image_dimensions || "640x480"}</p>
                    <span className="text-[10px] text-slate-400">High-Fidelity Matrix</span>
                  </div>
                </div>
              )}

              {/* Deep Learning Confidence Breakdown (MobileNetV2 Top 3) */}
              {result.top3_predictions && result.top3_predictions.length > 0 && (
                <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-50/60 to-teal-50/40 border border-emerald-200/80 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-emerald-600" />
                      Deep Learning Confidence Distribution (MobileNetV2)
                    </span>
                    <span className="text-[10px] text-emerald-800 font-bold px-2.5 py-0.5 bg-emerald-100 rounded-full border border-emerald-200">
                      PlantVillage 38-Class Neural Classifier
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                    {result.top3_predictions.map((item, idx) => (
                      <div
                        key={idx}
                        className={`p-3 rounded-xl border text-xs transition-all ${
                          idx === 0
                            ? "bg-white border-emerald-300 shadow-sm ring-1 ring-emerald-400/20"
                            : "bg-white/70 border-slate-200/90"
                        }`}
                      >
                        <div className="flex justify-between items-center mb-1.5">
                          <span
                            className="font-bold text-slate-800 truncate text-[11px]"
                            title={item.class.replace(/___/g, " - ").replace(/_/g, " ")}
                          >
                            {idx === 0 && <span className="text-emerald-600 mr-1">★</span>}
                            {item.class.replace(/___/g, " — ").replace(/_/g, " ")}
                          </span>
                          <span className={`font-black ml-2 text-xs ${idx === 0 ? "text-emerald-700" : "text-slate-500"}`}>
                            {item.confidence}%
                          </span>
                        </div>
                        <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${
                              idx === 0 ? "bg-emerald-600" : "bg-slate-400"
                            }`}
                            style={{ width: `${Math.min(item.confidence, 100)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Symptoms Description */}
              <div className="p-4 rounded-2xl bg-amber-50/60 border border-amber-200/80 text-xs text-amber-900 space-y-1">
                <span className="font-bold flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-amber-600" /> Observed Foliar Symptoms:
                </span>
                <p className="leading-relaxed pl-5">{result.symptoms}</p>
              </div>

              {/* Organic Remedies Grid */}
              <div className="space-y-3">
                <h4 className="text-sm font-bold text-emerald-900 flex items-center gap-2">
                  <FlaskConical className="w-4 h-4 text-emerald-600" />
                  Targeted Organic Bio-Pesticide &amp; Remedy Formulations
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {result.organic_remedies?.map((remedy, idx) => (
                    <div
                      key={idx}
                      className="p-4 rounded-2xl bg-white border border-emerald-200 shadow-sm hover:shadow-md transition-shadow space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2 border-b border-emerald-50 pb-2">
                        <h5 className="font-bold text-emerald-800 text-sm flex items-center gap-1.5">
                          <Sprout className="w-4 h-4 text-emerald-600 shrink-0" />
                          <span>{remedy.name}</span>
                        </h5>
                        <span className="text-[11px] font-bold px-2.5 py-1 bg-emerald-100 text-emerald-800 rounded-lg shrink-0">
                          {remedy.dosage}
                        </span>
                      </div>

                      <p className="text-xs text-slate-600">
                        <strong className="text-slate-700">Application:</strong> {remedy.application}
                      </p>

                      <div className="p-2.5 bg-emerald-50/80 rounded-xl text-xs text-emerald-900">
                        <strong className="text-emerald-800">Biological Action:</strong> {remedy.purpose}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Preventive Measures */}
              {result.preventive_measures && (
                <div className="p-4 rounded-2xl bg-emerald-50/50 border border-emerald-200 text-xs text-emerald-900 space-y-1">
                  <p className="font-bold flex items-center gap-1.5 text-emerald-800">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" /> Long-Term Field Cultural Prevention:
                  </p>
                  <p className="leading-relaxed pl-5 text-slate-700">{result.preventive_measures}</p>
                </div>
              )}

              {/* Action Buttons: Chatbot consultation + New Scan */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    const query = `How do I treat ${result.disease_name} on my ${result.crop} using organic methods and bio-pesticides?`;
                    if (onOpenChat) {
                      onOpenChat(query);
                    } else {
                      window.dispatchEvent(new CustomEvent("agrisen:open_chat", { detail: { query } }));
                    }
                  }}
                  className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-semibold rounded-xl text-xs shadow-md shadow-emerald-600/20 transition-all cursor-pointer"
                >
                  <MessageSquare className="w-4 h-4" />
                  <span>Consult AgriBot About This Disease</span>
                </button>

                <button
                  type="button"
                  onClick={handleReset}
                  className="flex items-center gap-1.5 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl text-xs transition-all cursor-pointer"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>Scan Another Leaf</span>
                </button>
              </div>

              {/* Telemetry Trace */}
              {result.pest_agent_summary && (
                <div className="p-4 bg-slate-900 text-emerald-400 font-mono text-xs rounded-2xl shadow-inner border border-slate-800 space-y-1">
                  <p className="text-slate-400 font-sans text-[11px] uppercase tracking-wider font-bold">
                    🤖 Pest Agent Diagnostic Trace
                  </p>
                  <p className="leading-relaxed">{result.pest_agent_summary}</p>
                </div>
              )}
            </motion.div>
          )}
        </div>
      ) : (
        /* Disease Encyclopedia & Library Tab */
        <div className="space-y-6">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            {/* Search Input */}
            <div className="relative w-full md:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="text"
                value={librarySearch}
                onChange={(e) => setLibrarySearch(e.target.value)}
                placeholder="Search disease, pathogen, or symptoms..."
                className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 outline-none"
              />
            </div>

            {/* Crop Category Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto max-w-full pb-1">
              {["All", "Rice", "Tomato", "Potato", "Wheat", "Corn", "Cotton", "Groundnut"].map((cropName) => (
                <button
                  key={cropName}
                  type="button"
                  onClick={() => setLibraryFilter(cropName)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                    libraryFilter === cropName
                      ? "bg-emerald-600 text-white shadow-sm"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {cropName}
                </button>
              ))}
            </div>
          </div>

          {/* Catalog Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredDiseases.map((d) => (
              <div
                key={d.id}
                className="p-5 rounded-2xl bg-white border border-slate-200 hover:border-emerald-300 shadow-sm hover:shadow-md transition-all space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800">
                      {d.crop}
                    </span>
                    <h4 className="text-base font-bold text-slate-800 mt-1">{d.name}</h4>
                  </div>
                  <span
                    className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                      d.severity === "HIGH"
                        ? "bg-rose-100 text-rose-800"
                        : d.severity === "NONE"
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {d.severity} Severity
                  </span>
                </div>

                <p className="text-xs text-slate-600 leading-relaxed">{d.symptoms}</p>

                <div className="border-t border-slate-100 pt-3 space-y-2">
                  <p className="text-xs font-bold text-emerald-800 flex items-center gap-1">
                    <FlaskConical className="w-3.5 h-3.5 text-emerald-600" /> Bio-Remedies ({d.organic_remedies?.length || 0}):
                  </p>
                  <div className="space-y-1.5">
                    {d.organic_remedies?.map((r, i) => (
                      <div key={i} className="p-2 bg-emerald-50/50 rounded-xl text-xs text-slate-700">
                        <strong className="text-emerald-800">{r.name}:</strong> {r.dosage} ({r.purpose})
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {filteredDiseases.length === 0 && (
            <div className="text-center py-12 text-slate-400 text-xs">
              No crop diseases found matching &quot;{librarySearch}&quot;.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
