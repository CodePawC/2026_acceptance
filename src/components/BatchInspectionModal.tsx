import React, { useState, useEffect } from "react";
import { X, Calendar, ClipboardCheck, UserCheck, AlertCircle, Trash2, CheckCircle2, ShieldAlert, Sparkles, Sliders, ChevronRight, FileSpreadsheet, Send, Search } from "lucide-react";
import { AcceptanceRecord, InspectionTask } from "../types";

interface BatchInspectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedRecords: AcceptanceRecord[];
  onTasksUpdated?: () => void;
}

export default function BatchInspectionModal({
  isOpen,
  onClose,
  selectedRecords,
  onTasksUpdated,
}: BatchInspectionModalProps) {
  const [tasks, setTasks] = useState<InspectionTask[]>([]);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [planType, setPlanType] = useState<"monthly" | "quarterly">("monthly");
  const [periodMonths, setPeriodMonths] = useState<number>(12);
  const [activeTab, setActiveTab] = useState<"generate" | "manage">("generate");
  const [taskFilter, setTaskFilter] = useState<"ALL" | "PENDING" | "COMPLETED">("ALL");
  const [searchTerm, setSearchTerm] = useState("");
  const [executingTaskId, setExecutingTaskId] = useState<string | null>(null);
  const [completionNotes, setCompletionNotes] = useState("");

  // Fetch all existing tasks
  const fetchTasks = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/inspection-tasks");
      if (res.ok) {
        const data = await res.json();
        setTasks(data);
      }
    } catch (err) {
      console.error("Failed to fetch inspection tasks:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchTasks();
      // If there are selected records, default to the "generate" tab; otherwise go to "manage"
      if (selectedRecords.length > 0) {
        setActiveTab("generate");
      } else {
        setActiveTab("manage");
      }
    }
  }, [isOpen, selectedRecords]);

  if (!isOpen) return null;

  // Handle batch generate
  const handleBatchGenerate = async () => {
    if (selectedRecords.length === 0) return;
    setGenerating(true);
    try {
      const res = await fetch("/api/inspection-tasks/batch-generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recordIds: selectedRecords.map((r) => r.id),
          type: planType,
          intervalCount: periodMonths,
        }),
      });

      if (res.ok) {
        await fetchTasks();
        setActiveTab("manage"); // Switch to view generated list
        if (onTasksUpdated) onTasksUpdated();
      }
    } catch (err) {
      console.error("Failed to generate inspection tasks:", err);
    } finally {
      setGenerating(false);
    }
  };

  // Handle complete task
  const handleCompleteTask = async (taskId: string) => {
    try {
      const notes = completionNotes.trim() || "巡检完成，电气安全和功能精度核对无误，符合医疗设备临床使用标准。";
      const res = await fetch(`/api/inspection-tasks/${taskId}/complete`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notes }),
      });

      if (res.ok) {
        setExecutingTaskId(null);
        setCompletionNotes("");
        fetchTasks();
        if (onTasksUpdated) onTasksUpdated();
      }
    } catch (err) {
      console.error("Failed to complete task:", err);
    }
  };

  // Handle delete task
  const handleDeleteTask = async (taskId: string) => {
    if (!confirm("确认删除该条计划巡检任务吗？")) return;
    try {
      const res = await fetch(`/api/inspection-tasks/${taskId}`, {
        method: "DELETE",
      });
      if (res.ok) {
        fetchTasks();
        if (onTasksUpdated) onTasksUpdated();
      }
    } catch (err) {
      console.error("Failed to delete task:", err);
    }
  };

  // Handle clear all
  const handleClearAllTasks = async () => {
    if (!confirm("⚠️ 警告：这将永久清空数据库中所有的设备巡检任务，此操作不可逆！确认清空吗？")) return;
    try {
      const res = await fetch("/api/inspection-tasks", {
        method: "DELETE",
      });
      if (res.ok) {
        fetchTasks();
        if (onTasksUpdated) onTasksUpdated();
      }
    } catch (err) {
      console.error("Failed to clear tasks:", err);
    }
  };

  // Filter tasks
  const filteredTasks = tasks.filter((t) => {
    const matchesFilter =
      taskFilter === "ALL" ||
      (taskFilter === "PENDING" && t.status === "PENDING") ||
      (taskFilter === "COMPLETED" && t.status === "COMPLETED");

    const matchesSearch =
      t.deviceName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.serialNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.department.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.assignedEngineer.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.id.toLowerCase().includes(searchTerm.toLowerCase());

    return matchesFilter && matchesSearch;
  });

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-[9999] overflow-y-auto flex flex-col font-sans">
      <div className="flex-1 max-w-5xl w-full mx-auto p-4 md:p-8 flex items-center justify-center">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-full rounded-2xl shadow-2xl flex flex-col overflow-hidden max-h-[85vh]">
          {/* Modal Header */}
          <header className="px-6 py-4.5 bg-slate-50 dark:bg-slate-900/50 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 rounded-xl border border-indigo-100 dark:border-indigo-900">
                <Calendar size={18} />
              </div>
              <div>
                <h2 className="text-sm md:text-base font-black text-slate-950 dark:text-white tracking-wide">
                  设备数字化未来巡检计划与维保控制台
                </h2>
                <p className="text-[10px] md:text-xs text-slate-500 mt-0.5">
                  基于设备验收建档日期、合同保修期限自动推导并指派未来的全寿命流转维保巡检计划
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg transition border border-transparent hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X size={16} />
            </button>
          </header>

          {/* Navigation Tabs */}
          <div className="flex border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/20 px-6 gap-6 text-xs">
            <button
              onClick={() => setActiveTab("generate")}
              className={`py-3.5 font-bold border-b-2 transition relative cursor-pointer ${
                activeTab === "generate"
                  ? "border-indigo-600 text-indigo-600 dark:text-indigo-400"
                  : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300"
              }`}
            >
              {selectedRecords.length > 0 && (
                <span className="absolute -top-1 -right-2 bg-indigo-600 text-white font-mono text-[8px] h-4 min-w-4 px-1 rounded-full flex items-center justify-center font-bold">
                  {selectedRecords.length}
                </span>
              )}
              🗓️ 批量创建新巡检计划
            </button>
            <button
              onClick={() => {
                setActiveTab("manage");
                fetchTasks();
              }}
              className={`py-3.5 font-bold border-b-2 transition relative cursor-pointer ${
                activeTab === "manage"
                  ? "border-indigo-600 text-indigo-600 dark:text-indigo-400"
                  : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300"
              }`}
            >
              💼 维保任务计划台账 ({tasks.length})
            </button>
          </div>

          {/* Modal Body */}
          <div className="flex-1 overflow-y-auto p-6 min-h-[400px]">
            {activeTab === "generate" ? (
              <div className="space-y-6">
                {/* 1. Setup Form */}
                <div className="bg-slate-50 dark:bg-slate-800/40 rounded-xl p-5 border border-slate-200 dark:border-slate-800 space-y-5">
                  <div className="flex items-center gap-2">
                    <Sliders size={14} className="text-indigo-600" />
                    <h3 className="text-xs font-black text-slate-900 dark:text-white">巡检机制参数配置</h3>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Interval Type */}
                    <div className="space-y-2">
                      <label className="text-[11px] font-bold text-slate-500 dark:text-slate-400 block">
                        巡检频率机制 (自动计算生成周期)
                      </label>
                      <div className="grid grid-cols-2 gap-3">
                        <button
                          type="button"
                          onClick={() => setPlanType("monthly")}
                          className={`p-3 rounded-lg border text-left transition cursor-pointer flex items-center gap-2 ${
                            planType === "monthly"
                              ? "border-indigo-600 bg-indigo-50/20 text-indigo-950 dark:text-indigo-300 dark:border-indigo-500"
                              : "border-slate-200 dark:border-slate-800 text-slate-600 hover:border-slate-300"
                          }`}
                        >
                          <div className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center shrink-0 ${planType === "monthly" ? "border-indigo-600" : "border-slate-300"}`}>
                            {planType === "monthly" && <div className="w-1.5 h-1.5 rounded-full bg-indigo-600" />}
                          </div>
                          <div>
                            <span className="text-xs font-black block">月度巡检 (高频)</span>
                            <span className="text-[9px] text-slate-400 block mt-0.5">每月执行一次安全和参数检查</span>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => setPlanType("quarterly")}
                          className={`p-3 rounded-lg border text-left transition cursor-pointer flex items-center gap-2 ${
                            planType === "quarterly"
                              ? "border-indigo-600 bg-indigo-50/20 text-indigo-950 dark:text-indigo-300 dark:border-indigo-500"
                              : "border-slate-200 dark:border-slate-800 text-slate-600 hover:border-slate-300"
                          }`}
                        >
                          <div className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center shrink-0 ${planType === "quarterly" ? "border-indigo-600" : "border-slate-300"}`}>
                            {planType === "quarterly" && <div className="w-1.5 h-1.5 rounded-full bg-indigo-600" />}
                          </div>
                          <div>
                            <span className="text-xs font-black block">季度巡检 (中频)</span>
                            <span className="text-[9px] text-slate-400 block mt-0.5">每季度排查关键零漂与机械损耗</span>
                          </div>
                        </button>
                      </div>
                    </div>

                    {/* Timeline period */}
                    <div className="space-y-2">
                      <label className="text-[11px] font-bold text-slate-500 dark:text-slate-400 block">
                        未来规划期 (自动排程时间长度)
                      </label>
                      <div className="grid grid-cols-4 gap-2">
                        {[6, 12, 18, 24].map((m) => (
                          <button
                            key={m}
                            type="button"
                            onClick={() => setPeriodMonths(m)}
                            className={`py-2 px-1 rounded-lg border text-xs font-bold transition text-center cursor-pointer ${
                              periodMonths === m
                                ? "bg-indigo-600 text-white border-indigo-600 shadow-md"
                                : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300"
                            }`}
                          >
                            未来 {m} 个月
                          </button>
                        ))}
                      </div>
                      <span className="text-[9px] text-slate-400 block">
                        推导周期：{planType === "monthly" ? `共生成 ${periodMonths} 轮计划` : `共生成 ${Math.floor(periodMonths / 3)} 轮计划`}
                      </span>
                    </div>
                  </div>
                </div>

                {/* 2. Selected Equipment list */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-extrabold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                      💡 选定设备清单 (共 {selectedRecords.length} 台)
                    </span>
                    <span className="text-[10px] text-slate-400">已自动适配归属科室工程师指派</span>
                  </div>

                  {selectedRecords.length === 0 ? (
                    <div className="border border-dashed border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center text-slate-400 text-xs flex flex-col items-center gap-2 justify-center">
                      <AlertCircle size={24} className="text-slate-300" />
                      <span>未在仪表盘中勾选任何设备记录</span>
                      <p className="text-[10px] text-slate-400 max-w-xs mt-0.5">
                        请先在“去纸质化数据中心”勾选多台需要维护的资产记录，再点击“批量创建巡检”
                      </p>
                    </div>
                  ) : (
                    <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden divide-y divide-slate-100 dark:divide-slate-800 max-h-48 overflow-y-auto">
                      {selectedRecords.map((r) => {
                        // Determine engineer
                        const dept = r.combinedDevices || "设备科";
                        const eng =
                          dept === "设备科"
                            ? "张工"
                            : dept === "骨科"
                            ? "陈工"
                            : dept === "心内科"
                            ? "胡工"
                            : dept === "呼吸科"
                            ? "赵工"
                            : dept === "放射科"
                            ? "王工"
                            : dept === "重症医学科(ICU)"
                            ? "林工"
                            : "李工";

                        return (
                          <div key={r.id} className="p-3 bg-white dark:bg-slate-900 flex items-center justify-between text-xs hover:bg-slate-50/50">
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-black text-slate-900 dark:text-slate-200">{r.name}</span>
                                <span className="text-[9px] bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-mono px-1 py-0.2 rounded text-slate-500">
                                  {r.serialNumber}
                                </span>
                              </div>
                              <p className="text-[10px] text-slate-400 mt-1">
                                型号：{r.model} | 验收：{r.inspectorDate || "未录入"} | 科室：{r.combinedDevices}
                              </p>
                            </div>
                            <div className="flex items-center gap-3 shrink-0">
                              <span className="text-[10px] font-bold text-slate-500 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded flex items-center gap-1">
                                <UserCheck size={10} className="text-indigo-500" />
                                自动指派：<strong>{eng}</strong>
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Footer Banner & Execute Action */}
                <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-3 border-t border-slate-200 dark:border-slate-800">
                  <div className="flex gap-2">
                    <div className="p-1 text-indigo-500">
                      <Sparkles size={14} className="animate-spin-slow" />
                    </div>
                    <p className="text-[10px] text-slate-400 leading-relaxed max-w-md">
                      <strong>算法逻辑：</strong>系统将读取勾选设备的验收日期/建档日期，按照选定周期（按月/季）向后累加，自动排班生成未来不饱和巡检任务清单，并基于医院设备科科室专职工程师库完成定向指派，保障流转全周期闭环。
                    </p>
                  </div>

                  <button
                    onClick={handleBatchGenerate}
                    disabled={selectedRecords.length === 0 || generating}
                    className="w-full sm:w-auto px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-100 disabled:text-slate-400 dark:disabled:bg-slate-800 dark:disabled:text-slate-600 text-white text-xs font-black rounded-xl shadow-lg border border-indigo-500/20 cursor-pointer transition flex items-center justify-center gap-2"
                  >
                    {generating ? (
                      <>
                        <div className="w-3.5 h-3.5 border-2 border-indigo-200 border-t-white rounded-full animate-spin" />
                        正在排程计算生成计划...
                      </>
                    ) : (
                      <>
                        <ClipboardCheck size={14} />
                        一键批量智能创建巡检计划
                      </>
                    )}
                  </button>
                </div>
              </div>
            ) : (
              /* Manage Tab */
              <div className="space-y-4">
                {/* Search & Filter Toolbar */}
                <div className="flex flex-col md:flex-row items-center justify-between gap-3 bg-slate-50 dark:bg-slate-800/20 p-3 rounded-xl border border-slate-200/60 dark:border-slate-800">
                  <div className="relative w-full md:w-72">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={13} />
                    <input
                      type="text"
                      placeholder="搜索设备、科室、SN、指派工程师..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full pl-8 pr-3 py-1.5 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 font-medium"
                    />
                  </div>

                  <div className="flex items-center gap-2 w-full md:w-auto justify-end">
                    <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-800 p-0.5 bg-white dark:bg-slate-900">
                      {(["ALL", "PENDING", "COMPLETED"] as const).map((f) => (
                        <button
                          key={f}
                          onClick={() => setTaskFilter(f)}
                          className={`px-3 py-1 text-[10px] rounded font-bold transition cursor-pointer ${
                            taskFilter === f
                              ? "bg-indigo-600 text-white shadow-sm"
                              : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                          }`}
                        >
                          {f === "ALL" ? "全部" : f === "PENDING" ? "待巡检" : "已巡检"}
                        </button>
                      ))}
                    </div>

                    <button
                      onClick={handleClearAllTasks}
                      className="px-2.5 py-1.5 border border-red-200 dark:border-red-900/30 hover:bg-red-50 dark:hover:bg-red-950/20 text-red-600 text-[10px] font-bold rounded-lg transition cursor-pointer flex items-center gap-1"
                      title="清空所有的巡检计划记录"
                    >
                      <Trash2 size={11} />
                      清空全部计划
                    </button>
                  </div>
                </div>

                {/* Task List Table */}
                {loading ? (
                  <div className="py-16 text-center text-slate-400 flex flex-col items-center justify-center gap-3">
                    <div className="w-6 h-6 border-2 border-slate-200 border-t-indigo-500 rounded-full animate-spin" />
                    <span className="text-xs">加载系统巡检台账记录中...</span>
                  </div>
                ) : filteredTasks.length === 0 ? (
                  <div className="border border-dashed border-slate-200 dark:border-slate-800 rounded-xl py-12 text-center text-slate-400 text-xs flex flex-col items-center gap-2 justify-center bg-white dark:bg-slate-900">
                    <ClipboardCheck size={28} className="text-slate-300" />
                    <span>无符合条件的巡检任务计划</span>
                    <p className="text-[10px] text-slate-400 max-w-xs mt-0.5">
                      您可以通过“批量创建新巡检计划”页，选定设备一键生成计划。
                    </p>
                  </div>
                ) : (
                  <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden bg-white dark:bg-slate-900 shadow-sm max-h-[350px] overflow-y-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-slate-50/80 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-slate-500 font-semibold sticky top-0 z-10">
                          <th className="p-3">任务流水号</th>
                          <th className="p-3">设备及序列号</th>
                          <th className="p-3">类型</th>
                          <th className="p-3">归属科室</th>
                          <th className="p-3">计划执行日</th>
                          <th className="p-3">指派责任人</th>
                          <th className="p-3 text-center">状态</th>
                          <th className="p-3 text-center w-36">操作</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {filteredTasks.map((t) => (
                          <React.Fragment key={t.id}>
                            <tr className={`hover:bg-slate-50/50 dark:hover:bg-slate-800/10 transition ${t.status === "COMPLETED" ? "bg-emerald-50/5 dark:bg-emerald-950/5 text-slate-500" : "text-slate-800 dark:text-slate-200"}`}>
                              <td className="p-3 font-mono text-[10px] font-bold text-slate-400">
                                {t.id.split("-").slice(0, 2).join("-")}...
                              </td>
                              <td className="p-3">
                                <div>
                                  <span className="font-extrabold block text-slate-900 dark:text-white truncate max-w-[150px]">{t.deviceName}</span>
                                  <span className="text-[9px] font-mono text-slate-400 bg-slate-100 dark:bg-slate-800 px-1 py-0.2 rounded mt-0.5 inline-block">{t.serialNumber}</span>
                                </div>
                              </td>
                              <td className="p-3">
                                <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                                  t.type === "月度巡检"
                                    ? "bg-blue-50 dark:bg-blue-950/50 text-blue-600 border border-blue-100 dark:border-blue-900"
                                    : "bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 border border-indigo-100 dark:border-indigo-900"
                                }`}>
                                  {t.type}
                                </span>
                              </td>
                              <td className="p-3 font-bold text-slate-700 dark:text-slate-300">{t.department}</td>
                              <td className="p-3 font-mono font-bold text-slate-600 dark:text-slate-400">{t.planDate}</td>
                              <td className="p-3 text-slate-900 dark:text-slate-100 font-bold">{t.assignedEngineer}</td>
                              <td className="p-3 text-center">
                                {t.status === "COMPLETED" ? (
                                  <span className="inline-flex items-center gap-0.5 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 border border-emerald-100 dark:border-emerald-900 rounded-full px-1.5 py-0.5 text-[9px] font-bold">
                                    <CheckCircle2 size={10} />
                                    已核验
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-0.5 bg-amber-50 dark:bg-amber-950/50 text-amber-600 border border-amber-100 dark:border-amber-900 rounded-full px-1.5 py-0.5 text-[9px] font-bold animate-pulse">
                                    <AlertCircle size={10} />
                                    待巡检
                                  </span>
                                )}
                              </td>
                              <td className="p-3 text-center">
                                <div className="flex items-center justify-center gap-1.5">
                                  {t.status === "PENDING" ? (
                                    <button
                                      onClick={() => {
                                        setExecutingTaskId(t.id);
                                        setCompletionNotes("");
                                      }}
                                      className="px-2 py-1 bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-black rounded transition flex items-center gap-0.5 cursor-pointer shadow-sm shadow-emerald-600/10"
                                    >
                                      完成巡检
                                    </button>
                                  ) : (
                                    <span className="text-[10px] text-emerald-600 font-bold bg-emerald-50 dark:bg-emerald-900/10 px-2 py-1 rounded">
                                      核验完毕
                                    </span>
                                  )}
                                  <button
                                    onClick={() => handleDeleteTask(t.id)}
                                    className="p-1 text-slate-400 hover:text-red-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded transition cursor-pointer"
                                    title="删除该条巡检计划"
                                  >
                                    <Trash2 size={12} />
                                  </button>
                                </div>
                              </td>
                            </tr>

                            {/* Complete Task Mini-Form popup */}
                            {executingTaskId === t.id && (
                              <tr>
                                <td colSpan={8} className="p-3 bg-slate-50 dark:bg-slate-800/30 border-y border-slate-200 dark:border-slate-800">
                                  <div className="space-y-2.5 max-w-xl mx-auto">
                                    <div className="flex items-center justify-between">
                                      <span className="text-[10px] font-black text-indigo-950 dark:text-indigo-400 flex items-center gap-1">
                                        <ClipCheckIcon />
                                        输入【{t.deviceName}】实地巡检核实备注：
                                      </span>
                                      <button
                                        onClick={() => setExecutingTaskId(null)}
                                        className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-[10px] font-bold cursor-pointer"
                                      >
                                        取消
                                      </button>
                                    </div>
                                    <textarea
                                      rows={2}
                                      value={completionNotes}
                                      onChange={(e) => setCompletionNotes(e.target.value)}
                                      placeholder="选填。默认：巡检完成，电气安全和功能精度核对无误，符合医疗设备临床使用标准。"
                                      className="w-full p-2 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-lg text-[11px] focus:outline-none focus:ring-1 focus:ring-indigo-500 font-medium shadow-inner"
                                    />
                                    <div className="flex justify-end gap-2">
                                      <button
                                        onClick={() => setExecutingTaskId(null)}
                                        className="px-3 py-1 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 text-slate-600 dark:text-slate-400 text-[10px] font-bold rounded cursor-pointer"
                                      >
                                        取消
                                      </button>
                                      <button
                                        onClick={() => handleCompleteTask(t.id)}
                                        className="px-4 py-1 bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] font-black rounded cursor-pointer flex items-center gap-1 shadow-sm"
                                      >
                                        <Send size={10} />
                                        提交核验证明并归档
                                      </button>
                                    </div>
                                  </div>
                                </td>
                              </tr>
                            )}

                            {/* Completed Record Details Expand */}
                            {t.status === "COMPLETED" && t.notes && (
                              <tr className="bg-emerald-50/10 dark:bg-emerald-950/10 text-slate-400">
                                <td colSpan={8} className="p-2.5 px-6 border-b border-slate-100 dark:border-slate-800">
                                  <div className="flex items-start gap-2 text-[10px] leading-relaxed">
                                    <span className="text-emerald-600 font-extrabold shrink-0">维保纪要:</span>
                                    <p className="font-medium text-slate-600 dark:text-slate-400 text-justify">
                                      {t.notes} <span className="text-slate-400">({t.completedAt ? new Date(t.completedAt).toLocaleString("zh-CN") : ""})</span>
                                    </p>
                                  </div>
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function ClipCheckIcon() {
  return (
    <svg className="w-3.5 h-3.5 text-indigo-500 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
    </svg>
  );
}
