export interface AccessoryItem {
  name: string;
  qty: string;
  model: string;
  status: "完好" | "轻微缺损" | "缺失" | "不适用";
}

export interface AcceptanceRecord {
  id: string; // e.g. REC-2026-0001
  timestamp: string;
  updatedAt?: string;

  // Product Info
  name: string;
  model: string;
  manufacturer: string;
  phone: string;
  serialNumber: string;
  batchNumber: string;
  productionDate: string;
  expiryDate: string; // Warranty expiration date
  licenseNumber: string;
  registrationCertificate: string;
  therapyAction: string;
  deviceType: string;
  combinedDevices: string;

  // Photos Taken Checkboxes
  photos: {
    front: string | null; // base64 or placeholder url
    back: string | null;
    left: string | null;
    right: string | null;
    plate: string | null;
  };

  // NMPA Registration Verification
  certificateVerified: "已核对" | "未核对";
  certificateStatus: "VALID" | "EXPIRED" | "MISMATCH" | "UNCHECKED";
  certificateExpiryDate?: string;
  certificateMessage?: string;

  // Random Items / Accessories list
  accessories: AccessoryItem[];

  // Commissioning & Notes
  item1Checked: boolean; // Cleared and matches contract/shipping
  item2Checked: boolean; // Completed commissioning and training
  item3Checked: boolean; // Warranty details match contract
  notes: string;

  // Signatures & GPS Tracking
  inspectorName: string;
  inspectorSignature: string | null; // base64 drawing
  inspectorDate: string;
  userDeptName: string;
  userDeptSignature: string | null; // base64 drawing
  userDeptDate: string;
  engineerName: string;
  engineerSignature: string | null; // base64 drawing
  hospitalStamp: boolean; // Toggle for unit official stamp
  gpsLocation: string; // Logged GPS location details
  isFaulty?: boolean; // Fault flag
  faultDescription?: string; // Fault details/reason
  isOffline?: boolean; // Offline flag for records saved locally
}

export interface OcrResult {
  name?: string;
  model?: string;
  serialNumber?: string;
  manufacturer?: string;
  productionDate?: string;
  licenseNumber?: string;
  registrationCertificate?: string;
  therapyAction?: string;
  deviceType?: string;
}

export interface InspectionTask {
  id: string;
  deviceId: string;
  deviceName: string;
  deviceModel: string;
  serialNumber: string;
  department: string;
  planDate: string; // YYYY-MM-DD format for target future inspection date
  assignedEngineer: string;
  status: "PENDING" | "COMPLETED";
  type: "月度巡检" | "季度巡检";
  createdAt: string;
  completedAt?: string;
  notes?: string;
}

