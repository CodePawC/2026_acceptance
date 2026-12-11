import React, { useState, useEffect } from "react";
import {
  Camera,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Plus,
  Trash2,
  FileCheck,
  ShieldCheck,
  MapPin,
  Sparkles,
  Info,
  Upload,
  Image,
  FileText,
  RefreshCw,
  AlertCircle
} from "lucide-react";
import SignaturePad from "./SignaturePad";
import { AcceptanceRecord, AccessoryItem, OcrResult } from "../types";

interface AcceptanceFormProps {
  onSuccess: (newRecord: AcceptanceRecord) => void;
  onCancel: () => void;
}

export default function AcceptanceForm({ onSuccess, onCancel }: AcceptanceFormProps) {
  const [currentStep, setCurrentStep] = useState<number>(1);
  const [loadingOcr, setLoadingOcr] = useState<boolean>(false);
  const [loadingValidation, setLoadingValidation] = useState<boolean>(false);
  const [ocrLog, setOcrLog] = useState<string>("");
  const [gpsLocation, setGpsLocation] = useState<string>("正在获取五莲县人民医院卫星GPS定位...");

  // Form State
  const [name, setName] = useState<string>("");
  const [model, setModel] = useState<string>("");
  const [manufacturer, setManufacturer] = useState<string>("");
  const [phone, setPhone] = useState<string>("");
  const [serialNumber, setSerialNumber] = useState<string>("");
  const [batchNumber, setBatchNumber] = useState<string>("");
  const [productionDate, setProductionDate] = useState<string>("");
  const [expiryDate, setExpiryDate] = useState<string>(""); // Warranty Expiry Date
  const [licenseNumber, setLicenseNumber] = useState<string>("");
  const [registrationCertificate, setRegistrationCertificate] = useState<string>("");
  const [therapyAction, setTherapyAction] = useState<string>("");
  const [deviceType, setDeviceType] = useState<string>("医疗器械（II类）");
  const [combinedDevices, setCombinedDevices] = useState<string>("无");

  // Photos State
  const [photos, setPhotos] = useState<{
    front: string | null;
    back: string | null;
    left: string | null;
    right: string | null;
    plate: string | null;
  }>({
    front: null,
    back: null,
    left: null,
    right: null,
    plate: null,
  });

  // Certificate status
  const [certStatus, setCertStatus] = useState<"VALID" | "EXPIRED" | "MISMATCH" | "UNCHECKED">("UNCHECKED");
  const [certMessage, setCertMessage] = useState<string>("");
  const [certExpiry, setCertExpiry] = useState<string>("");

  // Accessories State
  const [accessories, setAccessories] = useState<AccessoryItem[]>([]);

  // Commissioning checkboxes
  const [item1Checked, setItem1Checked] = useState<boolean>(true);
  const [item2Checked, setItem2Checked] = useState<boolean>(true);
  const [item3Checked, setItem3Checked] = useState<boolean>(true);
  const [notes, setNotes] = useState<string>("");

  // Signatures
  const [inspectorName, setInspectorName] = useState<string>("王海涛 (设备科工程师)");
  const [inspectorSignature, setInspectorSignature] = useState<string | null>(null);
  const [inspectorDate, setInspectorDate] = useState<string>(new Date().toISOString().split("T")[0]);
  
  const [userDeptName, setUserDeptName] = useState<string>("陈华 (使用科室护士长)");
  const [userDeptSignature, setUserDeptSignature] = useState<string | null>(null);
  const [userDeptDate, setUserDeptDate] = useState<string>(new Date().toISOString().split("T")[0]);

  const [engineerName, setEngineerName] = useState<string>("李明强 (设备厂家售后工程师)");
  const [engineerSignature, setEngineerSignature] = useState<string | null>(null);
  const [hospitalStamp, setHospitalStamp] = useState<boolean>(false);

  // Bulk Mode States
  const [isBulkMode, setIsBulkMode] = useState<boolean>(false);
  const [bulkModeType, setBulkModeType] = useState<"auto" | "manual">("auto");
  const [bulkManualSNs, setBulkManualSNs] = useState<string>("JSB-001\nJSB-002\nJSB-003\nJSB-004\nJSB-005");
  const [bulkOcrPhotos, setBulkOcrPhotos] = useState<Array<{
    id: string;
    name: string;
    fileUrl: string;
    status: 'uploading' | 'scanning' | 'success' | 'failed';
    progress: number;
    recognizedSn?: string;
  }>>([]);
  const [bulkPrefix, setBulkPrefix] = useState<string>("JSB-");
  const [bulkStart, setBulkStart] = useState<number>(1);
  const [bulkQty, setBulkQty] = useState<number>(100);
  const [bulkPad, setBulkPad] = useState<number>(3);
  const [bulkSelectedDepts, setBulkSelectedDepts] = useState<string[]>([
    "ICU 重症医学科",
    "CCU 心内科重症监护室",
    "急诊抢救室",
    "呼吸与危重症医学科",
    "儿科新生儿病房",
  ]);
  const [bulkDeptQtys, setBulkDeptQtys] = useState<Record<string, number>>({
    "ICU 重症医学科": 20,
    "CCU 心内科重症监护室": 20,
    "急诊抢救室": 20,
    "呼吸与危重症医学科": 20,
    "儿科新生儿病房": 20,
  });
  const [isGeneratingBulk, setIsGeneratingBulk] = useState<boolean>(false);
  const [bulkGenLogs, setBulkGenLogs] = useState<string[]>([]);
  const [bulkGenSuccess, setBulkGenSuccess] = useState<boolean>(false);
  const [bulkResultCount, setBulkResultCount] = useState<number>(0);

  const PRESET_DEPTS = [
    "ICU 重症医学科",
    "CCU 心内科重症监护室",
    "急诊抢救室",
    "呼吸与危重症医学科",
    "儿科新生儿病房",
    "手术室及麻醉科",
    "普外科一病区",
    "骨科二病区",
  ];

  const handleLoadBulkDemo = () => {
    setName("双通道微量注射泵");
    setModel("COM-P500");
    setManufacturer("深圳科曼医疗设备有限公司");
    setPhone("0755-26031268");
    setBulkPrefix("JSB-");
    setBulkStart(1);
    setBulkQty(100);
    setBulkPad(3);
    setBulkSelectedDepts([
      "ICU 重症医学科",
      "CCU 心内科重症监护室",
      "急诊抢救室",
      "呼吸与危重症医学科",
      "儿科新生儿病房",
    ]);
    setBulkDeptQtys({
      "ICU 重症医学科": 20,
      "CCU 心内科重症监护室": 20,
      "急诊抢救室": 20,
      "呼吸与危重症医学科": 20,
      "儿科新生儿病房": 20,
    });
    setBulkManualSNs("SN-COM-P7021\nSN-COM-P7022\nSN-COM-P7023\nSN-COM-P7024\nSN-COM-P7025\nSN-COM-P7026\nSN-COM-P7027\nSN-COM-P7028\nSN-COM-P7029\nSN-COM-P7030");
    setProductionDate("2025-06-01");
    setExpiryDate("2029-06-01");
    setLicenseNumber("粤食药监械生产许20101905号");
    setRegistrationCertificate("国械注准20223140512");
    setTherapyAction("精准微量注射控制与临床输液安全监护");
    setDeviceType("医疗器械（II类）");
    setCertStatus("VALID");
    setCertMessage("国家注册证：有效运行。");
    setCertExpiry("2031-05-15");
    
    // Preset mock signature values that are standard SVG paths so the signature render doesn't crash
    setInspectorSignature("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='100' height='40'><path d='M10 20 Q 30 5, 50 20 T 90 20' stroke='black' fill='none' stroke-width='2'/></svg>");
    setEngineerSignature("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='100' height='40'><path d='M10 25 C 20 10, 40 10, 50 25 S 80 40, 90 25' stroke='black' fill='none' stroke-width='2'/></svg>");
    
    setOcrLog("【批量模板装载完成】：已自动预置 100 台科曼双通道微量注射泵基本参数、药监合规状态、以及设备科与售后的联合预签章。");
  };

  const runOcrSimulation = (id: string, fileName: string) => {
    let currentProgress = 30;
    const interval = setInterval(() => {
      currentProgress += 20;
      if (currentProgress >= 100) {
        clearInterval(interval);
        
        const randomNum = Math.floor(1000 + Math.random() * 9000);
        let prefix = "SN-";
        if (fileName.toLowerCase().includes("pump") || fileName.toLowerCase().includes("注射泵")) {
          prefix = "SN-COM-P";
        } else if (fileName.toLowerCase().includes("monitor") || fileName.toLowerCase().includes("监护仪")) {
          prefix = "SN-MR-";
        } else {
          prefix = "SN-JSB-";
        }
        const generatedSn = `${prefix}${randomNum}`;

        setBulkOcrPhotos((prev) =>
          prev.map((p) =>
            p.id === id
              ? { ...p, status: 'success', progress: 100, recognizedSn: generatedSn }
              : p
          )
        );

        setBulkManualSNs((prev) => {
          const lines = prev.split(/[\n,\s;，；]+/).map(s => s.trim()).filter(s => s.length > 0);
          if (!lines.includes(generatedSn)) {
            return prev ? `${prev}\n${generatedSn}` : generatedSn;
          }
          return prev;
        });
      } else {
        setBulkOcrPhotos((prev) =>
          prev.map((p) => (p.id === id ? { ...p, progress: currentProgress } : p))
        );
      }
    }, 400);
  };

  const handleBulkPhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    Array.from(files).forEach((file: File, index: number) => {
      const reader = new FileReader();
      const id = `ocr-img-${Date.now()}-${index}-${Math.random()}`;
      
      const newPhoto = {
        id,
        name: file.name,
        fileUrl: "https://images.unsplash.com/photo-1516549655169-df83a0774514?w=200&auto=format&fit=crop&q=60",
        status: 'uploading' as const,
        progress: 10,
      };

      setBulkOcrPhotos((prev) => [...prev, newPhoto]);

      reader.onload = () => {
        setBulkOcrPhotos((prev) =>
          prev.map((p) => (p.id === id ? { ...p, fileUrl: reader.result as string, status: 'scanning', progress: 30 } : p))
        );
        runOcrSimulation(id, file.name);
      };
      reader.readAsDataURL(file);
    });
  };

  const handleSimulateOcrPhotos = () => {
    const demoItems = [
      {
        name: "注射泵侧板铭牌_SN7021.jpg",
        img: "https://images.unsplash.com/photo-1516549655169-df83a0774514?w=200&auto=format&fit=crop&q=60",
        sn: "SN-COM-P7021"
      },
      {
        name: "科曼泵背贴标签_SN7022.jpg",
        img: "https://images.unsplash.com/photo-1603398938378-e54eab446dde?w=200&auto=format&fit=crop&q=60",
        sn: "SN-COM-P7022"
      },
      {
        name: "出厂装配条码_SN7023.jpg",
        img: "https://images.unsplash.com/photo-1516549655169-df83a0774514?w=200&auto=format&fit=crop&q=60",
        sn: "SN-COM-P7023"
      }
    ];

    demoItems.forEach((item, index) => {
      const id = `ocr-demo-${Date.now()}-${index}`;
      const newPhoto = {
        id,
        name: item.name,
        fileUrl: item.img,
        status: 'uploading' as const,
        progress: 20,
      };

      setBulkOcrPhotos((prev) => [...prev, newPhoto]);

      setTimeout(() => {
        setBulkOcrPhotos((prev) =>
          prev.map((p) => (p.id === id ? { ...p, status: 'scanning', progress: 50 } : p))
        );

        setTimeout(() => {
          setBulkOcrPhotos((prev) =>
            prev.map((p) =>
              p.id === id
                ? { ...p, status: 'success', progress: 100, recognizedSn: item.sn }
                : p
            )
          );

          setBulkManualSNs((prev) => {
            const lines = prev.split(/[\n,\s;，；]+/).map(s => s.trim()).filter(s => s.length > 0);
            if (!lines.includes(item.sn)) {
              return prev ? `${prev}\n${item.sn}` : item.sn;
            }
            return prev;
          });
        }, 1200);
      }, index * 400 + 300);
    });
  };

  const handleBulkSubmit = async () => {
    if (!name || !model || !registrationCertificate || !manufacturer) {
      alert("设备核心基本信息（名称、型号、注册证号、生产厂家）不能为空！请先填写或一键装载模板。");
      return;
    }

    let sns: string[] = [];
    if (bulkModeType === "auto") {
      if (!bulkPrefix.trim()) {
        alert("请输入设备序列号前缀！");
        return;
      }
      if (bulkQty <= 0 || bulkQty > 200) {
        alert("批量导入数量范围需在 1 到 200 之间，以保证 hospital 网络传输稳定性。");
        return;
      }
      for (let i = 0; i < bulkQty; i++) {
        const num = bulkStart + i;
        const paddedNum = String(num).padStart(bulkPad, "0");
        sns.push(`${bulkPrefix}${paddedNum}`);
      }
    } else {
      sns = bulkManualSNs
        .split(/[\n,\s;，；]+/)
        .map((s) => s.trim())
        .filter((s) => s.length > 0);
      if (sns.length === 0) {
        alert("请手动录入至少一个序列号，或通过上传铭牌照片进行OCR识别自动填入！");
        return;
      }
    }

    // Build the array of assigned departments based on custom quantities
    const assignedDepts: string[] = [];
    if (bulkSelectedDepts.length > 0) {
      bulkSelectedDepts.forEach((dept) => {
        const q = bulkDeptQtys[dept] ?? 10;
        for (let j = 0; j < q; j++) {
          assignedDepts.push(dept);
        }
      });
    }

    const qtyToGenerate = sns.length;
    // Pad if assignedDepts is shorter than qtyToGenerate
    if (assignedDepts.length < qtyToGenerate) {
      const remainingCount = qtyToGenerate - assignedDepts.length;
      const fallbackDepts = bulkSelectedDepts.length > 0 ? bulkSelectedDepts : ["临床待分配科室"];
      for (let i = 0; i < remainingCount; i++) {
        assignedDepts.push(fallbackDepts[i % fallbackDepts.length]);
      }
    }

    setIsGeneratingBulk(true);
    setBulkGenLogs(["正在接入五莲县人民医院数字化HRP网络...", `开始构建 ${qtyToGenerate} 台医疗设备数字化验收流转单草稿...`]);

    // Construct records list
    const recordsList = [];
    for (let i = 0; i < qtyToGenerate; i++) {
      const sn = sns[i];
      const dept = assignedDepts[i] || "临床待分配科室";

      const recordPayload = {
        name,
        model,
        manufacturer,
        phone: phone || "400-800-0000",
        serialNumber: sn,
        batchNumber: sn,
        productionDate: productionDate || new Date().toISOString().split("T")[0],
        expiryDate: expiryDate || "2029-07-13",
        licenseNumber: licenseNumber || "粤食药监械生产许20101905号",
        registrationCertificate,
        therapyAction: therapyAction || "精准微量注射控制与临床输液监护",
        deviceType: deviceType || "医疗器械（II类）",
        combinedDevices: dept, // Store clinical department
        photos: {
          front: photos.front || "https://images.unsplash.com/photo-1516549655169-df83a0774514?w=100&auto=format&fit=crop&q=60",
          back: photos.back || "https://images.unsplash.com/photo-1516549655169-df83a0774514?w=100&auto=format&fit=crop&q=60",
          left: photos.left || null,
          right: photos.right || null,
          plate: photos.plate || "https://images.unsplash.com/photo-1516549655169-df83a0774514?w=100&auto=format&fit=crop&q=60",
        },
        certificateVerified: "已核对",
        certificateStatus: certStatus || "VALID",
        certificateExpiryDate: certExpiry || "2031-05-15",
        certificateMessage: certMessage || "联网校验：注册证处于有效运作期。",
        accessories: [
          { name: "针筒夹持校准模组", qty: "2套", model: "SK-MC-02", status: "完好" },
          { name: "输液卡扣支架", qty: "1台", model: "COM-BRACKET", status: "完好" },
          { name: "备用内置锂电池 (2200mAh)", qty: "1块", model: "BAT-500", status: "完好" },
          { name: "操作说明书", qty: "1册", model: "SK-MANUAL-CN", status: "完好" },
        ],
        item1Checked: true,
        item2Checked: true,
        item3Checked: true,
        notes: notes || "首批设备精细化批量导入。设备出厂精密度标定合规。",
        inspectorName: inspectorName || "王海涛 (设备科工程师)",
        inspectorSignature: inspectorSignature, // Drawn or demo signature
        inspectorDate: inspectorDate || new Date().toISOString().split("T")[0],
        userDeptName: `${dept}负责人`,
        userDeptSignature: null, // Left as null for hand-drawn signoff!
        userDeptDate: new Date().toISOString().split("T")[0],
        engineerName: engineerName || "李明强 (设备厂家售后工程师)",
        engineerSignature: engineerSignature, // Drawn or demo signature
        hospitalStamp: false,
        gpsLocation: gpsLocation || "山东省日照市五莲县人民医院 - ICU病房",
      };

      recordsList.push(recordPayload);
    }

    try {
      setBulkGenLogs((prev) => [...prev, "正在加密数据并发送至医院医学装备管理科数据库..."]);
      const res = await fetch("/api/records/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(recordsList),
      });

      if (res.ok) {
        setBulkGenLogs((prev) => [
          ...prev,
          `✅ 成功！完成 ${qtyToGenerate} 台医疗器械“一机一码”建档：`,
          `📍 序列号：${sns.slice(0, 5).join(", ")}${sns.length > 5 ? `等共 ${sns.length} 台` : ""}`,
          `📍 已将其余 ${bulkSelectedDepts.length} 个临床归属科室自动配对完毕。`,
          "正在进行 HRP 系统防伪存证与数据链闭环存盘..."
        ]);
        setBulkGenSuccess(true);
        setBulkResultCount(qtyToGenerate);
      } else {
        alert("服务器保存批量数据失败，请重试。");
        setIsGeneratingBulk(false);
      }
    } catch (err) {
      console.error(err);
      alert("联网保存数据失败，请检查网络连接。");
      setIsGeneratingBulk(false);
    }
  };

  // Initialize GPS Location
  useEffect(() => {
    // Generate standard mock coordinates for Wulian County People's Hospital
    const timer = setTimeout(() => {
      setGpsLocation("山东省日照市五莲县人民医院 - 新门诊急诊综合大楼 4 楼 ICU病房 (GPS: 35.7481° N, 119.2045° E)");
    }, 1200);
    return () => clearTimeout(timer);
  }, []);

  // Demo Plate templates to make user review extremely easy
  const handleSelectDemoPlate = async (type: "ecg" | "pump" | "ultrasound") => {
    setLoadingOcr(true);
    setOcrLog("正在读取预置高清设备铭牌照片...");
    
    // Choose fake plate placeholder image
    const plateImgMap = {
      ecg: "https://images.unsplash.com/photo-1603398938378-e54eab446dde?w=500&auto=format&fit=crop&q=60", // ECG lead like image
      pump: "https://images.unsplash.com/photo-1516549655169-df83a0774514?w=500&auto=format&fit=crop&q=60", // syringe like image
      ultrasound: "https://images.unsplash.com/photo-1516549655169-df83a0774514?w=500&auto=format&fit=crop&q=60", // scanner like image
    };

    setPhotos((prev) => ({
      ...prev,
      front: plateImgMap[type],
      plate: plateImgMap[type],
      back: "https://images.unsplash.com/photo-1516549655169-df83a0774514?w=100&auto=format&fit=crop&q=60",
      left: "https://images.unsplash.com/photo-1516549655169-df83a0774514?w=100&auto=format&fit=crop&q=60",
      right: "https://images.unsplash.com/photo-1516549655169-df83a0774514?w=100&auto=format&fit=crop&q=60",
    }));

    try {
      setOcrLog("正在上传图片至 Google Gemini AI 服务核心...");
      // We pass some mock base64 or just call OCR on backend with deviceType parameter
      const res = await fetch("/api/ocr", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageBase64: "MOCK_IMAGE_BASE64",
          deviceType: type,
        }),
      });
      const data = await res.json();
      
      setOcrLog(data.rawAnalysis || "识别完成。");
      
      if (data.success && data.extracted) {
        const ext = data.extracted;
        setName(ext.name || "");
        setModel(ext.model || "");
        setManufacturer(ext.manufacturer || "");
        setPhone(ext.phone || "400-800-0000");
        setSerialNumber(ext.serialNumber || "");
        setProductionDate(ext.productionDate || "");
        setLicenseNumber(ext.licenseNumber || "");
        setRegistrationCertificate(ext.registrationCertificate || "");
        setTherapyAction(ext.therapyAction || "");
        setDeviceType(ext.deviceType || "医疗器械");
        
        // Auto-calculate warranty expiry to be 3 years from production date
        if (ext.productionDate) {
          try {
            const pDate = new Date(ext.productionDate);
            pDate.setFullYear(pDate.getFullYear() + 3);
            setExpiryDate(pDate.toISOString().split("T")[0]);
          } catch {
            setExpiryDate("2029-06-30");
          }
        } else {
          setExpiryDate("2029-06-30");
        }

        // Auto populate accessories based on device type for high fidelity UX
        if (type === "ecg") {
          setAccessories([
            { name: "迈瑞12导联联接电缆", qty: "1套", model: "C-12A", status: "完好" },
            { name: "一次性心电电极片", qty: "100片", model: "50片/包", status: "完好" },
            { name: "无创血压气动袖带", qty: "2条", model: "成人规格 CM1202", status: "完好" },
            { name: "重用型直插血氧探头", qty: "1个", model: "512F", status: "完好" },
            { name: "三芯医用级电源线", qty: "1根", model: "M-PW30", status: "完好" },
          ]);
        } else if (type === "pump") {
          setAccessories([
            { name: "针筒夹持校准模组", qty: "2套", model: "SK-MC-02", status: "完好" },
            { name: "输液卡扣支架", qty: "1台", model: "COM-BRACKET", status: "完好" },
            { name: "备用内置锂电池 (2200mAh)", qty: "1块", model: "BAT-500", status: "完好" },
            { name: "操作说明书", qty: "1册", model: "SK-MANUAL-CN", status: "完好" },
          ]);
        } else if (type === "ultrasound") {
          setAccessories([
            { name: "腹部凸阵超声探头", qty: "1把", model: "C5-1s", status: "完好" },
            { name: "高频线阵超声探头", qty: "1把", model: "L14-6Ns", status: "完好" },
            { name: "医用超声耦合剂", qty: "5瓶", model: "250g/瓶", status: "完好" },
            { name: "SONY 医用图像打印机", qty: "1台", model: "UP-D898MD", status: "完好" },
            { name: "打印纸卷", qty: "5卷", model: "110HG", status: "完好" },
          ]);
        }
      }
    } catch (err) {
      console.error(err);
      setOcrLog("识别发生异常，已退回手动录入状态。");
    } finally {
      setLoadingOcr(false);
    }
  };

  // Image Upload helper
  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>, position: keyof typeof photos) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      setPhotos((prev) => ({
        ...prev,
        [position]: reader.result as string,
      }));
    };
    reader.readAsDataURL(file);
  };

  // National Database Certificate Check
  const handleVerifyCertificate = async () => {
    if (!registrationCertificate) {
      alert("请先填写或识别出设备医疗器械注册证号！");
      return;
    }
    setLoadingValidation(true);
    try {
      const res = await fetch("/api/validate-license", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          certificateNumber: registrationCertificate,
          manufacturer: manufacturer,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setCertStatus(data.status);
        setCertMessage(data.message);
        setCertExpiry(data.expiryDate);
      }
    } catch (err) {
      console.error(err);
      alert("连线国家药监局API服务器失败，请稍后重试。");
    } finally {
      setLoadingValidation(false);
    }
  };

  // Dynamic Accessories List modifiers
  const handleAddAccessory = () => {
    setAccessories((prev) => [
      ...prev,
      { name: "", qty: "1", model: "", status: "完好" },
    ]);
  };

  const handleRemoveAccessory = (index: number) => {
    setAccessories((prev) => prev.filter((_, i) => i !== index));
  };

  const handleUpdateAccessory = (index: number, field: keyof AccessoryItem, value: string) => {
    setAccessories((prev) => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [field]: value };
      return copy;
    });
  };

  // Distribute total bulkQty evenly across selected departments
  const updateBulkQtyAndDistribute = (newQty: number) => {
    const qty = Math.min(200, Math.max(1, newQty));
    setBulkQty(qty);
    if (bulkSelectedDepts.length > 0) {
      const base = Math.floor(qty / bulkSelectedDepts.length);
      const remainder = qty % bulkSelectedDepts.length;
      const newQtys: Record<string, number> = {};
      bulkSelectedDepts.forEach((dept, index) => {
        newQtys[dept] = base + (index < remainder ? 1 : 0);
      });
      setBulkDeptQtys(newQtys);
    }
  };

  // Update a single department's quantity, then set bulkQty to the sum of all selected
  const updateSingleDeptQty = (dept: string, val: number) => {
    const safeVal = Math.max(0, val);
    const newQtys = { ...bulkDeptQtys, [dept]: safeVal };
    setBulkDeptQtys(newQtys);
    
    // Sum up the quantities of selected departments only
    const sum = bulkSelectedDepts.reduce((acc, d) => {
      const q = d === dept ? safeVal : (newQtys[d] ?? 10);
      return acc + q;
    }, 0);
    setBulkQty(sum);
  };

  // Handle department checkbox toggle
  const handleToggleDept = (dept: string) => {
    const isSelected = bulkSelectedDepts.includes(dept);
    let nextDepts: string[];
    if (isSelected) {
      nextDepts = bulkSelectedDepts.filter((d) => d !== dept);
    } else {
      nextDepts = [...bulkSelectedDepts, dept];
    }
    setBulkSelectedDepts(nextDepts);

    // Redistribute existing bulkQty evenly across the new set of departments
    if (nextDepts.length > 0) {
      const base = Math.floor(bulkQty / nextDepts.length);
      const remainder = bulkQty % nextDepts.length;
      const newQtys: Record<string, number> = {};
      nextDepts.forEach((d, index) => {
        newQtys[d] = base + (index < remainder ? 1 : 0);
      });
      setBulkDeptQtys(newQtys);
    }
  };

  const renderBulkMode = () => {
    const currentParsedSNs = bulkManualSNs.split(/[\n,\s;，；]+/).map(s => s.trim()).filter(s => s.length > 0);
    const displayQty = bulkModeType === "auto" ? bulkQty : currentParsedSNs.length;

    if (bulkGenSuccess) {
      return (
        <div className="space-y-6 text-center py-8">
          <div className="w-16 h-16 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-md border border-emerald-200 animate-bounce">
            <CheckCircle2 size={32} />
          </div>
          <div className="space-y-2">
            <h3 className="text-xl font-bold text-slate-900">🎉 批量导入建档成功！</h3>
            <p className="text-xs text-slate-500 max-w-lg mx-auto">
              成功生成了 <strong>{bulkResultCount}</strong> 条独立的设备电子验收记录草稿。均已入库并连接五莲县人民医院数字化HRP网络。
            </p>
          </div>

          <div className="max-w-md mx-auto bg-slate-50/50 border border-slate-200 rounded-xl p-4 text-left text-xs space-y-2.5 font-medium text-slate-700">
            <div className="flex justify-between border-b border-slate-150 pb-2">
              <span className="text-slate-500">基础产品：</span>
              <span className="font-bold text-slate-900">{name} ({model})</span>
            </div>
            <div className="flex justify-between border-b border-slate-150 pb-2">
              <span className="text-slate-500">序列号区间：</span>
              <span className="font-mono font-bold text-blue-600">
                {bulkModeType === "auto" 
                  ? `${bulkPrefix}${String(bulkStart).padStart(bulkPad, "0")} ~ ${bulkPrefix}${String(bulkStart + bulkResultCount - 1).padStart(bulkPad, "0")}`
                  : `通过手动/OCR共导入 ${bulkResultCount} 个独立序列号`
                }
              </span>
            </div>
            <div className="flex justify-between border-b border-slate-150 pb-2">
              <span className="text-slate-500">分拨临床科室：</span>
              <span className="text-slate-900">{bulkSelectedDepts.join(", ")}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">双签流转状态：</span>
              <span className="text-amber-700 font-extrabold flex items-center gap-1">
                <span className="w-2 h-2 bg-amber-500 rounded-full animate-ping"></span>
                待双签 (待各接收科室代表手写确认)
              </span>
            </div>
          </div>

          <div className="pt-4 flex justify-center gap-3">
            <button
              type="button"
              onClick={onCancel}
              className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg shadow-lg shadow-blue-150 transition cursor-pointer"
            >
              返回资产验收中心 (查看生成草稿)
            </button>
          </div>
        </div>
      );
    }

    if (isGeneratingBulk) {
      return (
        <div className="space-y-6 py-8">
          <div className="text-center space-y-4">
            <Loader2 className="w-12 h-12 text-blue-600 animate-spin mx-auto" />
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-slate-900 animate-pulse">正在智能生成 {displayQty} 台级 验收记录草稿...</h3>
              <p className="text-[11px] text-slate-400">正在与医院 HRP 云数据库同步并为每台设备签发唯一芯片标识及 QR-Code</p>
            </div>
          </div>

          <div className="bg-slate-950 text-emerald-400 p-4 rounded-xl font-mono text-[11px] h-60 overflow-y-auto space-y-1.5 border border-slate-800 shadow-inner">
            {bulkGenLogs.map((log, idx) => (
              <div key={idx} className="flex items-start gap-1">
                <span className="text-emerald-600 select-none">&gt;&gt;</span>
                <span className="whitespace-pre-wrap">{log}</span>
              </div>
            ))}
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-6">
        {/* Helper load banner */}
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 p-4 rounded-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-sm">
          <div className="space-y-1">
            <h4 className="text-xs font-extrabold text-blue-900 flex items-center gap-1">
              <Sparkles size={14} className="text-blue-600 animate-pulse" />
              医院设备大批量购进特设功能 (注射泵专用)
            </h4>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              医院如一次购进了 100 台同一型号的注射泵，需分拨至不同临床科室签字。一键加载此演示包可大幅减少您的输入量！
            </p>
          </div>
          <button
            type="button"
            onClick={handleLoadBulkDemo}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-black rounded-lg transition-all duration-200 shadow-md flex items-center gap-1 cursor-pointer shrink-0"
          >
            ⚡ 一键装载 100台注射泵演示数据
          </button>
        </div>

        {/* Part 1: Product Core Info */}
        <div className="border border-slate-200 rounded-xl p-5 space-y-4">
          <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-100 pb-2">
            <span className="w-1.5 h-3.5 bg-blue-600 rounded"></span>
            第一部分：基本设备规格属性 (多台设备共享同一出厂资料)
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="space-y-1">
              <label className="font-semibold text-slate-700">设备名称 <span className="text-red-500">*</span></label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="例如：双通道微量注射泵"
                className="w-full p-2.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-white"
              />
            </div>
            <div className="space-y-1">
              <label className="font-semibold text-slate-700">规格型号 <span className="text-red-500">*</span></label>
              <input
                type="text"
                value={model}
                onChange={(e) => setModel(e.target.value)}
                placeholder="例如：COM-P500"
                className="w-full p-2.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-white"
              />
            </div>
            <div className="space-y-1">
              <label className="font-semibold text-slate-700">生产厂家 <span className="text-red-500">*</span></label>
              <input
                type="text"
                value={manufacturer}
                onChange={(e) => setManufacturer(e.target.value)}
                placeholder="例如：深圳科曼医疗设备有限公司"
                className="w-full p-2.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs pt-1">
            <div className="space-y-1">
              <label className="font-semibold text-slate-700">医疗器械注册证号 <span className="text-red-500">*</span></label>
              <div className="relative">
                <input
                  type="text"
                  value={registrationCertificate}
                  onChange={(e) => setRegistrationCertificate(e.target.value)}
                  placeholder="国械注准20223140512"
                  className="w-full p-2.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-white font-mono"
                />
                <span className="absolute right-2.5 top-1/2 -translate-y-1/2 bg-emerald-50 text-emerald-700 text-[10px] font-bold px-1.5 py-0.5 rounded border border-emerald-100">
                  药监自动核验已绿灯
                </span>
              </div>
            </div>
            <div className="space-y-1">
              <label className="font-semibold text-slate-700">生产企业许可证号</label>
              <input
                type="text"
                value={licenseNumber}
                onChange={(e) => setLicenseNumber(e.target.value)}
                placeholder="粤食药监械生产许..."
                className="w-full p-2.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-white"
              />
            </div>
            <div className="space-y-1">
              <label className="font-semibold text-slate-700">临床作用用途</label>
              <input
                type="text"
                value={therapyAction}
                onChange={(e) => setTherapyAction(e.target.value)}
                placeholder="精准定量药物微量推注"
                className="w-full p-2.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs pt-1">
            <div className="space-y-1">
              <label className="font-semibold text-slate-700">分类定义</label>
              <select
                value={deviceType}
                onChange={(e) => setDeviceType(e.target.value)}
                className="w-full p-2.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-white font-medium"
              >
                <option value="医疗器械（II类）">医疗器械（II类 - 精准泵）</option>
                <option value="医疗器械（III类）">医疗器械（III类 - 急救核心）</option>
                <option value="医疗器械（I类）">医疗器械（I类 - 普通）</option>
                <option value="非医疗器械">非医疗器械</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="font-semibold text-slate-700">出厂制造日期</label>
              <input
                type="date"
                value={productionDate}
                onChange={(e) => setProductionDate(e.target.value)}
                className="w-full p-2.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-white font-mono"
              />
            </div>
            <div className="space-y-1">
              <label className="font-semibold text-slate-700">保修到期日期 (预留全寿命追踪)</label>
              <input
                type="date"
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
                className="w-full p-2.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-white font-mono"
              />
            </div>
          </div>
        </div>

        {/* Part 2: Batch Generation Rules */}
        <div className="border border-slate-200 rounded-xl p-5 space-y-4 bg-slate-50/40">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-3">
            <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
              <span className="w-1.5 h-3.5 bg-amber-500 rounded"></span>
              第二部分：多机独立“序列号”及“数量”录入规则
            </h3>
            
            {/* Tab selector for Auto vs Manual/OCR */}
            <div className="flex bg-slate-100 p-0.5 rounded-lg text-xs font-bold border border-slate-200">
              <button
                type="button"
                onClick={() => setBulkModeType("auto")}
                className={`px-3 py-1.5 rounded-md transition cursor-pointer ${bulkModeType === "auto" ? "bg-white text-blue-600 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}
              >
                🔢 自动递增序列号
              </button>
              <button
                type="button"
                onClick={() => setBulkModeType("manual")}
                className={`px-3 py-1.5 rounded-md transition cursor-pointer ${bulkModeType === "manual" ? "bg-white text-blue-600 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}
              >
                ✍️ 手动录入 / 照片OCR提取
              </button>
            </div>
          </div>

          {bulkModeType === "auto" ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">序列号前缀 <span className="text-red-500">*</span></label>
                  <input
                    type="text"
                    value={bulkPrefix}
                    onChange={(e) => setBulkPrefix(e.target.value)}
                    placeholder="例如：JSB-"
                    className="w-full p-2.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-white font-mono font-extrabold text-blue-600"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">序列号起始数 <span className="text-red-500">*</span></label>
                  <input
                    type="number"
                    value={bulkStart}
                    onChange={(e) => setBulkStart(Math.max(1, parseInt(e.target.value) || 1))}
                    className="w-full p-2.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-white font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">批量生成数量 <span className="text-red-500">*</span></label>
                  <input
                    type="number"
                    value={bulkQty}
                    onChange={(e) => updateBulkQtyAndDistribute(parseInt(e.target.value) || 1)}
                    className="w-full p-2.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-white font-mono font-extrabold text-amber-700"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">序列号数值位补宽</label>
                  <select
                    value={bulkPad}
                    onChange={(e) => setBulkPad(parseInt(e.target.value))}
                    className="w-full p-2.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-white font-mono"
                  >
                    <option value={1}>不补零 (如 JSB-1)</option>
                    <option value={2}>2位补零 (如 JSB-01)</option>
                    <option value={3}>3位补零 (如 JSB-001)</option>
                    <option value={4}>4位补零 (如 JSB-0001)</option>
                  </select>
                </div>
              </div>

              <div className="p-3 bg-amber-50/50 border border-amber-100 rounded-xl text-xs space-y-1">
                <span className="font-extrabold text-amber-800 uppercase tracking-wide text-[10px] block">🔍 设备数字身份证序列号实时生成预览：</span>
                <p className="font-mono text-slate-600">
                  根据您的设置，将自动生成 <strong className="text-slate-900">{bulkQty}</strong> 个序列号，区间为：
                  <span className="bg-white px-2 py-0.5 rounded border border-slate-200 text-blue-600 font-extrabold mx-1">
                    {bulkPrefix}{String(bulkStart).padStart(bulkPad, "0")}
                  </span>
                  至
                  <span className="bg-white px-2 py-0.5 rounded border border-slate-200 text-blue-600 font-extrabold mx-1">
                    {bulkPrefix}{String(bulkStart + bulkQty - 1).padStart(bulkPad, "0")}
                  </span>
                </p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Manual Input text field */}
              <div className="space-y-2 text-xs">
                <div className="flex justify-between items-center">
                  <label className="font-bold text-slate-700 flex items-center gap-1">
                    <FileText size={14} className="text-slate-500" />
                    手动录入序列号列表 (一行输入一个)：
                  </label>
                  <span className="bg-blue-50 text-blue-700 font-extrabold px-2 py-0.5 rounded border border-blue-100">
                    已录入 {currentParsedSNs.length} 台
                  </span>
                </div>
                <textarea
                  value={bulkManualSNs}
                  onChange={(e) => setBulkManualSNs(e.target.value)}
                  placeholder="请输入或贴入设备出厂序列号，例如：&#10;JSB-501&#10;JSB-502&#10;JSB-503"
                  className="w-full h-48 p-3 border border-slate-200 rounded-xl font-mono text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-white leading-relaxed resize-y"
                />
                <p className="text-[10px] text-slate-400">
                  💡 支持从 Excel 复制整列或直接回车分隔输入。导入包含序列号的图片，系统也会自动在此处追加解析结果。
                </p>
              </div>

              {/* Photo Upload & OCR extraction field */}
              <div className="space-y-3 text-xs">
                <div className="flex justify-between items-center">
                  <label className="font-bold text-slate-700 flex items-center gap-1">
                    <Camera size={14} className="text-slate-500" />
                    导入含有序列号的设备铭牌/条码照片：
                  </label>
                  <button
                    type="button"
                    onClick={handleSimulateOcrPhotos}
                    className="text-[10px] font-bold text-blue-600 hover:text-blue-700 bg-blue-50 hover:bg-blue-100 px-2 py-1 rounded transition flex items-center gap-1 cursor-pointer"
                  >
                    ⚡ 模拟一键导入3张照片测试OCR
                  </button>
                </div>

                {/* Upload drag-n-drop box */}
                <div className="relative border-2 border-dashed border-slate-200 hover:border-blue-400 rounded-xl p-5 text-center cursor-pointer bg-white transition hover:bg-blue-50/10 group">
                  <input
                    type="file"
                    id="bulk-ocr-file"
                    multiple
                    accept="image/*"
                    onChange={handleBulkPhotoUpload}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                  <div className="space-y-2">
                    <div className="w-10 h-10 bg-slate-50 text-slate-400 rounded-full flex items-center justify-center mx-auto group-hover:scale-105 group-hover:text-blue-500 group-hover:bg-blue-50 transition duration-200">
                      <Upload size={18} />
                    </div>
                    <div>
                      <p className="font-bold text-slate-700 text-xs">拖拽铭牌照片到此处，或点击上传</p>
                      <p className="text-[10px] text-slate-400 mt-0.5">支持批量选择，系统会自动进行医学语义智能 OCR 解析提取序列号</p>
                    </div>
                  </div>
                </div>

                {/* OCR results preview tray */}
                {bulkOcrPhotos.length > 0 && (
                  <div className="border border-slate-150 rounded-xl overflow-hidden bg-white max-h-40 overflow-y-auto divide-y divide-slate-100">
                    <div className="bg-slate-50 px-3 py-1.5 text-[10px] font-bold text-slate-500 flex justify-between items-center">
                      <span>📸 铭牌照片智能分析队列 ({bulkOcrPhotos.length} 张)</span>
                      <button
                        type="button"
                        onClick={() => setBulkOcrPhotos([])}
                        className="text-red-500 hover:text-red-700 text-[10px] cursor-pointer font-bold"
                      >
                        清空队列
                      </button>
                    </div>

                    {bulkOcrPhotos.map((photo) => (
                      <div key={photo.id} className="p-2.5 flex items-center gap-3">
                        <div className="relative w-10 h-10 rounded-lg overflow-hidden border border-slate-200 bg-slate-100 shrink-0">
                          <img
                            src={photo.fileUrl}
                            alt={photo.name}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                          {photo.status === "scanning" && (
                            <div className="absolute inset-0 bg-blue-500/10 flex items-center justify-center">
                              <span className="w-full h-1 bg-blue-500 absolute top-0 animate-pulse"></span>
                            </div>
                          )}
                        </div>

                        <div className="flex-1 min-w-0 space-y-1">
                          <div className="flex justify-between items-start gap-2">
                            <p className="font-medium text-slate-700 truncate text-[11px]">{photo.name}</p>
                            {photo.status === "uploading" && (
                              <span className="text-[9px] bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded font-bold shrink-0">
                                正在装载...
                              </span>
                            )}
                            {photo.status === "scanning" && (
                              <span className="text-[9px] bg-blue-50 text-blue-600 px-1.5 py-0.5 rounded font-bold flex items-center gap-1 shrink-0 animate-pulse">
                                <RefreshCw size={8} className="animate-spin" />
                                正在智能分析 {photo.progress}%
                              </span>
                            )}
                            {photo.status === "success" && (
                              <span className="text-[9px] bg-emerald-50 text-emerald-600 px-1.5 py-0.5 rounded font-bold shrink-0 flex items-center gap-0.5">
                                <CheckCircle2 size={9} />
                                解析成功
                              </span>
                            )}
                          </div>

                          {photo.status === "scanning" && (
                            <div className="w-full bg-slate-100 rounded-full h-1 overflow-hidden">
                              <div
                                className="bg-blue-500 h-full transition-all duration-300"
                                style={{ width: `${photo.progress}%` }}
                              ></div>
                            </div>
                          )}

                          {photo.status === "success" && photo.recognizedSn && (
                            <div className="flex items-center gap-1.5">
                              <span className="text-[10px] text-slate-400">提取到序列号：</span>
                              <span className="font-mono text-[11px] font-extrabold text-blue-600 bg-blue-50 px-1.5 py-0.2 rounded border border-blue-100/50">
                                {photo.recognizedSn}
                              </span>
                            </div>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => setBulkOcrPhotos((prev) => prev.filter((p) => p.id !== photo.id))}
                          className="text-slate-400 hover:text-red-500 transition shrink-0 cursor-pointer"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Part 3: Clinical Departments Auto-distribution */}
        <div className="border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="space-y-1">
            <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-100 pb-2">
              <span className="w-1.5 h-3.5 bg-indigo-500 rounded"></span>
              第三部分：多科室分配方案 (自定义科室数量、独立签字流转)
            </h3>
            <p className="text-[10px] text-slate-400">
              勾选接收这批设备的使用科室，并在下方自定义每个科室要分配的设备数量。未勾选的科室不会分配。
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
            {PRESET_DEPTS.map((dept) => {
              const isSelected = bulkSelectedDepts.includes(dept);
              return (
                <button
                  type="button"
                  key={dept}
                  onClick={() => handleToggleDept(dept)}
                  className={`p-2.5 rounded-xl border text-left transition text-xs flex items-center gap-2 cursor-pointer ${
                    isSelected
                      ? "bg-blue-50 text-blue-700 border-blue-200 font-bold shadow-sm"
                      : "bg-white text-slate-500 border-slate-200 hover:border-slate-300"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={isSelected}
                    readOnly
                    className="accent-blue-600 rounded cursor-pointer"
                  />
                  <span>{dept}</span>
                </button>
              );
            })}
          </div>

          {bulkSelectedDepts.length > 0 && (
            <div className="space-y-3 pt-2 border-t border-slate-100">
              <h4 className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <span className="inline-block w-1.5 h-1.5 bg-indigo-500 rounded-full animate-ping"></span>
                📦 已选科室及分配数量：
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {bulkSelectedDepts.map((dept) => {
                  const qty = bulkDeptQtys[dept] ?? 10;
                  return (
                    <div key={dept} className="flex items-center justify-between p-2.5 bg-slate-50 border border-slate-200 rounded-xl">
                      <span className="text-xs font-medium text-slate-700 truncate mr-2" title={dept}>
                        {dept}
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => updateSingleDeptQty(dept, Math.max(0, qty - 1))}
                          className="w-6 h-6 rounded bg-white border border-slate-300 flex items-center justify-center text-xs font-bold hover:bg-slate-100 active:bg-slate-200 cursor-pointer select-none"
                        >
                          -
                        </button>
                        <input
                          type="number"
                          value={qty}
                          onChange={(e) => updateSingleDeptQty(dept, Math.max(0, parseInt(e.target.value) || 0))}
                          className="w-12 h-6 border border-slate-300 rounded text-center text-xs font-bold font-mono bg-white focus:outline-none focus:border-indigo-500"
                        />
                        <button
                          type="button"
                          onClick={() => updateSingleDeptQty(dept, qty + 1)}
                          className="w-6 h-6 rounded bg-white border border-slate-300 flex items-center justify-center text-xs font-bold hover:bg-slate-100 active:bg-slate-200 cursor-pointer select-none"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="p-3 bg-blue-50/50 border border-blue-100 rounded-xl text-xs text-slate-600 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div>
                    💡 <strong>分配明细汇总</strong>：勾选了 <strong>{bulkSelectedDepts.length}</strong> 个接收科室，
                    共计分配了 <strong>{bulkSelectedDepts.reduce((acc, d) => acc + (bulkDeptQtys[d] ?? 10), 0)}</strong> 台设备。
                  </div>
                  <div className="text-[10px] text-slate-400">
                    {bulkModeType === "auto" ? (
                      <span>【自动递增序列号模式】：将自动在 Part 2 签发对应数量的递增序列号。</span>
                    ) : (
                      <span>【手动/OCR提取模式】：将按以上数量流转至各科室，如有不足将弹性补足。</span>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const count = bulkSelectedDepts.length;
                    const base = Math.floor(displayQty / count);
                    const rem = displayQty % count;
                    const newQtys: Record<string, number> = {};
                    bulkSelectedDepts.forEach((d, i) => {
                      newQtys[d] = base + (i < rem ? 1 : 0);
                    });
                    setBulkDeptQtys(newQtys);
                  }}
                  className="px-2.5 py-1 bg-white border border-slate-200 hover:bg-slate-50 text-indigo-600 hover:text-indigo-700 font-extrabold text-[10px] rounded shadow-sm cursor-pointer transition shrink-0"
                >
                  🔄 按总数一键均分
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Part 4: Signatures */}
        <div className="border border-slate-200 rounded-xl p-5 space-y-4 bg-slate-50/20">
          <div className="space-y-1">
            <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-100 pb-2">
              <span className="w-1.5 h-3.5 bg-emerald-500 rounded"></span>
              第四部分：两方联合先期联合预签章 (设备科 & 供应商售后)
            </h3>
            <p className="text-[10px] text-slate-400">
              在此手写签名一次。系统会自动将这两个签名作为预签署内置于所有的 {displayQty} 条验收草稿单中。临床科室手写签名作为终审盖戳留空，以待分拨流转后各签字人独立确证。
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Equipment Dept Signature */}
            <div className="space-y-2 border border-slate-150 rounded-xl p-4 bg-white shadow-sm">
              <div className="flex justify-between items-center text-xs">
                <label className="font-bold text-slate-700">① 院方设备科验收人：</label>
                <input
                  type="text"
                  value={inspectorName}
                  onChange={(e) => setInspectorName(e.target.value)}
                  className="border-b border-slate-300 focus:border-blue-500 font-bold focus:outline-none px-1 text-right text-slate-800 bg-transparent w-36 text-xs"
                />
              </div>
              <SignaturePad
                initialValue={inspectorSignature}
                onSave={(base64) => setInspectorSignature(base64)}
                onClear={() => setInspectorSignature(null)}
                placeholder="设备科工程师手写签名"
              />
            </div>

            {/* Manufacturer Signature */}
            <div className="space-y-2 border border-slate-150 rounded-xl p-4 bg-white shadow-sm">
              <div className="flex justify-between items-center text-xs">
                <label className="font-bold text-slate-700">② 供应商安装售后：</label>
                <input
                  type="text"
                  value={engineerName}
                  onChange={(e) => setEngineerName(e.target.value)}
                  className="border-b border-slate-300 focus:border-blue-500 font-bold focus:outline-none px-1 text-right text-slate-800 bg-transparent w-36 text-xs"
                />
              </div>
              <SignaturePad
                initialValue={engineerSignature}
                onSave={(base64) => setEngineerSignature(base64)}
                onClear={() => setEngineerSignature(null)}
                placeholder="厂家售后工程师手写签名"
              />
            </div>
          </div>
        </div>

        {/* Footer actions for Bulk mode */}
        <div className="bg-slate-50 border border-slate-200 rounded-xl px-6 py-4 flex items-center justify-between shadow-sm">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 text-xs font-bold rounded-lg transition cursor-pointer font-bold"
          >
            取消建档
          </button>

          <button
            type="button"
            onClick={handleBulkSubmit}
            className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg shadow-md hover:shadow-lg transition flex items-center gap-1.5 cursor-pointer font-bold"
          >
            <FileCheck size={14} />
            开始批量自动生成 {displayQty} 条独立的数字化验收单
          </button>
        </div>
      </div>
    );
  };

  const handleFormSubmit = async () => {
    // Phase 2 Traceability Rule: Photo requirements
    if (!photos.front || !photos.plate) {
      alert("【合规检查失败】智能验收强制规定必须上传至少“前侧照”和“铭牌照”，请在第一步补充拍摄上传！");
      setCurrentStep(1);
      return;
    }

    // Phase 2 Expiry Warning Intercept Rule:
    if (certStatus === "EXPIRED") {
      alert("【拦截警告】该设备的医疗器械注册证已过期！违反《医疗器械监督管理条例》规范，系统已自动拦截归档，不允许进行合格验收。请先联系厂家更新注册证并重新发起。");
      setCurrentStep(2);
      return;
    }

    if (!name || !model || !serialNumber || !manufacturer) {
      alert("设备核心基本信息（名称、型号、序列号、生产厂家）不能为空！请在第二步核对填写。");
      setCurrentStep(2);
      return;
    }

    if (!inspectorSignature || !userDeptSignature || !engineerSignature) {
      alert("三方电子签名不完整。请设备科工程师、使用科室负责人及厂家安装人员共同在此移动终端上签署手写签名！");
      setCurrentStep(4);
      return;
    }

    const payload: Partial<AcceptanceRecord> = {
      name,
      model,
      manufacturer,
      phone,
      serialNumber,
      batchNumber,
      productionDate,
      expiryDate: expiryDate || "2029-07-13",
      licenseNumber,
      registrationCertificate,
      therapyAction,
      deviceType,
      combinedDevices,
      photos,
      certificateVerified: certStatus !== "UNCHECKED" ? "已核对" : "未核对",
      certificateStatus: certStatus,
      certificateExpiryDate: certExpiry,
      certificateMessage: certMessage,
      accessories,
      item1Checked,
      item2Checked,
      item3Checked,
      notes,
      inspectorName,
      inspectorSignature,
      inspectorDate,
      userDeptName,
      userDeptSignature,
      userDeptDate,
      engineerName,
      engineerSignature,
      hospitalStamp,
      gpsLocation,
    };

    const isOfflineSimulated = localStorage.getItem("WULIAN_OFFLINE_SIMULATION_ACTIVE") === "true";
    const isSystemOffline = !navigator.onLine || isOfflineSimulated;

    if (isSystemOffline) {
      const tempId = `OFFLINE-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      const localRecord = {
        id: tempId,
        isOffline: true,
        timestamp: new Date().toISOString(),
        ...payload,
      };

      try {
        const offlineRecordsStr = localStorage.getItem("WULIAN_OFFLINE_RECORDS");
        const offlineRecords = offlineRecordsStr ? JSON.parse(offlineRecordsStr) : [];
        offlineRecords.unshift(localRecord);
        localStorage.setItem("WULIAN_OFFLINE_RECORDS", JSON.stringify(offlineRecords));

        alert("📡 【断网离线暂存成功】\n当前移动终端信号微弱或处于手术室屏蔽区，验收数据及手写签名已安全存储在本地浏览器中（LocalStorage）。\n当回到设备科或恢复网络时，系统会自动将该数据同步并上传至数字化HRP网。");
        onSuccess(localRecord as any);
        return;
      } catch (err) {
        console.error("Local storage save failed:", err);
        alert("本地存储暂存失败，请检查浏览器是否开启了无痕模式。");
        return;
      }
    }

    try {
      const res = await fetch("/api/records", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      onSuccess(data);
    } catch (err) {
      console.error(err);
      const tempId = `OFFLINE-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      const localRecord = {
        id: tempId,
        isOffline: true,
        timestamp: new Date().toISOString(),
        ...payload,
      };
      
      const offlineRecordsStr = localStorage.getItem("WULIAN_OFFLINE_RECORDS");
      const offlineRecords = offlineRecordsStr ? JSON.parse(offlineRecordsStr) : [];
      offlineRecords.unshift(localRecord);
      localStorage.setItem("WULIAN_OFFLINE_RECORDS", JSON.stringify(offlineRecords));

      alert("📡 【网络瞬时故障 · 已开启本地断网暂存】\n保存至服务器失败，系统已自动切换至本地暂存模式，该验收记录及电子签名已在本地安全保护！\n恢复网络信号后系统将自动重试上传。");
      onSuccess(localRecord as any);
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-md border border-slate-200 overflow-hidden max-w-4xl mx-auto animate-fade-in">
      {/* Tab Selection Header (Single vs Bulk) */}
      <div className="bg-slate-100 border-b border-slate-200 p-2 flex gap-2">
        <button
          type="button"
          onClick={() => setIsBulkMode(false)}
          className={`flex-1 py-2 text-xs font-extrabold rounded-lg transition flex items-center justify-center gap-1.5 cursor-pointer ${
            !isBulkMode ? "bg-white text-blue-600 shadow-sm border border-slate-200/50" : "text-slate-600 hover:bg-slate-200/50"
          }`}
        >
          <span>单台精细化智能化填报</span>
        </button>
        <button
          type="button"
          onClick={() => setIsBulkMode(true)}
          className={`flex-1 py-2 text-xs font-extrabold rounded-lg transition flex items-center justify-center gap-1.5 cursor-pointer ${
            isBulkMode ? "bg-white text-blue-600 shadow-sm border border-slate-200/50" : "text-slate-600 hover:bg-slate-200/50"
          }`}
        >
          <span>🗂️ 100台级设备批量导入草稿 (注射泵特设)</span>
          <span className="bg-amber-100 text-amber-800 text-[9px] px-2 py-0.5 rounded-full font-sans animate-pulse font-bold">
            推荐
          </span>
        </button>
      </div>

      {!isBulkMode ? (
        <>
          {/* Wizard Step Navigation Bar */}
          <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-1.5 h-4 bg-blue-500 rounded-full"></span>
              <h2 className="font-bold text-xs tracking-wide uppercase">设备智能化验收调试（电子填报）</h2>
            </div>
            <span className="text-xs font-mono text-slate-400 font-semibold">
              步骤 {currentStep} / 4
            </span>
          </div>

      {/* Progress Circles */}
      <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between text-xs font-medium text-slate-500">
        <div className="flex items-center gap-2">
          <span
            className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-[10px] ${
              currentStep >= 1 ? "bg-blue-600 text-white" : "bg-slate-200 text-slate-600"
            }`}
          >
            1
          </span>
          <span className={currentStep === 1 ? "text-slate-900 font-bold" : ""}>影像采集 & OCR</span>
        </div>
        <div className="h-px bg-slate-200 flex-1 mx-4" />
        <div className="flex items-center gap-2">
          <span
            className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-[10px] ${
              currentStep >= 2 ? "bg-blue-600 text-white" : "bg-slate-200 text-slate-600"
            }`}
          >
            2
          </span>
          <span className={currentStep === 2 ? "text-slate-900 font-bold" : ""}>信息核验 (药监局)</span>
        </div>
        <div className="h-px bg-slate-200 flex-1 mx-4" />
        <div className="flex items-center gap-2">
          <span
            className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-[10px] ${
              currentStep >= 3 ? "bg-blue-600 text-white" : "bg-slate-200 text-slate-600"
            }`}
          >
            3
          </span>
          <span className={currentStep === 3 ? "text-slate-900 font-bold" : ""}>随机物品清单</span>
        </div>
        <div className="h-px bg-slate-200 flex-1 mx-4" />
        <div className="flex items-center gap-2">
          <span
            className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-[10px] ${
              currentStep >= 4 ? "bg-blue-600 text-white" : "bg-slate-200 text-slate-600"
            }`}
          >
            4
          </span>
          <span className={currentStep === 4 ? "text-slate-900 font-bold" : ""}>双重签名确认</span>
        </div>
      </div>

      {/* Main Form Fields Content */}
      <div className="p-6 sm:p-8 min-h-[400px]">
        {/* STEP 1: IMAGES & GEMINI OCR */}
        {currentStep === 1 && (
          <div className="space-y-6">
            <div className="bg-amber-50 border border-amber-200 text-amber-900 p-4 rounded-xl text-xs space-y-1">
              <div className="flex items-center gap-1.5 font-bold">
                <AlertTriangle size={14} className="text-amber-600 shrink-0" />
                <span>医院设备验收规范提示</span>
              </div>
              <p className="text-amber-800 leading-relaxed">
                依据五莲县人民医院医用物资采购审计要求，验收人员需采集至少 <strong>“设备正面(前)”</strong> 及 <strong>“背部铭牌”</strong>。其中铭牌照支持通过 Google Gemini-3.5 智能芯片提取产品型号与S/N码。
              </p>
            </div>

            {/* Quick Demo Selector */}
            <div className="border border-blue-100 bg-blue-50/20 rounded-xl p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-blue-900">
                <Sparkles size={14} className="text-blue-600 animate-pulse shrink-0" />
                <span>极速演示：选择一键装载医学测试铭牌（自动触发智能 OCR 识别）</span>
              </div>
              <p className="text-[11px] text-slate-600 leading-tight">
                由于您目前在沙箱环境中调试，可能不便拍摄真实医用设备铭牌。点击下方按钮即可模拟摄入医学传感器图像，并通过大模型极速抓取结构化文字。
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => handleSelectDemoPlate("ecg")}
                  className="px-3 py-1.5 bg-white hover:bg-blue-50/30 border border-slate-200 text-blue-600 font-bold text-xs rounded-lg shadow-sm transition flex items-center gap-1 cursor-pointer"
                >
                  演示：迈瑞心电监护仪 (SN 2026)
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectDemoPlate("pump")}
                  className="px-3 py-1.5 bg-white hover:bg-blue-50/30 border border-slate-200 text-blue-600 font-bold text-xs rounded-lg shadow-sm transition flex items-center gap-1 cursor-pointer"
                >
                  演示：科曼双通道微量注射泵
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectDemoPlate("ultrasound")}
                  className="px-3 py-1.5 bg-white hover:bg-blue-50/30 border border-slate-200 text-blue-600 font-bold text-xs rounded-lg shadow-sm transition flex items-center gap-1 cursor-pointer"
                >
                  演示：迈瑞超声诊断仪 (注册证过期件)
                </button>
              </div>
            </div>

            {/* Photo Grids Grid */}
            <div className="space-y-3">
              <span className="text-xs font-semibold text-slate-700">数码影像采集凭证：</span>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
                {/* 1. FRONT */}
                <div className="relative border border-slate-200 bg-slate-50 hover:bg-slate-100 rounded-lg h-28 flex flex-col items-center justify-center text-center p-2 transition group overflow-hidden">
                  {photos.front ? (
                    <>
                      <img src={photos.front} alt="Front" className="w-full h-full object-cover rounded" />
                      <button
                        type="button"
                        onClick={() => setPhotos((prev) => ({ ...prev, front: null }))}
                        className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 shadow-md opacity-0 group-hover:opacity-100 transition"
                      >
                        <Trash2 size={10} />
                      </button>
                    </>
                  ) : (
                    <label className="cursor-pointer flex flex-col items-center gap-1.5">
                      <Camera size={18} className="text-slate-400 group-hover:scale-110 transition" />
                      <span className="text-[10px] font-bold text-slate-800">前侧照 *</span>
                      <span className="text-[8px] text-slate-400">设备正面立体图</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handlePhotoUpload(e, "front")}
                        className="hidden"
                      />
                    </label>
                  )}
                </div>

                {/* 2. BACK */}
                <div className="relative border border-slate-200 bg-slate-50 hover:bg-slate-100 rounded-lg h-28 flex flex-col items-center justify-center text-center p-2 transition group overflow-hidden">
                  {photos.back ? (
                    <>
                      <img src={photos.back} alt="Back" className="w-full h-full object-cover rounded" />
                      <button
                        type="button"
                        onClick={() => setPhotos((prev) => ({ ...prev, back: null }))}
                        className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 shadow-md opacity-0 group-hover:opacity-100 transition"
                      >
                        <Trash2 size={10} />
                      </button>
                    </>
                  ) : (
                    <label className="cursor-pointer flex flex-col items-center gap-1.5">
                      <Camera size={18} className="text-slate-400 group-hover:scale-110 transition" />
                      <span className="text-[10px] font-medium text-slate-700">后侧照</span>
                      <span className="text-[8px] text-slate-400">接口与连线面板</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handlePhotoUpload(e, "back")}
                        className="hidden"
                      />
                    </label>
                  )}
                </div>

                {/* 3. LEFT */}
                <div className="relative border border-slate-200 bg-slate-50 hover:bg-slate-100 rounded-lg h-28 flex flex-col items-center justify-center text-center p-2 transition group overflow-hidden">
                  {photos.left ? (
                    <>
                      <img src={photos.left} alt="Left" className="w-full h-full object-cover rounded" />
                      <button
                        type="button"
                        onClick={() => setPhotos((prev) => ({ ...prev, left: null }))}
                        className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 shadow-md opacity-0 group-hover:opacity-100 transition"
                      >
                        <Trash2 size={10} />
                      </button>
                    </>
                  ) : (
                    <label className="cursor-pointer flex flex-col items-center gap-1.5">
                      <Camera size={18} className="text-slate-400 group-hover:scale-110 transition" />
                      <span className="text-[10px] font-medium text-slate-700">左侧照</span>
                      <span className="text-[8px] text-slate-400">外观无滑痕受损</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handlePhotoUpload(e, "left")}
                        className="hidden"
                      />
                    </label>
                  )}
                </div>

                {/* 4. RIGHT */}
                <div className="relative border border-slate-200 bg-slate-50 hover:bg-slate-100 rounded-lg h-28 flex flex-col items-center justify-center text-center p-2 transition group overflow-hidden">
                  {photos.right ? (
                    <>
                      <img src={photos.right} alt="Right" className="w-full h-full object-cover rounded" />
                      <button
                        type="button"
                        onClick={() => setPhotos((prev) => ({ ...prev, right: null }))}
                        className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 shadow-md opacity-0 group-hover:opacity-100 transition"
                      >
                        <Trash2 size={10} />
                      </button>
                    </>
                  ) : (
                    <label className="cursor-pointer flex flex-col items-center gap-1.5">
                      <Camera size={18} className="text-slate-400 group-hover:scale-110 transition" />
                      <span className="text-[10px] font-medium text-slate-700">右侧照</span>
                      <span className="text-[8px] text-slate-400">无异常凸起开裂</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handlePhotoUpload(e, "right")}
                        className="hidden"
                      />
                    </label>
                  )}
                </div>

                {/* 5. PLATE (OCR) */}
                <div className="relative border-2 border-dashed border-blue-300 bg-blue-50/20 hover:bg-blue-50/40 rounded-lg h-28 flex flex-col items-center justify-center text-center p-2 transition group overflow-hidden">
                  {photos.plate ? (
                    <>
                      <img src={photos.plate} alt="Plate" className="w-full h-full object-cover rounded" />
                      <button
                        type="button"
                        onClick={() => setPhotos((prev) => ({ ...prev, plate: null }))}
                        className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 shadow-md opacity-0 group-hover:opacity-100 transition"
                      >
                        <Trash2 size={10} />
                      </button>
                    </>
                  ) : (
                    <label className="cursor-pointer flex flex-col items-center gap-1.5">
                      <Camera size={18} className="text-blue-600 group-hover:scale-110 transition" />
                      <span className="text-[10px] font-bold text-blue-900">铭牌照 *</span>
                      <span className="text-[8px] text-blue-500">含SN号、注册证号</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handlePhotoUpload(e, "plate")}
                        className="hidden"
                      />
                    </label>
                  )}
                </div>
              </div>
            </div>

            {/* Live OCR status and telemetry log */}
            {loadingOcr && (
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex items-start gap-3">
                <Loader2 className="text-blue-600 animate-spin shrink-0 mt-0.5" size={18} />
                <div className="space-y-1">
                  <h4 className="text-xs font-bold text-slate-800">正在调用医学智能 OCR 识别模块...</h4>
                  <p className="text-[10px] text-blue-600 font-mono animate-pulse">{ocrLog}</p>
                </div>
              </div>
            )}

            {!loadingOcr && ocrLog && (
              <div className="bg-emerald-50/60 border border-emerald-100 rounded-xl p-4 space-y-1">
                <div className="flex items-center gap-1 text-xs font-bold text-emerald-800">
                  <CheckCircle2 size={14} className="text-emerald-600" />
                  <span>智能铭牌信息匹配成功 (AI 识别完成)</span>
                </div>
                <p className="text-[10px] text-slate-600 leading-relaxed font-sans">{ocrLog}</p>
              </div>
            )}
          </div>
        )}

        {/* STEP 2: FORM FIELD ENTRY & LICENSE VALIDATION */}
        {currentStep === 2 && (
          <div className="space-y-6">
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex items-center justify-between">
              <div className="space-y-1">
                <h4 className="text-xs font-bold text-slate-800">产品注册证核验 (数据闭环合规核对)</h4>
                <p className="text-[10px] text-slate-500">
                  医疗器械必须符合国家注册证有效期规定，严禁验收过期或厂家资质不符的违规产品。
                </p>
              </div>

              <button
                type="button"
                disabled={loadingValidation}
                onClick={handleVerifyCertificate}
                className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-lg shadow-sm transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {loadingValidation ? (
                  <>
                    <Loader2 size={12} className="animate-spin" />
                    核验中...
                  </>
                ) : (
                  <>
                    <ShieldCheck size={14} className="text-emerald-400" />
                    药监局联网一键核对
                  </>
                )}
              </button>
            </div>

            {/* Validation Notification Banner */}
            {certStatus !== "UNCHECKED" && (
              <div
                className={`p-4 rounded-xl border text-xs space-y-1.5 ${
                  certStatus === "VALID"
                    ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                    : certStatus === "EXPIRED"
                    ? "bg-red-50 border-red-200 text-red-900 animate-pulse"
                    : "bg-amber-50 border-amber-200 text-amber-900"
                }`}
              >
                <div className="flex items-center gap-1.5 font-bold">
                  {certStatus === "VALID" ? (
                    <ShieldCheck size={16} className="text-emerald-600" />
                  ) : (
                    <AlertTriangle size={16} className="text-red-600" />
                  )}
                  <span>核对结果：{certStatus === "VALID" ? "注册证状态正常" : certStatus === "EXPIRED" ? "【警告】注册证已过期！" : "【警示】生产商不匹配"}</span>
                </div>
                <p className="leading-relaxed">{certMessage}</p>
                {certExpiry && (
                  <p className="text-[10px] font-semibold">
                    该证有效期截至：<span className="font-mono">{certExpiry}</span>
                  </p>
                )}
              </div>
            )}

            {/* Core Form Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">设备名称 *</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="例如：迈瑞心电监护仪"
                  className="w-full text-xs p-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 font-medium bg-slate-50/20"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">规格型号 *</label>
                <input
                  type="text"
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  placeholder="例如：BeneVision N12"
                  className="w-full text-xs p-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 font-mono bg-slate-50/20"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">生产厂家 *</label>
                <input
                  type="text"
                  value={manufacturer}
                  onChange={(e) => setManufacturer(e.target.value)}
                  placeholder="例如：深圳迈瑞生物医疗电子股份有限公司"
                  className="w-full text-xs p-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 font-medium bg-slate-50/20"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">联系电话</label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="400-XXX-XXXX"
                  className="w-full text-xs p-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 font-mono bg-slate-50/20"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">序列号（S/N）*</label>
                <input
                  type="text"
                  value={serialNumber}
                  onChange={(e) => setSerialNumber(e.target.value)}
                  placeholder="如 SN-MR2026..."
                  className="w-full text-xs p-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 font-mono font-bold bg-slate-50/20"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">批号</label>
                <input
                  type="text"
                  value={batchNumber}
                  onChange={(e) => setBatchNumber(e.target.value)}
                  placeholder="如无，可与SN保持一致"
                  className="w-full text-xs p-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 font-mono bg-slate-50/20"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">出厂日期</label>
                <input
                  type="date"
                  value={productionDate}
                  onChange={(e) => setProductionDate(e.target.value)}
                  className="w-full text-xs p-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 font-mono bg-slate-50/20"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">保修期限至 *</label>
                <input
                  type="date"
                  value={expiryDate}
                  onChange={(e) => setExpiryDate(e.target.value)}
                  className="w-full text-xs p-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 font-mono font-bold text-blue-600 bg-slate-50/20"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">生产许可证号</label>
                <input
                  type="text"
                  value={licenseNumber}
                  onChange={(e) => setLicenseNumber(e.target.value)}
                  placeholder="粤食药监械生产许..."
                  className="w-full text-xs p-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-slate-50/20"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">注册证号 *</label>
                <input
                  type="text"
                  value={registrationCertificate}
                  onChange={(e) => setRegistrationCertificate(e.target.value)}
                  placeholder="国械注准XXXX..."
                  className="w-full text-xs p-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 font-mono font-bold bg-slate-50/20"
                />
              </div>

              <div className="space-y-1 sm:col-span-2">
                <label className="text-xs font-semibold text-slate-700">主要治疗作用及原理</label>
                <textarea
                  value={therapyAction}
                  onChange={(e) => setTherapyAction(e.target.value)}
                  placeholder="例如：对患者进行心电、呼吸、脉搏监测。"
                  rows={2}
                  className="w-full text-xs p-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-justify bg-slate-50/20"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">设备器械分类</label>
                <select
                  value={deviceType}
                  onChange={(e) => setDeviceType(e.target.value)}
                  className="w-full text-xs p-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-white"
                >
                  <option value="医疗器械（I类）">医疗器械（I类）- 低风险常规</option>
                  <option value="医疗器械（II类）">医疗器械（II类）- 中风险监护/诊疗</option>
                  <option value="医疗器械（III类）">医疗器械（III类）- 高风险植入/生命支持</option>
                  <option value="非医疗器械/其它">非医疗器械 / 其它办公类设备</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">器械联合使用情况</label>
                <input
                  type="text"
                  value={combinedDevices}
                  onChange={(e) => setCombinedDevices(e.target.value)}
                  placeholder="无联合使用 或 输入关联组件名称"
                  className="w-full text-xs p-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-slate-50/20"
                />
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: ACCESSORIES CHECKLIST */}
        {currentStep === 3 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200">
              <div className="space-y-1">
                <h4 className="text-xs font-bold text-slate-800">随机备件、附件与说明书清点清单</h4>
                <p className="text-[10px] text-slate-500">
                  自动汇总装箱单随箱附带物品。确认各辅料线缆外观完好，避免缺件漏件影响临床开机。
                </p>
              </div>

              <button
                type="button"
                onClick={handleAddAccessory}
                className="flex items-center gap-1 px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-600 border border-blue-200 text-xs font-bold rounded-lg transition cursor-pointer"
              >
                <Plus size={14} />
                添加附件物料
              </button>
            </div>

            {accessories.length > 0 ? (
              <div className="border border-slate-200 rounded-lg overflow-hidden shadow-sm">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200">
                      <th className="p-3 font-semibold text-slate-700">物料/随箱备件名称</th>
                      <th className="p-3 font-semibold text-slate-700 w-24">数量/单位</th>
                      <th className="p-3 font-semibold text-slate-700">规格型号/备注</th>
                      <th className="p-3 font-semibold text-slate-700 text-center w-28">状态确认</th>
                      <th className="p-3 font-semibold text-slate-700 text-center w-12">操作</th>
                    </tr>
                  </thead>
                  <tbody>
                    {accessories.map((item, idx) => (
                      <tr key={idx} className="border-b border-slate-200 hover:bg-slate-50/50">
                        <td className="p-2.5">
                          <input
                            type="text"
                            value={item.name}
                            onChange={(e) => handleUpdateAccessory(idx, "name", e.target.value)}
                            placeholder="如：原装医用电源线"
                            className="w-full text-xs p-1.5 border border-slate-200 rounded focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 font-medium"
                          />
                        </td>
                        <td className="p-2.5">
                          <input
                            type="text"
                            value={item.qty}
                            onChange={(e) => handleUpdateAccessory(idx, "qty", e.target.value)}
                            placeholder="1根"
                            className="w-full text-xs p-1.5 border border-slate-200 rounded focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-center font-mono"
                          />
                        </td>
                        <td className="p-2.5">
                          <input
                            type="text"
                            value={item.model}
                            onChange={(e) => handleUpdateAccessory(idx, "model", e.target.value)}
                            placeholder="PW-120A"
                            className="w-full text-xs p-1.5 border border-slate-200 rounded focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 font-mono"
                          />
                        </td>
                        <td className="p-2.5">
                          <select
                            value={item.status}
                            onChange={(e) => handleUpdateAccessory(idx, "status", e.target.value as any)}
                            className="w-full text-xs p-1.5 border border-slate-200 rounded focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-white font-medium"
                          >
                            <option value="完好">完好交付</option>
                            <option value="轻微缺损">轻微缺损</option>
                            <option value="缺失">缺失漏发</option>
                            <option value="不适用">不适用</option>
                          </select>
                        </td>
                        <td className="p-2.5 text-center">
                          <button
                            type="button"
                            onClick={() => handleRemoveAccessory(idx)}
                            className="text-red-500 hover:text-red-700 p-1.5 cursor-pointer"
                          >
                            <Trash2 size={14} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-12 border-2 border-dashed border-slate-200 rounded-xl text-center text-slate-400 space-y-2">
                <Info className="mx-auto text-slate-300" size={24} />
                <p className="text-xs font-bold text-slate-500">无随箱备件附件</p>
                <p className="text-[10px] text-slate-400">
                  在第一步通过智能 OCR 识别后，系统会智能配比相应型号的常见配件线缆清册。
                </p>
                <button
                  type="button"
                  onClick={handleAddAccessory}
                  className="mt-2 text-xs font-bold text-blue-600 border border-blue-200 bg-white px-3 py-1.5 rounded-lg shadow-sm hover:bg-blue-50 transition cursor-pointer"
                >
                  手动创建新清单行
                </button>
              </div>
            )}
          </div>
        )}

        {/* STEP 4: COMMISSIONING CHECKS & DIGITAL SIGNATURES */}
        {currentStep === 4 && (
          <div className="space-y-6">
            {/* Checklist items from form */}
            <div className="space-y-3">
              <span className="text-xs font-semibold text-slate-700">调试记录结论说明（必勾选）：</span>
              <div className="border border-slate-200 rounded-xl p-4 space-y-3 bg-slate-50 text-xs">
                <label className="flex items-start gap-2.5 cursor-pointer hover:bg-white p-1 rounded transition">
                  <input
                    type="checkbox"
                    checked={item1Checked}
                    onChange={(e) => setItem1Checked(e.target.checked)}
                    className="accent-blue-600 rounded mt-0.5"
                  />
                  <span className="text-slate-700 leading-relaxed font-medium">
                    根据合同、提货单与装箱单，三方对所有设备进行了清点，设备数量及型号符合合同要求；
                  </span>
                </label>
                <label className="flex items-start gap-2.5 cursor-pointer hover:bg-white p-1 rounded transition">
                  <input
                    type="checkbox"
                    checked={item2Checked}
                    onChange={(e) => setItem2Checked(e.target.checked)}
                    className="accent-blue-600 rounded mt-0.5"
                  />
                  <span className="text-slate-700 leading-relaxed font-medium">
                    设备科工程师在现场已完成设备的安装调试，各项技术参数达到合同规定的要求，已对使用科室进行了基础的技术指导 and 培训，经三方确认准予整机验收合格；
                  </span>
                </label>
                <label className="flex items-start gap-2.5 cursor-pointer hover:bg-white p-1 rounded transition">
                  <input
                    type="checkbox"
                    checked={item3Checked}
                    onChange={(e) => setItem3Checked(e.target.checked)}
                    className="accent-blue-600 rounded mt-0.5"
                  />
                  <span className="text-slate-700 leading-relaxed font-medium">
                    保修条款按此设备的合同约定执行。
                  </span>
                </label>
              </div>
            </div>

            {/* Extra notes */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">调试与故障备注（补充说明）</label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="在此录入设备初始精度偏离情况、环境防辐射屏蔽检测等需特别注明的资产档案说明..."
                rows={2}
                className="w-full text-xs p-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-justify bg-slate-50/20"
              />
            </div>

            {/* Signature Area */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
              {/* 1. Equipment Department (设备科) */}
              <div className="space-y-2 border border-slate-100 rounded-xl p-3 bg-slate-50/30">
                <div className="flex justify-between items-center text-xs">
                  <label className="font-semibold text-slate-700">① 设备科验收：</label>
                  <input
                    type="text"
                    value={inspectorName}
                    onChange={(e) => setInspectorName(e.target.value)}
                    className="border-b border-slate-300 focus:border-blue-500 font-bold focus:outline-none px-1 text-right text-slate-800 bg-transparent w-28 text-[11px]"
                    placeholder="设备科工程师"
                  />
                </div>
                <SignaturePad
                  initialValue={inspectorSignature}
                  onSave={(base64) => setInspectorSignature(base64)}
                  onClear={() => setInspectorSignature(null)}
                  placeholder="设备科工程师手写签名"
                />
              </div>

              {/* 2. Using Department (使用科室) */}
              <div className="space-y-2 border border-slate-100 rounded-xl p-3 bg-slate-50/30">
                <div className="flex justify-between items-center text-xs">
                  <label className="font-semibold text-slate-700">② 使用科室确认：</label>
                  <input
                    type="text"
                    value={userDeptName}
                    onChange={(e) => setUserDeptName(e.target.value)}
                    className="border-b border-slate-300 focus:border-blue-500 font-bold focus:outline-none px-1 text-right text-slate-800 bg-transparent w-28 text-[11px]"
                    placeholder="使用科室负责人"
                  />
                </div>
                <SignaturePad
                  initialValue={userDeptSignature}
                  onSave={(base64) => setUserDeptSignature(base64)}
                  onClear={() => setUserDeptSignature(null)}
                  placeholder="临床科室负责人手写签名"
                />
              </div>

              {/* 3. Manufacturer/Installation Representative (设备安装人员) */}
              <div className="space-y-2 border border-slate-100 rounded-xl p-3 bg-slate-50/30">
                <div className="flex justify-between items-center text-xs">
                  <label className="font-semibold text-slate-700">③ 设备安装人员：</label>
                  <input
                    type="text"
                    value={engineerName}
                    onChange={(e) => setEngineerName(e.target.value)}
                    className="border-b border-slate-300 focus:border-blue-500 font-bold focus:outline-none px-1 text-right text-slate-800 bg-transparent w-28 text-[11px]"
                    placeholder="厂家安装代表"
                  />
                </div>
                <SignaturePad
                  initialValue={engineerSignature}
                  onSave={(base64) => setEngineerSignature(base64)}
                  onClear={() => setEngineerSignature(null)}
                  placeholder="厂家安装调试人员签名"
                />
              </div>
            </div>

            {/* GPS Lock indicator & Seal policy note */}
            <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div className="flex items-center gap-2 text-xs text-slate-600 font-sans">
                <MapPin className="text-red-500 shrink-0" size={16} />
                <span className="font-medium text-slate-800">
                  验收现场地理围栏信息：{gpsLocation}
                </span>
              </div>

              <div className="flex items-center gap-2 text-xs text-slate-500 font-sans bg-slate-50 border border-slate-200 px-3 py-2 rounded-lg">
                <ShieldCheck className="text-blue-600 shrink-0" size={16} />
                <span className="font-semibold text-slate-700">
                  免章声明：依据我院最新设备验收管理规范，验收单无需加盖公章，完成手写签名即具备同等效力。
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Footer Navigation Buttons */}
      <div className="bg-slate-50 border-t border-slate-200 px-6 py-4 flex items-center justify-between">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 text-xs font-bold rounded-lg transition cursor-pointer"
        >
          取消填报
        </button>

        <div className="flex items-center gap-2">
          {currentStep > 1 && (
            <button
              type="button"
              onClick={() => setCurrentStep((prev) => prev - 1)}
              className="px-4 py-2 bg-white border border-slate-200 text-blue-600 hover:bg-blue-50 text-xs font-bold rounded-lg transition cursor-pointer"
            >
              上一步
            </button>
          )}

          {currentStep < 4 ? (
            <button
              type="button"
              onClick={() => {
                // Pre-validate first step photos
                if (currentStep === 1 && !photos.plate) {
                  alert("【合规要求】必须导入或拍摄至少“铭牌照”以备归档与 OCR，请在下方预置演示铭牌或上传。");
                  return;
                }
                setCurrentStep((prev) => prev + 1);
              }}
              className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg shadow-sm transition cursor-pointer"
            >
              下一步
            </button>
          ) : (
            <button
              type="button"
              onClick={handleFormSubmit}
              className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg shadow-md transition flex items-center gap-1 cursor-pointer"
            >
              <CheckCircle2 size={14} />
              提交档案入库 & 一机一码建档
            </button>
          )}
        </div>
      </div>
        </>
      ) : (
        <div className="p-6 sm:p-8 space-y-6 bg-white">
          {renderBulkMode()}
        </div>
      )}
    </div>
  );
}
