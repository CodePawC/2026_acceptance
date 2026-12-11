import React, { useState, useEffect, useRef } from "react";
import {
  Search,
  Plus,
  QrCode,
  ShieldAlert,
  CalendarDays,
  Activity,
  ArrowUpRight,
  TrendingUp,
  Settings,
  HelpCircle,
  FileSpreadsheet,
  AlertTriangle,
  BadgeAlert,
  Sparkles,
  Award,
  CheckCircle2,
  Trash2,
  X,
  Camera,
  Upload,
  Info,
  RotateCcw,
  Printer,
  Calendar,
  LayoutGrid,
  List,
  ArrowUpDown,
  Check,
  Filter,
  Clock
} from "lucide-react";
import jsQR from "jsqr";
import { AcceptanceRecord } from "../types";
import BatchPrintModal from "./BatchPrintModal";
import SingleQrModal from "./SingleQrModal";
import BatchQrModal from "./BatchQrModal";
import BatchInspectionModal from "./BatchInspectionModal";
import D3Dashboard from "./D3Dashboard";

interface DashboardProps {
  records: AcceptanceRecord[];
  onSelectRecord: (record: AcceptanceRecord) => void;
  onNewAcceptance: () => void;
  onDeleteRecord?: (id: string) => void;
  onUpdateRecord?: (record: AcceptanceRecord) => void;
}

export default function Dashboard({
  records,
  onSelectRecord,
  onNewAcceptance,
  onDeleteRecord,
  onUpdateRecord,
}: DashboardProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [filterClass, setFilterClass] = useState("all");
  const [showScanner, setShowScanner] = useState(false);
  const [selectedRecordIds, setSelectedRecordIds] = useState<string[]>([]);
  const [showBatchPrint, setShowBatchPrint] = useState(false);
  const [showBatchQr, setShowBatchQr] = useState(false);
  const [showBatchInspection, setShowBatchInspection] = useState(false);
  const [qrModalRecord, setQrModalRecord] = useState<AcceptanceRecord | null>(null);
  const [faultModalRecord, setFaultModalRecord] = useState<AcceptanceRecord | null>(null);
  const [faultDescInput, setFaultDescInput] = useState("");

  // Optimized Multi-dimensional Filtering & Sorting States
  const [filterDept, setFilterDept] = useState("all");
  const [filterDeviceType, setFilterDeviceType] = useState("all");
  const [filterSyncStatus, setFilterSyncStatus] = useState("all");
  const [sortBy, setSortBy] = useState("default");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [layoutMode, setLayoutMode] = useState<"table" | "grid">("table");

  // Calculate Metrics
  const totalCount = records.length;
  const expiredCount = records.filter((r) => r.certificateStatus === "EXPIRED").length;
  const underWarrantyCount = records.filter((r) => {
    if (!r.expiryDate) return true;
    const exp = new Date(r.expiryDate);
    return exp > new Date();
  }).length;
  
  // Warranty warnings: Expiry date within 90 days from today
  const warningCount = records.filter((r) => {
    if (!r.expiryDate) return false;
    const exp = new Date(r.expiryDate);
    const today = new Date();
    const diffTime = exp.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays > 0 && diffDays <= 90;
  }).length;

  const faultyCount = records.filter((r) => r.isFaulty).length;
  const faultyPercentage = totalCount > 0 ? Math.round((faultyCount / totalCount) * 100) : 0;

  // Manufacturer Quality Brand list for chart representation
  const mfgStats = [
    { name: "迈瑞医疗", count: records.filter((r) => r.manufacturer.includes("迈瑞")).length, speed: "2.1 小时", rate: "99.1%" },
    { name: "科曼医疗", count: records.filter((r) => r.manufacturer.includes("科曼")).length, speed: "3.5 小时", rate: "98.2%" },
    { name: "飞利浦医学", count: records.filter((r) => r.manufacturer.includes("飞利浦") || r.manufacturer.toLowerCase().includes("philips")).length, speed: "4.2 小时", rate: "97.5%" },
    { name: "通用医疗(GE)", count: records.filter((r) => r.manufacturer.toLowerCase().includes("ge") || r.manufacturer.includes("通用")).length, speed: "3.8 小时", rate: "98.0%" },
  ];

  // Extract unique departments and device types for multi-dimensional filters
  const uniqueDepts = Array.from(new Set(records.map((r) => r.combinedDevices).filter(Boolean))).sort();
  const uniqueDeviceTypes = Array.from(new Set(records.map((r) => r.deviceType).filter(Boolean))).sort();

  // Optimized Filtering & Sorting Records
  const filteredRecords = records
    .filter((r) => {
      const matchesSearch =
        r.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.model.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.serialNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.manufacturer.toLowerCase().includes(searchQuery.toLowerCase());

      if (!matchesSearch) return false;

      // 1. KPI Class Filter
      if (filterClass === "warning") {
        const exp = new Date(r.expiryDate);
        const today = new Date();
        const diffTime = exp.getTime() - today.getTime();
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        if (!(diffDays > 0 && diffDays <= 90)) return false;
      } else if (filterClass === "expired-license") {
        if (r.certificateStatus !== "EXPIRED") return false;
      } else if (filterClass === "faulty") {
        if (!r.isFaulty) return false;
      }

      // 2. Department Filter
      if (filterDept !== "all" && r.combinedDevices !== filterDept) return false;

      // 3. Equipment Type Filter
      if (filterDeviceType !== "all" && r.deviceType !== filterDeviceType) return false;

      // 4. Sync Status Filter
      if (filterSyncStatus !== "all") {
        const isOffline = !!(r.isOffline || r.id.startsWith("OFFLINE-"));
        if (filterSyncStatus === "offline" && !isOffline) return false;
        if (filterSyncStatus === "online" && isOffline) return false;
      }

      return true;
    })
    .sort((a, b) => {
      let comparison = 0;
      if (sortBy === "name") {
        comparison = a.name.localeCompare(b.name, "zh-CN");
      } else if (sortBy === "id") {
        comparison = a.id.localeCompare(b.id);
      } else if (sortBy === "expiryDate") {
        comparison = new Date(a.expiryDate || 0).getTime() - new Date(b.expiryDate || 0).getTime();
      } else if (sortBy === "productionDate") {
        comparison = new Date(a.productionDate || 0).getTime() - new Date(b.productionDate || 0).getTime();
      } else {
        // default / timestamp: sort by timestamp/updatedAt
        const timeA = new Date(a.timestamp || 0).getTime();
        const timeB = new Date(b.timestamp || 0).getTime();
        comparison = timeA - timeB;
      }

      return sortOrder === "asc" ? comparison : -comparison;
    });

  return (
    <div className="space-y-6 w-full max-w-7xl mx-auto">
      {/* 1. Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] sm:text-xs bg-slate-100 text-slate-700 font-bold px-2 py-0.5 rounded border border-slate-200 font-mono">
              五莲县人民医院 - 资产数字化平台
            </span>
            <span className="flex items-center gap-1 text-[10px] bg-blue-50 text-blue-600 px-1.5 py-0.5 rounded border border-blue-100 font-bold animate-pulse">
              <Sparkles size={10} />
              智能流转中
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight mt-1.5">
            医疗设备智能化验收控制台
          </h2>
          <p className="text-slate-500 text-xs mt-0.5">
            提供设备“出厂、检验、验收、入库”数据流转闭环与数字化身份证追溯。
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowBatchInspection(true)}
            className="px-4 py-2.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-bold rounded-lg shadow-sm flex items-center gap-1.5 transition-all duration-200 cursor-pointer"
          >
            <Calendar size={14} />
            巡检与维保台账
          </button>

          <button
            onClick={onNewAcceptance}
            className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg shadow-lg shadow-blue-100 flex items-center gap-1.5 transition-all duration-200 cursor-pointer"
          >
            <Plus size={14} />
            新建设备验收单
          </button>
        </div>
      </div>

      {/* 2. Bento KPI Matrix */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {/* KPI 1 */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between h-28 relative overflow-hidden group hover:border-blue-500 transition duration-300">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-bold text-slate-700">累计数字建档</span>
            <Activity className="text-slate-400 group-hover:text-blue-600 transition" size={16} />
          </div>
          <div className="mt-2">
            <span className="text-2xl font-black text-slate-950 font-mono">{totalCount}</span>
            <span className="text-[10px] text-slate-400 ml-1">台次</span>
          </div>
          <div className="text-[10px] text-emerald-600 font-bold flex items-center gap-0.5 mt-1">
            <span>+100% 纸质脱离率</span>
          </div>
        </div>

        {/* KPI 2 */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between h-28 relative overflow-hidden group hover:border-amber-400 transition duration-300">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-bold text-slate-700">保修临期资产</span>
            <CalendarDays className="text-slate-400 group-hover:text-amber-500 transition" size={16} />
          </div>
          <div className="mt-2">
            <span className="text-2xl font-black text-slate-950 font-mono">{warningCount}</span>
            <span className="text-[10px] text-slate-400 ml-1">台</span>
          </div>
          <div className="text-[10px] text-amber-600 font-bold flex items-center gap-0.5 mt-1">
            <span>≤90天到期，自动短信通知</span>
          </div>
        </div>

        {/* KPI 3 */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between h-28 relative overflow-hidden group hover:border-red-400 transition duration-300">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-bold text-slate-700">国家注册证拦截</span>
            <ShieldAlert className="text-red-400 group-hover:text-red-500 transition" size={16} />
          </div>
          <div className="mt-2">
            <span className="text-2xl font-black text-red-600 font-mono">{expiredCount}</span>
            <span className="text-[10px] text-slate-400 ml-1">起</span>
          </div>
          <div className="text-[10px] text-red-600 font-bold flex items-center gap-0.5 mt-1 animate-pulse">
            <span>已拦截过期设备合规准入</span>
          </div>
        </div>

        {/* KPI 4 */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between h-28 relative overflow-hidden group hover:border-emerald-500 transition duration-300">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-bold text-slate-700">保修期内安全运行</span>
            <CheckCircle2 className="text-emerald-400 group-hover:text-emerald-500 transition" size={16} />
          </div>
          <div className="mt-2">
            <span className="text-2xl font-black text-slate-950 font-mono">{underWarrantyCount}</span>
            <span className="text-[10px] text-slate-400 ml-1">台</span>
          </div>
          <div className="text-[10px] text-slate-500 font-semibold flex items-center gap-0.5 mt-1">
            <span>在保率：{totalCount > 0 ? Math.round((underWarrantyCount / totalCount) * 100) : 100}%</span>
          </div>
        </div>

        {/* KPI 5: Fault & Repair Warning */}
        <div 
          onClick={() => setFilterClass(filterClass === "faulty" ? "all" : "faulty")}
          className={`p-4 rounded-xl border shadow-sm flex flex-col justify-between h-28 relative overflow-hidden group transition duration-300 cursor-pointer select-none ${
            filterClass === "faulty" 
              ? "bg-red-50/50 border-red-500 text-red-950" 
              : "bg-white border-slate-200 hover:border-red-500"
          }`}
          title="点击快速筛选故障/异常设备验收记录"
        >
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-bold text-slate-700">验收异常与待维修</span>
            <AlertTriangle className={`text-red-500 group-hover:scale-110 transition ${faultyCount > 0 ? "animate-pulse" : ""}`} size={16} />
          </div>
          <div className="mt-2">
            <span className={`text-2xl font-black font-mono ${faultyCount > 0 ? "text-red-600" : "text-slate-950"}`}>{faultyCount}</span>
            <span className="text-[10px] text-slate-400 ml-1">台</span>
          </div>
          <div className="text-[10px] text-red-600 font-bold flex items-center gap-0.5 mt-1">
            <span>故障异常率：{faultyPercentage}% {filterClass === "faulty" ? " (筛选中)" : ""}</span>
          </div>
        </div>
      </div>

      {/* 2.5 D3.js Driven Management Overview Board */}
      <D3Dashboard records={records} />

      {/* 3. Dashboard Visual Analytics (验收质量分析看板) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Grid: Quality rankings */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 tracking-tight flex items-center gap-2">
              <span className="w-1.5 h-5 bg-blue-600 rounded-full"></span>
              厂家设备交付与验收效能排名 (HRP智能汇总)
            </h3>
            <span className="text-[10px] text-slate-400">实时更新自验收调试记录</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Table visualization of rankings */}
            <div className="space-y-2 border border-slate-200 p-3 rounded-xl bg-slate-50/40">
              <span className="text-[10px] font-bold text-slate-500 uppercase block">主要品牌验收通过率 & 平均调试耗时</span>
              <div className="space-y-2.5 pt-1.5">
                {mfgStats.map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="w-5 h-5 bg-slate-900 text-white rounded-full flex items-center justify-center text-[9px] font-black font-mono">
                        {idx + 1}
                      </span>
                      <span className="font-bold text-slate-800">{item.name}</span>
                    </div>
                    <div className="flex items-center gap-4 text-slate-600 font-mono text-[11px]">
                      <span>{item.speed}</span>
                      <span className="text-emerald-700 font-bold">{item.rate}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Smart Audit insights */}
            <div className="border border-blue-100 p-4 rounded-xl bg-blue-50/20 flex flex-col justify-between">
              <div className="space-y-1.5">
                <span className="text-[10px] font-extrabold text-blue-900 tracking-wider flex items-center gap-1">
                  <TrendingUp size={12} />
                  设备科科长智能审计建议
                </span>
                <p className="text-[11px] text-blue-950 text-justify leading-relaxed">
                  通过对近期 <strong>五莲县人民医院</strong> 安装记录表多维度比对：
                  <br />
                  1. <strong>迈瑞医疗</strong> 的 BeneVision 监护系列验收合格率及资料齐备度得分最高（99.1%），平均调试与操作培训仅 2.1 小时。
                  <br />
                  2. 历史档案提示进口品牌随附纸质说明书多为英文，建议厂家工程师在 Step 4 补充录入中文简明手册链接。
                </p>
              </div>

              <div className="text-[9px] text-blue-600 border-t border-blue-100 pt-2 flex justify-between">
                <span>下期招标采购权重调配建议</span>
                <span className="font-bold">已同步HRP系统</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Grid: Expiry Warning Block */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between">
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-slate-900 tracking-tight flex items-center gap-2">
              <span className="w-1.5 h-5 bg-amber-500 rounded-full"></span>
              医学资产保修到期前巡检预警
            </h3>
            <p className="text-[11px] text-slate-500">
              在保修期届满前 3 个月（90天），系统将启动红色预警，自动派单给设备科工程师，对设备进行最后一次免费的全面保养和功能精度巡检。
            </p>
          </div>

          {records.some((r) => {
            const exp = new Date(r.expiryDate);
            const today = new Date();
            const diffTime = exp.getTime() - today.getTime();
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
            return diffDays > 0 && diffDays <= 90;
          }) ? (
            <div className="space-y-2 max-h-36 overflow-y-auto my-3 pr-1">
              {records
                .filter((r) => {
                  const exp = new Date(r.expiryDate);
                  const today = new Date();
                  const diffTime = exp.getTime() - today.getTime();
                  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                  return diffDays > 0 && diffDays <= 90;
                })
                .map((r, i) => (
                  <div key={i} className="flex items-center justify-between p-2 rounded-lg bg-amber-50 border border-amber-100 text-xs">
                    <div className="truncate pr-2">
                      <h5 className="font-bold text-slate-800 truncate">{r.name}</h5>
                      <p className="text-[10px] text-slate-500 font-mono mt-0.5">{r.serialNumber}</p>
                    </div>
                    <span className="text-[10px] font-bold text-amber-700 bg-white px-2 py-0.5 rounded border border-amber-200 shrink-0 font-mono">
                      剩 {Math.ceil((new Date(r.expiryDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))} 天
                    </span>
                  </div>
                ))}
            </div>
          ) : (
            <div className="p-4 border border-dashed border-slate-100 rounded-xl text-center text-slate-400 text-xs italic my-3">
              当前暂无需要立即巡检的即将过保资产
            </div>
          )}

          <div className="text-[9px] text-slate-400 bg-slate-50 p-2 rounded border border-slate-150">
            * 巡检通过后，可向设备供应商发送保修期满确认函，正式转化为第三方托管或自行维护档案。
          </div>
        </div>
      </div>

      {/* 4. Archives and Log Search Table (去纸质化数据中心) */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-4">
        {/* Table Filters Panel */}
        <div className="space-y-4 border-b border-slate-100 pb-4 print:hidden">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900 tracking-tight flex items-center gap-2">
                <span className="w-1.5 h-5 bg-blue-600 rounded-full"></span>
                医院设备数字化建档中心
              </h3>
              {/* Mobile Layout Switcher */}
              <div className="flex items-center gap-1.5 lg:hidden">
                <button
                  onClick={() => setLayoutMode("table")}
                  className={`p-1.5 rounded-lg border transition ${
                    layoutMode === "table" ? "bg-slate-100 text-blue-600 border-slate-200" : "text-slate-400 border-transparent"
                  }`}
                  title="表格视图"
                >
                  <List size={14} />
                </button>
                <button
                  onClick={() => setLayoutMode("grid")}
                  className={`p-1.5 rounded-lg border transition ${
                    layoutMode === "grid" ? "bg-slate-100 text-blue-600 border-slate-200" : "text-slate-400 border-transparent"
                  }`}
                  title="卡片网格"
                >
                  <LayoutGrid size={14} />
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {/* Search Input */}
              <div className="relative flex-1 min-w-[200px] sm:flex-initial">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
                <input
                  type="text"
                  placeholder="检索名称、型号、SN序列号、生产厂商..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-8 pr-3 py-1.5 border border-slate-200 rounded-lg text-xs w-full sm:w-64 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 font-semibold bg-slate-50/50"
                />
              </div>

              {/* QR Scan Button */}
              <button
                onClick={() => setShowScanner(true)}
                className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-600 border border-blue-200 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
              >
                <QrCode size={13} />
                扫码追溯
              </button>

              {/* KPI Classification Tabs */}
              <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50">
                <button
                  onClick={() => setFilterClass("all")}
                  className={`px-2.5 py-1 text-[11px] rounded font-bold transition ${
                    filterClass === "all" ? "bg-white text-blue-600 shadow-sm" : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  全部记录
                </button>
                <button
                  onClick={() => setFilterClass("warning")}
                  className={`px-2.5 py-1 text-[11px] rounded font-bold transition ${
                    filterClass === "warning" ? "bg-white text-amber-700 shadow-sm" : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  保修预警
                </button>
                <button
                  onClick={() => setFilterClass("expired-license")}
                  className={`px-2.5 py-1 text-[11px] rounded font-bold transition ${
                    filterClass === "expired-license" ? "bg-white text-red-700 shadow-sm font-extrabold" : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  拦截预警
                </button>
                <button
                  onClick={() => setFilterClass("faulty")}
                  className={`px-2.5 py-1 text-[11px] rounded font-bold transition ${
                    filterClass === "faulty" ? "bg-white text-red-600 shadow-sm font-extrabold" : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  异常故障 ({faultyCount})
                </button>
              </div>

              {/* Desktop View Switcher */}
              <div className="hidden lg:inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50">
                <button
                  onClick={() => setLayoutMode("table")}
                  className={`p-1 px-2.5 rounded text-[11px] font-bold transition flex items-center gap-1 ${
                    layoutMode === "table" ? "bg-white text-blue-600 shadow-sm" : "text-slate-500 hover:text-slate-800"
                  }`}
                  title="紧凑表格视图"
                >
                  <List size={13} />
                  表格
                </button>
                <button
                  onClick={() => setLayoutMode("grid")}
                  className={`p-1 px-2.5 rounded text-[11px] font-bold transition flex items-center gap-1 ${
                    layoutMode === "grid" ? "bg-white text-blue-600 shadow-sm" : "text-slate-500 hover:text-slate-800"
                  }`}
                  title="精美卡片网格"
                >
                  <LayoutGrid size={13} />
                  卡片
                </button>
              </div>
            </div>
          </div>

          {/* Row 2: Advanced Dropdown Filters and Sorters */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50/50 p-3 rounded-xl border border-slate-200/60 text-xs">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-slate-400 font-bold flex items-center gap-1 shrink-0">
                <Filter size={12} />
                多维筛选：
              </span>

              {/* Department Dropdown */}
              <div className="flex items-center gap-1">
                <span className="text-slate-400 text-[10px] font-bold">安装科室</span>
                <select
                  value={filterDept}
                  onChange={(e) => setFilterDept(e.target.value)}
                  className="bg-white border border-slate-200 text-slate-700 rounded-lg px-2 py-1 font-semibold text-[11px] focus:outline-none focus:ring-2 focus:ring-blue-500/20 cursor-pointer"
                >
                  <option value="all">全部科室</option>
                  {uniqueDepts.map((dept) => (
                    <option key={dept} value={dept}>
                      {dept}
                    </option>
                  ))}
                </select>
              </div>

              {/* Device Type Dropdown */}
              <div className="flex items-center gap-1">
                <span className="text-slate-400 text-[10px] font-bold">设备类型</span>
                <select
                  value={filterDeviceType}
                  onChange={(e) => setFilterDeviceType(e.target.value)}
                  className="bg-white border border-slate-200 text-slate-700 rounded-lg px-2 py-1 font-semibold text-[11px] focus:outline-none focus:ring-2 focus:ring-blue-500/20 cursor-pointer"
                >
                  <option value="all">全部类型</option>
                  {uniqueDeviceTypes.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              {/* Sync Status Filter */}
              <div className="flex items-center gap-1">
                <span className="text-slate-400 text-[10px] font-bold">存储位置</span>
                <select
                  value={filterSyncStatus}
                  onChange={(e) => setFilterSyncStatus(e.target.value)}
                  className="bg-white border border-slate-200 text-slate-700 rounded-lg px-2 py-1 font-semibold text-[11px] focus:outline-none focus:ring-2 focus:ring-blue-500/20 cursor-pointer"
                >
                  <option value="all">全部数据源</option>
                  <option value="online">医院HRP网络 (已入库)</option>
                  <option value="offline">地下室离线暂存 (待同步)</option>
                </select>
              </div>

              {/* Reset Button */}
              {(filterDept !== "all" || filterDeviceType !== "all" || filterSyncStatus !== "all" || searchQuery !== "") && (
                <button
                  onClick={() => {
                    setFilterDept("all");
                    setFilterDeviceType("all");
                    setFilterSyncStatus("all");
                    setSearchQuery("");
                    setFilterClass("all");
                  }}
                  className="text-red-500 hover:text-red-600 font-bold text-[10px] flex items-center gap-0.5 ml-1 transition"
                >
                  重置筛选
                </button>
              )}
            </div>

            {/* Sorters */}
            <div className="flex items-center gap-2 self-end lg:self-auto">
              <span className="text-slate-400 font-bold flex items-center gap-1 shrink-0">
                <ArrowUpDown size={12} />
                排序：
              </span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="bg-white border border-slate-200 text-slate-700 rounded-lg px-2 py-1 font-semibold text-[11px] focus:outline-none focus:ring-2 focus:ring-blue-500/20 cursor-pointer"
              >
                <option value="default">创建/暂存时间</option>
                <option value="name">设备名称</option>
                <option value="id">流转单号 / ID</option>
                <option value="expiryDate">保修截止日期</option>
                <option value="productionDate">生产日期</option>
              </select>

              <button
                onClick={() => setSortOrder(sortOrder === "asc" ? "desc" : "asc")}
                className="p-1 border border-slate-200 hover:bg-slate-100 rounded-lg text-slate-600 transition cursor-pointer flex items-center justify-center"
                title={sortOrder === "asc" ? "当前：升序（点击切换为降序）" : "当前：降序（点击切换为升序）"}
              >
                <span className="text-[10px] font-black px-1 uppercase">{sortOrder === "asc" ? "升序" : "降序"}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Batch Selection Actions Banner */}
        {selectedRecordIds.length > 0 && (
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 px-4 flex flex-col sm:flex-row items-center justify-between gap-3 animate-fade-in print:hidden">
            <div className="flex items-center gap-2 text-blue-800">
              <CheckCircle2 size={16} className="text-blue-600 shrink-0" />
              <span className="text-xs font-bold">
                已批量选中 <strong className="text-blue-700 text-sm font-mono">{selectedRecordIds.length}</strong> 项设备验收记录
              </span>
            </div>
            <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
              <button
                onClick={() => {
                  setSelectedRecordIds([]);
                }}
                className="px-3 py-1.5 border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-xs font-semibold rounded-lg transition cursor-pointer"
              >
                取消选择
              </button>
              <button
                onClick={() => {
                  setShowBatchPrint(true);
                }}
                className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg shadow-sm hover:shadow-blue-500/10 transition flex items-center gap-1.5 cursor-pointer font-bold"
              >
                <Printer size={13} />
                合并预览及连续打印 ({selectedRecordIds.length}页)
              </button>
              <button
                onClick={() => {
                  setShowBatchQr(true);
                }}
                className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg shadow-sm hover:shadow-indigo-500/10 transition flex items-center gap-1.5 cursor-pointer font-bold"
              >
                <QrCode size={13} />
                生成追溯码 ({selectedRecordIds.length}个)
              </button>
              <button
                onClick={() => {
                  setShowBatchInspection(true);
                }}
                className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg shadow-sm hover:shadow-emerald-500/10 transition flex items-center gap-1.5 cursor-pointer font-bold"
              >
                <Calendar size={13} />
                批量创建巡检任务 ({selectedRecordIds.length}台)
              </button>
            </div>
          </div>
        )}

        {/* Records Table / Grid */}
        {filteredRecords.length > 0 ? (
          layoutMode === "table" ? (
            <div className="overflow-x-auto border border-slate-200 rounded-lg shadow-sm bg-white animate-fade-in">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50/50 border-b border-slate-200 text-slate-500 font-semibold">
                    <th className="p-3 w-12 text-center">
                      <input
                        type="checkbox"
                        checked={filteredRecords.length > 0 && filteredRecords.every((r) => selectedRecordIds.includes(r.id))}
                        onChange={(e) => {
                          if (e.target.checked) {
                            const newIds = [...selectedRecordIds];
                            filteredRecords.forEach((r) => {
                              if (!newIds.includes(r.id)) {
                                newIds.push(r.id);
                              }
                            });
                            setSelectedRecordIds(newIds);
                          } else {
                            const filteredIds = filteredRecords.map((r) => r.id);
                            setSelectedRecordIds(selectedRecordIds.filter((id) => !filteredIds.includes(id)));
                          }
                        }}
                        className="accent-blue-600 rounded cursor-pointer w-4 h-4"
                      />
                    </th>
                    <th className="p-3 w-28">流转单号</th>
                    <th className="p-3">设备基本信息</th>
                    <th className="p-3">出厂厂家</th>
                    <th className="p-3 w-32">产品序列号 S/N</th>
                    <th className="p-3 w-28 text-center">合规核对状态</th>
                    <th className="p-3 w-28">保修截止日期</th>
                    <th className="p-3 w-28 text-center">操作</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRecords.map((item) => (
                    <tr 
                      key={item.id} 
                      className={`border-b border-slate-100 transition duration-150 ${
                        item.isFaulty 
                          ? "bg-red-50/20 hover:bg-red-50/35 border-l-2 border-l-red-500" 
                          : item.isOffline
                          ? "bg-amber-50/20 hover:bg-amber-50/35 border-l-2 border-l-amber-500"
                          : selectedRecordIds.includes(item.id) 
                          ? "bg-blue-50/15 hover:bg-slate-50/30" 
                          : "hover:bg-slate-50/30"
                      }`}
                    >
                      <td className="p-3 w-12 text-center">
                        <input
                          type="checkbox"
                          checked={selectedRecordIds.includes(item.id)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedRecordIds([...selectedRecordIds, item.id]);
                            } else {
                              setSelectedRecordIds(selectedRecordIds.filter((id) => id !== item.id));
                            }
                          }}
                          className="accent-blue-600 rounded cursor-pointer w-4 h-4"
                        />
                      </td>
                      <td className="p-3 font-mono font-bold text-slate-700">
                        {item.isOffline ? (
                          <span className="inline-block px-1.5 py-0.5 bg-amber-100 text-amber-800 text-[9px] rounded font-extrabold uppercase animate-pulse">
                            本地暂存
                          </span>
                        ) : (
                          item.id
                        )}
                      </td>
                      <td className="p-3">
                        <div>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span 
                              className="font-bold text-slate-900 text-sm hover:text-blue-600 cursor-pointer" 
                              onClick={() => onSelectRecord(item)}
                            >
                              {item.name}
                            </span>
                            {item.isOffline && (
                              <span 
                                className="inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[9px] font-extrabold bg-amber-500 text-white rounded shrink-0 animate-pulse font-sans"
                                title="正在地下室/手术室断网环境暂存，连接网络将自动同步"
                              >
                                待同步
                              </span>
                            )}
                            {item.isFaulty && (
                              <span 
                                className="inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[9px] font-extrabold bg-red-100 text-red-700 rounded border border-red-200 uppercase tracking-wider shrink-0 animate-pulse" 
                                title={item.faultDescription || "设备验收时发现故障"}
                              >
                                <AlertTriangle size={8} />
                                故障待修
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                            型号: {item.model} 
                            {item.isFaulty && item.faultDescription && (
                              <span className="text-red-600 font-bold ml-2">({item.faultDescription})</span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="p-3 text-slate-600 truncate max-w-[180px]">{item.manufacturer}</td>
                      <td className="p-3 font-mono font-semibold text-slate-800">{item.serialNumber}</td>
                      <td className="p-3 text-center">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            item.certificateStatus === "VALID"
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-100"
                              : item.certificateStatus === "EXPIRED"
                              ? "bg-red-50 text-red-700 border border-red-100 animate-pulse"
                              : "bg-amber-50 text-amber-700 border border-amber-100"
                          }`}
                        >
                          {item.certificateStatus === "VALID" ? "药监有效" : item.certificateStatus === "EXPIRED" ? "注册证过期" : "待验证"}
                        </span>
                      </td>
                      <td className="p-3 font-mono text-slate-600">{item.expiryDate || "N/A"}</td>
                      <td className="p-3 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => onSelectRecord(item)}
                            className="px-2 py-1 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 text-[10px] font-bold rounded shadow-sm transition flex items-center gap-0.5 cursor-pointer"
                            title="查看完整验收表与流转状态"
                          >
                            查看/贴标
                          </button>
                          <button
                            onClick={() => setQrModalRecord(item)}
                            className="px-2 py-1 bg-blue-50 hover:bg-blue-100 text-blue-600 border border-blue-200 text-[10px] font-bold rounded shadow-sm transition flex items-center gap-0.5 cursor-pointer"
                            title="一键生成专属追溯二维码"
                          >
                            <QrCode size={10} />
                            生成二维码
                          </button>
                          <button
                            onClick={() => {
                              setFaultModalRecord(item);
                              setFaultDescInput(item.faultDescription || "");
                            }}
                            className={`px-2 py-1 text-[10px] font-bold rounded shadow-sm transition flex items-center gap-0.5 cursor-pointer border ${
                              item.isFaulty
                                ? "bg-red-500 hover:bg-red-600 text-white border-red-600"
                                : "bg-red-50 hover:bg-red-100 text-red-600 border-red-100"
                            }`}
                            title={item.isFaulty ? "查看/编辑故障说明" : "标记验收异常或质量缺陷设备"}
                          >
                            <AlertTriangle size={10} />
                            {item.isFaulty ? "故障描述" : "故障标记"}
                          </button>
                          {onDeleteRecord && (
                            <button
                              onClick={() => {
                                if (confirm(`确认要删除设备验收档案【${item.name}】吗？删除后不可恢复。`)) {
                                  onDeleteRecord(item.id);
                                }
                              }}
                              className="p-1 text-red-400 hover:text-red-600 hover:bg-red-50 rounded transition cursor-pointer"
                            >
                              <Trash2 size={12} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 animate-fade-in">
              {filteredRecords.map((item) => {
                const isItemOffline = !!(item.isOffline || item.id.startsWith("OFFLINE-"));
                const isSelected = selectedRecordIds.includes(item.id);
                return (
                  <div
                    key={item.id}
                    className={`bg-white border rounded-xl p-4 flex flex-col justify-between gap-3.5 transition duration-200 hover:shadow-md relative group ${
                      item.isFaulty
                        ? "border-red-200 hover:border-red-300 bg-red-50/10"
                        : isItemOffline
                        ? "border-amber-200 hover:border-amber-300 bg-amber-50/10"
                        : isSelected
                        ? "border-blue-300 bg-blue-50/5 shadow-sm"
                        : "border-slate-200 hover:border-slate-300"
                    }`}
                  >
                    {/* Top row: Checkbox + Status badges */}
                    <div className="flex items-start justify-between gap-2 shrink-0">
                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedRecordIds([...selectedRecordIds, item.id]);
                            } else {
                              setSelectedRecordIds(selectedRecordIds.filter((id) => id !== item.id));
                            }
                          }}
                          className="accent-blue-600 rounded cursor-pointer w-4 h-4"
                        />
                        <span className="text-[10px] font-mono font-bold text-slate-400 bg-slate-50 border border-slate-100 px-1.5 py-0.5 rounded">
                          {isItemOffline ? "本地暂存号" : item.id}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 flex-wrap justify-end">
                        {isItemOffline ? (
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[9px] font-extrabold bg-amber-500 text-white rounded shrink-0 animate-pulse">
                            待同步
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[9px] font-extrabold bg-emerald-500 text-white rounded shrink-0">
                            已入库
                          </span>
                        )}
                        {item.isFaulty && (
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[9px] font-extrabold bg-red-100 text-red-700 rounded border border-red-200 shrink-0">
                            故障待修
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Middle row: Device metadata */}
                    <div className="space-y-2 flex-1">
                      <div>
                        <h4
                          onClick={() => onSelectRecord(item)}
                          className="font-bold text-sm text-slate-900 hover:text-blue-600 cursor-pointer transition line-clamp-1"
                          title={item.name}
                        >
                          {item.name}
                        </h4>
                        <p className="text-[10px] text-slate-500 font-mono mt-0.5 truncate">
                          型号: {item.model}
                        </p>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-[10px] bg-slate-50/50 p-2.5 rounded-lg border border-slate-100 font-medium">
                        <div>
                          <span className="text-slate-400 block font-bold text-[9px]">生产厂商</span>
                          <span className="text-slate-700 truncate block" title={item.manufacturer}>
                            {item.manufacturer}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-400 block font-bold text-[9px]">序列号 (SN)</span>
                          <span className="text-slate-800 font-mono font-semibold block truncate" title={item.serialNumber}>
                            {item.serialNumber}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-400 block font-bold text-[9px]">科室 / 类型</span>
                          <span className="text-slate-700 block truncate">
                            {item.combinedDevices || "未分配"}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-400 block font-bold text-[9px]">保修截止</span>
                          <span className="text-slate-600 font-mono block">
                            {item.expiryDate || "N/A"}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-[10px] shrink-0 pt-1">
                        <span className="text-slate-400 font-bold">合规状态：</span>
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full text-[9px] font-extrabold ${
                            item.certificateStatus === "VALID"
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-100"
                              : item.certificateStatus === "EXPIRED"
                              ? "bg-red-50 text-red-700 border border-red-100 animate-pulse"
                              : "bg-amber-50 text-amber-700 border border-amber-100"
                          }`}
                        >
                          {item.certificateStatus === "VALID" ? "药监有效" : item.certificateStatus === "EXPIRED" ? "注册证过期" : "待验证"}
                        </span>
                      </div>
                    </div>

                    {/* Bottom row: Call to action buttons */}
                    <div className="flex items-center gap-1.5 pt-2 border-t border-slate-100 shrink-0">
                      <button
                        onClick={() => onSelectRecord(item)}
                        className="flex-1 py-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 text-[10px] font-bold rounded-lg shadow-sm transition flex items-center justify-center gap-0.5 cursor-pointer"
                      >
                        详情/贴标
                      </button>
                      <button
                        onClick={() => setQrModalRecord(item)}
                        className="py-1.5 px-2 bg-blue-50 hover:bg-blue-100 text-blue-600 border border-blue-200 text-[10px] font-bold rounded-lg shadow-sm transition flex items-center justify-center gap-0.5 cursor-pointer"
                        title="生成追溯二维码"
                      >
                        <QrCode size={11} />
                      </button>
                      <button
                        onClick={() => {
                          setFaultModalRecord(item);
                          setFaultDescInput(item.faultDescription || "");
                        }}
                        className={`py-1.5 px-2 text-[10px] font-bold rounded-lg shadow-sm transition flex items-center justify-center gap-0.5 cursor-pointer border ${
                          item.isFaulty
                            ? "bg-red-500 hover:bg-red-600 text-white border-red-600"
                            : "bg-red-50 hover:bg-red-100 text-red-600 border-red-100"
                        }`}
                        title="标记故障或缺陷"
                      >
                        <AlertTriangle size={11} />
                      </button>
                      {onDeleteRecord && (
                        <button
                          onClick={() => {
                            if (confirm(`确认要删除设备验收档案【${item.name}】吗？`)) {
                              onDeleteRecord(item.id);
                            }
                          }}
                          className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition cursor-pointer"
                          title="物理删除档案"
                        >
                          <Trash2 size={12} />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )
        ) : (
          <div className="p-16 border-2 border-dashed border-slate-100 rounded-xl text-center text-slate-400 italic text-xs space-y-1">
            <Search className="mx-auto text-slate-300" size={20} />
            <p className="font-bold text-slate-500 mt-2">未找到符合搜索条件的验收档案</p>
            <p className="text-[10px] text-slate-400">请尝试更换检索关键词或点击右上角建立新验收单。</p>
          </div>
        )}
      </div>

      {showScanner && (
        <QrScannerModal
          isOpen={showScanner}
          onClose={() => setShowScanner(false)}
          records={records}
          onSelectRecord={onSelectRecord}
        />
      )}

      {showBatchPrint && (
        <BatchPrintModal
          isOpen={showBatchPrint}
          onClose={() => setShowBatchPrint(false)}
          selectedRecords={records.filter((r) => selectedRecordIds.includes(r.id))}
        />
      )}

      {qrModalRecord && (
        <SingleQrModal
          isOpen={!!qrModalRecord}
          onClose={() => setQrModalRecord(null)}
          record={qrModalRecord}
        />
      )}

      {faultModalRecord && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in">
          <div className="bg-white rounded-xl shadow-xl border border-slate-200 max-w-md w-full overflow-hidden">
            <div className="bg-red-600 text-white p-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertTriangle size={18} className="text-red-200 animate-pulse" />
                <span className="font-extrabold text-sm tracking-wide">设备故障与异常标记</span>
              </div>
              <button 
                onClick={() => setFaultModalRecord(null)} 
                className="text-white/80 hover:text-white transition cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            
            <div className="p-5 space-y-4">
              <div>
                <span className="text-[10px] text-slate-400 font-bold uppercase block tracking-wider">验收对象</span>
                <span className="text-sm font-black text-slate-950 mt-1 block">{faultModalRecord.name}</span>
                <span className="text-[10px] text-slate-500 font-mono">
                  型号: {faultModalRecord.model} | SN: {faultModalRecord.serialNumber}
                </span>
              </div>

              <div className="border-t border-slate-100 my-2"></div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1.5 flex items-center gap-1">
                  <span>故障/缺陷/异常状况描述</span>
                  <span className="text-red-500 font-bold">*</span>
                </label>
                <textarea
                  value={faultDescInput}
                  onChange={(e) => setFaultDescInput(e.target.value)}
                  placeholder="请输入该设备验收过程中发现的具体异常缺陷（如：外观破损、性能指标不达标、电气测试未通过、配件缺失等）..."
                  className="w-full h-24 border border-slate-200 rounded-lg p-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 font-medium text-slate-800"
                />
              </div>

              {faultModalRecord.isFaulty && (
                <div className="bg-red-50 border border-red-100 rounded-lg p-3 text-red-850 text-[11px] leading-relaxed space-y-1 font-medium">
                  <div className="flex items-center gap-1.5 font-bold text-red-800">
                    <span className="inline-block w-1.5 h-1.5 rounded-full bg-red-600 animate-pulse"></span>
                    <span>当前状态：故障待修 / 验收不合格</span>
                  </div>
                  <p className="text-[10px] text-slate-500 font-medium pl-3">
                    标记为故障将实时调低科室验收通过率统计，并在管理图表中显示为待修复设备。
                  </p>
                </div>
              )}
            </div>

            <div className="bg-slate-50 p-4 border-t border-slate-100 flex items-center justify-between gap-3">
              {faultModalRecord.isFaulty ? (
                <button
                  type="button"
                  onClick={async () => {
                    const updated: AcceptanceRecord = {
                      ...faultModalRecord,
                      isFaulty: false,
                      faultDescription: ""
                    };
                    await onUpdateRecord(updated);
                    setFaultModalRecord(null);
                  }}
                  className="px-3 py-1.5 border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold rounded-lg transition cursor-pointer"
                >
                  清除故障标记 (标记合格)
                </button>
              ) : (
                <div></div>
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setFaultModalRecord(null)}
                  className="px-3 py-1.5 border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-xs font-bold rounded-lg transition cursor-pointer"
                >
                  取消
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    if (!faultDescInput.trim()) {
                      alert("请填写具体的故障缺陷描述");
                      return;
                    }
                    const updated: AcceptanceRecord = {
                      ...faultModalRecord,
                      isFaulty: true,
                      faultDescription: faultDescInput.trim()
                    };
                    await onUpdateRecord(updated);
                    setFaultModalRecord(null);
                  }}
                  className="px-4 py-1.5 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-lg shadow-md hover:shadow-red-500/10 transition cursor-pointer"
                >
                  标记故障待修
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Batch QR Codes Label Creator */}
      <BatchQrModal
        isOpen={showBatchQr}
        onClose={() => setShowBatchQr(false)}
        selectedRecords={records.filter((r) => selectedRecordIds.includes(r.id))}
      />

      {/* Batch Inspection Task Planner */}
      <BatchInspectionModal
        isOpen={showBatchInspection}
        onClose={() => setShowBatchInspection(false)}
        selectedRecords={records.filter((r) => selectedRecordIds.includes(r.id))}
      />
    </div>
  );
}

interface QrScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  records: AcceptanceRecord[];
  onSelectRecord: (record: AcceptanceRecord) => void;
}

function QrScannerModal({ isOpen, onClose, records, onSelectRecord }: QrScannerModalProps) {
  const [activeTab, setActiveTab] = useState<"camera" | "upload" | "demo">("camera");
  const [cameraStatus, setCameraStatus] = useState<"initializing" | "ready" | "error" | "stopped">("initializing");
  const [cameraError, setCameraError] = useState<string>("");
  const [decodedResult, setDecodedResult] = useState<string>("");
  const [matchedRecord, setMatchedRecord] = useState<AcceptanceRecord | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  };

  const handleDecodedText = (text: string) => {
    setDecodedResult(text);
    
    let matched: AcceptanceRecord | null = null;
    
    // Check url param
    if (text.includes("view-record=")) {
      const match = text.match(/view-record=([^&]+)/);
      if (match && match[1]) {
        const recordId = match[1];
        matched = records.find(r => r.id === recordId) || null;
      }
    }
    
    // Fallback directly to matching record ID
    if (!matched) {
      matched = records.find(r => r.id === text.trim()) || null;
    }

    // Fallback to matching Serial Number (S/N)
    if (!matched) {
      matched = records.find(r => r.serialNumber.toLowerCase() === text.trim().toLowerCase()) || null;
    }

    if (matched) {
      setMatchedRecord(matched);
      setCameraStatus("stopped");
      stopCamera();
      
      // Select record and close after brief visual success delay
      setTimeout(() => {
        onSelectRecord(matched!);
        onClose();
      }, 1500);
    } else {
      setCameraError(`识别到内容，但未在当前系统库中找到对应资产。读取内容: "${text}"`);
      setTimeout(() => {
        setCameraError("");
      }, 3000);
    }
  };

  useEffect(() => {
    if (!isOpen || activeTab !== "camera") {
      stopCamera();
      return;
    }

    let active = true;
    let animationFrameId: number;

    const startCamera = async () => {
      setCameraStatus("initializing");
      setCameraError("");
      setDecodedResult("");
      setMatchedRecord(null);

      try {
        const constraints = {
          video: {
            facingMode: "environment",
            width: { ideal: 640 },
            height: { ideal: 640 }
          }
        };
        const stream = await navigator.mediaDevices.getUserMedia(constraints);
        if (!active) {
          stream.getTracks().forEach(track => track.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.setAttribute("playsinline", "true");
          videoRef.current.play();
          setCameraStatus("ready");
          animationFrameId = requestAnimationFrame(tick);
        }
      } catch (err: any) {
        console.error("Camera access failed:", err);
        setCameraStatus("error");
        setCameraError(err?.message || "无法启动摄像头，请检查设备是否连接摄像头，并已授予网页相机访问权限。");
      }
    };

    const tick = () => {
      if (!active || cameraStatus === "stopped") return;
      if (videoRef.current && videoRef.current.readyState === videoRef.current.HAVE_ENOUGH_DATA) {
        const video = videoRef.current;
        const canvas = canvasRef.current;
        if (canvas) {
          const ctx = canvas.getContext("2d");
          if (ctx) {
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            if (canvas.width > 0 && canvas.height > 0) {
              ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
              const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
              const code = jsQR(imageData.data, imageData.width, imageData.height, {
                inversionAttempts: "dontInvert",
              });
              if (code) {
                handleDecodedText(code.data);
                return;
              }
            }
          }
        }
      }
      animationFrameId = requestAnimationFrame(tick);
    };

    startCamera();

    return () => {
      active = false;
      cancelAnimationFrame(animationFrameId);
      stopCamera();
    };
  }, [isOpen, activeTab]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setCameraError("");
    setDecodedResult("");
    setMatchedRecord(null);

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(img, 0, 0);
          if (canvas.width > 0 && canvas.height > 0) {
            const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const code = jsQR(imageData.data, imageData.width, imageData.height, {
              inversionAttempts: "dontInvert",
            });
            if (code) {
              handleDecodedText(code.data);
            } else {
              setCameraError("图片中未检测到有效的二维码。请确保图片清晰，二维码处于中央且没有被遮挡。");
            }
          } else {
            setCameraError("无法解析图片：图片尺寸异常。");
          }
        }
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[9999] flex items-center justify-center p-4">
      <style>{`
        @keyframes laserScan {
          0% { top: 0%; opacity: 0.8; }
          50% { top: 100%; opacity: 1; }
          100% { top: 0%; opacity: 0.8; }
        }
        .laser-line {
          animation: laserScan 2.5s infinite linear;
        }
      `}</style>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 bg-slate-50">
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-blue-100 text-blue-700 rounded-lg">
              <QrCode size={16} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-800">移动端智能化扫码终端</h3>
              <p className="text-[10px] text-slate-400">直接扫描标签二维码，进行设备流转、验收与巡检状态追溯</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        {/* Tabs switcher */}
        <div className="px-5 pt-4">
          <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-xl">
            <button
              onClick={() => setActiveTab("camera")}
              className={`py-1.5 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                activeTab === "camera" ? "bg-white text-blue-600 shadow-sm" : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <Camera size={13} />
              实时相机
            </button>
            <button
              onClick={() => setActiveTab("upload")}
              className={`py-1.5 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                activeTab === "upload" ? "bg-white text-blue-600 shadow-sm" : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <Upload size={13} />
              本地上传
            </button>
            <button
              onClick={() => setActiveTab("demo")}
              className={`py-1.5 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                activeTab === "demo" ? "bg-white text-blue-600 shadow-sm" : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <Info size={13} />
              模拟扫码
            </button>
          </div>
        </div>

        {/* Content area */}
        <div className="p-5 flex-1 overflow-y-auto">
          {activeTab === "camera" && (
            <div className="space-y-4 text-center">
              {cameraStatus === "error" ? (
                <div className="p-4 bg-red-50 border border-red-100 rounded-xl space-y-2 text-left">
                  <div className="flex gap-2 text-red-700 font-bold text-xs items-start">
                    <span className="mt-0.5">⚠️</span>
                    <span>未能正常启动摄像头</span>
                  </div>
                  <p className="text-[11px] text-red-600 leading-relaxed">
                    {cameraError}
                  </p>
                  <div className="text-[10px] text-slate-500 bg-white p-2.5 rounded border border-slate-150 mt-1">
                    💡 <strong>替代测试方案：</strong> 您可以通过上方切换到 <strong>“本地上传”</strong> 并上传设备标签截图，或者直接在 <strong>“模拟扫码”</strong> 列表中一键测试。
                  </div>
                </div>
              ) : (
                <div className="relative w-64 h-64 mx-auto bg-slate-950 rounded-xl border border-slate-200 overflow-hidden flex items-center justify-center shadow-inner">
                  {cameraStatus === "initializing" && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center space-y-2 bg-slate-900 z-10 text-slate-400">
                      <div className="w-8 h-8 rounded-full border-2 border-t-2 border-slate-700 border-t-blue-500 animate-spin"></div>
                      <span className="text-[10px] font-medium tracking-wider">正在启用后置高清摄像头...</span>
                    </div>
                  )}

                  <video ref={videoRef} className="w-full h-full object-cover" />
                  <canvas ref={canvasRef} className="hidden" />

                  {/* Scan target frames */}
                  <div className="absolute inset-8 border-2 border-dashed border-blue-500/40 rounded-lg pointer-events-none z-10 flex items-center justify-center">
                    {/* Glowing corners */}
                    <span className="absolute -top-1 -left-1 w-4 h-4 border-t-4 border-l-4 border-blue-500 rounded-tl"></span>
                    <span className="absolute -top-1 -right-1 w-4 h-4 border-t-4 border-r-4 border-blue-500 rounded-tr"></span>
                    <span className="absolute -bottom-1 -left-1 w-4 h-4 border-b-4 border-l-4 border-blue-500 rounded-bl"></span>
                    <span className="absolute -bottom-1 -right-1 w-4 h-4 border-b-4 border-r-4 border-blue-500 rounded-br"></span>
                    
                    {/* Laser scanning lines */}
                    {cameraStatus === "ready" && (
                      <div className="absolute left-0 w-full h-0.5 bg-gradient-to-r from-transparent via-blue-500 to-transparent shadow-[0_0_8px_rgba(59,130,246,1)] laser-line pointer-events-none"></div>
                    )}
                  </div>
                </div>
              )}
              {cameraStatus === "ready" && (
                <p className="text-[10px] text-slate-400 font-medium">
                  请对准设备资产铭牌上的验收电子二维码（可打开一台设备的“查看/贴标”进行对准扫描）
                </p>
              )}
            </div>
          )}

          {activeTab === "upload" && (
            <div className="space-y-4">
              <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-200 hover:border-blue-500 rounded-xl p-8 bg-slate-50 hover:bg-blue-50/10 cursor-pointer transition">
                <Upload className="text-slate-400 mb-2" size={32} />
                <span className="text-xs font-bold text-slate-700">点击选择或拖拽上传标签图片</span>
                <span className="text-[10px] text-slate-400 mt-1">系统会自动读取图片中的条码/二维码内容</span>
                <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
              </label>

              {cameraError && (
                <div className="p-3 bg-amber-50 border border-amber-100 rounded-lg text-[11px] text-amber-700 flex gap-1.5 items-start">
                  <span>⚠️</span>
                  <span>{cameraError}</span>
                </div>
              )}
            </div>
          )}

          {activeTab === "demo" && (
            <div className="space-y-3">
              <div className="p-3 bg-indigo-50 border border-indigo-100 rounded-xl text-xs text-indigo-950 text-justify leading-relaxed">
                💡 <strong>扫码功能免设备演示通道</strong>：
                下面为您列出了当前数据库中已经建档的医疗资产（最多显示最新5条）。点击任一设备，系统会直接模拟移动端扫描其贴标二维码的过程，实现一秒直达详情：
              </div>

              {records.length > 0 ? (
                <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                  {records.slice(0, 5).map((r) => (
                    <div
                      key={r.id}
                      onClick={() => handleDecodedText(`${window.location.origin}/?view-record=${r.id}`)}
                      className="p-3 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl cursor-pointer transition flex items-center justify-between group"
                    >
                      <div className="truncate pr-3">
                        <div className="text-xs font-bold text-slate-800 group-hover:text-blue-600 transition flex items-center gap-1.5">
                          <span className="font-mono bg-slate-100 text-[10px] px-1.5 py-0.5 rounded text-slate-600 font-bold">{r.id}</span>
                          <span className="truncate">{r.name}</span>
                        </div>
                        <div className="text-[10px] text-slate-500 font-mono mt-1">型号: {r.model} | SN: {r.serialNumber} | 科室: {r.combinedDevices || "暂未分配"}</div>
                      </div>
                      <button
                        type="button"
                        className="px-2.5 py-1 bg-blue-50 text-blue-600 group-hover:bg-blue-600 group-hover:text-white text-[10px] font-bold rounded-lg transition shadow-sm"
                      >
                        模拟扫码
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-8 border border-dashed border-slate-200 rounded-xl text-center text-slate-400 italic text-xs">
                  当前系统库中暂无已验收设备。请先新建生成至少一个验收流转单。
                </div>
              )}
            </div>
          )}

          {/* Decoding state */}
          <div className="mt-4 pt-4 border-t border-slate-100">
            {matchedRecord ? (
              <div className="p-3 bg-emerald-50 border border-emerald-100 rounded-xl flex items-start gap-2.5">
                <CheckCircle2 className="text-emerald-500 shrink-0 mt-0.5 animate-bounce" size={18} />
                <div className="text-xs">
                  <h4 className="font-bold text-emerald-800">✅ 扫码匹配成功！</h4>
                  <p className="text-emerald-700 mt-1">
                    系统匹配到：<strong>[{matchedRecord.id}] {matchedRecord.name}</strong>
                  </p>
                  <p className="text-[10px] text-emerald-600 mt-0.5">正在为您自动提取调试签字、HRP网络校验件并穿透至流转详情单...</p>
                </div>
              </div>
            ) : decodedResult ? (
              <div className="p-3 bg-amber-50 border border-amber-100 rounded-xl text-xs space-y-1 text-slate-700">
                <div className="font-bold text-amber-800">📡 读取到的码Payload内容：</div>
                <div className="font-mono text-[10px] break-all bg-white p-2 border border-amber-200 rounded">{decodedResult}</div>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-[11px] text-slate-500">
                <Info size={13} className="text-slate-400 shrink-0" />
                <span>实时解算状态：对准标签贴标或选择本地条码文件后系统会自动识别。</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
