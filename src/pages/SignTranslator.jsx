import React, { useRef, useState, useEffect } from "react";
import Webcam from "react-webcam";
import Tesseract from "tesseract.js";

const TEST_DICTIONARY = {
  EXIT: "बाहर निकलें (BAAHAR)",
  ENTRANCE: "प्रवेश (PRAVESH)",
  DANGER: "खतरा (KHATRA)",
  STOP: "रुको (RUKO)",
  HOSPITAL: "अस्पताल (ASPATAL)",
};

const SignTranslator = () => {
  const webcamRef = useRef(null);
  const canvasRef = useRef(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [result, setResult] = useState({ original: "", translated: "" });
  const [isDrawing, setIsDrawing] = useState(false);
  const [coords, setCoords] = useState({ x: 0, y: 0, width: 0, height: 0 });

  const handleMouseDown = (e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    setCoords({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      width: 0,
      height: 0,
    });
    setIsDrawing(true);
  };

  const handleMouseMove = (e) => {
    if (!isDrawing) return;
    const rect = canvasRef.current.getBoundingClientRect();
    setCoords((prev) => ({
      ...prev,
      width: e.clientX - rect.left - prev.x,
      height: e.clientY - rect.top - prev.y,
    }));
  };

  const handleMouseUp = () => {
    setIsDrawing(false);
    performOCR();
  };

  const performOCR = async () => {
    if (!webcamRef.current || Math.abs(coords.width) < 10) return;

    setIsProcessing(true);
    const video = webcamRef.current.video;
    const canvas = document.createElement("canvas");
    const scaleX = video.videoWidth / canvasRef.current.offsetWidth;
    const scaleY = video.videoHeight / canvasRef.current.offsetHeight;

    canvas.width = Math.abs(coords.width * scaleX);
    canvas.height = Math.abs(coords.height * scaleY);

    const ctx = canvas.getContext("2d");
    ctx.drawImage(
      video,
      coords.x * scaleX,
      coords.y * scaleY,
      coords.width * scaleX,
      coords.height * scaleY,
      0,
      0,
      canvas.width,
      canvas.height,
    );

    const screenshot = canvas.toDataURL("image/jpeg");

    try {
      const {
        data: { text },
      } = await Tesseract.recognize(screenshot, "eng");
      const foundKey = Object.keys(TEST_DICTIONARY).find((key) =>
        text.toUpperCase().includes(key),
      );

      setResult({
        original: text.trim(),
        translated: foundKey
          ? TEST_DICTIONARY[foundKey]
          : "Text not in test dict",
      });
    } catch (err) {
      console.error(err);
    } finally {
      setIsProcessing(false);
    }
  };

  useEffect(() => {
    const ctx = canvasRef.current.getContext("2d");
    ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    if (isDrawing || coords.width !== 0) {
      ctx.strokeStyle = "#22d3ee";
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 6]);
      ctx.strokeRect(coords.x, coords.y, coords.width, coords.height);
    }
  }, [coords, isDrawing]);

  return (
    <div className="flex flex-col items-center min-h-screen bg-black text-white p-4 font-sans">
      <div className="w-full max-w-md text-center mb-6">
        <h1 className="text-3xl font-black text-cyan-500 uppercase tracking-widest">
          Sign Lens
        </h1>
        <p className="text-gray-400 text-xs mt-1">
          DRAW A BOX AROUND THE SIGNBOARD
        </p>
      </div>

      <div className="relative w-full max-w-md aspect-[3/4] bg-gray-900 rounded-3xl overflow-hidden shadow-[0_0_50px_rgba(34,211,238,0.2)] border-2 border-gray-800">
        <Webcam
          ref={webcamRef}
          screenshotFormat="image/jpeg"
          className="absolute inset-0 w-full h-full object-cover"
          videoConstraints={{ facingMode: "environment" }}
        />

        <canvas
          ref={canvasRef}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onTouchStart={(e) => handleMouseDown(e.touches[0])}
          onTouchMove={(e) => handleMouseMove(e.touches[0])}
          onTouchEnd={handleMouseUp}
          className="absolute inset-0 w-full h-full cursor-crosshair touch-none"
          width={400}
          height={533}
        />

        {isProcessing && (
          <div className="absolute inset-0 bg-black/60 flex items-center justify-center backdrop-blur-sm">
            <div className="flex flex-col items-center">
              <div className="w-12 h-12 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin"></div>
              <span className="mt-4 font-bold text-cyan-400 tracking-widest text-sm">
                ANALYZING...
              </span>
            </div>
          </div>
        )}
      </div>

      <div className="w-full max-w-md mt-6 space-y-3">
        <div className="bg-gray-900/80 border border-gray-800 p-4 rounded-2xl backdrop-blur-md">
          <label className="text-[10px] text-gray-500 font-bold uppercase tracking-wider">
            Detected Text
          </label>
          <div className="text-lg font-mono text-cyan-300 mt-1 truncate">
            {result.original || "---"}
          </div>
        </div>

        <div className="bg-cyan-500 p-5 rounded-2xl shadow-lg shadow-cyan-500/20">
          <label className="text-[10px] text-cyan-900 font-bold uppercase tracking-wider">
            Hindi Translation
          </label>
          <div className="text-2xl font-bold text-black mt-1">
            {result.translated || "Waiting for input..."}
          </div>
        </div>
      </div>

      <button
        onClick={() => {
          setResult({ original: "", translated: "" });
          setCoords({ x: 0, y: 0, width: 0, height: 0 });
        }}
        className="mt-6 text-gray-500 text-sm hover:text-white transition-colors"
      >
        Clear Selection
      </button>
    </div>
  );
};

export default SignTranslator;
