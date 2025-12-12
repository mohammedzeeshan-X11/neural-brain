// ============================================================
// Type Definitions for Brain Twin Doctor Dashboard
// ============================================================

export interface Alert {
  id: string;
  patientId: string;
  severity: 'critical' | 'warning' | 'info';
  message: string;
  resolved: boolean;
  createdAt: string;
}

export interface EEGStudy {
  id: string;
  patientId: string;
  startTime: string;
  endTime: string | null;
  maxRisk: number;
  alertCount: number;
  createdAt: string;
}

export interface Patient {
  id: string;
  name: string;
  age: number;
  gender: string;
  language: string;
  createdAt: string;
}

export interface EmergencyContact {
  id: string;
  patientId: string;
  name: string;
  phone: string;
  priority: number;
  createdAt: string;
}

export interface EEGPacket {
  timestamp: string;
  samplingRateHz: number;
  channels: string[];
  samples: number[][];
}

export interface PredictionUpdate {
  probability: number;
  label: string;
  windowId: string;
}

export interface XAISummary {
  bandPowers: Record<string, number>;
  regionContributions: Record<string, number>;
}

export interface AuthState {
  token: string;
  email: string;
  role: string;
}

// ============================================================
// Advanced EEG Analysis Types
// ============================================================
export interface EEGRawData {
  id: string;
  channels: string[];
  samplingRate: number;
  duration: number;
  timestamps: number[];
  data: Record<string, number[]>;
}

export interface EEGAnalysisResult {
  id: string;
  studyId: string;
  segments: EEGSegment[];
  overallRisk: number;
  anomalies: EEGAnomaly[];
  frequencyAnalysis: FrequencyBandPower[];
  prediction?: {
    probability: number;
    riskLevel: 'low' | 'moderate' | 'high' | 'critical';
    confidence: number;
    timestamp: string;
  };
}

export interface EEGSegment {
  id: string;
  startTime: number;
  endTime: number;
  risk: number;
  label: string;
  features: Record<string, number>;
}

export interface EEGAnomaly {
  id: string;
  timestamp: number;
  channel: string;
  type: 'spike' | 'slowWave' | 'artifact' | 'seizure';
  severity: 'low' | 'medium' | 'high';
  description: string;
}

export interface FrequencyBandPower {
  band: 'delta' | 'theta' | 'alpha' | 'beta' | 'gamma';
  frequency: { min: number; max: number };
  power: number;
  normalizedPower: number;
}

export interface EEGPrediction {
  windowId: string;
  timestamp: number;
  probability: number;
  confidence: number;
  features: Record<string, number>;
}

// ============================================================
// Brain Region Types
// ============================================================
export interface BrainRegion {
  id: string;
  name: string;
  channels: string[];
  position: { x: number; y: number };
  intensity: number;
  status: 'normal' | 'elevated' | 'high' | 'critical';
  averageActivity?: number;
  dominantFrequency?: string;
}

export interface BrainActivationMap {
  regions: BrainRegion[];
  channels: ChannelData[];
  timestamp: string;
}

export interface ChannelData {
  name: string;
  position: { x: number; y: number };
  value: number;
  normalizedValue: number;
  x?: number;
  y?: number;
}

// ============================================================
// MRI Analysis Types
// ============================================================
export interface MRIAnalysis {
  id: string;
  filename: string;
  slices: MRISlice[];
  tumorDetected: boolean;
  confidence: number;
  location: string;
  size: { width: number; height: number; area: number };
  severity: 'benign' | 'low' | 'moderate' | 'high';
  segmentationMask: string; // base64
  recommendations?: string[];
}

export interface TumorAnalysis {
  id: string;
  filename: string;
  detected: boolean;
  tumorDetected: boolean;
  tumorType?: string;
  confidence: number;
  location: string;
  size: { width: number; height: number; area: number };
  volumeMm3?: number;
  severity: 'benign' | 'low' | 'moderate' | 'high';
  segmentationMaskUrl?: string;
  segmentationMask?: string;
  boundingBox?: { x: number; y: number; width: number; height: number };
  recommendations: string[];
  analysisTimestamp: string;
}

export interface MRISlice {
  index: number;
  imageData: string; // base64
  hasTumor: boolean;
  tumorBounds?: { x: number; y: number; width: number; height: number };
  // Extended properties for advanced viewer
  sliceIndex?: number;
  plane?: 'axial' | 'sagittal' | 'coronal';
  imageUrl?: string;
  segmentationMask?: string;
  metadata?: {
    sliceThickness?: number;
    windowCenter?: number;
    windowWidth?: number;
  };
}

// ============================================================
// Bill OCR Types
// ============================================================
export interface ExtractedBillData {
  id: string;
  provider: string;
  date: string;
  lineItems: BillLineItem[];
  subtotal: number;
  tax: number;
  total: number;
  patientResponsibility: number;
  insuranceCovered: number;
  rawText?: string;
  confidence?: number;
}

export interface BillExtraction {
  id: string;
  vendorName: string;
  vendorContact: string;
  date: string;
  lineItems: BillLineItem[];
  subtotal: number;
  tax: number;
  total: number;
  rawText: string;
  confidence: number;
}

export interface BillLineItem {
  description: string;
  quantity: number;
  unitPrice: number;
  amount: number;
  code?: string;
}

// ============================================================
// Patient History Types
// ============================================================
export interface PatientHistoryRecord {
  id: string;
  type: 'eeg' | 'mri' | 'bill' | 'alert' | 'visit' | 'medication';
  timestamp: string;
  title: string;
  description: string;
  metadata?: Record<string, unknown>;
  attachments?: Array<{ type: string; url: string; name: string }>;
}

export interface HistoryEntry {
  id: string;
  type: 'eeg' | 'mri' | 'bill' | 'alert';
  date: string;
  title: string;
  description: string;
  status: string;
  data?: Record<string, unknown>;
}

// ============================================================
// Chat Types
// ============================================================
export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: string;
  sources?: ChatSource[];
}

export interface ChatSource {
  title: string;
  type: 'eeg' | 'mri' | 'bill' | 'history';
  excerpt: string;
}

// API Response types
export interface AlertsResponse {
  alerts: Alert[];
}

export interface StudiesResponse {
  studies: EEGStudy[];
}

export interface PatientResponse {
  patient: Patient;
  contacts: EmergencyContact[];
  studies: EEGStudy[];
}

export interface LoginResponse {
  token: string;
  user: {
    email: string;
    role: string;
  };
}
