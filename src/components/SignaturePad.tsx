import { useRef, useEffect, useState } from "react";
import { Trash2, Check, PenTool } from "lucide-react";

interface SignaturePadProps {
  onSave: (base64: string) => void;
  onClear?: () => void;
  placeholder?: string;
  initialValue?: string | null;
}

export default function SignaturePad({
  onSave,
  onClear,
  placeholder = "请在此区域手写签名",
  initialValue,
}: SignaturePadProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasSigned, setHasSigned] = useState(false);
  const [preview, setPreview] = useState<string | null>(initialValue || null);

  useEffect(() => {
    if (initialValue) {
      setPreview(initialValue);
      setHasSigned(true);
    }
  }, [initialValue]);

  // Adjust canvas size to match the container
  useEffect(() => {
    if (!canvasRef.current || !containerRef.current) return;
    const canvas = canvasRef.current;
    const rect = containerRef.current.getBoundingClientRect();
    
    // Support high DPI screens
    const dpr = window.devicePixelRatio || 1;
    canvas.width = rect.width * dpr;
    canvas.height = 140 * dpr; // fixed height
    canvas.style.width = `${rect.width}px`;
    canvas.style.height = `140px`;

    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.scale(dpr, dpr);
      ctx.lineWidth = 2.5;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.strokeStyle = "#1e293b"; // Charcoal black
    }
  }, []);

  const getCoordinates = (e: any) => {
    if (!canvasRef.current) return { x: 0, y: 0 };
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    
    // Handle touch vs mouse
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;

    return {
      x: clientX - rect.left,
      y: clientY - rect.top,
    };
  };

  const startDrawing = (e: any) => {
    e.preventDefault();
    const coords = getCoordinates(e);
    const ctx = canvasRef.current?.getContext("2d");
    if (ctx) {
      ctx.beginPath();
      ctx.moveTo(coords.x, coords.y);
      setIsDrawing(true);
    }
  };

  const draw = (e: any) => {
    if (!isDrawing) return;
    e.preventDefault();
    const coords = getCoordinates(e);
    const ctx = canvasRef.current?.getContext("2d");
    if (ctx) {
      ctx.lineTo(coords.x, coords.y);
      ctx.stroke();
      setHasSigned(true);
    }
  };

  const stopDrawing = () => {
    if (isDrawing) {
      setIsDrawing(false);
      saveSignature();
    }
  };

  const saveSignature = () => {
    if (!canvasRef.current || !hasSigned) return;
    const base64 = canvasRef.current.toDataURL("image/png");
    setPreview(base64);
    onSave(base64);
  };

  const clearPad = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (canvas && ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      setHasSigned(false);
      setPreview(null);
      if (onClear) onClear();
    }
  };

  return (
    <div className="w-full">
      {preview ? (
        <div className="relative border border-slate-200 bg-slate-50 rounded-lg p-2 flex flex-col items-center justify-center h-[142px]">
          <img src={preview} alt="Signature signature" className="max-h-[100px] object-contain" />
          <button
            type="button"
            onClick={clearPad}
            className="absolute bottom-2 right-2 flex items-center gap-1 text-xs text-red-500 hover:text-red-700 bg-white border border-red-200 px-2 py-1 rounded shadow-sm transition"
          >
            <Trash2 size={12} />
            重签
          </button>
          <div className="absolute top-2 left-2 flex items-center gap-1 text-xs text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 font-medium">
            <Check size={10} />
            已签名
          </div>
        </div>
      ) : (
        <div ref={containerRef} className="relative w-full border border-slate-300 border-dashed bg-white hover:bg-slate-50 rounded-lg overflow-hidden transition">
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none text-slate-400 text-xs select-none gap-1.5">
            <PenTool size={14} className="animate-pulse text-slate-500" />
            {placeholder}
          </div>
          <canvas
            ref={canvasRef}
            className="block touch-none cursor-crosshair h-[140px] w-full"
            onMouseDown={startDrawing}
            onMouseMove={draw}
            onMouseUp={stopDrawing}
            onMouseLeave={stopDrawing}
            onTouchStart={startDrawing}
            onTouchMove={draw}
            onTouchEnd={stopDrawing}
          />
          <div className="absolute bottom-2 right-2 flex gap-2">
            <button
              type="button"
              onClick={clearPad}
              className="flex items-center gap-1 text-xs text-slate-500 hover:text-slate-700 bg-white border border-slate-200 px-2 py-1 rounded shadow-sm transition"
            >
              <Trash2 size={12} />
              清除
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
