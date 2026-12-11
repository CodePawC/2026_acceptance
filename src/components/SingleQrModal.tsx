import React, { useState, useEffect } from "react";
import { X, Copy, Download, ExternalLink, Check, QrCode, Tag, ShieldCheck } from "lucide-react";
import QRCode from "qrcode";
import { AcceptanceRecord } from "../types";

interface SingleQrModalProps {
  isOpen: boolean;
  onClose: () => void;
  record: AcceptanceRecord | null;
}

export default function SingleQrModal({ isOpen, onClose, record }: SingleQrModalProps) {
  const [qrUrl, setQrUrl] = useState<string>("");
  const [copied, setCopied] = useState<boolean>(false);
  const [traceUrl, setTraceUrl] = useState<string>("");

  useEffect(() => {
    if (isOpen && record) {
      // Create the live standalone link pointing to this specific record
      const lookupPayload = `${window.location.origin}/?view-record=${record.id}`;
      setTraceUrl(lookupPayload);

      QRCode.toDataURL(lookupPayload, {
        margin: 2,
        width: 600, // high res for clean scanning
        color: {
          dark: "#0f172a", // slate-900
          light: "#ffffff",
        },
      })
        .then((url) => setQrUrl(url))
        .catch((err) => console.error("Error generating QR code in modal:", err));
    } else {
      setQrUrl("");
      setCopied(false);
    }
  }, [isOpen, record]);

  if (!isOpen || !record) return null;

  const handleCopyLink = () => {
    navigator.clipboard.writeText(traceUrl)
      .then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      })
      .catch((err) => {
        console.error("Failed to copy link:", err);
      });
  };

  const handleDownloadQr = () => {
    if (!qrUrl) return;
    const a = document.createElement("a");
    a.href = qrUrl;
    a.download = `设备追溯二维码_${record.id}_${record.name}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[9999] flex items-center justify-center p-4 animate-fade-in font-sans">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full overflow-hidden flex flex-col transform transition-all scale-100">
        
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 bg-slate-50">
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-blue-100 text-blue-700 rounded-lg">
              <QrCode size={16} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-800">设备独立追溯二维码</h3>
              <p className="text-[10px] text-slate-400">生成用于设备标签打印或现场运维快速扫码的专属追溯端</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        {/* Content body */}
        <div className="p-6 space-y-5 text-center">
          
          {/* Target Info */}
          <div className="bg-slate-50 border border-slate-150 p-3.5 rounded-xl text-left space-y-1.5">
            <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">追溯目标设备</div>
            <div className="text-xs font-black text-slate-800 flex items-center gap-1.5 truncate">
              <span className="font-mono bg-blue-50 text-blue-700 text-[10px] px-1.5 py-0.5 rounded font-bold">{record.id}</span>
              <span className="truncate">{record.name}</span>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-200/50 text-[10px] text-slate-500 font-medium">
              <div>型号：<span className="text-slate-700 font-semibold">{record.model}</span></div>
              <div className="truncate">科室：<span className="text-slate-700 font-semibold">{record.combinedDevices || "设备科"}</span></div>
              <div className="col-span-2 truncate">序列号 (S/N)：<span className="text-slate-700 font-mono font-semibold">{record.serialNumber}</span></div>
            </div>
          </div>

          {/* QR Code Container */}
          <div className="relative w-52 h-52 mx-auto bg-white border border-slate-200 rounded-2xl p-3 flex flex-col items-center justify-center shadow-lg group hover:border-blue-400 transition duration-300">
            {qrUrl ? (
              <img src={qrUrl} alt="Device trace QR Code" className="w-full h-full object-contain" />
            ) : (
              <div className="w-12 h-12 rounded-full border-2 border-t-2 border-slate-200 border-t-blue-500 animate-spin"></div>
            )}
            
            <div className="absolute -bottom-2 px-3 py-0.5 bg-blue-600 text-white rounded-full text-[9px] font-bold tracking-wider uppercase shadow-md flex items-center gap-1">
              <Tag size={9} />
              一机一码
            </div>
          </div>

          <div className="text-[11px] text-slate-400 px-4 leading-relaxed">
            扫描此码将直接跳转到该设备的移动端全生命周期出生档案，包含<b>三方电子签名、HRP网络校验凭证及调试备注记录</b>。
          </div>

          {/* Link Box */}
          <div className="space-y-1.5 text-left">
            <label className="text-[10px] text-slate-500 font-bold">外部扫码网页链接</label>
            <div className="flex gap-2">
              <div className="flex-1 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono text-slate-600 select-all truncate flex items-center">
                {traceUrl}
              </div>
              
              <button
                onClick={handleCopyLink}
                className={`px-3 py-2 border rounded-xl flex items-center justify-center gap-1 text-xs font-bold transition-all shrink-0 cursor-pointer ${
                  copied
                    ? "bg-emerald-50 border-emerald-200 text-emerald-600"
                    : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                }`}
                title="复制追溯网址"
              >
                {copied ? <Check size={13} /> : <Copy size={13} />}
                <span>{copied ? "已复制" : "复制"}</span>
              </button>
            </div>
          </div>

          {/* Safety Tip */}
          <div className="p-3 bg-blue-50 border border-blue-100 rounded-xl flex gap-2.5 items-start text-left">
            <ShieldCheck size={15} className="text-blue-600 shrink-0 mt-0.5" />
            <div className="text-[10px] text-slate-600 leading-relaxed">
              <strong>符合医院审计追溯标准：</strong>运维人员或审计专家在现场通过普通手机相机、微信、钉钉或PDA终端扫码，即可调阅安装调试流转单。
            </div>
          </div>

        </div>

        {/* Footer actions */}
        <div className="px-5 py-4 border-t border-slate-100 bg-slate-50 flex items-center justify-between gap-3">
          <button
            onClick={handleDownloadQr}
            className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white border border-blue-500 rounded-xl text-xs font-bold shadow-md hover:shadow-blue-500/10 transition flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Download size={13} />
            下载高清标签图
          </button>
          
          <a
            href={traceUrl}
            target="_blank"
            rel="noreferrer"
            className="px-4 py-2 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5"
          >
            <span>直接访问</span>
            <ExternalLink size={12} />
          </a>
        </div>

      </div>
    </div>
  );
}
