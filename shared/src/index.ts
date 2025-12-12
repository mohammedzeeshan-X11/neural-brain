// Shared types and contracts for Brain Twin System

export interface JwtUser {
  id: string;
  role: 'doctor' | 'patient' | 'admin';
}

export interface EegPacket {
  timestamp: string; // ISO string
  samplingRateHz: number;
  channels: string[];
  samples: number[][]; // [channel][sample]
}

export interface PredictionRequest {
  windowId: string;
  features: Record<string, number>;
}

export interface PredictionResponse {
  windowId: string;
  probability: number; // 0..1 Pre-Seizure probability
  label: 'Normal' | 'Pre-Seizure';
}
