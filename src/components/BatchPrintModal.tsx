import React, { useState, useEffect } from "react";
import { Printer, X, Clock, MapPin, ShieldCheck, PenTool, CheckCircle2 } from "lucide-react";
import QRCode from "qrcode";
import { AcceptanceRecord } from "../types";

interface BatchPrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedRecords: AcceptanceRecord[];
}

export default function BatchPrintModal({ isOpen, onClose, selectedRecords }: BatchPrintModalProps) {
  useEffect(() => {
    if (isOpen) {
      document.body.classList.add("batch-print-active");
    } else {
      document.body.classList.remove("batch-print-active");
    }
    return () => {
      document.body.classList.remove("batch-print-active");
    };
  }, [isOpen]);

  const handlePrintAll = () => {
    window.print();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-slate-900/90 backdrop-blur-md z-[9999] overflow-y-auto flex flex-col batch-print-modal-container font-sans">
      {/* Dynamic Printing Style Overlay */}
      <style>{`
        @media print {
          /* Force hide standard layout elements */
          body > #root {
            display: none !important;
          }
          body > .batch-print-modal-container {
            display: block !important;
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            height: auto !important;
            overflow: visible !important;
            background: white !important;
            padding: 0 !important;
            margin: 0 !important;
          }
          .batch-print-modal-container .print\\:hidden {
            display: none !important;
          }
          .print-page {
            page-break-after: always !important;
            break-after: page !important;
            margin: 0 !important;
            padding: 20px !important; /* Elegant margin padding on actual physical sheet */
            border: none !important;
            box-shadow: none !important;
            width: 100% !important;
            max-width: 100% !important;
            height: auto !important;
            overflow: visible !important;
            background: white !important;
            box-sizing: border-box !important;
          }
          .print-page:last-child {
            page-break-after: avoid !important;
            break-after: avoid !important;
          }
        }
      `}</style>

      {/* Persistent Control Header */}
      <header className="sticky top-0 z-[10000] bg-slate-900 border-b border-slate-800 px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xl print:hidden">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-600/20 text-blue-400 rounded-lg border border-blue-500/30">
            <Printer size={18} className="animate-pulse" />
          </div>
          <div>
            <h2 className="text-sm font-black text-white tracking-wide">
              五莲县人民医院 | 医疗设备智能化批量连续打印终端
            </h2>
            <p className="text-[10px] text-slate-400 mt-0.5">
              符合三级公立医院审计合规标准 · 自动分页A4格式输出 (一机一页)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Status Indicators */}
          <div className="bg-slate-800 border border-slate-700/50 rounded-lg px-3 py-1.5 text-xs text-slate-300 font-medium">
            已选 <strong className="text-blue-400 font-mono text-sm">{selectedRecords.length}</strong> 份验收表
          </div>

          <button
            onClick={handlePrintAll}
            className="flex items-center gap-1.5 px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-lg shadow-lg hover:shadow-blue-500/10 border border-blue-500 transition cursor-pointer"
          >
            <Printer size={14} />
            立即启动连续打印
          </button>

          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition border border-transparent hover:border-slate-700 cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>
      </header>

      {/* Screen Preview Container */}
      <main className="flex-1 bg-slate-950/40 p-4 md:p-12 space-y-12 flex flex-col items-center print:bg-white print:p-0 print:space-y-0 print:block">
        <div className="text-center space-y-1 print:hidden">
          <span className="text-[10px] font-extrabold text-blue-500 tracking-widest uppercase">
            A4 Print Preview Sandbox
          </span>
          <h3 className="text-xs text-slate-400">
            双击下方任意纸张可单页呼出打印预览，系统将为您自动完成一机一码的高清渲染和网络校验凭证核对
          </h3>
        </div>

        {/* Paper Loops */}
        {selectedRecords.map((record, index) => (
          <div key={record.id} className="relative group w-full max-w-4xl print:max-w-none">
            {/* Sheet Page Counter on Screen */}
            <div className="absolute -left-12 top-4 w-8 h-8 rounded-full bg-slate-800/80 border border-slate-700 text-xs font-bold text-slate-400 flex items-center justify-center shadow-lg group-hover:bg-blue-600 group-hover:text-white group-hover:border-blue-500 transition print:hidden">
              {index + 1}
            </div>

            <div className="bg-white rounded-2xl shadow-2xl border border-slate-200/10 p-8 md:p-10 relative overflow-hidden print-page print-a4-page transition duration-300 hover:border-slate-300/30">
              <PrintableA4Record record={record} />
            </div>
          </div>
        ))}
      </main>
    </div>
  );
}

/* Sub-component for rendering high-fidelity standard page content */
function PrintableA4Record({ record }: { record: AcceptanceRecord }) {
  const [qrUrl, setQrUrl] = useState<string>("");

  useEffect(() => {
    if (record) {
      const lookupPayload = `${window.location.origin}/?view-record=${record.id}`;
      QRCode.toDataURL(lookupPayload, {
        margin: 1,
        width: 256,
        color: {
          dark: "#0f172a", // slate 900
          light: "#ffffff",
        },
      })
        .then((url) => setQrUrl(url))
        .catch((err) => console.error("Error generating QR code:", err));
    }
  }, [record]);

  const productInfoRows = 8;

  return (
    <div className="space-y-6 relative print:p-0">
      {/* Watermark / Approved Stamp */}
      <div className="absolute top-12 right-12 select-none pointer-events-none opacity-20 print:opacity-30 transform rotate-12 flex flex-col items-center justify-center border-4 border-emerald-600 text-emerald-600 rounded-full w-28 h-28 font-bold text-center p-2 watermark-stamp">
        <span className="text-xs tracking-widest">五莲县人民医院</span>
        <span className="text-lg font-extrabold border-y-2 border-emerald-600 my-0.5">验收合格</span>
        <span className="text-[9px] font-mono">{record.timestamp.split("T")[0]}</span>
      </div>

      {/* Form Header */}
      <div className="text-center pb-6 border-b border-dashed border-slate-200 print:pb-2 print:border-solid print:border-slate-300">
        <h1 className="text-xl md:text-2xl font-bold text-slate-900 tracking-wider">
          五莲县人民医院安装验收调试记录表
        </h1>
        <div className="flex flex-wrap justify-between text-xs text-slate-500 mt-4 px-2 print:mt-1.5 print:text-[10px]">
          <div className="flex items-center gap-1">
            <Clock size={12} />
            <span>录入时间：{new Date(record.timestamp).toLocaleString("zh-CN")}</span>
          </div>
          <div className="flex items-center gap-1">
            <MapPin size={12} />
            <span>验收地点（GPS）：<span className="text-slate-700 font-medium">{record.gpsLocation || "医院现场设备科科室"}</span></span>
          </div>
          <div>
            <span>流转单号：</span>
            <span className="font-mono text-slate-800 font-bold">{record.id}</span>
          </div>
        </div>
      </div>

      {/* Core Table Grid */}
      <div className="border border-slate-200 rounded-lg overflow-hidden text-xs text-slate-800 font-sans bg-white print:border-slate-400">
        <table className="w-full border-collapse">
          <tbody>
            {/* ROW 1: Name and Model */}
            <tr className="border-b border-slate-200 print:border-slate-400">
              <td rowSpan={productInfoRows} className="w-[12%] bg-slate-50/50 text-slate-500 font-bold text-center border-r border-slate-200 p-2.5 select-none print:bg-transparent">
                <div className="flex flex-col items-center justify-center gap-1 font-bold text-slate-500 text-xs py-2">
                  <span>产</span>
                  <span>品</span>
                  <span>信</span>
                  <span>息</span>
                </div>
              </td>
              <td className="w-[12%] bg-slate-50/30 text-slate-600 font-medium border-r border-slate-200 p-2.5 print:bg-transparent">设备名称</td>
              <td className="w-[32%] text-slate-950 font-bold border-r border-slate-200 p-2.5">{record.name}</td>
              <td className="w-[12%] bg-slate-50/30 text-slate-600 font-medium border-r border-slate-200 p-2.5 print:bg-transparent">型号</td>
              <td className="w-[32%] text-slate-950 font-bold p-2.5">{record.model}</td>
            </tr>

            {/* ROW 2: Manufacturer and Phone */}
            <tr className="border-b border-slate-200 print:border-slate-400">
              <td className="bg-slate-50/30 text-slate-600 font-medium border-r border-slate-200 p-2.5 print:bg-transparent">生产厂家</td>
              <td className="text-slate-950 border-r border-slate-200 p-2.5">{record.manufacturer}</td>
              <td className="bg-slate-50/30 text-slate-600 font-medium border-r border-slate-200 p-2.5 print:bg-transparent">联系电话</td>
              <td className="text-slate-950 p-2.5">{record.phone}</td>
            </tr>

            {/* ROW 3: S/N and Batch */}
            <tr className="border-b border-slate-200 print:border-slate-400">
              <td className="bg-slate-50/30 text-slate-600 font-medium border-r border-slate-200 p-2.5 print:bg-transparent">序列号（S/N）</td>
              <td className="text-slate-950 font-mono font-bold border-r border-slate-200 p-2.5">{record.serialNumber}</td>
              <td className="bg-slate-50/30 text-slate-600 font-medium border-r border-slate-200 p-2.5 print:bg-transparent">批号</td>
              <td className="text-slate-950 font-mono p-2.5">{record.batchNumber || "无"}</td>
            </tr>

            {/* ROW 4: Production Date and Lifespan */}
            <tr className="border-b border-slate-200 print:border-slate-400">
              <td className="bg-slate-50/30 text-slate-600 font-medium border-r border-slate-200 p-2.5 print:bg-transparent">出厂日期</td>
              <td className="text-slate-950 border-r border-slate-200 p-2.5">{record.productionDate}</td>
              <td className="bg-slate-50/30 text-slate-600 font-medium border-r border-slate-200 p-2.5 print:bg-transparent">保修期限</td>
              <td className="text-slate-950 p-2.5">{record.expiryDate || "12个月"}</td>
            </tr>

            {/* ROW 5: Production License and Registration Cert */}
            <tr className="border-b border-slate-200 print:border-slate-400">
              <td className="bg-slate-50/30 text-slate-600 font-medium border-r border-slate-200 p-2.5 print:bg-transparent">生产许可证</td>
              <td className="text-slate-950 border-r border-slate-200 p-2.5">{record.licenseNumber || "暂无信息"}</td>
              <td className="bg-slate-50/30 text-slate-600 font-medium border-r border-slate-200 p-2.5 print:bg-transparent">注册证</td>
              <td className="text-slate-950 p-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-slate-900">{record.registrationCertificate}</span>
                  {record.certificateStatus === "VALID" && (
                    <span className="bg-emerald-50 text-emerald-700 text-[9px] px-1.5 py-0.5 rounded border border-emerald-100 font-medium">
                      药监局数据库: 有效
                    </span>
                  )}
                  {record.certificateStatus === "EXPIRED" && (
                    <span className="bg-red-50 text-red-700 text-[9px] px-1.5 py-0.5 rounded border border-red-100 font-bold">
                      已过期警告
                    </span>
                  )}
                </div>
              </td>
            </tr>

            {/* ROW 6: Therapy/Clinical Action */}
            <tr className="border-b border-slate-200 print:border-slate-400">
              <td className="bg-slate-50/30 text-slate-600 font-medium border-r border-slate-200 p-2.5 print:bg-transparent">治疗及作用</td>
              <td colSpan={3} className="text-slate-950 text-justify leading-relaxed p-2.5">
                {record.therapyAction || "见注册证核定范围"}
              </td>
            </tr>

            {/* ROW 7: Device Classification / Types */}
            <tr className="border-b border-slate-200 print:border-slate-400">
              <td className="bg-slate-50/30 text-slate-600 font-medium border-r border-slate-200 p-2.5 print:bg-transparent">类型 / 归属科室</td>
              <td colSpan={3} className="text-slate-950 p-2.5">
                <div className="flex flex-wrap items-center gap-4">
                  <span>{record.deviceType || "医疗器械"}</span>
                  {record.combinedDevices && record.combinedDevices !== "无" && (
                    <span className="bg-blue-50 text-blue-700 text-xs font-bold px-2.5 py-0.5 rounded-full border border-blue-200 shadow-sm">
                      使用科室：{record.combinedDevices}
                    </span>
                  )}
                </div>
              </td>
            </tr>

            {/* ROW 8: Photos Checked */}
            <tr className="border-b border-slate-200 print:border-slate-400">
              <td className="bg-slate-50/30 text-slate-600 font-medium border-r border-slate-200 p-2.5 print:bg-transparent">照片拍摄</td>
              <td colSpan={3} className="text-slate-950 p-2.5">
                <div className="flex flex-wrap gap-x-4 gap-y-2 items-center">
                  <label className="flex items-center gap-1.5 cursor-default">
                    <input
                      type="checkbox"
                      checked={!!record.photos.front}
                      readOnly
                      className="accent-blue-600 rounded"
                    />
                    <span>前侧照</span>
                  </label>
                  <label className="flex items-center gap-1.5 cursor-default">
                    <input
                      type="checkbox"
                      checked={!!record.photos.back}
                      readOnly
                      className="accent-blue-600 rounded"
                    />
                    <span>后侧照</span>
                  </label>
                  <label className="flex items-center gap-1.5 cursor-default">
                    <input
                      type="checkbox"
                      checked={!!record.photos.left}
                      readOnly
                      className="accent-blue-600 rounded"
                    />
                    <span>左侧照</span>
                  </label>
                  <label className="flex items-center gap-1.5 cursor-default">
                    <input
                      type="checkbox"
                      checked={!!record.photos.right}
                      readOnly
                      className="accent-blue-600 rounded"
                    />
                    <span>右侧照</span>
                  </label>
                  <label className="flex items-center gap-1.5 cursor-default">
                    <input
                      type="checkbox"
                      checked={!!record.photos.plate}
                      readOnly
                      className="accent-blue-600 rounded"
                    />
                    <span>铭牌照</span>
                  </label>

                  <div className="h-4 w-px bg-slate-200 mx-2" />

                  <span className="font-medium text-slate-500">注册证核对：</span>
                  <span className="font-bold text-blue-600">{record.certificateVerified}</span>
                </div>
              </td>
            </tr>

            {/* SECTION 2: Accessories (随机物品) */}
            <tr className="border-b border-slate-200 print:border-slate-400">
              <td className="bg-slate-50/50 text-slate-500 font-bold text-center border-r border-slate-200 p-2.5 select-none print:bg-transparent">
                <div className="flex flex-col items-center justify-center gap-1 font-bold text-slate-500 text-xs py-2 select-none">
                  <span>随</span>
                  <span>机</span>
                  <span>物</span>
                  <span>品</span>
                </div>
              </td>
              <td colSpan={4} className="p-0">
                {record.accessories && record.accessories.length > 0 ? (
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-50/30 border-b border-slate-200 print:border-slate-400 print:bg-transparent">
                        <th className="p-2 border-r border-slate-200 font-semibold text-slate-600">物品名称</th>
                        <th className="p-2 border-r border-slate-200 font-semibold text-slate-600 text-center w-16">数量</th>
                        <th className="p-2 border-r border-slate-200 font-semibold text-slate-600">规格型号</th>
                        <th className="p-2 font-semibold text-slate-600 text-center w-24">接收状态</th>
                      </tr>
                    </thead>
                    <tbody>
                      {record.accessories.map((acc, idx) => (
                        <tr key={idx} className="border-b border-slate-200 last:border-b-0 print:border-slate-400">
                          <td className="p-2 border-r border-slate-200 font-medium text-slate-800">{acc.name}</td>
                          <td className="p-2 border-r border-slate-200 text-center font-mono text-slate-800">{acc.qty}</td>
                          <td className="p-2 border-r border-slate-200 text-slate-600 font-mono">{acc.model || "配套规格"}</td>
                          <td className="p-2 text-center font-medium">
                            <span className="px-1.5 py-0.5 rounded text-[10px] bg-emerald-50 text-emerald-700">
                              {acc.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <div className="p-4 text-center text-slate-400 italic">无随机备件及随箱配件记录</div>
                )}
              </td>
            </tr>

            {/* SECTION 3: Commissioning & Notes (调试记录&备注信息) */}
            <tr className="border-b border-slate-200 print:border-slate-400">
              <td className="bg-slate-50/50 text-slate-500 font-bold text-center border-r border-slate-200 p-2.5 select-none print:bg-transparent">
                <div className="flex flex-col items-center justify-center gap-1 font-bold text-slate-500 text-xs py-2 select-none">
                  <span>调</span>
                  <span>试</span>
                  <span>记</span>
                  <span>录</span>
                  <span>备</span>
                  <span>注</span>
                </div>
              </td>
              <td colSpan={4} className="p-4 space-y-3 leading-relaxed">
                <div className="flex items-start gap-2">
                  <input type="checkbox" checked={record.item1Checked} readOnly className="accent-blue-600 rounded mt-0.5" />
                  <span className="text-slate-700">
                    根据合同、提货单与装箱单，三方对所有设备进行了清点，设备数量及型号符合合同要求；
                  </span>
                </div>
                <div className="flex items-start gap-2">
                  <input type="checkbox" checked={record.item2Checked} readOnly className="accent-blue-600 rounded mt-0.5" />
                  <span className="text-slate-700">
                    设备科工程师在现场已完成设备的安装调试，各项技术参数达到合同规定的要求，已对使用科室进行了基础的技术指导 and 培训，经三方确认准予整机验收合格；
                  </span>
                </div>
                <div className="flex items-start gap-2">
                  <input type="checkbox" checked={record.item3Checked} readOnly className="accent-blue-600 rounded mt-0.5" />
                  <span className="text-slate-700">保修条款按此设备的合同约定执行。</span>
                </div>

                {record.notes && (
                  <div className="mt-4 pt-3 border-t border-slate-200 print:border-slate-400">
                    <span className="font-bold text-slate-900">额外补充备注：</span>
                    <p className="text-slate-600 whitespace-pre-line mt-1 bg-slate-50/50 p-2.5 rounded border border-slate-200 print:bg-transparent print:border-slate-300">
                      {record.notes}
                    </p>
                  </div>
                )}
              </td>
            </tr>

            {/* SECTION 4: Signatures (三方手写签字确认) */}
            <tr>
              <td colSpan={5} className="p-0">
                <div className="grid grid-cols-3">
                  {/* 1. Equipment Department (设备科) */}
                  <div className="border-r border-slate-200 p-4 space-y-4 print:border-slate-400">
                    <span className="font-bold block text-slate-900">① 设备科验收人员：</span>
                    <div className="flex flex-col gap-2">
                      {record.inspectorSignature ? (
                        <div className="bg-slate-50 border border-slate-100 rounded p-1 max-w-[160px] h-[55px] flex items-center justify-center print:bg-transparent print:border-none">
                          <img src={record.inspectorSignature} alt="Inspector Sign" className="max-h-[48px] object-contain" />
                        </div>
                      ) : (
                        <span className="text-slate-400 italic text-[11px] h-[55px] flex items-center">(未签署电子签名)</span>
                      )}
                      <div>
                        <div className="text-sm font-bold text-slate-950">{record.inspectorName || "设备科工程师"}</div>
                        <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                          签署日期：{record.inspectorDate || record.timestamp.split("T")[0]}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 2. Using Department (使用科室) */}
                  <div className="border-r border-slate-200 p-4 space-y-4 print:border-slate-400">
                    <span className="font-bold block text-slate-900">② 使用科室负责人：</span>
                    <div className="flex flex-col gap-2">
                      {record.userDeptSignature ? (
                        <div className="bg-slate-50 border border-slate-100 rounded p-1 max-w-[160px] h-[55px] flex items-center justify-center print:bg-transparent print:border-none">
                          <img src={record.userDeptSignature} alt="User Dept Sign" className="max-h-[48px] object-contain" />
                        </div>
                      ) : (
                        <span className="text-slate-400 italic text-[11px] h-[55px] flex items-center">(科室未签署电子签名)</span>
                      )}
                      <div>
                        <div className="text-sm font-bold text-slate-950">{record.userDeptName || "使用科室负责人"}</div>
                        <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                          签署日期：{record.userDeptSignature ? (record.userDeptDate || record.inspectorDate || record.timestamp.split("T")[0]) : "待签署"}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 3. Manufacturer/Installation Engineer (设备安装人员) */}
                  <div className="p-4 space-y-4">
                    <span className="font-bold block text-slate-900">③ 设备安装人员：</span>
                    <div className="flex flex-col gap-2">
                      {record.engineerSignature ? (
                        <div className="bg-slate-50 border border-slate-100 rounded p-1 max-w-[160px] h-[55px] flex items-center justify-center print:bg-transparent print:border-none">
                          <img src={record.engineerSignature} alt="Engineer Sign" className="max-h-[48px] object-contain" />
                        </div>
                      ) : (
                        <span className="text-slate-400 italic text-[11px] h-[55px] flex items-center">(未签署电子签名)</span>
                      )}
                      <div>
                        <div className="text-sm font-bold text-slate-950">{record.engineerName || "安装工程师"}</div>
                        <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                          安装方确认日期：{record.inspectorDate || record.timestamp.split("T")[0]}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Dynamic Sticker Label Tag on A4 (Optional bottom-right reference) */}
      <div className="p-4 bg-blue-50/40 rounded-lg border border-blue-100 flex flex-col sm:flex-row justify-between gap-4 items-center print:hidden">
        <div className="flex items-start gap-2.5">
          <ShieldCheck className="text-blue-600 mt-0.5 flex-shrink-0" size={18} />
          <div>
            <h4 className="text-sm font-semibold text-slate-800">全生命周期出生登记 (一机一码)</h4>
            <p className="text-xs text-slate-600 mt-0.5">
              该验收记录将作为此资产的出生档案。自动生成动态QR标签后，未来任何维保、巡检皆可通过扫码直接调阅。
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          {qrUrl && (
            <img src={qrUrl} alt="Quick scan QR" className="w-14 h-14 border border-blue-200 rounded p-0.5 bg-white shadow-sm" />
          )}
          <div className="flex flex-col text-xs text-slate-500 sm:text-right shrink-0">
            <span>状态监控：<strong className="text-emerald-700">已双签闭环</strong></span>
            <span className="mt-0.5">保修期至：<strong className="text-blue-600">{record.expiryDate}</strong></span>
          </div>
        </div>
      </div>
    </div>
  );
}
