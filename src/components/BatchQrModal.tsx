import React, { useState, useEffect } from "react";
import { X, QrCode, Download, Printer, Shield, Check, Info, FileText } from "lucide-react";
import QRCode from "qrcode";
import { AcceptanceRecord } from "../types";

interface BatchQrModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedRecords: AcceptanceRecord[];
}

interface GeneratedLabel {
  record: AcceptanceRecord;
  qrUrl: string;
  trackingUrl: string;
}

export default function BatchQrModal({ isOpen, onClose, selectedRecords }: BatchQrModalProps) {
  const [labels, setLabels] = useState<GeneratedLabel[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [tagTheme, setTagTheme] = useState<"standard" | "compact" | "modern">("standard");

  useEffect(() => {
    if (!isOpen) return;

    setLoading(true);
    const generateAllCodes = async () => {
      try {
        const generated: GeneratedLabel[] = await Promise.all(
          selectedRecords.map(async (record) => {
            const trackingUrl = `${window.location.origin}/?viewRecordId=${record.id}`;
            const qrUrl = await QRCode.toDataURL(trackingUrl, {
              margin: 1,
              width: 300,
              errorCorrectionLevel: "H",
              color: {
                dark: "#0f172a", // slate 900
                light: "#ffffff",
              },
            });
            return {
              record,
              qrUrl,
              trackingUrl,
            };
          })
        );
        setLabels(generated);
      } catch (err) {
        console.error("Failed to batch generate QR codes:", err);
      } finally {
        setLoading(false);
      }
    };

    generateAllCodes();
  }, [isOpen, selectedRecords]);

  if (!isOpen) return null;

  const handlePrintLabels = () => {
    window.print();
  };

  const handleDownloadOfflineHTML = () => {
    // Build a beautiful self-contained offline print template with base64 embedded QR codes
    const htmlContent = `
<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <title>设备资产追溯标签批量打印模板</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
      margin: 0;
      padding: 20px;
      background-color: #f1f5f9;
      color: #0f172a;
    }
    .container {
      max-width: 1000px;
      margin: 0 auto;
    }
    .header-info {
      background-color: #1e293b;
      color: white;
      padding: 20px;
      border-radius: 12px;
      margin-bottom: 24px;
      box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1);
    }
    .header-info h1 {
      margin: 0 0 8px 0;
      font-size: 20px;
    }
    .header-info p {
      margin: 0;
      font-size: 13px;
      color: #94a3b8;
    }
    .label-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 16px;
    }
    .label-card {
      background: white;
      border: 2px solid #cbd5e1;
      border-radius: 8px;
      padding: 16px;
      box-sizing: border-box;
      display: flex;
      justify-content: space-between;
      align-items: center;
      position: relative;
      overflow: hidden;
      box-shadow: 0 1px 3px 0 rgb(0 0 0 / 0.1);
      height: 220px;
    }
    .label-card::before {
      content: "";
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      height: 6px;
      background: linear-gradient(90deg, #2563eb, #0284c7);
    }
    .label-details {
      flex: 1;
      padding-right: 12px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      height: 100%;
    }
    .hospital-title {
      font-size: 13px;
      font-weight: 800;
      color: #1e3a8a;
      display: flex;
      align-items: center;
      gap: 4px;
      margin-top: 4px;
      margin-bottom: 8px;
    }
    .info-list {
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .info-item {
      font-size: 11px;
      margin-bottom: 5px;
      display: flex;
    }
    .info-label {
      color: #64748b;
      font-weight: bold;
      width: 65px;
      flex-shrink: 0;
    }
    .info-value {
      color: #0f172a;
      font-weight: 700;
      word-break: break-all;
    }
    .tag-sn {
      font-family: monospace;
      font-size: 11px;
      background-color: #f1f5f9;
      padding: 1px 4px;
      border-radius: 3px;
      border: 1px solid #e2e8f0;
    }
    .tag-footer {
      font-size: 9px;
      color: #94a3b8;
      font-weight: 500;
      margin-top: auto;
    }
    .qr-container {
      width: 130px;
      height: 130px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .qr-code {
      width: 110px;
      height: 110px;
      border: 1px solid #e2e8f0;
      padding: 4px;
      border-radius: 4px;
      background: white;
    }
    .qr-caption {
      font-size: 8px;
      color: #64748b;
      margin-top: 4px;
      font-weight: bold;
      letter-spacing: 0.5px;
    }
    .btn-print {
      display: inline-block;
      background-color: #2563eb;
      color: white;
      padding: 10px 20px;
      border-radius: 6px;
      text-decoration: none;
      font-size: 13px;
      font-weight: bold;
      margin-bottom: 20px;
      cursor: pointer;
      border: none;
    }
    .btn-print:hover {
      background-color: #1d4ed8;
    }
    @media print {
      body {
        background-color: white;
        padding: 0;
        margin: 0;
      }
      .btn-print, .header-info {
        display: none !important;
      }
      .label-grid {
        display: grid;
        grid-template-columns: repeat(2, 1fr);
        gap: 12px;
        page-break-inside: avoid;
      }
      .label-card {
        border: 1.5px solid #000;
        box-shadow: none;
        page-break-inside: avoid;
        break-inside: avoid;
      }
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header-info">
      <h1>五莲县人民医院 - 医疗设备数字化追溯标签 (离线备份)</h1>
      <p>提示：本文件已打包全部选中设备的离线追溯二维码。您可以将此文件保存在本地，随时使用条码打印机或普通打印机进行批量不干胶贴标。扫码可直接联动资产控制系统。</p>
    </div>
    
    <button class="btn-print" onclick="window.print()">立即唤起打印机批量贴标</button>

    <div class="label-grid">
      ${labels
        .map(
          (l) => `
      <div class="label-card">
        <div class="label-details">
          <div class="hospital-title">
            <svg style="width:12px;height:12px;fill:#1e3a8a;" viewBox="0 0 24 24"><path d="M19 10.5V20H5V10.5H19M21 8.5H3V20C3 21.1 3.9 22 5 22H19C20.1 22 21 21.1 21 20V8.5M12 2L2 8H22L12 2M12 4.18L18.36 8H5.64L12 4.18M11 12H13V15H16V17H13V20H11V17H8V15H11V12Z"/></svg>
            五莲县人民医院 · 医疗资产
          </div>
          <div class="info-list">
            <div class="info-item">
              <span class="info-label">设备名称：</span>
              <span class="info-value">${l.record.name}</span>
            </div>
            <div class="info-item">
              <span class="info-label">规格型号：</span>
              <span class="info-value">${l.record.model}</span>
            </div>
            <div class="info-item">
              <span class="info-label">序列号SN：</span>
              <span class="info-value"><span class="tag-sn">${l.record.serialNumber}</span></span>
            </div>
            <div class="info-item">
              <span class="info-label">科室归属：</span>
              <span class="info-value">${l.record.combinedDevices || "设备科"}</span>
            </div>
            <div class="info-item">
              <span class="info-label">建档流转：</span>
              <span class="info-value">${l.record.id}</span>
            </div>
          </div>
          <div class="tag-footer">
            全寿命身份证 · 资产溯源管理
          </div>
        </div>
        <div class="qr-container">
          <img class="qr-code" src="${l.qrUrl}" alt="QR" />
          <div class="qr-caption">微信扫码一键追溯</div>
        </div>
      </div>
      `
        )
        .join("")}
    </div>
  </div>
</body>
</html>
    `;

    const blob = new Blob([htmlContent], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `设备资产追溯标签_批量_${selectedRecords.length}台.html`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleCopyLink = (url: string, index: number) => {
    navigator.clipboard.writeText(url).then(() => {
      setCopiedIndex(index);
      setTimeout(() => setCopiedIndex(null), 2000);
    });
  };

  return (
    <div className="fixed inset-0 bg-slate-900/90 backdrop-blur-md z-[9999] overflow-y-auto flex flex-col font-sans batch-qr-modal-container">
      {/* Print styles for labels */}
      <style>{`
        @media print {
          body > #root {
            display: none !important;
          }
          body > .batch-qr-modal-container {
            display: block !important;
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            background: white !important;
            padding: 0 !important;
            margin: 0 !important;
          }
          .no-print {
            display: none !important;
          }
          .printable-labels-container {
            padding: 0 !important;
            margin: 0 !important;
            background: white !important;
            display: grid !important;
            grid-template-columns: repeat(2, 1fr) !important;
            gap: 12px !important;
          }
          .print-label-card {
            border: 2px solid #000 !important;
            border-radius: 6px !important;
            box-shadow: none !important;
            page-break-inside: avoid !important;
            break-inside: avoid !important;
            background: white !important;
            color: black !important;
            height: auto !important;
            margin-bottom: 8px !important;
          }
          .print-label-header-stripe {
            background-color: #000 !important;
            color: white !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
        }
      `}</style>

      {/* Control Panel Header */}
      <header className="sticky top-0 z-[10000] bg-slate-900 border-b border-slate-800 px-6 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xl no-print">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-600/20 text-blue-400 rounded-lg border border-blue-500/30">
            <QrCode size={18} className="animate-pulse" />
          </div>
          <div>
            <h2 className="text-sm font-black text-white tracking-wide">
              医疗设备追溯一码通标签工作台
            </h2>
            <p className="text-[10px] text-slate-400 mt-0.5">
              一键配准追溯域名链接 · 兼容普通A4/标签热敏纸批量连续排版输出
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {/* Tag Theme Select */}
          <div className="flex items-center gap-1.5 bg-slate-800 border border-slate-700 rounded-lg p-1 text-[11px] font-bold text-slate-300">
            <span className="pl-1.5 text-slate-500 text-[10px]">版式：</span>
            <button
              onClick={() => setTagTheme("standard")}
              className={`px-2 py-1 rounded transition cursor-pointer ${
                tagTheme === "standard" ? "bg-blue-600 text-white" : "hover:text-white"
              }`}
            >
              标牌式
            </button>
            <button
              onClick={() => setTagTheme("compact")}
              className={`px-2 py-1 rounded transition cursor-pointer ${
                tagTheme === "compact" ? "bg-blue-600 text-white" : "hover:text-white"
              }`}
            >
              极致紧凑
            </button>
            <button
              onClick={() => setTagTheme("modern")}
              className={`px-2 py-1 rounded transition cursor-pointer ${
                tagTheme === "modern" ? "bg-blue-600 text-white" : "hover:text-white"
              }`}
            >
              科技蓝
            </button>
          </div>

          <button
            onClick={handleDownloadOfflineHTML}
            className="flex items-center gap-1.5 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-lg border border-slate-700 transition cursor-pointer"
            title="下载包含全部追溯信息与高清离线二维码的网页标签模板"
          >
            <Download size={13} />
            下载离线标签网页模板
          </button>

          <button
            onClick={handlePrintLabels}
            className="flex items-center gap-1.5 px-4.5 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-lg shadow-lg border border-blue-500 transition cursor-pointer"
          >
            <Printer size={13} />
            批量打印标签 ({selectedRecords.length}套)
          </button>

          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition border border-transparent hover:border-slate-700 cursor-pointer"
          >
            <X size={15} />
          </button>
        </div>
      </header>

      {/* Main Workspace Grid */}
      <main className="flex-1 p-4 md:p-8 overflow-y-auto no-print bg-slate-950/20">
        <div className="max-w-6xl mx-auto space-y-6">
          {/* Notification Alert Banner */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col md:flex-row items-center justify-between gap-4 shadow-md">
            <div className="flex gap-3">
              <div className="w-9 h-9 rounded-lg bg-blue-600/10 flex items-center justify-center text-blue-500 shrink-0">
                <Info size={16} />
              </div>
              <div>
                <h4 className="text-xs font-black text-slate-200">
                  一码一标，设备全生命周期可追溯数字化身份证
                </h4>
                <p className="text-[11px] text-slate-400 mt-1 leading-relaxed max-w-2xl font-medium">
                  勾选的 {selectedRecords.length} 项资产已顺利配准医院追溯数据库。您可使用不干胶纸直接批量打印，将标签张贴于对应设备机身侧面或铭牌旁。科室负责人、巡检人员及外协人员使用微信扫码，可直接核对该设备的
                  <strong>验收档案、流转签字、合规药监证件以及在线发起报修与故障提报。</strong>
                </p>
              </div>
            </div>
            <div className="bg-slate-800/80 px-4 py-2 rounded-lg border border-slate-700/50 text-center shrink-0">
              <span className="text-[10px] text-slate-500 font-bold block uppercase tracking-wider">配准合格</span>
              <span className="text-lg font-black text-blue-400 font-mono mt-0.5 block">{selectedRecords.length} <span className="text-xs text-slate-400">台</span></span>
            </div>
          </div>

          {loading ? (
            <div className="py-24 text-center text-slate-400 flex flex-col items-center justify-center gap-3">
              <div className="w-8 h-8 rounded-full border-4 border-slate-800 border-t-blue-500 animate-spin" />
              <span className="text-xs font-semibold text-slate-300">正在生成高清追溯二维码与不干胶排版数据...</span>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 printable-labels-container">
              {labels.map((item, idx) => (
                <div
                  key={item.record.id}
                  className={`bg-white rounded-xl shadow-md border overflow-hidden relative flex flex-col justify-between print-label-card transition duration-200 hover:border-blue-300 ${
                    tagTheme === "compact" ? "p-3 border-slate-300" : "p-4.5 border-slate-200"
                  }`}
                  style={{ minHeight: tagTheme === "compact" ? "160px" : "190px" }}
                >
                  {/* Decorative Banner/Border if standard or modern theme */}
                  {tagTheme === "standard" && (
                    <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-600 to-indigo-600" />
                  )}
                  {tagTheme === "modern" && (
                    <div className="absolute top-0 left-0 right-0 h-1 bg-slate-900" />
                  )}

                  <div className="flex gap-4 items-start h-full">
                    {/* Left: Metadata */}
                    <div className="flex-1 flex flex-col justify-between h-full min-w-0">
                      <div>
                        {/* Hospital Badge Line */}
                        <div className="flex items-center gap-1 text-blue-800 font-bold mb-2">
                          <Shield size={11} className="text-blue-700 shrink-0" />
                          <span className="text-[10px] tracking-wide font-extrabold truncate">
                            五莲县人民医院 · 医疗资产身份证
                          </span>
                        </div>

                        {/* Record specs list */}
                        <div className="space-y-1.5">
                          <div className="flex text-[11px] leading-tight">
                            <span className="text-slate-400 font-bold shrink-0 w-13">设备名称:</span>
                            <span className="text-slate-900 font-black truncate">{item.record.name}</span>
                          </div>
                          <div className="flex text-[11px] leading-tight">
                            <span className="text-slate-400 font-bold shrink-0 w-13">规格型号:</span>
                            <span className="text-slate-800 font-bold truncate">{item.record.model}</span>
                          </div>
                          <div className="flex text-[11px] leading-tight">
                            <span className="text-slate-400 font-bold shrink-0 w-13">序列号SN:</span>
                            <span className="text-slate-900 font-mono font-black bg-slate-100 border border-slate-200 px-1 py-0.2 rounded text-[10px]">
                              {item.record.serialNumber}
                            </span>
                          </div>
                          {tagTheme !== "compact" && (
                            <>
                              <div className="flex text-[11px] leading-tight">
                                <span className="text-slate-400 font-bold shrink-0 w-13">使用科室:</span>
                                <span className="text-slate-800 font-bold truncate">
                                  {item.record.combinedDevices || "设备科管理"}
                                </span>
                              </div>
                              <div className="flex text-[11px] leading-tight">
                                <span className="text-slate-400 font-bold shrink-0 w-13">流转单号:</span>
                                <span className="text-slate-500 font-mono truncate">{item.record.id}</span>
                              </div>
                            </>
                          )}
                        </div>
                      </div>

                      {/* Label Footer */}
                      <div className="text-[9px] text-slate-400 font-medium pt-2 mt-2 border-t border-slate-100 flex items-center justify-between">
                        <span>三方签字闭环保障</span>
                        <span>保修至：{item.record.expiryDate || "见合同"}</span>
                      </div>
                    </div>

                    {/* Right: QR Code */}
                    <div className="w-28 flex flex-col items-center justify-center shrink-0 border-l border-slate-100 pl-4 h-full">
                      <div className="relative group/qr">
                        <img
                          src={item.qrUrl}
                          alt="Device QR Code"
                          className="w-22 h-22 object-contain border border-slate-200 rounded p-1 bg-white shadow-sm"
                        />
                        {/* URL Copy Quick Control on Screen preview */}
                        <button
                          onClick={() => handleCopyLink(item.trackingUrl, idx)}
                          className="absolute -bottom-2 left-1/2 -translate-x-1/2 bg-slate-900/90 text-white text-[8px] font-black px-1.5 py-0.5 rounded shadow flex items-center gap-0.5 opacity-0 group-hover/qr:opacity-100 transition duration-150 whitespace-nowrap cursor-pointer hover:bg-slate-950"
                        >
                          {copiedIndex === idx ? (
                            <>
                              <Check size={8} className="text-emerald-400" />
                              已复制!
                            </>
                          ) : (
                            "复制链接"
                          )}
                        </button>
                      </div>
                      <span className="text-[8px] text-slate-400 font-extrabold mt-1.5 tracking-wider uppercase">
                        微信扫码追溯
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      {/* Hidden layout specifically structured for standard page printers during print media invoke */}
      <div className="hidden print:grid printable-labels-container" style={{ gridTemplateColumns: "repeat(2, 1fr)", gap: "10px" }}>
        {labels.map((item) => (
          <div
            key={item.record.id}
            className="border-2 border-black p-4 rounded-lg bg-white flex justify-between items-center text-black"
            style={{ height: "200px", pageBreakInside: "avoid", breakInside: "avoid" }}
          >
            <div className="flex-1 flex flex-col justify-between h-full pr-2" style={{ fontFamily: "sans-serif" }}>
              <div>
                <div className="font-extrabold text-[12px] border-b border-black pb-1 mb-2">
                  五莲县人民医院 · 数字化设备身份证
                </div>
                <div style={{ fontSize: "11px", marginBottom: "4px" }}>
                  <strong>设备名称：</strong>{item.record.name}
                </div>
                <div style={{ fontSize: "11px", marginBottom: "4px" }}>
                  <strong>规格型号：</strong>{item.record.model}
                </div>
                <div style={{ fontSize: "11px", marginBottom: "4px" }}>
                  <strong>序列号SN：</strong><span style={{ fontFamily: "monospace", fontWeight: "bold" }}>{item.record.serialNumber}</span>
                </div>
                <div style={{ fontSize: "11px", marginBottom: "4px" }}>
                  <strong>使用科室：</strong>{item.record.combinedDevices || "设备科"}
                </div>
                <div style={{ fontSize: "10px", color: "#444" }}>
                  <strong>流转单号：</strong>{item.record.id}
                </div>
              </div>
              <div style={{ fontSize: "9px", color: "#555", borderTop: "1px dashed #000", paddingTop: "4px", marginTop: "4px" }}>
                设备全生命周期溯源 · 扫码调阅电子档案
              </div>
            </div>
            <div className="w-28 flex flex-col items-center justify-center pl-2" style={{ borderLeft: "1px solid #000" }}>
              <img src={item.qrUrl} alt="QR" className="w-22 h-22" />
              <span className="text-[8px] font-bold mt-1">微信扫码一键追溯</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
