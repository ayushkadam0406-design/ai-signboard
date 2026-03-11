import React, { useState, useEffect } from "react";

const ARSignboard = () => {
  const [isARMode, setIsARMode] = useState(false);

  if (!isARMode) {
    return (
      <div className="h-screen flex flex-col items-center justify-center bg-slate-900 text-white p-6">
        <h1 className="text-4xl font-black mb-2 text-cyan-400 italic">
          AR LENS
        </h1>
        <p className="text-slate-400 mb-8 text-center text-sm uppercase tracking-widest">
          Signboard Translation System
        </p>

        <button
          onClick={() => setIsARMode(true)}
          className="bg-cyan-500 text-black px-12 py-4 rounded-full font-bold shadow-[0_0_20px_rgba(34,211,238,0.4)]"
        >
          START CAMERA
        </button>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[9999] bg-black">
      <button
        onClick={() => window.location.reload()}
        className="fixed top-5 left-5 z-[10001] bg-black/50 text-white px-4 py-2 rounded-lg text-xs font-bold border border-white/20"
      >
        ✕ EXIT
      </button>

      {/* AR.js works by injecting a video element into the body. 
          The scene must have specific attributes to show the webcam feed. */}
      <a-scene
        embedded
        arjs="sourceType: webcam; videoSettings: { facingMode: 'environment' }; debugUIEnabled: false; trackingMethod: best;"
        vr-mode-ui="enabled: false"
        renderer="antialias: true; alpha: true; precision: medium;"
      >
        <a-marker preset="hiro">
          <a-entity
            position="0 0 0"
            rotation="-90 0 0"
            geometry="primitive: plane; width: 2; height: 1"
            material="color: #111; opacity: 0.9"
          >
            <a-text
              value="BAHAR (EXIT)"
              align="center"
              color="#22d3ee"
              width="5"
              position="0 0 0.1"
            ></a-text>
          </a-entity>
        </a-marker>
        <a-entity camera></a-entity>
      </a-scene>
    </div>
  );
};

export default ARSignboard;
