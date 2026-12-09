export type VehicleType = "coche" | "moto" | "furgoneta" | "otro";

export type FuelType =
  | "gasolina"
  | "diesel"
  | "hibrido"
  | "electrico"
  | "glp";

export type DgtLabel = "0" | "ECO" | "C" | "B" | "sin_distintivo";

export interface AttachedFile {
  id: string;
  name: string;
  mimeType: string;
  /** Data URL base64 comprimida o URL pública de Supabase Storage */
  url: string;
  sizeBytes?: number;
  uploadedAt: string;
}

export interface GloveboxDoc {
  id: string;
  category:
    | "ficha_tecnica"
    | "permiso_circulacion"
    | "distintivo"
    | "manual"
    | "otro";
  title: string;
  notes?: string;
  file?: AttachedFile;
  createdAt: string;
}

export interface Vehicle {
  id: string;
  type: VehicleType;
  brand: string;
  model: string;
  version: string;
  engine?: string;
  year: number;
  plate: string;
  vin?: string;
  fuelType: FuelType;
  dgtLabel?: DgtLabel;
  ownerName: string;
  purchaseDate: string; // YYYY-MM-DD
  registrationDate?: string; // YYYY-MM-DD (matriculación)
  purchasePrice: number;
  initialKm: number;
  currentKm: number;
  photoUrl: string;
  notes?: string;
  gloveboxDocs: GloveboxDoc[];
  createdAt: string;
  updatedAt: string;
}

export type MaintenanceExecutor = "taller" | "diy";
export type MaintenanceStatus = "pendiente" | "realizada";

export interface MaintenanceTask {
  id: string;
  vehicleId: string;
  title: string;
  category:
    | "aceite"
    | "filtros"
    | "frenos"
    | "neumaticos"
    | "bateria"
    | "distribucion"
    | "revision_general"
    | "otro";
  status: MaintenanceStatus;
  intervalKm?: number;
  intervalMonths?: number;
  lastDoneKm?: number;
  lastDoneDate?: string; // YYYY-MM-DD
  nextDueKm?: number;
  nextDueDate?: string; // YYYY-MM-DD
  /** Cuando se marca como realizada */
  completedDate?: string;
  completedKm?: number;
  executor?: MaintenanceExecutor;
  workshopName?: string;
  cost?: number;
  timeSpentMinutes?: number;
  partsUsed?: string;
  notes?: string;
  planSource?: "ai" | "template" | "manual";
  attachments: AttachedFile[];
}

export interface PolicyAiAnalysis {
  summary: string;
  covered: string[];
  notCovered: string[];
  deductible: string;
  roadsideAssistance: string;
  renewalAdvice: string;
  analyzedAt: string;
}

export interface InsurancePolicy {
  id: string;
  vehicleId: string;
  company: string;
  policyNumber: string;
  coverageType:
    | "todo_riesgo"
    | "todo_riesgo_franquicia"
    | "terceros_ampliado"
    | "terceros";
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  annualCost: number;
  alertDaysBefore: number; // ej. 30 o 45 días antes
  notes?: string;
  policyFile?: AttachedFile;
  aiAnalysis?: PolicyAiAnalysis;
}

export interface TaxRecord {
  id: string;
  vehicleId: string;
  name: string; // ej. "IVTM Ayuntamiento Madrid"
  year: number;
  dueDate: string; // YYYY-MM-DD
  amount: number;
  paid: boolean;
  paidDate?: string;
  notes?: string;
  attachment?: AttachedFile;
}

export interface ItvRecord {
  id: string;
  vehicleId: string;
  inspectionDate: string; // YYYY-MM-DD
  nextDueDate: string; // YYYY-MM-DD
  station?: string;
  result: "favorable" | "desfavorable" | "negativa";
  cost: number;
  kmAtItv?: number;
  notes?: string;
  attachment?: AttachedFile;
}

export interface FuelLog {
  id: string;
  vehicleId: string;
  date: string; // YYYY-MM-DD
  km: number;
  liters: number;
  totalCost: number;
  fullTank: boolean;
  station?: string;
  attachment?: AttachedFile;
}

export type ExpenseCategory =
  | "neumaticos"
  | "multas"
  | "peajes_parking"
  | "lavado_cuidado"
  | "accesorios"
  | "averias"
  | "danos"
  | "otros";

export interface ExpenseRecord {
  id: string;
  vehicleId: string;
  category: ExpenseCategory;
  title: string;
  date: string; // YYYY-MM-DD
  amount: number;
  km?: number;
  provider?: string;
  notes?: string;
  attachment?: AttachedFile;
}

export type DamageSeverity = "leve" | "moderado" | "grave";

export type DamageZone =
  | "frontal"
  | "trasera"
  | "lateral_izquierdo"
  | "lateral_derecho"
  | "techo"
  | "cristales"
  | "llantas_ruedas"
  | "interior";

export interface DamageRecord {
  id: string;
  vehicleId: string;
  title: string;
  zone: DamageZone;
  severity: DamageSeverity;
  date: string; // YYYY-MM-DD
  description: string;
  repaired: boolean;
  repairCost?: number;
  photos: AttachedFile[];
}

export interface BreakdownAiDiagnosis {
  possibleCauses: Array<{
    cause: string;
    probability: "alta" | "media" | "baja";
    explanation: string;
  }>;
  diySteps: string[];
  toolsNeeded: string[];
  whenToVisitWorkshop: string;
  estimatedCostRange: string;
  analyzedAt: string;
}

export interface BreakdownRecord {
  id: string;
  vehicleId: string;
  title: string;
  symptoms: string;
  date: string; // YYYY-MM-DD
  km: number;
  status: "abierta" | "reparada";
  executor?: MaintenanceExecutor;
  workshopName?: string;
  repairCost?: number;
  timeSpentMinutes?: number;
  partsUsed?: string;
  repairDate?: string;
  notes?: string;
  attachments: AttachedFile[];
  aiDiagnosis?: BreakdownAiDiagnosis;
}

export interface PassportSectionsSelection {
  generalInfo: boolean;
  maintenanceHistory: boolean;
  itvAndTaxes: boolean;
  breakdowns: boolean;
  damages: boolean;
  costMetrics: boolean;
  hideOwnerPersonalData: boolean;
}

export interface SharedPassportData {
  token: string;
  createdAt: string;
  vehicleSummary: {
    title: string;
    type: VehicleType;
    year: number;
    fuelType: FuelType;
    dgtLabel?: DgtLabel;
    plate: string;
    currentKm: number;
    purchaseDate: string;
    photoUrl: string;
    ownerLabel?: string;
  };
  aiReport: {
    headline: string;
    trustScore: number;
    executiveSummary: string;
    highlights: string[];
    buyerChecklist: string[];
  };
  sections: PassportSectionsSelection;
  maintenances?: Array<{
    title: string;
    date: string;
    km?: number;
    executor?: MaintenanceExecutor;
    workshopName?: string;
    cost?: number;
  }>;
  itvs?: Array<{
    date: string;
    nextDueDate: string;
    result: string;
    kmAtItv?: number;
  }>;
  breakdowns?: Array<{
    title: string;
    date: string;
    status: string;
    cost?: number;
  }>;
  damages?: Array<{
    title: string;
    zone: DamageZone;
    severity: DamageSeverity;
    repaired: boolean;
  }>;
  metrics?: {
    totalRunningCost: number;
    costPerKm: number;
    avgConsumptionL100: number | null;
  };
}

export interface ProSubscriptionState {
  active: boolean;
  status: "inactive" | "trialing" | "active" | "canceled";
  email?: string;
  trialEnd?: string;
  currentPeriodEnd?: string;
  customerId?: string;
  subscriptionId?: string;
  mode?: "stripe" | "test_simulator";
}

export interface NotificationSettings {
  enabled: boolean;
  maintenance: boolean;
  insurance: boolean;
  itv: boolean;
  taxes: boolean;
  breakdowns: boolean;
  advanceDays: number;
  advanceKm: number;
}

export interface GarageState {
  version: number;
  isDemoMode?: boolean;
  userName: string;
  theme: "light" | "dark";
  notificationsEnabled: boolean;
  notificationSettings?: NotificationSettings;
  activeVehicleId: string;
  vehicles: Vehicle[];
  maintenances: MaintenanceTask[];
  insurances: InsurancePolicy[];
  taxes: TaxRecord[];
  itvs: ItvRecord[];
  fuelLogs: FuelLog[];
  expenses: ExpenseRecord[];
  damages: DamageRecord[];
  breakdowns: BreakdownRecord[];
  pro: ProSubscriptionState;
  lastBackupAt?: string;
  lastCloudSyncAt?: string;
  lastModifiedAt?: string;
}
