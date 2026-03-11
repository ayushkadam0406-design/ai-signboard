import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { createWorker } from "tesseract.js";

const Home = () => {
  const navigate = useNavigate();
  const [engineReady, setEngineReady] = useState(false);
  const workerRef = useRef(null);

  useEffect(() => {
    const initOCR = async () => {
      try {
        const worker = await createWorker("eng");
        workerRef.current = worker;
        setEngineReady(true);
      } catch (err) {
        console.error("OCR Init Error:", err);
      }
    };
    initOCR();
    return () => workerRef.current?.terminate();
  }, []);

  return (
    <div className="min-h-screen bg-[#030712] text-slate-200 selection:bg-cyan-500/30 selection:text-cyan-200 overflow-x-hidden font-sans">
      {/* Modern Background: Radial Gradient + Subtle Grid */}
      <div className="fixed inset-0 z-0">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#1f2937_1px,transparent_1px),linear-gradient(to_bottom,#1f2937_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] opacity-20"></div>
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[600px] bg-cyan-500/10 blur-[120px] rounded-full"></div>
      </div>

      <main className="relative z-10 max-w-7xl mx-auto px-6 pt-20 pb-12">
        {/* Header Section */}
        <header className="flex flex-col items-center text-center mb-16">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-950/30 border border-cyan-500/20 text-cyan-400 text-xs font-mono tracking-widest mb-6 animate-fade-in">
            <span className="relative flex h-2 w-2">
              <span
                className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${engineReady ? "bg-emerald-400" : "bg-cyan-400"}`}
              ></span>
              <span
                className={`relative inline-flex rounded-full h-2 w-2 ${engineReady ? "bg-emerald-500" : "bg-cyan-500"}`}
              ></span>
            </span>
            {engineReady ? "SYSTEMS ONLINE" : "INITIALIZING CORE"}
          </div>

          <h1 className="text-7xl md:text-8xl font-black tracking-tight mb-4 bg-clip-text text-transparent bg-gradient-to-b from-white via-white to-slate-500">
            LENS<span className="font-thin italic text-cyan-400">PRO</span>
          </h1>
          <p className="max-w-xl text-slate-400 text-lg md:text-xl leading-relaxed">
            The next generation of spatial translation. Point your camera at any
            sign and see the world in your language.
          </p>

          <div className="mt-10">
            <button
              disabled={!engineReady}
              onClick={() => navigate("/ar")}
              className={`group relative px-8 py-4 rounded-full font-bold transition-all duration-500 ${
                engineReady
                  ? "bg-white text-black hover:scale-105 active:scale-95"
                  : "bg-slate-800 text-slate-500 cursor-not-allowed"
              }`}
            >
              <span className="relative z-10 flex items-center gap-3">
                {engineReady ? "Launch AR Scanner" : "Loading Engine..."}
                {engineReady && (
                  <svg
                    className="w-5 h-5 group-hover:translate-x-1 transition-transform"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2.5"
                      d="M13 7l5 5m0 0l-5 5m5-5H6"
                    />
                  </svg>
                )}
              </span>
              {engineReady && (
                <div className="absolute inset-0 rounded-full bg-cyan-400 blur-md opacity-0 group-hover:opacity-40 transition-opacity"></div>
              )}
            </button>
          </div>
        </header>

        {/* Bento Grid Features */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-20">
          <div className="md:col-span-2 p-8 rounded-3xl bg-slate-900/40 border border-slate-800 backdrop-blur-md hover:border-slate-700 transition-colors">
            <div className="flex flex-col h-full justify-between">
              <div>
                <span className="text-3xl mb-4 block">🌍</span>
                <h3 className="text-2xl font-bold text-white mb-2">
                  Multi-Regional Support
                </h3>
                <p className="text-slate-400">
                  Seamlessly translate between Hindi, Marathi, Gujarati, and
                  English with high-fidelity OCR accuracy.
                </p>
              </div>
              <div className="flex gap-4 mt-8">
                {["HI", "MR", "GU", "EN"].map((lang) => (
                  <span
                    key={lang}
                    className="px-3 py-1 rounded bg-slate-800 text-[10px] font-bold text-slate-300 border border-slate-700"
                  >
                    {lang}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="p-8 rounded-3xl bg-gradient-to-br from-cyan-600 to-blue-700 border border-cyan-500/50 shadow-lg shadow-cyan-900/20">
            <div className="text-3xl mb-4 block">⚡</div>
            <h3 className="text-2xl font-bold text-white mb-2">Instant OCR</h3>
            <p className="text-cyan-100/80">
              Neural processing delivers text detection in under 2 seconds for a
              fluid AR experience.
            </p>
          </div>

          <div className="p-8 rounded-3xl bg-slate-900/40 border border-slate-800 backdrop-blur-md">
            <div className="text-3xl mb-4 block">🔊</div>
            <h3 className="text-xl font-bold text-white mb-2">Neural Speech</h3>
            <p className="text-slate-400 text-sm">
              Natural sounding voice output for every detected sign.
            </p>
          </div>

          <div className="md:col-span-2 p-8 rounded-3xl bg-slate-900/40 border border-slate-800 backdrop-blur-md flex items-center justify-between overflow-hidden">
            <div>
              <h3 className="text-xl font-bold text-white mb-2">
                Spatial AR Projection
              </h3>
              <p className="text-slate-400 text-sm">
                Translations are anchored in 3D space exactly where the sign
                exists.
              </p>
            </div>
            <div className="w-32 h-32 bg-cyan-500/10 rounded-full flex-shrink-0 flex items-center justify-center border border-cyan-500/20">
              <div className="w-16 h-16 bg-cyan-500/20 rounded-full animate-pulse"></div>
            </div>
          </div>
        </div>

        {/* Minimalism Stats */}
        <div className="flex flex-wrap justify-center gap-12 md:gap-24 py-12 border-t border-slate-800/50">
          <Stat label="Accuracy" value="95%" />
          <Stat label="Signs" value="44+" />
          <Stat label="Latency" value="< 2s" />
          <Stat label="Uptime" value="99.9%" />
        </div>

        <footer className="text-center mt-20">
          <p className="text-slate-600 text-xs font-mono tracking-tighter uppercase">
            © 2025 LENSPRO Labs // Ver 5.0.4 // Encrypted Edge Processing
          </p>
        </footer>
      </main>
    </div>
  );
};

const Stat = ({ label, value }) => (
  <div className="text-center">
    <div className="text-2xl md:text-3xl font-black text-white">{value}</div>
    <div className="text-[10px] uppercase tracking-[0.2em] text-slate-500 font-bold mt-1">
      {label}
    </div>
  </div>
);

export default Home;
