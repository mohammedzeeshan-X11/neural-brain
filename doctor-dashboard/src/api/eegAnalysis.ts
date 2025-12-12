// ============================================================
// EEG Analysis API with Demo Data Fallbacks
// ============================================================

import { apiGet } from './client';
import type {
  EEGRawData,
  EEGAnalysisResult,
  EEGPrediction,
  BrainActivationMap,
  FrequencyBandPower,
  EEGSegment,
  EEGAnomaly,
  BrainRegion,
  ChannelData,
} from '../types';

// Standard 10-20 EEG channel positions
const EEG_CHANNELS = ['FP1', 'FP2', 'F3', 'F4', 'F7', 'F8', 'C3', 'C4', 'T3', 'T4', 'P3', 'P4', 'T5', 'T6', 'O1', 'O2', 'Fz', 'Cz', 'Pz'];

// Channel positions for topomap (normalized 0-1)
const CHANNEL_POSITIONS: Record<string, { x: number; y: number }> = {
  FP1: { x: 0.35, y: 0.12 },
  FP2: { x: 0.65, y: 0.12 },
  F7: { x: 0.15, y: 0.28 },
  F3: { x: 0.35, y: 0.28 },
  Fz: { x: 0.50, y: 0.25 },
  F4: { x: 0.65, y: 0.28 },
  F8: { x: 0.85, y: 0.28 },
  T3: { x: 0.10, y: 0.50 },
  C3: { x: 0.30, y: 0.50 },
  Cz: { x: 0.50, y: 0.50 },
  C4: { x: 0.70, y: 0.50 },
  T4: { x: 0.90, y: 0.50 },
  T5: { x: 0.15, y: 0.72 },
  P3: { x: 0.35, y: 0.72 },
  Pz: { x: 0.50, y: 0.72 },
  P4: { x: 0.65, y: 0.72 },
  T6: { x: 0.85, y: 0.72 },
  O1: { x: 0.35, y: 0.88 },
  O2: { x: 0.65, y: 0.88 },
};

// Generate realistic EEG waveform data
function generateEEGWaveform(duration: number, samplingRate: number, seed: number = 0): number[] {
  const samples = duration * samplingRate;
  const data: number[] = [];
  
  for (let i = 0; i < samples; i++) {
    const t = i / samplingRate;
    // Combine different frequency components
    const delta = 20 * Math.sin(2 * Math.PI * 2 * t + seed);
    const theta = 15 * Math.sin(2 * Math.PI * 6 * t + seed * 1.5);
    const alpha = 25 * Math.sin(2 * Math.PI * 10 * t + seed * 2);
    const beta = 10 * Math.sin(2 * Math.PI * 20 * t + seed * 2.5);
    const gamma = 5 * Math.sin(2 * Math.PI * 40 * t + seed * 3);
    const noise = (Math.random() - 0.5) * 10;
    
    // Occasional spike artifacts
    const spike = Math.random() > 0.995 ? (Math.random() - 0.5) * 100 : 0;
    
    data.push(delta + theta + alpha + beta + gamma + noise + spike);
  }
  
  return data;
}

// Generate demo raw EEG data
function generateDemoRawData(studyId: string, duration: number = 60): EEGRawData {
  const samplingRate = 256;
  const totalSamples = duration * samplingRate;
  const timestamps = Array.from({ length: totalSamples }, (_, i) => i / samplingRate);
  
  const data: Record<string, number[]> = {};
  EEG_CHANNELS.forEach((channel, idx) => {
    data[channel] = generateEEGWaveform(duration, samplingRate, idx);
  });
  
  return {
    id: `raw-${studyId}`,
    channels: EEG_CHANNELS,
    samplingRate,
    duration,
    timestamps,
    data,
  };
}

// Generate demo analysis results
function generateDemoAnalysis(studyId: string): EEGAnalysisResult {
  const segmentCount = 12;
  const segments: EEGSegment[] = [];
  
  for (let i = 0; i < segmentCount; i++) {
    const risk = Math.random() * 0.8 + (i === 7 ? 0.3 : 0); // Higher risk in segment 7
    segments.push({
      id: `seg-${i}`,
      startTime: i * 5,
      endTime: (i + 1) * 5,
      risk: Math.min(risk, 1),
      label: risk > 0.7 ? 'high-risk' : risk > 0.4 ? 'moderate' : 'normal',
      features: {
        meanAmplitude: 20 + Math.random() * 30,
        variance: 100 + Math.random() * 200,
        entropy: 0.5 + Math.random() * 0.4,
      },
    });
  }
  
  const anomalies: EEGAnomaly[] = [
    {
      id: 'anom-1',
      timestamp: 35.5,
      channel: 'T3',
      type: 'spike',
      severity: 'medium',
      description: 'Sharp spike detected in left temporal region',
    },
    {
      id: 'anom-2',
      timestamp: 42.1,
      channel: 'F7',
      type: 'slowWave',
      severity: 'low',
      description: 'Slow wave activity in frontal region',
    },
  ];
  
  const frequencyAnalysis: FrequencyBandPower[] = [
    { band: 'delta', frequency: { min: 0.5, max: 4 }, power: 35, normalizedPower: 0.35 },
    { band: 'theta', frequency: { min: 4, max: 8 }, power: 28, normalizedPower: 0.28 },
    { band: 'alpha', frequency: { min: 8, max: 13 }, power: 45, normalizedPower: 0.45 },
    { band: 'beta', frequency: { min: 13, max: 30 }, power: 22, normalizedPower: 0.22 },
    { band: 'gamma', frequency: { min: 30, max: 100 }, power: 12, normalizedPower: 0.12 },
  ];
  
  return {
    id: `analysis-${studyId}`,
    studyId,
    segments,
    overallRisk: segments.reduce((sum, s) => sum + s.risk, 0) / segments.length,
    anomalies,
    frequencyAnalysis,
  };
}

// Generate demo predictions
function generateDemoPredictions(studyId: string): EEGPrediction[] {
  const predictions: EEGPrediction[] = [];
  
  for (let i = 0; i < 60; i++) {
    const baseProb = 0.15 + Math.sin(i / 10) * 0.1;
    const spike = i >= 35 && i <= 45 ? 0.4 : 0;
    
    predictions.push({
      windowId: `window-${i}`,
      timestamp: i,
      probability: Math.min(baseProb + spike + Math.random() * 0.1, 1),
      confidence: 0.85 + Math.random() * 0.1,
      features: {
        spectralPower: 100 + Math.random() * 50,
        lineLength: 200 + Math.random() * 100,
        hjorthActivity: 50 + Math.random() * 30,
      },
    });
  }
  
  return predictions;
}

// Generate brain activation map
function generateDemoActivationMap(): BrainActivationMap {
  const channels: ChannelData[] = Object.entries(CHANNEL_POSITIONS).map(([name, pos]) => ({
    name,
    position: pos,
    value: Math.random() * 100,
    normalizedValue: Math.random(),
  }));
  
  // Make temporal regions more active for demo
  const temporalChannels = ['T3', 'T4', 'T5', 'T6'];
  channels.forEach(ch => {
    if (temporalChannels.includes(ch.name)) {
      ch.value *= 1.5;
      ch.normalizedValue = Math.min(ch.normalizedValue * 1.5, 1);
    }
  });
  
  const regions: BrainRegion[] = [
    {
      id: 'frontal-left',
      name: 'Left Frontal Lobe',
      channels: ['FP1', 'F3', 'F7'],
      position: { x: 0.28, y: 0.22 },
      intensity: 0.45,
      status: 'normal',
      averageActivity: 0.45,
      dominantFrequency: 'Alpha (10Hz)',
    },
    {
      id: 'frontal-right',
      name: 'Right Frontal Lobe',
      channels: ['FP2', 'F4', 'F8'],
      position: { x: 0.72, y: 0.22 },
      intensity: 0.52,
      status: 'normal',
      averageActivity: 0.52,
      dominantFrequency: 'Alpha (11Hz)',
    },
    {
      id: 'temporal-left',
      name: 'Left Temporal Lobe',
      channels: ['T3', 'T5'],
      position: { x: 0.12, y: 0.55 },
      intensity: 0.78,
      status: 'elevated',
      averageActivity: 0.78,
      dominantFrequency: 'Beta (18Hz)',
    },
    {
      id: 'temporal-right',
      name: 'Right Temporal Lobe',
      channels: ['T4', 'T6'],
      position: { x: 0.88, y: 0.55 },
      intensity: 0.85,
      status: 'high',
      averageActivity: 0.85,
      dominantFrequency: 'Beta (22Hz)',
    },
    {
      id: 'parietal-left',
      name: 'Left Parietal Lobe',
      channels: ['P3'],
      position: { x: 0.35, y: 0.72 },
      intensity: 0.38,
      status: 'normal',
      averageActivity: 0.38,
      dominantFrequency: 'Alpha (9Hz)',
    },
    {
      id: 'parietal-right',
      name: 'Right Parietal Lobe',
      channels: ['P4'],
      position: { x: 0.65, y: 0.72 },
      intensity: 0.42,
      status: 'normal',
      averageActivity: 0.42,
      dominantFrequency: 'Alpha (10Hz)',
    },
    {
      id: 'occipital-left',
      name: 'Left Occipital Lobe',
      channels: ['O1'],
      position: { x: 0.35, y: 0.88 },
      intensity: 0.55,
      status: 'normal',
      averageActivity: 0.55,
      dominantFrequency: 'Alpha (12Hz)',
    },
    {
      id: 'occipital-right',
      name: 'Right Occipital Lobe',
      channels: ['O2'],
      position: { x: 0.65, y: 0.88 },
      intensity: 0.48,
      status: 'normal',
      averageActivity: 0.48,
      dominantFrequency: 'Alpha (11Hz)',
    },
    {
      id: 'central',
      name: 'Central Region',
      channels: ['Cz', 'C3', 'C4'],
      position: { x: 0.50, y: 0.50 },
      intensity: 0.62,
      status: 'elevated',
      averageActivity: 0.62,
      dominantFrequency: 'Beta (15Hz)',
    },
  ];
  
  return {
    regions,
    channels,
    timestamp: new Date().toISOString(),
  };
}

// ============================================================
// API Functions with Fallbacks
// ============================================================

export async function fetchEEGRawData(studyId: string): Promise<EEGRawData> {
  try {
    return await apiGet<EEGRawData>(`/api/eeg/${studyId}/raw`);
  } catch {
    console.log('Using demo EEG raw data');
    return generateDemoRawData(studyId);
  }
}

export async function fetchEEGAnalysis(studyId: string): Promise<EEGAnalysisResult> {
  try {
    return await apiGet<EEGAnalysisResult>(`/api/eeg/${studyId}/analysis`);
  } catch {
    console.log('Using demo EEG analysis');
    return generateDemoAnalysis(studyId);
  }
}

export async function fetchEEGPredictions(studyId: string): Promise<EEGPrediction[]> {
  try {
    return await apiGet<EEGPrediction[]>(`/api/eeg/${studyId}/predictions`);
  } catch {
    console.log('Using demo EEG predictions');
    return generateDemoPredictions(studyId);
  }
}

export async function fetchBrainActivationMap(studyId: string): Promise<BrainActivationMap> {
  try {
    return await apiGet<BrainActivationMap>(`/api/eeg/${studyId}/activation-map`);
  } catch {
    console.log('Using demo brain activation map');
    return generateDemoActivationMap();
  }
}

export { CHANNEL_POSITIONS, EEG_CHANNELS };
