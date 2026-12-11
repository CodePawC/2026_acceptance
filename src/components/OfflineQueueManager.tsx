import React, { useState, useEffect } from "react";
import { X, RefreshCw, Trash2, Database, AlertCircle, Wifi, WifiOff, FileText, CheckCircle, ShieldAlert, Sparkles } from "lucide-react";
import { AcceptanceRecord } from "../types";

interface OfflineQueueManagerProps {
  isOpen: boolean;
  onClose: () => void;
  isOnline: boolean;
  isOfflineSimulated: boolean;
  onSyncTrigger: () => Promise<void>;
  onQueueUpdated: () => void;
}

export default function OfflineQueueManager({
  isOpen,
  onClose,
  isOnline,
  isOfflineSimulated,
  onSyncTrigger,
  onQueueUpdated,
}: OfflineQueueManagerProps) {
  const [offlineRecords, setOfflineRecords] = useState<AcceptanceRecord[]>([]);
  const [syncing, setSyncing] = useState(false);
  const [syncLogs, setSyncLogs] = useState<string[]>([]);
  const [selectedRecord, setSelectedRecord] = useState<AcceptanceRecord | null>(null);

  const loadOfflineRecords = () => {
    const offlineStr = localStorage.getItem("WULIAN_OFFLINE_RECORDS");
    if (offlineStr) {
      try {
        setOfflineRecords(JSON.parse(offlineStr));
      } catch (err) {
        console.error("Error parsing offline records:", err);
        setOfflineRecords([]);
      }
    } else {
      setOfflineRecords([]);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadOfflineRecords();
      setSyncLogs([]);
      setSelectedRecord(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSyncNow = async () => {
    if (offlineRecords.length === 0) return;
    setSyncing(true);
    setSyncLogs(["[系统] 正在启动离线数据手动同步任务...", `[系统] 当前待上传队列长度: ${offlineRecords.length} 条`]);

    const simActive = localStorage.getItem("WULIAN_OFFLINE_SIMULATION_ACTIVE") === "true";
    if (!navigator.onLine || simActive) {
      setSyncLogs((prev) => [
        ...prev,
        "❌ 失败：检测到当前系统仍处于断网或模拟断网状态！",
        "💡 请先切换为“系统在线”网络状态，再进行数据上传同步。",
      ]);
      setSyncing(false);
      return;
    }

    const successfulIds: string[] = [];
    let processed = 0;

    for (const record of offlineRecords) {
      processed++;
      setSyncLogs((prev) => [...prev, `[${processed}/${offlineRecords.length}] 正在同步: ${record.name} (${record.serialNumber})...`]);
      try {
        const { id, isOffline, ...cleanRecord } = record as any;

        const res = await fetch("/api/records", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(cleanRecord),
        });

        if (res.ok) {
          successfulIds.push(record.id);
          setSyncLogs((prev) => [...prev, `✅ 同步成功: ${record.name} 已安全存入系统。`]);
        } else {
          const errData = await res.json().catch(() => ({}));
          setSyncLogs((prev) => [...prev, `❌ 失败: ${errData.error || "服务器响应异常"}`]);
        }
      } catch (err) {
        setSyncLogs((prev) => [...prev, `❌ 网络故障: 无法连接服务器`]);
      }
    }

    if (successfulIds.length > 0) {
      const remaining = offlineRecords.filter((r) => !successfulIds.includes(r.id));
      if (remaining.length > 0) {
        localStorage.setItem("WULIAN_OFFLINE_RECORDS", JSON.stringify(remaining));
      } else {
        localStorage.removeItem("WULIAN_OFFLINE_RECORDS");
      }
      loadOfflineRecords();
      onQueueUpdated();
    }

    setSyncLogs((prev) => [
      ...prev,
      `✨ 离线数据同步阶段结束。成功同步: ${successfulIds.length} 条，失败/保留: ${offlineRecords.length - successfulIds.length} 条。`,
    ]);
    setSyncing(false);
  };

  const handleDeleteRecord = (id: string) => {
    if (!confirm("确定要丢弃/删除这条离线暂存的验收单吗？丢弃后将无法恢复。")) return;
    const remaining = offlineRecords.filter((r) => r.id !== id);
    if (remaining.length > 0) {
      localStorage.setItem("WULIAN_OFFLINE_RECORDS", JSON.stringify(remaining));
    } else {
      localStorage.removeItem("WULIAN_OFFLINE_RECORDS");
    }
    loadOfflineRecords();
    if (selectedRecord?.id === id) {
      setSelectedRecord(null);
    }
    onQueueUpdated();
  };

  const handleClearAll = () => {
    if (!confirm("⚠️ 警告：这将删除所有本地暂存且未同步的验收数据！确定全部清空吗？")) return;
    localStorage.removeItem("WULIAN_OFFLINE_RECORDS");
    loadOfflineRecords();
    setSelectedRecord(null);
    onQueueUpdated();
  };

  const isRealOnline = isOnline && !isOfflineSimulated;

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-[9999] overflow-y-auto flex flex-col font-sans">
      <div className="flex-1 max-w-4xl w-full mx-auto p-4 md:p-8 flex items-center justify-center">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-full rounded-2xl shadow-2xl flex flex-col overflow-hidden max-h-[85vh]">
          
          {/* Header */}
          <header className="px-6 py-4.5 bg-slate-50 dark:bg-slate-900/50 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 rounded-xl border border-amber-100 dark:border-amber-900">
                <Database size={18} />
              </div>
              <div>
                <h2 className="text-sm md:text-base font-black text-slate-950 dark:text-white tracking-wide">
                  地下室与手术室离线队列管理器
                </h2>
                <p className="text-[10px] md:text-xs text-slate-500 mt-0.5">
                  记录在无信号/屏蔽环境下创建的设备验收单，恢复网络信号后自动或手动进行HRP系统同步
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

          {/* Network Status Bar */}
          <div className="px-6 py-3 bg-slate-100/55 dark:bg-slate-800/40 border-b border-slate-200/60 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-500">当前网络连接状态：</span>
              {isRealOnline ? (
                <span className="inline-flex items-center gap-1 text-emerald-600 font-black">
                  <Wifi size={14} />
                  系统在线 (通信畅通)
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-amber-600 font-black animate-pulse">
                  <WifiOff size={14} />
                  离线模式 (地下室/手术室屏蔽区)
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <span className="text-[10px] text-slate-400">本地暂存数量：{offlineRecords.length} 条</span>
              {offlineRecords.length > 0 && (
                <button
                  onClick={handleClearAll}
                  disabled={syncing}
                  className="text-red-600 hover:text-red-700 font-bold text-[10px] px-2 py-0.5 border border-red-200 hover:bg-red-50 dark:hover:bg-red-950/20 dark:border-red-900/30 rounded transition cursor-pointer"
                >
                  清空本地暂存
                </button>
              )}
            </div>
          </div>

          {/* Content Layout */}
          <div className="flex-1 overflow-hidden flex flex-col md:flex-row">
            {/* Left Queue List */}
            <div className="w-full md:w-1/2 border-r border-slate-200 dark:border-slate-800 overflow-y-auto p-4 flex flex-col">
              <h3 className="text-xs font-black text-slate-800 dark:text-slate-200 mb-3 flex items-center gap-1.5 shrink-0">
                <span>📋 待同步验收队列</span>
                <span className="bg-amber-100 text-amber-800 text-[9px] px-1.5 py-0.2 rounded-full font-bold">
                  {offlineRecords.length}
                </span>
              </h3>

              {offlineRecords.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center py-16 text-center text-slate-400 space-y-2">
                  <CheckCircle size={32} className="text-emerald-500" />
                  <p className="text-xs font-bold text-slate-700 dark:text-slate-300">暂无离线待同步记录</p>
                  <p className="text-[10px] text-slate-400 max-w-xs leading-relaxed">
                    所有验收单已成功同步上传至医院HRP系统，没有在地下室或屏蔽手术室产生的暂存遗留。
                  </p>
                </div>
              ) : (
                <div className="flex-1 space-y-2.5 overflow-y-auto pr-1">
                  {offlineRecords.map((r) => (
                    <div
                      key={r.id}
                      onClick={() => setSelectedRecord(r)}
                      className={`p-3 rounded-xl border transition cursor-pointer flex items-start justify-between gap-3 ${
                        selectedRecord?.id === r.id
                          ? "border-amber-500 bg-amber-50/20 dark:bg-amber-950/10"
                          : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700"
                      }`}
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-extrabold text-xs text-slate-900 dark:text-slate-200 truncate">
                            {r.name}
                          </span>
                          <span className="text-[9px] font-mono text-slate-400 bg-slate-100 dark:bg-slate-800 px-1 py-0.2 rounded">
                            {r.serialNumber}
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-400">
                          型号：{r.model} | 科室：{r.combinedDevices}
                        </p>
                        <p className="text-[9px] text-slate-400 font-mono">
                          暂存时间：{new Date(r.timestamp || "").toLocaleString("zh-CN")}
                        </p>
                      </div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteRecord(r.id);
                        }}
                        disabled={syncing}
                        className="p-1 text-slate-400 hover:text-red-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded transition shrink-0 cursor-pointer"
                        title="删除/丢弃此条记录"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Right Sync Control & Logs */}
            <div className="w-full md:w-1/2 p-4 flex flex-col bg-slate-50/50 dark:bg-slate-900/30 overflow-y-auto">
              {/* Selected Record Detail Preview */}
              {selectedRecord ? (
                <div className="bg-white dark:bg-slate-900 rounded-xl p-4 border border-slate-200 dark:border-slate-800 space-y-3 mb-4 shrink-0 shadow-sm">
                  <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
                    <span className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1">
                      <FileText size={13} className="text-amber-500" />
                      暂存记录详情
                    </span>
                    <button
                      onClick={() => setSelectedRecord(null)}
                      className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-[10px] font-bold"
                    >
                      隐藏
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-[10px] text-slate-500">
                    <div>
                      <span className="block font-bold text-slate-400">品牌规格：</span>
                      <span className="font-semibold text-slate-800 dark:text-slate-300">{selectedRecord.brand} / {selectedRecord.model}</span>
                    </div>
                    <div>
                      <span className="block font-bold text-slate-400">序列号 (SN)：</span>
                      <span className="font-mono font-bold text-slate-800 dark:text-slate-300">{selectedRecord.serialNumber}</span>
                    </div>
                    <div>
                      <span className="block font-bold text-slate-400">安装科室：</span>
                      <span className="font-semibold text-slate-800 dark:text-slate-300">{selectedRecord.combinedDevices}</span>
                    </div>
                    <div>
                      <span className="block font-bold text-slate-400">验收结论：</span>
                      <span className={`font-bold ${selectedRecord.isFaulty ? "text-red-500" : "text-emerald-600"}`}>
                        {selectedRecord.isFaulty ? "异常阻断" : "合格放行"}
                      </span>
                    </div>
                    <div className="col-span-2">
                      <span className="block font-bold text-slate-400">电子签名状态：</span>
                      <span className="text-emerald-600 font-extrabold flex items-center gap-0.5 mt-0.5">
                        ✍️ 使用科室已手写签字验证归档
                      </span>
                    </div>
                  </div>
                </div>
              ) : null}

              {/* Action and Logs */}
              <div className="flex-1 flex flex-col min-h-[220px]">
                <h3 className="text-xs font-black text-slate-800 dark:text-slate-200 mb-2 shrink-0 flex items-center gap-1.5">
                  ⚡ 实时同步控制与传输控制台
                </h3>

                <div className="bg-slate-900 text-slate-200 font-mono text-[9px] p-3 rounded-xl flex-1 overflow-y-auto mb-4 border border-slate-800 shadow-inner space-y-1">
                  {syncLogs.length === 0 ? (
                    <div className="text-slate-500 h-full flex flex-col items-center justify-center text-center">
                      <p>📡 传输日志就绪...</p>
                      <p className="text-[8px] text-slate-600 mt-1">
                        点击下方“立即重试同步上传”按钮开始安全传输。
                      </p>
                    </div>
                  ) : (
                    syncLogs.map((log, i) => (
                      <div key={i} className="leading-relaxed break-all">
                        {log}
                      </div>
                    ))
                  )}
                </div>

                <div className="shrink-0 space-y-2">
                  <button
                    onClick={handleSyncNow}
                    disabled={offlineRecords.length === 0 || syncing}
                    className="w-full py-2.5 bg-amber-500 hover:bg-amber-600 disabled:bg-slate-100 disabled:text-slate-400 dark:disabled:bg-slate-800 dark:disabled:text-slate-600 text-white text-xs font-black rounded-xl shadow-lg border border-amber-400/20 cursor-pointer transition flex items-center justify-center gap-2"
                  >
                    {syncing ? (
                      <>
                        <RefreshCw size={13} className="animate-spin" />
                        正在同步上传本地暂存数据...
                      </>
                    ) : (
                      <>
                        <RefreshCw size={13} />
                        立即重试同步上传 ({offlineRecords.length})
                      </>
                    )}
                  </button>
                  <p className="text-[9px] text-slate-400 text-center">
                    注：系统默认在恢复连接时自动触发静默同步，您也可以通过此管理器进行手动优先同步。
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
