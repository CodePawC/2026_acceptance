import { useState, useEffect } from "react";
import {
  FileText,
  Shield,
  Activity,
  HeartPulse,
  Award,
  Sparkles,
  HelpCircle,
  Database,
  Loader2,
  Lock,
  Plus,
  Bell,
  Trash2,
  X,
  AlertTriangle,
  Check,
  CheckCheck,
  Clock,
  User
} from "lucide-react";
import confetti from "canvas-confetti";
import { AcceptanceRecord } from "./types";
import Dashboard from "./components/Dashboard";
import AcceptanceForm from "./components/AcceptanceForm";
import RecordDetail from "./components/RecordDetail";
import OfflineQueueManager from "./components/OfflineQueueManager";

export default function App() {
  const [records, setRecords] = useState<AcceptanceRecord[]>([]);
  const [selectedRecord, setSelectedRecord] = useState<AcceptanceRecord | null>(null);
  const [currentView, setCurrentView] = useState<"dashboard" | "new-acceptance" | "record-detail">("dashboard");
  const [loading, setLoading] = useState<boolean>(true);
  
  // Notification states
  const [notifications, setNotifications] = useState<any[]>([]);
  const [showNotifications, setShowNotifications] = useState<boolean>(false);
  const [toast, setToast] = useState<{ message: string; title: string; visible: boolean } | null>(null);
  const [lastNotificationCount, setLastNotificationCount] = useState<number>(0);

  // Network and offline simulation states
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);
  const [isOfflineSimulated, setIsOfflineSimulated] = useState<boolean>(
    localStorage.getItem("WULIAN_OFFLINE_SIMULATION_ACTIVE") === "true"
  );
  const [showOfflineManager, setShowOfflineManager] = useState<boolean>(false);

  const syncOfflineRecords = async () => {
    // Don't sync if simulated offline or browser reports offline
    const simActive = localStorage.getItem("WULIAN_OFFLINE_SIMULATION_ACTIVE") === "true";
    if (!navigator.onLine || simActive) return;

    const offlineRecordsStr = localStorage.getItem("WULIAN_OFFLINE_RECORDS");
    if (!offlineRecordsStr) return;

    const offlineRecords: AcceptanceRecord[] = JSON.parse(offlineRecordsStr);
    if (offlineRecords.length === 0) return;

    console.log(`Auto-syncing ${offlineRecords.length} offline records to the server...`);
    const successfulIds: string[] = [];

    for (const record of offlineRecords) {
      try {
        const { id, isOffline, ...cleanRecord } = record as any;

        const res = await fetch("/api/records", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(cleanRecord),
        });

        if (res.ok) {
          successfulIds.push(record.id);
        }
      } catch (err) {
        console.error(`Failed to sync offline record ${record.id}:`, err);
      }
    }

    if (successfulIds.length > 0) {
      const remaining = offlineRecords.filter((r) => !successfulIds.includes(r.id));
      if (remaining.length > 0) {
        localStorage.setItem("WULIAN_OFFLINE_RECORDS", JSON.stringify(remaining));
      } else {
        localStorage.removeItem("WULIAN_OFFLINE_RECORDS");
      }

      setToast({
        title: "🔄 离线数据同步完成",
        message: `系统自动向医院HRP系统同步并上传了 ${successfulIds.length} 条地下室/手术室离线验收记录！`,
        visible: true,
      });

      // Auto dismiss toast after 5 seconds
      setTimeout(() => {
        setToast(null);
      }, 5000);

      // Refresh records
      await fetchRecords();
      await fetchNotifications();
    }
  };

  const toggleOfflineSimulation = () => {
    const nextVal = !isOfflineSimulated;
    setIsOfflineSimulated(nextVal);
    localStorage.setItem("WULIAN_OFFLINE_SIMULATION_ACTIVE", String(nextVal));
    if (!nextVal) {
      // Restore online: try syncing immediately
      setTimeout(() => {
        syncOfflineRecords();
      }, 300);
    }
  };

  // Load records and notifications on mount & register network listeners
  useEffect(() => {
    fetchRecords();
    fetchNotifications();

    const handleOnline = () => {
      setIsOnline(true);
      syncOfflineRecords();
    };
    const handleOffline = () => {
      setIsOnline(false);
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    // Setup periodic polling for notifications
    const interval = setInterval(() => {
      fetchNotifications();
    }, 6000);

    // Check if there is an incoming QR-code deep link or routing action
    const params = new URLSearchParams(window.location.search);
    const viewRecordId = params.get("view-record");
    if (viewRecordId) {
      fetchSingleRecord(viewRecordId);
    }

    // Trigger initial sync on mount if online
    if (navigator.onLine && !isOfflineSimulated) {
      syncOfflineRecords();
    }

    return () => {
      clearInterval(interval);
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [isOfflineSimulated]);

  // Monitor notifications to trigger immediate toast on new urgent alerts
  useEffect(() => {
    if (notifications.length > 0 && notifications.length > lastNotificationCount) {
      const newest = notifications[0];
      if (!newest.read && newest.type === "error") {
        setToast({
          title: newest.title,
          message: newest.message.length > 60 ? newest.message.substring(0, 60) + "..." : newest.message,
          visible: true
        });
        // Auto dismiss toast after 6 seconds
        setTimeout(() => {
          setToast(prev => prev ? { ...prev, visible: false } : null);
        }, 6000);
      }
    }
    setLastNotificationCount(notifications.length);
  }, [notifications, lastNotificationCount]);

  const fetchRecords = async () => {
    setLoading(true);
    let serverRecords: AcceptanceRecord[] = [];
    try {
      const res = await fetch("/api/records");
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) {
          serverRecords = data;
        }
      }
    } catch (err) {
      console.error("Failed to fetch equipment records from backend:", err);
    }

    // Merge offline records
    const offlineRecordsStr = localStorage.getItem("WULIAN_OFFLINE_RECORDS");
    const offlineRecords: AcceptanceRecord[] = offlineRecordsStr ? JSON.parse(offlineRecordsStr) : [];

    setRecords([...offlineRecords, ...serverRecords]);
    setLoading(false);
  };

  const fetchNotifications = async () => {
    try {
      const res = await fetch("/api/notifications");
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) {
          setNotifications(data);
        }
      }
    } catch (err) {
      console.error("Failed to fetch notifications:", err);
    }
  };

  const handleMarkAsRead = async (id: string) => {
    try {
      const res = await fetch(`/api/notifications/${id}/read`, {
        method: "POST"
      });
      if (res.ok) {
        setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
      }
    } catch (err) {
      console.error("Failed to mark notification as read:", err);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      const res = await fetch("/api/notifications/read-all", {
        method: "POST"
      });
      if (res.ok) {
        setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      }
    } catch (err) {
      console.error("Failed to mark all as read:", err);
    }
  };

  const handleClearNotifications = async () => {
    try {
      const res = await fetch("/api/notifications", {
        method: "DELETE"
      });
      if (res.ok) {
        setNotifications([]);
      }
    } catch (err) {
      console.error("Failed to clear notifications:", err);
    }
  };

  const fetchSingleRecord = async (id: string) => {
    try {
      const res = await fetch(`/api/records/${id}`);
      if (res.ok) {
        const record = await res.json();
        setSelectedRecord(record);
        setCurrentView("record-detail");
      }
    } catch (err) {
      console.error("Error fetching individual record:", err);
    }
  };

  const handleCreateSuccess = (newRecord: AcceptanceRecord) => {
    // Confetti celebration for successful hospital asset digitization!
    confetti({
      particleCount: 150,
      spread: 70,
      origin: { y: 0.6 },
      colors: ["#6366f1", "#10b981", "#f59e0b", "#4f46e5"],
    });

    // Refresh records list and switch views
    setRecords((prev) => [newRecord, ...prev]);
    setSelectedRecord(newRecord);
    setCurrentView("record-detail");
    
    // Refresh notifications to capture any potential initial flags
    fetchNotifications();
  };

  const handleDeleteRecord = async (id: string) => {
    if (id.startsWith("OFFLINE-")) {
      const offlineRecordsStr = localStorage.getItem("WULIAN_OFFLINE_RECORDS");
      if (offlineRecordsStr) {
        const offlineRecords: AcceptanceRecord[] = JSON.parse(offlineRecordsStr);
        const filtered = offlineRecords.filter((r) => r.id !== id);
        localStorage.setItem("WULIAN_OFFLINE_RECORDS", JSON.stringify(filtered));
        setRecords((prev) => prev.filter((r) => r.id !== id));
        if (selectedRecord?.id === id) {
          setSelectedRecord(null);
          setCurrentView("dashboard");
        }
      }
      return;
    }

    try {
      const res = await fetch(`/api/records/${id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setRecords((prev) => prev.filter((r) => r.id !== id));
        if (selectedRecord?.id === id) {
          setSelectedRecord(null);
          setCurrentView("dashboard");
        }
      }
    } catch (err) {
      console.error("Failed to delete record:", err);
    }
  };

  const handleUpdateRecord = async (updatedRecord: AcceptanceRecord) => {
    if (updatedRecord.id.startsWith("OFFLINE-")) {
      const offlineRecordsStr = localStorage.getItem("WULIAN_OFFLINE_RECORDS");
      if (offlineRecordsStr) {
        const offlineRecords: AcceptanceRecord[] = JSON.parse(offlineRecordsStr);
        const index = offlineRecords.findIndex((r) => r.id === updatedRecord.id);
        if (index !== -1) {
          offlineRecords[index] = updatedRecord;
          localStorage.setItem("WULIAN_OFFLINE_RECORDS", JSON.stringify(offlineRecords));
          setRecords((prev) => prev.map((r) => (r.id === updatedRecord.id ? updatedRecord : r)));
          if (selectedRecord?.id === updatedRecord.id) {
            setSelectedRecord(updatedRecord);
          }
        }
      }
      return;
    }

    try {
      const res = await fetch(`/api/records/${updatedRecord.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(updatedRecord),
      });
      if (res.ok) {
        const data = await res.json();
        setRecords((prev) => prev.map((r) => (r.id === updatedRecord.id ? data : r)));
        if (selectedRecord?.id === updatedRecord.id) {
          setSelectedRecord(data);
        }
        // Force refresh notifications immediately
        await fetchNotifications();
      }
    } catch (err) {
      console.error("Failed to update record:", err);
    }
  };

  const offlineRecordsCount = records.filter(r => r.isOffline || r.id.startsWith("OFFLINE-")).length;

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 font-sans flex flex-col antialiased selection:bg-blue-600 selection:text-white">
      {/* Clean Minimalism Header Navigation Bar */}
      <header className="h-16 border-b border-slate-200 bg-white flex items-center justify-between px-4 sm:px-8 shrink-0 sticky top-0 z-50 print:hidden">
        <div
          className="flex items-center gap-4 cursor-pointer"
          onClick={() => {
            setCurrentView("dashboard");
            setSelectedRecord(null);
            window.history.replaceState({}, document.title, window.location.pathname);
          }}
        >
          <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center text-white font-bold shadow-md shadow-blue-100 group transition duration-300 hover:scale-105 hover:bg-slate-900">
            <HeartPulse size={20} className="text-white group-hover:rotate-12 transition" />
          </div>
          <div>
            <h1 className="text-sm sm:text-lg font-bold tracking-tight text-slate-900">
              五莲县人民医院 | 医疗设备智能化验收平台
            </h1>
            <p className="text-[10px] sm:text-xs text-slate-500 uppercase tracking-widest hidden sm:block font-medium">
              Intelligent Equipment Acceptance & Commissioning System
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 sm:gap-6">
          {/* Offline Queue Manager Button */}
          <div className="relative">
            <button
              onClick={() => setShowOfflineManager(true)}
              className={`p-2 rounded-full relative transition duration-150 cursor-pointer text-slate-500 hover:text-slate-800 hover:bg-slate-50 ${
                offlineRecordsCount > 0 ? "bg-amber-50 text-amber-600 hover:bg-amber-100" : ""
              }`}
              title="查看地下室/手术室断网离线暂存队列"
            >
              <Database size={20} className={offlineRecordsCount > 0 ? "animate-pulse" : ""} />
              {offlineRecordsCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-amber-500 text-white font-mono text-[8px] h-4.5 min-w-4.5 px-1 rounded-full flex items-center justify-center font-bold border border-white">
                  {offlineRecordsCount}
                </span>
              )}
            </button>
          </div>

          {/* Notification Bell Dropdown */}
          <div className="relative">
            <button
              onClick={() => setShowNotifications(!showNotifications)}
              className={`p-2 rounded-full relative transition duration-150 cursor-pointer ${
                showNotifications 
                  ? "bg-slate-100 text-slate-900" 
                  : "text-slate-500 hover:text-slate-800 hover:bg-slate-50"
              }`}
              title="查看科室负责人复核通知"
            >
              <Bell size={20} className={notifications.some(n => !n.read) ? "animate-pulse" : ""} />
              {notifications.some(n => !n.read) && (
                <span className="absolute top-1.5 right-1.5 w-4.5 h-4.5 bg-red-600 rounded-full flex items-center justify-center text-[9px] font-extrabold text-white">
                  {notifications.filter(n => !n.read).length}
                </span>
              )}
            </button>

            {showNotifications && (
              <div className="absolute right-0 mt-3 w-80 sm:w-96 bg-white border border-slate-200 rounded-xl shadow-2xl z-50 overflow-hidden divide-y divide-slate-100">
                <div className="p-3 bg-slate-50 flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <Bell size={14} className="text-blue-600" />
                    <span className="font-extrabold text-xs text-slate-800">通知与督办中心</span>
                    <span className="px-1.5 py-0.5 text-[10px] bg-red-50 text-red-600 rounded-full font-bold">
                      {notifications.filter(n => !n.read).length} 待办
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleMarkAllAsRead();
                      }}
                      className="text-[10px] text-blue-600 hover:text-blue-800 font-bold flex items-center gap-0.5 transition cursor-pointer"
                    >
                      <CheckCheck size={10} />
                      全部已读
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleClearNotifications();
                      }}
                      className="text-[10px] text-red-500 hover:text-red-700 font-bold flex items-center gap-0.5 transition cursor-pointer"
                    >
                      <Trash2 size={10} />
                      清空
                    </button>
                  </div>
                </div>

                <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                  {notifications.length > 0 ? (
                    notifications.map((n) => (
                      <div 
                        key={n.id}
                        className={`p-3.5 hover:bg-slate-50 transition cursor-pointer ${
                          !n.read ? "bg-red-50/5 border-l-2 border-l-red-500" : ""
                        }`}
                        onClick={() => {
                          handleMarkAsRead(n.id);
                          const r = records.find(record => record.id === n.recordId);
                          if (r) {
                            setSelectedRecord(r);
                            setCurrentView("record-detail");
                          }
                          setShowNotifications(false);
                        }}
                      >
                        <div className="flex gap-2.5">
                          <div className="w-7 h-7 rounded-full bg-red-50 flex items-center justify-center text-red-600 shrink-0 mt-0.5">
                            <AlertTriangle size={14} className={!n.read ? "animate-pulse" : ""} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-extrabold text-[11px] text-slate-900 truncate">
                                {n.title}
                              </span>
                              {!n.read && (
                                <span className="w-1.5 h-1.5 bg-red-600 rounded-full shrink-0"></span>
                              )}
                            </div>
                            <p className="text-[10px] text-slate-500 leading-relaxed mt-1 font-medium line-clamp-3">
                              {n.message}
                            </p>
                            <div className="flex items-center justify-between text-[9px] text-slate-400 mt-2 font-semibold">
                              <span className="flex items-center gap-0.5">
                                <User size={8} />
                                负责人: {n.responsiblePerson.split(" ")[0]}
                              </span>
                              <span className="flex items-center gap-0.5">
                                <Clock size={8} />
                                {new Date(n.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="py-12 px-4 text-center text-slate-400 flex flex-col items-center justify-center gap-2">
                      <Bell size={24} className="text-slate-300" />
                      <p className="text-[11px] font-bold text-slate-700">暂无紧急复核督办单</p>
                      <p className="text-[10px] text-slate-400 max-w-xs leading-relaxed font-medium">
                        当设备在验收过程中被标记为“验收异常”时，系统将自动通知各科室主任和设备科长进行联动紧急复核。
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="text-right text-xs flex flex-col items-end">
            <p className="font-bold text-slate-800">设备科 · 张建国</p>
            <div className="flex items-center gap-1.5 mt-0.5">
              {isOnline && !isOfflineSimulated ? (
                <>
                  <span className="text-[10px] text-emerald-600 flex items-center gap-1 font-semibold">
                    <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse"></span>
                    系统在线 (OCR 激活)
                  </span>
                  <button
                    onClick={toggleOfflineSimulation}
                    className="text-[9px] bg-slate-100 hover:bg-amber-50 text-slate-500 hover:text-amber-700 px-1.5 py-0.5 rounded border border-slate-200 hover:border-amber-200 transition cursor-pointer font-bold"
                    title="模拟验收人员进入地下室或手术室等断网无信号环境"
                  >
                    模拟断网
                  </button>
                </>
              ) : (
                <>
                  <span className="text-[10px] text-amber-600 flex items-center gap-1 font-bold animate-pulse">
                    <span className="w-1.5 h-1.5 bg-amber-500 rounded-full"></span>
                    地下室/手术室断网模式 (离线)
                  </span>
                  <button
                    onClick={toggleOfflineSimulation}
                    className="text-[9px] bg-amber-600 hover:bg-emerald-600 text-white px-1.5 py-0.5 rounded shadow-sm hover:shadow-emerald-100 transition cursor-pointer font-bold animate-bounce"
                    title="恢复网络连接并自动上传同步本地暂存数据"
                  >
                    恢复并同步
                  </button>
                </>
              )}
            </div>
          </div>
          <div className="w-9 h-9 bg-slate-100 rounded-full border border-slate-200 flex items-center justify-center text-slate-500 font-mono text-[10px] font-bold">
            WL
          </div>
        </div>
      </header>

      {/* Main Content Stage Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-32 space-y-3">
            <Loader2 className="animate-spin text-blue-600" size={32} />
            <p className="text-xs text-slate-500 font-medium">正在读取五莲县人民医院数字化设备验收档案库...</p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* 1. Dashboard View */}
            {currentView === "dashboard" && (
              <Dashboard
                records={records}
                onSelectRecord={(record) => {
                  setSelectedRecord(record);
                  setCurrentView("record-detail");
                }}
                onNewAcceptance={() => setCurrentView("new-acceptance")}
                onDeleteRecord={handleDeleteRecord}
                onUpdateRecord={handleUpdateRecord}
              />
            )}

            {/* 2. Acceptance Form View */}
            {currentView === "new-acceptance" && (
              <AcceptanceForm
                onSuccess={handleCreateSuccess}
                onCancel={() => {
                  setCurrentView("dashboard");
                  setSelectedRecord(null);
                }}
              />
            )}

            {/* 3. Record Detail View */}
            {currentView === "record-detail" && selectedRecord && (
              <RecordDetail
                record={selectedRecord}
                onBack={() => {
                  setCurrentView("dashboard");
                  setSelectedRecord(null);
                  window.history.replaceState({}, document.title, window.location.pathname);
                }}
              />
            )}
          </div>
        )}
      </main>

      {/* Footer Banner */}
      <footer className="bg-slate-50 border-t border-slate-200 py-6 mt-12 print:hidden text-center text-[10px] sm:text-xs text-slate-500 space-y-1 select-none">
        <p className="font-bold text-slate-700">
          五莲县人民医院 · 设备科及医学资产全生命周期智慧管控平台
        </p>
        <p className="font-medium text-slate-400">
          符合国家三级医院评审及医院审计合规指南。支持铭牌一秒识别、注册证一键校验、纸质档案100%覆盖。
        </p>
        <div className="text-[10px] text-slate-400 pt-2 border-t border-slate-200/50 max-w-md mx-auto">
          数据同步：最后同步于 1 分钟前 | 连接状态：极佳 | © 2026 WLPH
        </div>
      </footer>

      {/* Real-time Urgent Review Toast Notification */}
      {toast && toast.visible && (
        <div className="fixed bottom-6 right-6 z-50 max-w-sm w-full bg-slate-900 border border-slate-800 shadow-2xl rounded-xl p-4 text-white flex gap-3 animate-bounce">
          <div className="w-10 h-10 rounded-lg bg-red-600/20 text-red-500 flex items-center justify-center shrink-0">
            <AlertTriangle size={20} className="animate-pulse" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between">
              <span className="font-bold text-xs text-red-400">🚨 触发紧急复核通知</span>
              <button 
                onClick={() => setToast(prev => prev ? { ...prev, visible: false } : null)}
                className="text-slate-400 hover:text-white transition cursor-pointer"
              >
                <X size={14} />
              </button>
            </div>
            <h4 className="font-extrabold text-xs text-slate-100 mt-1 truncate">{toast.title}</h4>
            <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">{toast.message}</p>
            <button
              onClick={() => {
                setToast(prev => prev ? { ...prev, visible: false } : null);
                setShowNotifications(true);
              }}
              className="mt-2 text-[10px] font-bold text-blue-400 hover:text-blue-300 transition flex items-center gap-0.5"
            >
              点击查看完整派发单 &rarr;
            </button>
          </div>
        </div>
      )}

      {showOfflineManager && (
        <OfflineQueueManager
          isOpen={showOfflineManager}
          onClose={() => setShowOfflineManager(false)}
          isOnline={isOnline}
          isOfflineSimulated={isOfflineSimulated}
          onSyncTrigger={syncOfflineRecords}
          onQueueUpdated={() => {
            fetchRecords();
            fetchNotifications();
          }}
        />
      )}
    </div>
  );
}
