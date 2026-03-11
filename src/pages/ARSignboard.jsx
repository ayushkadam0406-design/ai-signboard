import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { Volume2, Copy, X, Zap } from "lucide-react";
import { SIGN_DICTIONARY } from "./signDictionary";
import Tesseract from "tesseract.js";

const ARSignboard = () => {
  const renderContainerRef = useRef(null);
  const mediaStreamRef = useRef(null);
  const threeDSceneRef = useRef(null);
  const perspectiveCameraRef = useRef(null);
  const translationBoardRef = useRef(null);
  const ocrWorkerInstanceRef = useRef(null);

  const [isOCRProcessingActive, setIsOCRProcessingActive] = useState(false);
  const [dragSelectionArea, setDragSelectionArea] = useState(null);
  const [isMouseDraggingActive, setIsMouseDraggingActive] = useState(false);
  const [isOCREngineReady, setIsOCREngineReady] = useState(false);
  const [detectedSignTranslation, setDetectedSignTranslation] = useState(null);
  const [activeLanguageCode, setActiveLanguageCode] = useState("hi");
  const [systemStatusMessage, setSystemStatusMessage] = useState(
    "Initializing OCR...",
  );
  const [debugOutputMessage, setDebugOutputMessage] = useState("");

  // ===== INITIALIZE OCR ENGINE =====
  useEffect(() => {
    const initializeOCREngine = async () => {
      try {
        setSystemStatusMessage("Loading OCR Engine...");
        const ocrWorkerInstance = await Tesseract.createWorker("eng");
        ocrWorkerInstanceRef.current = ocrWorkerInstance;
        setIsOCREngineReady(true);
        setSystemStatusMessage("Ready - Point at signs");
        console.log("✅ Tesseract.js initialized");
      } catch (err) {
        console.error("Tesseract init error:", err);
        setSystemStatusMessage("OCR Error - Retrying...");
        setTimeout(initializeOCREngine, 2000);
      }
    };

    initializeOCREngine();

    return () => {
      if (ocrWorkerInstanceRef.current) {
        ocrWorkerInstanceRef.current.terminate();
      }
    };
  }, []);

  // ===== INITIALIZE 3D AR ENGINE =====
  useEffect(() => {
    const setupThreeDAREnvironment = async () => {
      try {
        const mediaStream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: "environment",
            width: { ideal: 1920 },
            height: { ideal: 1080 },
          },
        });
        if (mediaStreamRef.current)
          mediaStreamRef.current.srcObject = mediaStream;

        const sceneEnvironment = new THREE.Scene();
        threeDSceneRef.current = sceneEnvironment;
        const perspectiveView = new THREE.PerspectiveCamera(
          75,
          window.innerWidth / window.innerHeight,
          0.1,
          1000,
        );
        perspectiveCameraRef.current = perspectiveView;

        const webglRenderer = new THREE.WebGLRenderer({
          alpha: true,
          antialias: true,
        });
        webglRenderer.setSize(window.innerWidth, window.innerHeight);
        webglRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        renderContainerRef.current.appendChild(webglRenderer.domElement);

        const animationLoop = () => {
          requestAnimationFrame(animationLoop);
          if (translationBoardRef.current) {
            translationBoardRef.current.position.y +=
              Math.sin(Date.now() * 0.0015) * 0.0008;
            translationBoardRef.current.rotation.z +=
              Math.sin(Date.now() * 0.001) * 0.0001;
          }
          webglRenderer.render(sceneEnvironment, perspectiveView);
        };
        animationLoop();

        window.addEventListener("resize", () => {
          const displayWidth = window.innerWidth;
          const displayHeight = window.innerHeight;
          perspectiveView.aspect = displayWidth / displayHeight;
          perspectiveView.updateProjectionMatrix();
          webglRenderer.setSize(displayWidth, displayHeight);
        });
      } catch (err) {
        alert("Camera access denied");
      }
    };

    setupThreeDAREnvironment();

    return () => {
      if (renderContainerRef.current?.firstChild) {
        renderContainerRef.current.removeChild(
          renderContainerRef.current.firstChild,
        );
      }
    };
  }, []);

  // ===== IMAGE ENHANCEMENT PIPELINE =====
  const enhanceImageQuality = (canvasElement) => {
    const drawingContext = canvasElement.getContext("2d");
    const pixelImageData = drawingContext.getImageData(
      0,
      0,
      canvasElement.width,
      canvasElement.height,
    );
    const pixelArray = pixelImageData.data;

    // Grayscale conversion + contrast enhancement
    for (let pixelIndex = 0; pixelIndex < pixelArray.length; pixelIndex += 4) {
      const redChannel = pixelArray[pixelIndex];
      const greenChannel = pixelArray[pixelIndex + 1];
      const blueChannel = pixelArray[pixelIndex + 2];
      const grayIntensity =
        redChannel * 0.299 + greenChannel * 0.587 + blueChannel * 0.114;

      // Aggressive contrast amplification
      const contrastMultiplier = 1.5;
      const neutralMidpoint = 128;
      const enhancedIntensity = Math.min(
        255,
        Math.max(
          0,
          (grayIntensity - neutralMidpoint) * contrastMultiplier +
            neutralMidpoint,
        ),
      );

      pixelArray[pixelIndex] = enhancedIntensity;
      pixelArray[pixelIndex + 1] = enhancedIntensity;
      pixelArray[pixelIndex + 2] = enhancedIntensity;
    }

    drawingContext.putImageData(pixelImageData, 0, 0);
    return canvasElement;
  };

  // ===== DICTIONARY MATCHING ENGINE =====
  const performDictionaryMatching = (recognizedTextInput) => {
    const normalizedTextString = recognizedTextInput
      .toUpperCase()
      .replace(/[^A-Z0-9_\s]/g, "")
      .replace(/\s+/g, " ")
      .trim();

    if (normalizedTextString.length === 0) return null;

    let optimalMatchResult = null;
    let highestMatchScore = 0;

    const sortedSignEntries = Object.entries(SIGN_DICTIONARY).sort(
      ([firstKey], [secondKey]) => secondKey.length - firstKey.length,
    );

    // PERFECT MATCH CHECK
    for (const [signKey, signValue] of sortedSignEntries) {
      if (
        normalizedTextString === signKey ||
        normalizedTextString.includes(signKey)
      ) {
        return { sign: signValue, key: signKey, confidence: 1.0 };
      }
    }

    // WORD-LEVEL MATCH CHECK
    const tokenizedWords = normalizedTextString.split(" ");
    for (const singleWord of tokenizedWords) {
      for (const [signKey, signValue] of sortedSignEntries) {
        if (singleWord === signKey) {
          return { sign: signValue, key: signKey, confidence: 0.95 };
        }
      }
    }

    // SUBSTRING MATCH CHECK
    for (const [signKey, signValue] of sortedSignEntries) {
      if (normalizedTextString.includes(signKey)) {
        return { sign: signValue, key: signKey, confidence: 0.9 };
      }
    }

    // CHARACTER-LEVEL MATCH (70%+)
    for (const [signKey, signValue] of sortedSignEntries) {
      let characterMatchCount = 0;
      for (const singleCharacter of signKey) {
        if (normalizedTextString.includes(singleCharacter))
          characterMatchCount++;
      }
      const matchPercentage = characterMatchCount / signKey.length;
      if (matchPercentage >= 0.7 && matchPercentage > highestMatchScore) {
        optimalMatchResult = {
          sign: signValue,
          key: signKey,
          confidence: matchPercentage,
        };
        highestMatchScore = matchPercentage;
      }
    }

    // LEVENSHTEIN DISTANCE MATCHING (60%+)
    if (!optimalMatchResult) {
      for (const [signKey, signValue] of sortedSignEntries) {
        const editDistanceValue = calculateEditDistance(
          normalizedTextString,
          signKey,
        );
        const maxLength = Math.max(normalizedTextString.length, signKey.length);
        const similarityScore = 1 - editDistanceValue / maxLength;
        if (similarityScore >= 0.6 && similarityScore > highestMatchScore) {
          optimalMatchResult = {
            sign: signValue,
            key: signKey,
            confidence: similarityScore,
          };
          highestMatchScore = similarityScore;
        }
      }
    }

    return optimalMatchResult;
  };

  const calculateEditDistance = (sourceString, targetString) => {
    const distanceMatrix = [];
    for (let rowIndex = 0; rowIndex <= targetString.length; rowIndex++) {
      distanceMatrix[rowIndex] = [rowIndex];
    }
    for (let colIndex = 0; colIndex <= sourceString.length; colIndex++) {
      distanceMatrix[0][colIndex] = colIndex;
    }

    for (let rowIndex = 1; rowIndex <= targetString.length; rowIndex++) {
      for (let colIndex = 1; colIndex <= sourceString.length; colIndex++) {
        if (targetString[rowIndex - 1] === sourceString[colIndex - 1]) {
          distanceMatrix[rowIndex][colIndex] =
            distanceMatrix[rowIndex - 1][colIndex - 1];
        } else {
          distanceMatrix[rowIndex][colIndex] = Math.min(
            distanceMatrix[rowIndex - 1][colIndex - 1] + 1,
            distanceMatrix[rowIndex][colIndex - 1] + 1,
            distanceMatrix[rowIndex - 1][colIndex] + 1,
          );
        }
      }
    }
    return distanceMatrix[targetString.length][sourceString.length];
  };

  // ===== INTERACTION HANDLERS =====
  const handleDragInitiation = (e) => {
    if (translationBoardRef.current && threeDSceneRef.current) {
      threeDSceneRef.current.remove(translationBoardRef.current);
      translationBoardRef.current = null;
    }
    const cursorXPosition = e.touches ? e.touches[0].clientX : e.clientX;
    const cursorYPosition = e.touches ? e.touches[0].clientY : e.clientY;
    setDragSelectionArea({
      x: cursorXPosition,
      y: cursorYPosition,
      w: 0,
      h: 0,
    });
    setIsMouseDraggingActive(true);
  };

  const handleDragContinuation = (e) => {
    if (!isMouseDraggingActive) return;
    const cursorXPosition = e.touches ? e.touches[0].clientX : e.clientX;
    const cursorYPosition = e.touches ? e.touches[0].clientY : e.clientY;
    setDragSelectionArea((prev) => ({
      ...prev,
      w: cursorXPosition - prev.x,
      h: cursorYPosition - prev.y,
    }));
  };

  const handleDragTermination = async () => {
    if (!isMouseDraggingActive || Math.abs(dragSelectionArea.w) < 20) {
      setIsMouseDraggingActive(false);
      setDragSelectionArea(null);
      return;
    }

    if (
      Math.abs(dragSelectionArea.w) > 600 ||
      Math.abs(dragSelectionArea.h) > 600
    ) {
      setIsMouseDraggingActive(false);
      setDragSelectionArea(null);
      return;
    }

    if (!ocrWorkerInstanceRef.current) {
      setSystemStatusMessage("OCR not ready yet");
      setIsMouseDraggingActive(false);
      setDragSelectionArea(null);
      return;
    }

    setIsMouseDraggingActive(false);
    setIsOCRProcessingActive(true);
    setDetectedSignTranslation(null);
    setSystemStatusMessage("Reading text...");

    const videoElement = mediaStreamRef.current;
    const extractionCanvas = document.createElement("canvas");
    const horizontalScaling = videoElement.videoWidth / window.innerWidth;
    const verticalScaling = videoElement.videoHeight / window.innerHeight;

    extractionCanvas.width = Math.abs(dragSelectionArea.w * horizontalScaling);
    extractionCanvas.height = Math.abs(dragSelectionArea.h * verticalScaling);

    const extractionContext = extractionCanvas.getContext("2d");
    extractionContext.drawImage(
      videoElement,
      dragSelectionArea.x * horizontalScaling,
      dragSelectionArea.y * verticalScaling,
      dragSelectionArea.w * horizontalScaling,
      dragSelectionArea.h * verticalScaling,
      0,
      0,
      extractionCanvas.width,
      extractionCanvas.height,
    );

    try {
      setSystemStatusMessage("Processing image...");
      const enhancedCanvas = enhanceImageQuality(extractionCanvas);

      setSystemStatusMessage("Running OCR...");
      const ocrResultObject = await ocrWorkerInstanceRef.current.recognize(
        enhancedCanvas.toDataURL("image/png"),
        "eng",
      );

      const extractedTextContent = ocrResultObject.data.text || "";

      if (!extractedTextContent || extractedTextContent.trim().length === 0) {
        setSystemStatusMessage("No text detected");
        setDetectedSignTranslation({
          en: "NO TEXT DETECTED",
          hi: "कोई पाठ नहीं मिला",
          mr: "मजकूद मिळाले नाही",
          gu: "કોઈ ટેક્સ્ટ મળ્યો નથી",
          pa: "ਕੋਈ ਪਾਠ ਨਹੀਂ",
          rj: "कोई पाठ नहीं",
          ta: "எந்த உரையும் இல்லை",
          emoji: "❌",
        });
        setIsOCRProcessingActive(false);
        setDragSelectionArea(null);
        return;
      }

      setDebugOutputMessage(`Detected: "${extractedTextContent}"`);
      setSystemStatusMessage("Matching to dictionary...");

      const dictionaryMatchResult =
        performDictionaryMatching(extractedTextContent);

      if (dictionaryMatchResult) {
        setDetectedSignTranslation(dictionaryMatchResult.sign);
        setSystemStatusMessage(`✓ ${dictionaryMatchResult.key}`);
      } else {
        setDetectedSignTranslation({
          en: `DETECTED: ${extractedTextContent.substring(0, 30)}`,
          hi: "पहचाना नहीं गया",
          mr: "ओळखले जाऊ शकले नाही",
          gu: "ઓળખાયું નથી",
          pa: "ਪਛਾਣਿਆ ਨਹੀਂ",
          rj: "पहचाना नहीं",
          ta: "அடையாளம் கண்டறியப்படவில்லை",
          emoji: "❓",
        });
        setSystemStatusMessage("Text not in dictionary");
      }

      // CREATE 3D TRANSLATION BOARD
      if (translationBoardRef.current && threeDSceneRef.current) {
        threeDSceneRef.current.remove(translationBoardRef.current);
        translationBoardRef.current = null;
      }

      const boardRenderCanvas = document.createElement("canvas");
      boardRenderCanvas.width = 256;
      boardRenderCanvas.height = 128;
      const boardDrawContext = boardRenderCanvas.getContext("2d");

      boardDrawContext.clearRect(0, 0, 256, 128);
      boardDrawContext.strokeStyle = "#00d9ff";
      boardDrawContext.lineWidth = 2;
      boardDrawContext.strokeRect(5, 5, 246, 118);

      const displayContent = dictionaryMatchResult
        ? dictionaryMatchResult.sign
        : {
            en: "UNKNOWN",
            hi: "अज्ञात",
            mr: "अज्ञात",
            gu: "અજ્ઞાત",
            pa: "ਅਣਜਾਣ",
            rj: "अज्ञात",
            ta: "தெரியாத",
            emoji: "❓",
          };

      boardDrawContext.font = "48px Arial";
      boardDrawContext.fillStyle = "#00d9ff";
      boardDrawContext.textAlign = "center";
      boardDrawContext.fillText(displayContent.emoji, 128, 50);

      boardDrawContext.font = "16px Arial";
      boardDrawContext.fillStyle = "#00d9ff";
      boardDrawContext.textAlign = "center";
      boardDrawContext.fillText(displayContent.en, 128, 100);

      const boardTexture = new THREE.CanvasTexture(boardRenderCanvas);
      const boardGeometry = new THREE.PlaneGeometry(0.8, 0.4);
      const boardMaterial = new THREE.MeshBasicMaterial({
        map: boardTexture,
        transparent: true,
        side: THREE.DoubleSide,
      });
      const translationMesh = new THREE.Mesh(boardGeometry, boardMaterial);

      const projectionVector = new THREE.Vector3(
        ((dragSelectionArea.x + dragSelectionArea.w / 2) / window.innerWidth) *
          2 -
          1,
        -(
          (dragSelectionArea.y + dragSelectionArea.h / 2) /
          window.innerHeight
        ) *
          2 +
          1,
        0.5,
      );
      projectionVector.unproject(perspectiveCameraRef.current);
      const raycastDirection = projectionVector
        .sub(perspectiveCameraRef.current.position)
        .normalize();
      translationMesh.position.copy(
        perspectiveCameraRef.current.position
          .clone()
          .add(raycastDirection.multiplyScalar(2.5)),
      );
      translationMesh.lookAt(perspectiveCameraRef.current.position);

      threeDSceneRef.current.add(translationMesh);
      translationBoardRef.current = translationMesh;

      setSystemStatusMessage("Ready");
    } catch (err) {
      console.error("OCR Error:", err);
      setSystemStatusMessage(`Error: ${err.message}`);
    } finally {
      setIsOCRProcessingActive(false);
      setDragSelectionArea(null);
    }
  };

  // ===== AUDIO & CLIPBOARD FUNCTIONS =====
  const activateTextToSpeechPlayback = () => {
    if (!detectedSignTranslation) return;
    const languageLocaleMap = {
      en: "en-US",
      hi: "hi-IN",
      mr: "mr-IN",
      gu: "gu-IN",
      pa: "pa-IN",
      rj: "hi-IN",
      ta: "ta-IN",
    };
    const translationText =
      detectedSignTranslation[activeLanguageCode] || detectedSignTranslation.en;
    const speechUtteranceObject = new SpeechSynthesisUtterance(translationText);
    speechUtteranceObject.lang =
      languageLocaleMap[activeLanguageCode] || "en-US";
    speechUtteranceObject.rate = 0.9;
    window.speechSynthesis.speak(speechUtteranceObject);
  };

  const copyTranslationToClipboard = () => {
    if (!detectedSignTranslation) return;
    const translationText =
      detectedSignTranslation[activeLanguageCode] || detectedSignTranslation.en;
    navigator.clipboard.writeText(translationText);
    setSystemStatusMessage("Copied!");
  };

  // ===== RENDER INTERFACE =====
  return (
    <div className="w-screen h-screen overflow-hidden bg-slate-950 touch-none">
      <>
        <video
          ref={mediaStreamRef}
          autoPlay
          playsInline
          className="absolute inset-0 w-full h-full object-cover"
        />

        <div
          ref={renderContainerRef}
          onMouseDown={handleDragInitiation}
          onMouseMove={handleDragContinuation}
          onMouseUp={handleDragTermination}
          onTouchStart={handleDragInitiation}
          onTouchMove={handleDragContinuation}
          onTouchEnd={handleDragTermination}
          className="absolute inset-0 z-10 cursor-crosshair"
        />

        {/* SYSTEM HEAD-UP DISPLAY */}
        <div className="absolute top-0 left-0 right-0 z-40 bg-gradient-to-b from-black/60 to-transparent p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <div
                className={`w-2 h-2 rounded-full ${
                  isOCRProcessingActive
                    ? "bg-yellow-400 animate-pulse"
                    : isOCREngineReady
                      ? "bg-green-400"
                      : "bg-orange-400"
                }`}
              ></div>
              <span className="text-white/70 text-[10px] font-medium">
                {systemStatusMessage}
              </span>
            </div>
            <select
              value={activeLanguageCode}
              onChange={(e) => setActiveLanguageCode(e.target.value)}
              className="bg-white/80 text-gray-800 text-xs px-3 py-1 rounded font-semibold"
            >
              <option value="en">🌍 English</option>
              <option value="hi">हिंदी</option>
              <option value="mr">मराठी</option>
              <option value="gu">ગુજરાતી</option>
              <option value="pa">ਪੰਜਾਬੀ</option>
              <option value="rj">मारवाड़ी</option>
              <option value="ta">தமிழ்</option>
            </select>
          </div>

          {isOCRProcessingActive && (
            <div className="bg-black/50 rounded p-2 border border-cyan-500/30">
              <div className="flex items-center gap-2">
                <Zap size={12} className="text-cyan-400 animate-spin" />
                <p className="text-cyan-400 text-[8px] font-mono">
                  {systemStatusMessage}
                </p>
              </div>
              <div className="w-full bg-black/50 rounded h-1 mt-1 overflow-hidden">
                <div className="bg-cyan-500 h-full w-2/3 animate-pulse"></div>
              </div>
            </div>
          )}

          {debugOutputMessage && (
            <p className="text-yellow-300 text-[8px] font-mono mt-2">
              {debugOutputMessage}
            </p>
          )}

          <p className="text-white/50 text-[9px] font-mono mt-2">
            {isOCRProcessingActive
              ? "Processing..."
              : isOCREngineReady
                ? "Drag to select sign text"
                : "Initializing OCR..."}
          </p>
        </div>

        {/* SELECTION HIGHLIGHT BOX */}
        {dragSelectionArea && (
          <div
            className="absolute border-2 border-cyan-400 z-20 pointer-events-none"
            style={{
              left:
                dragSelectionArea.w > 0
                  ? dragSelectionArea.x
                  : dragSelectionArea.x + dragSelectionArea.w,
              top:
                dragSelectionArea.h > 0
                  ? dragSelectionArea.y
                  : dragSelectionArea.y + dragSelectionArea.h,
              width: Math.abs(dragSelectionArea.w),
              height: Math.abs(dragSelectionArea.h),
              boxShadow: "0 0 20px rgba(0, 217, 255, 1)",
              backgroundColor: "rgba(0, 217, 255, 0.15)",
            }}
          >
            <div className="absolute top-0 left-0 w-2 h-2 border-t-2 border-l-2 border-cyan-400"></div>
            <div className="absolute top-0 right-0 w-2 h-2 border-t-2 border-r-2 border-cyan-400"></div>
            <div className="absolute bottom-0 left-0 w-2 h-2 border-b-2 border-l-2 border-cyan-400"></div>
            <div className="absolute bottom-0 right-0 w-2 h-2 border-b-2 border-r-2 border-cyan-400"></div>
          </div>
        )}

        {/* TRANSLATION RESULT PANEL */}
        {detectedSignTranslation && !dragSelectionArea && (
          <div className="fixed bottom-0 left-0 right-0 z-30 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="bg-white/95 backdrop-blur-lg rounded-t-3xl pt-3 pb-4 px-6 shadow-2xl">
              <div className="flex justify-center mb-4">
                <div className="w-8 h-1 bg-gray-300 rounded-full"></div>
              </div>

              <div className="flex flex-col items-center max-w-lg mx-auto">
                <p className="text-6xl mb-3">{detectedSignTranslation.emoji}</p>

                <div className="text-center w-full mb-4">
                  <p className="text-3xl md:text-4xl font-bold text-gray-900">
                    {detectedSignTranslation[activeLanguageCode] ||
                      detectedSignTranslation.en}
                  </p>
                  <p className="text-gray-600 text-sm">
                    {detectedSignTranslation.en}
                  </p>
                </div>

                <div className="flex gap-3 w-full justify-center">
                  <button
                    onClick={activateTextToSpeechPlayback}
                    className="flex flex-col items-center gap-1 active:scale-95"
                  >
                    <div className="w-12 h-12 flex items-center justify-center rounded-lg bg-green-100 hover:bg-green-200 shadow">
                      <Volume2 size={24} className="text-green-600" />
                    </div>
                    <span className="text-xs text-gray-700 font-bold">
                      Speak
                    </span>
                  </button>

                  <button
                    onClick={copyTranslationToClipboard}
                    className="flex flex-col items-center gap-1 active:scale-95"
                  >
                    <div className="w-12 h-12 flex items-center justify-center rounded-lg bg-blue-100 hover:bg-blue-200 shadow">
                      <Copy size={24} className="text-blue-600" />
                    </div>
                    <span className="text-xs text-gray-700 font-bold">
                      Copy
                    </span>
                  </button>

                  <button
                    onClick={() => setDetectedSignTranslation(null)}
                    className="flex flex-col items-center gap-1 active:scale-95"
                  >
                    <div className="w-12 h-12 flex items-center justify-center rounded-lg bg-red-100 hover:bg-red-200 shadow">
                      <X size={24} className="text-red-600" />
                    </div>
                    <span className="text-xs text-gray-700 font-bold">
                      Close
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="absolute top-4 left-4 z-30 text-cyan-500/40 text-[8px] font-mono">
          VISUAL SIGN DETECTION v1.0
        </div>
      </>
    </div>
  );
};

export default ARSignboard;
