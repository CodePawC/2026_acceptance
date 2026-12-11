import { useState, useEffect } from "react";
import { ArrowLeft, Printer, ShieldCheck, ShieldAlert, MapPin, Calendar, Clock, Tag, ExternalLink, X, PenTool, Loader2, CheckCircle2 } from "lucide-react";
import QRCode from "qrcode";
import { AcceptanceRecord } from "../types";
import SignaturePad from "./SignaturePad";

interface RecordDetailProps {
  record: AcceptanceRecord;
  onBack: () => void;
  onPrint?: () => void;
}

export default function RecordDetail({ record: initialRecord, onBack }: RecordDetailProps) {
  const [localRecord, setLocalRecord] = useState<AcceptanceRecord>(initialRecord);
  const record = localRecord; // Alias so all existing code references render reactively!
  const [qrUrl, setQrUrl] = useState<string>("");
  const [activeTab, setActiveTab] = useState<"form" | "tag">("form");
  const [showIframePrintModal, setShowIframePrintModal] = useState<boolean>(false);
  const [showSignPanel, setShowSignPanel] = useState<boolean>(false);
  const [tempUserDeptName, setTempUserDeptName] = useState<string>("");
  const [tempUserDeptSignature, setTempUserDeptSignature] = useState<string | null>(null);
  const [savingSignature, setSavingSignature] = useState<boolean>(false);

  // Sync prop changes to localRecord
  useEffect(() => {
    if (initialRecord) {
      setLocalRecord(initialRecord);
      setTempUserDeptName(initialRecord.userDeptName || "使用科室负责人");
    }
  }, [initialRecord]);

  // Auto trigger printing if ?print=true parameter is specified (standalone window load)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("print") === "true") {
      const timer = setTimeout(() => {
        try {
          window.print();
        } catch (e) {
          console.error("Browser print call failed:", e);
        }
        // Clean up URL parameter to prevent repeated print alerts on reload
        const newUrl = window.location.origin + window.location.pathname + `?view-record=${localRecord.id}`;
        window.history.replaceState({}, document.title, newUrl);
      }, 1000); // 1s buffer for rendering & image loads
      return () => clearTimeout(timer);
    }
  }, [localRecord]);

  useEffect(() => {
    if (record) {
      // In a real deployed environment, scanning this QR code directs to the public preview link.
      // We embed the record ID and a friendly lookup message.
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

  const handlePrint = () => {
    const isIframe = window.self !== window.top;
    if (isIframe) {
      setShowIframePrintModal(true);
    } else {
      window.print();
    }
  };

  const handleSaveUserDeptSignature = async () => {
    if (!tempUserDeptSignature) {
      alert("请先在签名板上手写签名！");
      return;
    }
    if (!tempUserDeptName.trim()) {
      alert("请填写使用科室签署人姓名！");
      return;
    }

    setSavingSignature(true);
    try {
      const updatedData = {
        userDeptSignature: tempUserDeptSignature,
        userDeptName: tempUserDeptName,
        userDeptDate: new Date().toISOString().split("T")[0],
      };

      if (localRecord.id.startsWith("OFFLINE-")) {
        const offlineRecordsStr = localStorage.getItem("WULIAN_OFFLINE_RECORDS");
        if (offlineRecordsStr) {
          const offlineRecords: AcceptanceRecord[] = JSON.parse(offlineRecordsStr);
          const index = offlineRecords.findIndex((r) => r.id === localRecord.id);
          if (index !== -1) {
            const updatedRecord = {
              ...offlineRecords[index],
              ...updatedData,
            };
            offlineRecords[index] = updatedRecord;
            localStorage.setItem("WULIAN_OFFLINE_RECORDS", JSON.stringify(offlineRecords));
            setLocalRecord(updatedRecord);
            setShowSignPanel(false);
            alert("🎉 【使用科室离线签字成功】\n由于该设备验收记录保存在本地，签字信息也已同步写入本地暂存。系统将在检测到网络信号后自动上传同步！");
            setSavingSignature(false);
            return;
          }
        }
      }

      const res = await fetch(`/api/records/${localRecord.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updatedData),
      });

      if (res.ok) {
        const result = await res.json();
        setLocalRecord(result);
        setShowSignPanel(false);
        alert("🎉 使用科室签字验收成功！该注射泵验收单已完成数字闭环，状态更新为“已双签”。");
      } else {
        alert("保存签字失败，请稍后重试。");
      }
    } catch (err) {
      console.error(err);
      alert("连线医院资产管理网络故障，请检查连接状态。");
    } finally {
      setSavingSignature(false);
    }
  };

  const isOffline = record.id.startsWith("OFFLINE-") || record.isOffline;

  return (
    <div className="w-full max-w-4xl mx-auto space-y-6">
      {/* Action Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm print:hidden">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="flex items-center justify-center p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition cursor-pointer"
          >
            <ArrowLeft size={18} />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono bg-slate-100 text-slate-700 px-2 py-0.5 rounded font-bold">
                {record.id.startsWith("OFFLINE-") ? "本地暂存号" : record.id}
              </span>
              {isOffline ? (
                <span className="text-xs font-medium text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200 animate-pulse font-extrabold flex items-center gap-1">
                  <span className="w-1.5 h-1.5 bg-amber-500 rounded-full"></span>
                  离线暂存 · 待同步
                </span>
              ) : (
                <span className="text-xs font-medium text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-100">
                  已入库
                </span>
              )}
            </div>
            <h2 className="text-lg font-semibold text-slate-800 truncate mt-1">
              {record.name} - {isOffline ? "本地暂存档案" : "数字化档案"}
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* View Tab Selector */}
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1">
            <button
              onClick={() => setActiveTab("form")}
              className={`px-3 py-1.5 text-xs rounded-md font-medium transition cursor-pointer ${
                activeTab === "form"
                  ? "bg-white text-blue-600 shadow-sm border border-slate-200/50"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              电子验收记录单
            </button>
            <button
              onClick={() => setActiveTab("tag")}
              className={`px-3 py-1.5 text-xs rounded-md font-medium transition flex items-center gap-1 cursor-pointer ${
                activeTab === "tag"
                  ? "bg-white text-blue-600 shadow-sm border border-slate-200/50"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <Tag size={12} />
              一机一码标签
            </button>
          </div>

          <button
            onClick={handlePrint}
            className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg shadow-sm transition cursor-pointer"
          >
            <Printer size={14} />
            打印当前视图
          </button>
        </div>
      </div>

      {isOffline && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex gap-3 text-amber-900 shadow-sm animate-fade-in print:hidden">
          <div className="w-8 h-8 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
            <ShieldAlert size={18} />
          </div>
          <div className="space-y-1">
            <p className="font-bold text-xs">📡 正在使用地下室/手术室弱信号离线暂存模式</p>
            <p className="text-[10px] text-amber-700 font-medium leading-relaxed">
              该设备的验收档案及三方电子手写签名已安全地保存在您当前浏览器的本地缓存（LocalStorage）中。
              请放心，当您将本设备带出屏蔽区、回到设备科或重新连接医院 WiFi 网络时，系统会自动将该验收单上传同步至五莲县人民医院 HRP 数字化管理系统，无需重复录入！
            </p>
          </div>
        </div>
      )}

      {/* 1. Official Grid Acceptance Form View */}
      {activeTab === "form" && (
        <div className="bg-white rounded-xl shadow-md border border-slate-200 p-8 print:p-0 print:border-none print:shadow-none space-y-6 relative overflow-hidden print-a4-page">
          {/* Watermark / Approved Stamp */}
          <div className="absolute top-12 right-12 select-none pointer-events-none opacity-20 print:opacity-30 transform rotate-12 flex flex-col items-center justify-center border-4 border-emerald-600 text-emerald-600 rounded-full w-28 h-28 font-bold text-center p-2 watermark-stamp">
            <span className="text-xs tracking-widest">五莲县人民医院</span>
            <span className="text-lg font-extrabold border-y-2 border-emerald-600 my-0.5">验收合格</span>
            <span className="text-[9px] font-mono">{record.timestamp.split("T")[0]}</span>
          </div>

          {/* Form Header */}
          <div className="text-center pb-6 border-b border-dashed border-slate-200 print:pb-2 print:border-solid print:border-slate-300">
            <h1 className="text-2xl font-bold text-slate-900 tracking-wider">五莲县人民医院安装验收调试记录表</h1>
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

          {/* Core Table Grid (replicating paper format) */}
          {(() => {
            const productInfoRows = 8;
            return (
              <div className="border border-slate-200 rounded-lg overflow-hidden text-xs text-slate-800 font-sans shadow-sm bg-white print:shadow-none print:border-slate-300">
                <table className="w-full border-collapse">
                  <tbody>
                    {/* ROW 1: Name and Model */}
                    <tr>
                      <td rowSpan={productInfoRows} className="w-[12%] bg-slate-50/50 text-slate-500 font-bold text-center border-r border-b border-slate-200 p-2.5 select-none print:bg-transparent">
                        <div className="flex flex-col items-center justify-center gap-1 font-bold text-slate-500 text-xs py-2">
                          <span>产</span>
                          <span>品</span>
                          <span>信</span>
                          <span>息</span>
                        </div>
                      </td>
                      <td className="w-[12%] bg-slate-50/30 text-slate-600 font-medium border-r border-b border-slate-200 p-2.5 print:bg-transparent">设备名称</td>
                      <td className="w-[32%] text-slate-950 font-bold border-r border-b border-slate-200 p-2.5">{record.name}</td>
                      <td className="w-[12%] bg-slate-50/30 text-slate-600 font-medium border-r border-b border-slate-200 p-2.5 print:bg-transparent">型号</td>
                      <td className="w-[32%] text-slate-950 font-bold border-b border-slate-200 p-2.5">{record.model}</td>
                    </tr>

                    {/* ROW 2: Manufacturer and Phone */}
                    <tr>
                      <td className="bg-slate-50/30 text-slate-600 font-medium border-r border-b border-slate-200 p-2.5">生产厂家</td>
                      <td className="text-slate-950 border-r border-b border-slate-200 p-2.5">{record.manufacturer}</td>
                      <td className="bg-slate-50/30 text-slate-600 font-medium border-r border-b border-slate-200 p-2.5">联系电话</td>
                      <td className="text-slate-950 border-b border-slate-200 p-2.5">{record.phone}</td>
                    </tr>

                    {/* ROW 3: S/N and Batch */}
                    <tr>
                      <td className="bg-slate-50/30 text-slate-600 font-medium border-r border-b border-slate-200 p-2.5">序列号（S/N）</td>
                      <td className="text-slate-950 font-mono font-bold border-r border-b border-slate-200 p-2.5">{record.serialNumber}</td>
                      <td className="bg-slate-50/30 text-slate-600 font-medium border-r border-b border-slate-200 p-2.5">批号</td>
                      <td className="text-slate-950 font-mono border-b border-slate-200 p-2.5">{record.batchNumber || "无"}</td>
                    </tr>

                    {/* ROW 4: Production Date and Lifespan */}
                    <tr>
                      <td className="bg-slate-50/30 text-slate-600 font-medium border-r border-b border-slate-200 p-2.5">出厂日期</td>
                      <td className="text-slate-950 border-r border-b border-slate-200 p-2.5">{record.productionDate}</td>
                      <td className="bg-slate-50/30 text-slate-600 font-medium border-r border-b border-slate-200 p-2.5">保修期限</td>
                      <td className="text-slate-950 border-b border-slate-200 p-2.5">{record.expiryDate || "12个月"}</td>
                    </tr>

                    {/* ROW 5: Production License and Registration Cert */}
                    <tr>
                      <td className="bg-slate-50/30 text-slate-600 font-medium border-r border-b border-slate-200 p-2.5">生产许可证</td>
                      <td className="text-slate-950 border-r border-b border-slate-200 p-2.5">{record.licenseNumber || "暂无信息"}</td>
                      <td className="bg-slate-50/30 text-slate-600 font-medium border-r border-b border-slate-200 p-2.5">注册证</td>
                      <td className="text-slate-950 border-b border-slate-200 p-2.5">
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
                    <tr>
                      <td className="bg-slate-50/30 text-slate-600 font-medium border-r border-b border-slate-200 p-2.5">治疗及作用</td>
                      <td colSpan={3} className="text-slate-950 text-justify leading-relaxed border-b border-slate-200 p-2.5">
                        {record.therapyAction || "见注册证核定范围"}
                      </td>
                    </tr>

                    {/* ROW 7: Device Classification / Types */}
                    <tr>
                      <td className="bg-slate-50/30 text-slate-600 font-medium border-r border-b border-slate-200 p-2.5">类型 / 归属科室</td>
                      <td colSpan={3} className="text-slate-950 border-b border-slate-200 p-2.5">
                        <div className="flex flex-wrap items-center gap-4">
                          <span>{record.deviceType || "医疗器械"}</span>
                          {record.combinedDevices && record.combinedDevices !== "无" ? (
                            <span className="bg-blue-50 text-blue-700 text-xs font-bold px-2.5 py-0.5 rounded-full border border-blue-200 shadow-sm flex items-center gap-1">
                              <span className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-pulse"></span>
                              使用科室：{record.combinedDevices}
                            </span>
                          ) : (
                            record.combinedDevices && (
                              <span className="text-slate-500 font-mono">
                                (器械联合使用情况: <span className="text-slate-800">{record.combinedDevices}</span>)
                              </span>
                            )
                          )}
                        </div>
                      </td>
                    </tr>

                    {/* ROW 8: Photos Checked */}
                    <tr>
                      <td className="bg-slate-50/30 text-slate-600 font-medium border-r border-b border-slate-200 p-2.5">照片拍摄</td>
                      <td colSpan={3} className="text-slate-950 border-b border-slate-200 p-2.5">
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

                    {/* ROW 9: Photos Thumbnails Gallery (Optional visual detail) */}
                    {(record.photos.front || record.photos.plate) && (
                      <tr className="print:hidden">
                        <td colSpan={2} className="bg-slate-50/30 text-slate-600 font-medium border-r border-b border-slate-200 p-2.5 text-center print:bg-transparent">影像凭证</td>
                        <td colSpan={3} className="border-b border-slate-200 p-2.5">
                          <div className="flex gap-3 overflow-x-auto">
                            {record.photos.front && (
                              <div className="flex flex-col items-center border border-slate-200 bg-white p-1 rounded">
                                <img src={record.photos.front} alt="Front" className="w-16 h-12 object-cover rounded" />
                                <span className="text-[9px] text-slate-500 mt-1">前侧</span>
                              </div>
                            )}
                            {record.photos.plate && (
                              <div className="flex flex-col items-center border border-slate-200 bg-white p-1 rounded">
                                <img src={record.photos.plate} alt="Plate" className="w-16 h-12 object-cover rounded" />
                                <span className="text-[9px] text-slate-500 mt-1">铭牌 (OCR)</span>
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    )}

                    {/* SECTION 2: Accessories (随机物品) */}
                    <tr>
                      <td className="bg-slate-50/50 text-slate-500 font-bold text-center border-r border-b border-slate-200 p-2.5 select-none">
                        <div className="flex flex-col items-center justify-center gap-1 font-bold text-slate-500 text-xs py-2 select-none">
                          <span>随</span>
                          <span>机</span>
                          <span>物</span>
                          <span>品</span>
                        </div>
                      </td>
                      <td colSpan={4} className="border-b border-slate-200 p-0">
                        {record.accessories && record.accessories.length > 0 ? (
                          <table className="w-full text-left text-xs border-collapse">
                            <thead>
                              <tr className="bg-slate-50/30 border-b border-slate-200">
                                <th className="p-2 border-r border-slate-200 font-semibold text-slate-600">物品名称</th>
                                <th className="p-2 border-r border-slate-200 font-semibold text-slate-600 text-center w-16">数量</th>
                                <th className="p-2 border-r border-slate-200 font-semibold text-slate-600">规格型号</th>
                                <th className="p-2 font-semibold text-slate-600 text-center w-24">接收状态</th>
                              </tr>
                            </thead>
                            <tbody>
                              {record.accessories.map((acc, idx) => (
                                <tr key={idx} className="border-b border-slate-200 last:border-b-0">
                                  <td className="p-2 border-r border-slate-200 font-medium text-slate-800">{acc.name}</td>
                                  <td className="p-2 border-r border-slate-200 text-center font-mono text-slate-800">{acc.qty}</td>
                                  <td className="p-2 border-r border-slate-200 text-slate-600 font-mono">{acc.model || "配套规格"}</td>
                                  <td className="p-2 text-center font-medium">
                                    <span
                                      className={`px-1.5 py-0.5 rounded text-[10px] ${
                                        acc.status === "完好"
                                          ? "bg-emerald-50 text-emerald-700"
                                          : acc.status === "缺失"
                                          ? "bg-red-50 text-red-700"
                                          : "bg-amber-50 text-amber-700"
                                      }`}
                                    >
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
                    <tr>
                      <td className="bg-slate-50/50 text-slate-500 font-bold text-center border-r border-b border-slate-200 p-2.5 select-none">
                        <div className="flex flex-col items-center justify-center gap-1 font-bold text-slate-500 text-xs py-2 select-none">
                          <span>调</span>
                          <span>试</span>
                          <span>记</span>
                          <span>录</span>
                          <span>备</span>
                          <span>注</span>
                        </div>
                      </td>
                      <td colSpan={4} className="border-b border-slate-200 p-4 space-y-3 leading-relaxed">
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
                          <div className="mt-4 pt-3 border-t border-slate-200">
                            <span className="font-bold text-slate-900">额外补充备注：</span>
                            <p className="text-slate-600 whitespace-pre-line mt-1 bg-slate-50/50 p-2.5 rounded border border-slate-200">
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
                          <div className="border-r border-slate-200 p-4 space-y-4">
                            <span className="font-bold block text-slate-900">① 设备科验收人员：</span>
                            <div className="flex flex-col gap-2">
                              {record.inspectorSignature ? (
                                <div className="bg-slate-50 border border-slate-100 rounded p-1 max-w-[160px] h-[55px] flex items-center justify-center">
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
                          <div className="border-r border-slate-200 p-4 space-y-4">
                            <span className="font-bold block text-slate-900">② 使用科室负责人：</span>
                            <div className="flex flex-col gap-2">
                              {record.userDeptSignature ? (
                                <div className="space-y-1">
                                  <div className="bg-slate-50 border border-slate-100 rounded p-1 max-w-[160px] h-[55px] flex items-center justify-center">
                                    <img src={record.userDeptSignature} alt="User Dept Sign" className="max-h-[48px] object-contain" />
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setShowSignPanel(true);
                                      setTempUserDeptName(record.userDeptName || "");
                                    }}
                                    className="text-[9px] text-slate-400 hover:text-blue-600 transition font-medium print:hidden cursor-pointer"
                                  >
                                    [修改电子签名]
                                  </button>
                                </div>
                              ) : (
                                <div className="flex flex-col gap-1.5">
                                  <span className="text-slate-400 italic text-[11px] h-[24px] flex items-center">(科室未签署电子签名)</span>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setShowSignPanel(true);
                                      setTempUserDeptName(record.userDeptName || "");
                                    }}
                                    className="flex items-center justify-center gap-1.5 px-3 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-700 hover:text-amber-800 border border-amber-200 rounded-lg text-[10px] font-extrabold shadow-sm transition animate-pulse cursor-pointer print:hidden"
                                  >
                                    <PenTool size={11} />
                                    <span>手写签名验收</span>
                                  </button>
                                </div>
                              )}
                              <div>
                                <div className="text-sm font-bold text-slate-950">{record.userDeptName || "使用科室护士长"}</div>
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
                                <div className="bg-slate-50 border border-slate-100 rounded p-1 max-w-[160px] h-[55px] flex items-center justify-center">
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
            );
          })()}

          {/* Device Lifespan / Timeline Info (Hospital auditing advantage) */}
          <div className="p-4 bg-blue-50/40 rounded-lg border border-blue-100 flex flex-col sm:flex-row justify-between gap-4 print:hidden">
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="text-blue-600 mt-0.5 flex-shrink-0" size={18} />
              <div>
                <h4 className="text-sm font-semibold text-slate-800">全生命周期出生登记 (一机一码)</h4>
                <p className="text-xs text-slate-600 mt-0.5">
                  该验收记录将作为此资产的出生档案。自动生成动态QR标签后，未来任何维保、巡检皆可通过扫码直接调阅。
                </p>
              </div>
            </div>
            <div className="flex flex-col text-xs text-slate-500 sm:text-right shrink-0">
              <span>状态监控：<strong className="text-emerald-700">已闭环入库</strong></span>
              <span className="mt-1">保修期至：<strong className="text-blue-600">{record.expiryDate}</strong></span>
            </div>
          </div>
        </div>
      )}

      {/* 2. One-Device-One-Code Passport Label Tag Sticker View */}
      {activeTab === "tag" && (
        <div className="flex flex-col items-center justify-center bg-slate-50 py-12 rounded-xl border border-slate-200">
          {/* Physical Sticker Card */}
          <div
            id="print-sticker-card"
            className="w-[380px] h-[240px] bg-white border-2 border-slate-800 rounded-lg shadow-lg p-4 flex flex-col justify-between relative overflow-hidden text-slate-900"
          >
            {/* Sticker Header */}
            <div className="flex items-center justify-between border-b-2 border-slate-800 pb-1.5">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 bg-blue-600 rounded-full animate-pulse shrink-0" />
                <span className="text-xs font-black tracking-wider font-sans text-slate-800">五莲县人民医院 · 资产身份证</span>
              </div>
              <span className="text-[10px] font-bold text-slate-500 font-mono">{record.id}</span>
            </div>

            {/* Sticker Body */}
            <div className="grid grid-cols-[68%_32%] gap-2 items-center my-auto">
              {/* Left Side: core descriptors */}
              <div className="space-y-1.5 text-xs">
                <div className="truncate">
                  <span className="text-slate-500 font-medium">设备名称：</span>
                  <strong className="text-slate-900 font-extrabold">{record.name}</strong>
                </div>
                <div className="truncate">
                  <span className="text-slate-500 font-medium">规格型号：</span>
                  <span className="font-mono font-bold text-slate-800">{record.model}</span>
                </div>
                <div className="truncate">
                  <span className="text-slate-500 font-medium">序列号(SN)：</span>
                  <span className="font-mono bg-slate-100 px-1 py-0.5 rounded text-xs text-slate-700 font-bold">
                    {record.serialNumber}
                  </span>
                </div>
                <div className="truncate">
                  <span className="text-slate-500 font-medium">保修期至：</span>
                  <span className="font-mono font-bold text-slate-800">{record.expiryDate}</span>
                </div>
                <div className="truncate text-[11px]">
                  <span className="text-slate-500 font-medium">出厂厂家：</span>
                  <span className="text-slate-700">{record.manufacturer}</span>
                </div>
              </div>

              {/* Right Side: dynamic QR code */}
              <div className="flex flex-col items-center justify-center pl-2 border-l border-slate-200">
                {qrUrl ? (
                  <img src={qrUrl} alt="Device QR Code" className="w-24 h-24 border border-slate-100 rounded p-0.5" />
                ) : (
                  <div className="w-24 h-24 bg-slate-100 rounded flex items-center justify-center text-[10px] text-slate-400">
                    QR码生成中
                  </div>
                )}
                <span className="text-[8px] text-slate-400 mt-1 font-mono tracking-tight text-center">扫码调阅全周期档案</span>
              </div>
            </div>

            {/* Sticker Footer */}
            <div className="flex justify-between items-center border-t border-slate-200 pt-1.5 text-[9px] text-slate-500">
              <span>验收人：{record.inspectorName}</span>
              <span className="font-mono">建档日期：{record.timestamp.split("T")[0]}</span>
            </div>
          </div>

          <div className="mt-6 max-w-sm text-center text-xs text-slate-500 space-y-2">
            <p>
              一机一码标签完全符合 <strong>五莲县人民医院医疗器械条码追溯管理规范</strong>。
            </p>
            <p className="text-slate-400">
              建议使用 <strong>70mm × 50mm</strong> 热敏标签打印机进行不干胶贴纸打印，贴于设备外壳显眼处。
            </p>
          </div>
        </div>
      )}

      {/* 3. Dynamic Friendly Guidance Modal for iframe print-block prevention */}
      {showIframePrintModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 print:hidden">
          <div className="bg-white rounded-xl shadow-xl border border-slate-200 max-w-md w-full overflow-hidden">
            {/* Modal Header */}
            <div className="bg-blue-50 border-b border-blue-100 px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2 text-blue-800">
                <Printer size={18} className="animate-pulse" />
                <h3 className="font-bold text-sm">🖨️ 打印导引提示</h3>
              </div>
              <button
                onClick={() => setShowIframePrintModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1.5 hover:bg-slate-100 rounded-full transition cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-4">
              <div className="flex gap-3">
                <div className="w-8 h-8 bg-amber-50 rounded-full border border-amber-200 flex items-center justify-center text-amber-600 shrink-0">
                  <ShieldAlert size={16} />
                </div>
                <div className="space-y-1">
                  <h4 className="font-semibold text-xs text-slate-800">为什么直接点击无法打印？</h4>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    当前页面运行在 AI Studio 的<strong>嵌套沙箱预览框 (iframe)</strong>内。受现代浏览器安全策略限制，预览框内直接调用打印程序会被浏览器阻止。
                  </p>
                </div>
              </div>

              <div className="bg-slate-50 rounded-lg p-4 border border-slate-100 space-y-3">
                <h4 className="font-bold text-xs text-slate-700">请通过以下两步轻松完成打印：</h4>
                <ol className="text-xs text-slate-600 space-y-2 list-decimal list-inside">
                  <li>
                    点击下方按钮，<strong>在新标签页/新窗口中打开</strong>此档案页。
                  </li>
                  <li>
                    系统在新标签页加载后，会<strong>自动为您唤起打印预览</strong>，您也可以再次点击「打印当前视图」进行打印。
                  </li>
                </ol>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="bg-slate-50 border-t border-slate-200 px-6 py-4 flex justify-end gap-3">
              <button
                onClick={() => setShowIframePrintModal(false)}
                className="px-4 py-2 border border-slate-200 text-slate-600 text-xs font-semibold rounded-lg hover:bg-slate-100 transition cursor-pointer"
              >
                取消
              </button>
              <a
                href={`${window.location.origin}${window.location.pathname}?view-record=${record.id}&print=true`}
                target="_blank"
                rel="noreferrer"
                onClick={() => setShowIframePrintModal(false)}
                className="flex items-center gap-1.5 px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg shadow-sm transition cursor-pointer"
              >
                <span>在新标签页打开并打印</span>
                <ExternalLink size={12} />
              </a>
            </div>
          </div>
        </div>
      )}

      {/* 4. Hand-written Supplemental Signature Modal */}
      {showSignPanel && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 print:hidden animate-fade-in">
          <div className="bg-white rounded-xl shadow-xl border border-slate-200 max-w-md w-full overflow-hidden">
            {/* Modal Header */}
            <div className="bg-amber-50 border-b border-amber-100 px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2 text-amber-800">
                <PenTool size={18} className="animate-pulse" />
                <h3 className="font-bold text-sm">✍️ 临床使用科室 · 签字验收确认</h3>
              </div>
              <button
                onClick={() => setShowSignPanel(false)}
                className="text-slate-400 hover:text-slate-600 p-1.5 hover:bg-slate-100 rounded-full transition cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">使用归属科室：</label>
                <div className="text-xs font-bold text-blue-700 bg-blue-50 px-3 py-2 rounded border border-blue-100">
                  {localRecord.combinedDevices && localRecord.combinedDevices !== "无"
                    ? localRecord.combinedDevices
                    : "临床接收科室"}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">
                  科室签字代表姓名：<span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={tempUserDeptName}
                  onChange={(e) => setTempUserDeptName(e.target.value)}
                  placeholder="请输入签署人姓名 (如：王丽 护士长)"
                  className="w-full text-xs p-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-slate-800 bg-slate-50/50 font-semibold"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">
                  手写签名：<span className="text-red-500">*</span>
                </label>
                <div className="border border-slate-200 rounded-lg overflow-hidden bg-slate-50/20">
                  <SignaturePad
                    initialValue={tempUserDeptSignature}
                    onSave={(base64) => setTempUserDeptSignature(base64)}
                    placeholder="请在下方手写签署姓名..."
                  />
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="bg-slate-50 border-t border-slate-200 px-6 py-4 flex justify-end gap-3">
              <button
                onClick={() => setShowSignPanel(false)}
                disabled={savingSignature}
                className="px-4 py-2 border border-slate-200 text-slate-600 text-xs font-semibold rounded-lg hover:bg-slate-100 transition cursor-pointer disabled:opacity-50"
              >
                取消
              </button>
              <button
                onClick={handleSaveUserDeptSignature}
                disabled={savingSignature}
                className="flex items-center gap-1.5 px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg shadow-sm transition cursor-pointer disabled:opacity-50 font-bold"
              >
                {savingSignature ? (
                  <>
                    <Loader2 className="animate-spin" size={12} />
                    <span>正在保存...</span>
                  </>
                ) : (
                  <>
                    <span>提交科室验收签名</span>
                    <CheckCircle2 size={12} />
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
